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
) {
  if (
    !Object.keys(plans).length &&
    !special?.jumuah &&
    !special?.ramadan?.enabled
  )
    return;
  const today = dateAt(now, settings.city);
  const days = [-1, 0, 1, 2].flatMap((offset) =>
    occurrences(settings, move(today, offset), plans, special),
  );
  // A Friday-only plan may have no daily occurrence in the next two days.
  if (special?.jumuah && !days.some((day) => day.anchor > now)) {
    for (let i = 3; i <= 8; i++) {
      days.push(...occurrences(settings, move(today, i), plans, special));
    }
  }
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
              item.anchor <= now &&
              now < item.end &&
              dateAt(item.anchor, settings.city) === today,
          )
          .sort((a, b) => b.anchor - a.anchor)[0]
      : undefined;
  const display = ongoing ?? next;
  const session = merge(days).find(
    (w) => w.start <= display.anchor && display.anchor < w.end,
  );
  if (!session) return;
  return { next, display, session };
}
