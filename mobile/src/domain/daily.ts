import { scopeOn, selectedPlan, type Special } from "./special.ts";
import {
  dateAt,
  move,
  places,
  prayers,
  calculate,
  validPlan,
  type Settings,
  type Entry,
  type Plan,
  type PrayerId,
} from "./prayers.ts";
import { resolve, merge } from "./windows.ts";

export type Plans = Partial<Record<PrayerId, Plan>>;
export const initialDuration = 15;

export function withDuration(plans: Plans, duration: number) {
  if (!Number.isInteger(duration) || duration < 1 || duration > 120)
    throw Error("Invalid duration");
  const updated = { ...plans };
  for (const id of prayers) {
    const plan = plans[id];
    if (plan?.useDefault) updated[id] = { ...plan, duration };
  }
  return updated;
}

// An Adhan result is already an instant. Preserve it through DST transitions.
export function planWindow(
  settings: Settings,
  date: string,
  row: Pick<Entry, "id" | "ms">,
  plan: Plan,
) {
  if (!validPlan(plan)) throw Error("Invalid plan");
  const { id, ms } = row;
  if (plan.offset !== undefined && plan.azaan === undefined) {
    if (!Number.isFinite(ms)) throw Error("Missing beginning");
    const anchor = ms + plan.offset * 60000;
    return {
      id,
      date,
      ids: [id],
      anchor,
      start: anchor - plan.lead * 60000,
      end: anchor + plan.duration * 60000,
    };
  }
  const window = resolve(
    { date, zone: places[settings.city][2], azaan: plan.azaan },
    {
      id,
      source: plan.azaan === undefined ? "jamaat" : "azaan",
      offset: plan.offset,
      jamaat: plan.jamaat,
      lead: plan.lead,
      duration: plan.duration,
    },
  );
  if (!window) throw Error("Missing fixed time");
  return { ...window, id, date, anchor: window.start + plan.lead * 60000 };
}

export function occurrences(
  settings: Settings,
  date: string,
  plans: Plans,
  special?: Special,
) {
  const day = calculate(settings, date);
  return day.flatMap((row) => {
    const plan = selectedPlan(date, row.id, plans, special);
    if (!plan) return [];
    const window = planWindow(settings, date, row, plan);
    const scope = scopeOn(date, row.id, special);
    return [
      {
        ...window,
        scope,
        ids: scope === "jumuah" ? ["jumuah" as const] : window.ids,
      },
    ];
  });
}

// Include neighbouring days so overlapping windows across midnight stay together.
// This summary never issues alarms or implies that a phone is currently silent.
export function upcoming(
  settings: Settings,
  plans: Plans,
  now: number,
  special?: Special,
  excluded: PrayerId[] = [],
) {
  return prepareUpcoming(
    settings,
    plans,
    dateAt(now, settings.city),
    special,
    excluded,
  )(now);
}

// Resolve the expensive local clocks once per city date. The caller still
// selects against the current instant, including after a backwards clock jump.
export function prepareUpcoming(
  settings: Settings,
  plans: Plans,
  today: string,
  special?: Special,
  excluded: PrayerId[] = [],
) {
  if (
    !Object.keys(plans).length &&
    !special?.jumuah &&
    !special?.ramadan?.enabled
  )
    return () => undefined;
  const nearby = [-1, 0, 1, 2].flatMap((offset) =>
    occurrences(settings, move(today, offset), plans, special),
  );
  return (now: number) => {
    // A Friday-only plan may have no daily occurrence in the next two days.
    const days =
      special?.jumuah && !nearby.some((day) => day.anchor > now)
        ? nearby.concat(
            [3, 4, 5, 6, 7, 8].flatMap((offset) =>
              occurrences(settings, move(today, offset), plans, special),
            ),
          )
        : nearby;
    const next = days
      .filter((item) => item.anchor > now)
      .sort((a, b) => a.anchor - b.anchor)[0];
    if (!next) return;
    // If the next Jamaat is tomorrow, keep today's preview through its end.
    const ongoing =
      dateAt(next.anchor, settings.city) > today
        ? days
            .filter(
              (item) =>
                !excluded.includes(item.id) &&
                item.anchor <= now &&
                now < item.end &&
                dateAt(item.anchor, settings.city) === today,
            )
            .sort((a, b) => b.anchor - a.anchor)[0]
        : undefined;
    const display = ongoing ?? next;
    const session = merge(
      days.filter((item) => !excluded.includes(item.id)),
    ).find((w) => w.start <= display.anchor && display.anchor < w.end);
    return { next, display, session };
  };
}

// Keep the regular timetable editable even on Fridays and during Ramadan.
export function regularReview(settings: Settings, date: string, plans: Plans) {
  return calculate(settings, date).map((row) => {
    const plan = plans[row.id];
    if (!plan) return { row, plan, timing: undefined };
    try {
      const { anchor } = planWindow(settings, date, row, plan);
      const mosqueTime =
        plan.azaan === undefined ? undefined : anchor - plan.offset * 60000;
      return { row, plan, timing: { anchor, mosqueTime } };
    } catch {
      // A local clock can be invalid on a DST change. Keep the row editable.
      return { row, plan, timing: null };
    }
  });
}
