import { planWindow, type Plans } from "./daily.ts";
import {
  prayerDay,
  move,
  suggestedDelay,
  type Entry,
  type Settings,
} from "./prayers.ts";
import { scopeOn, selectedPlan, type Scope, type Special } from "./special.ts";

export function timeConflict(row: Entry, anchor: number, limit?: number) {
  if (anchor < row.ms) return "early";
  if (limit !== undefined && anchor >= limit)
    return row.id === "fajr" ? "sunrise" : "late";
}

export type Reminder = {
  date: string;
  row: Entry;
  scope: Scope;
  anchor: number;
  boundary: number;
  suggestion?: { clock: string; anchor: number };
  reason: NonNullable<ReturnType<typeof timeConflict>>;
};

type Day = ReturnType<typeof prayerDay> & { date: string };

// A proposed fixed clock must fit every applicable day in the review, including
// days before the first conflict. Local clocks are compared in the saved city.
function suggest(
  settings: Settings,
  days: (Day | undefined)[],
  index: number,
  scope: Scope,
  date: string,
  special?: Special,
) {
  const id = days.find((d) => d?.date === date)?.day[index]?.id;
  if (!id) return;
  const applicable: { day: Day; limit: number }[] = [];
  let latest = 0;
  for (let i = 0; i < days.length - 1; i++) {
    const current = days[i];
    if (!current) return;
    if (scopeOn(current.date, id, special) !== scope) continue;
    const row = current.day[index]!;
    const limit =
      id === "fajr"
        ? current.sunrise
        : (current.day[index + 1]?.ms ?? days[i + 1]?.day[0]?.ms);
    if (!limit || !Number.isFinite(limit)) return;
    const [hours, minutes] = row.clock.split(":").map(Number);
    latest = Math.max(latest, hours! * 60 + minutes!);
    applicable.push({ day: current, limit });
  }
  const delay =
    scope === "ramadan" && (id === "fajr" || id === "maghrib")
      ? 10
      : suggestedDelay[id];
  const step = id === "maghrib" ? 1 : 5;
  const minutes = Math.ceil((latest + delay) / step) * step;
  if (minutes >= 1440) return;
  const clock =
    String(Math.floor(minutes / 60)).padStart(2, "0") +
    ":" +
    String(minutes % 60).padStart(2, "0");
  let anchor;
  try {
    for (const { day, limit } of applicable) {
      const row = day.day[index]!;
      const window = planWindow(settings, day.date, row, {
        jamaat: clock,
        lead: 0,
        duration: 1,
      });
      if (timeConflict(row, window.anchor, limit)) return;
      if (day.date === date) anchor = window.anchor;
    }
  } catch {
    return;
  } // Missing or repeated local clock
  return anchor === undefined ? undefined : { clock, anchor };
}

// Find the first conflict per timetable entry. A lead before prayer is intentional.
export function seasonalReminders(
  settings: Settings,
  today: string,
  plans: Plans,
  special?: Special,
) {
  if (
    !Object.keys(plans).length &&
    !special?.jumuah &&
    !special?.ramadan?.enabled
  )
    return [];
  const issues: Reminder[] = [];
  const seen = new Set<string>();
  // Share each day's calculation with the preceding Isha check.
  const days = Array.from({ length: 9 }, (_, offset) => {
    const date = move(today, offset);
    try {
      return { date, ...prayerDay(settings, date) };
    } catch {
      return undefined;
    }
  });
  for (let offset = 0; offset <= 7; offset++) {
    const current = days[offset];
    if (!current) continue;
    const { day, date, sunrise } = current;
    for (const [i, row] of day.entries()) {
      const plan = selectedPlan(date, row.id, plans, special);
      if (!plan) continue;
      const scope = scopeOn(date, row.id, special);
      const key = scope + row.id;
      if (seen.has(key)) continue;
      try {
        const { anchor } = planWindow(settings, date, row, plan);
        const limit =
          row.id === "fajr"
            ? sunrise
            : (day[i + 1]?.ms ?? days[offset + 1]?.day[0]?.ms);
        const reason = timeConflict(row, anchor, limit);
        if (!reason) continue;
        issues.push({
          row,
          date,
          scope,
          anchor,
          boundary: reason === "early" ? row.ms : limit!,
          reason,
          suggestion: suggest(settings, days, i, scope, date, special),
        });
        seen.add(key);
      } catch {
        // Invalid local clocks have their own recovery UI.
      }
    }
  }
  return issues;
}
