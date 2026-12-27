import { Temporal } from "@js-temporal/polyfill";
import { dailyReview } from "./automation.ts";
import type { Timetable } from "./backup.ts";
import { places } from "./prayers.ts";

// Display only. Keep the entire city day so moving the clock backwards works.
// Applying a schedule still builds a fresh review at the actual tap time.
export function previewForDay(data: Timetable, date: string) {
  const { city } = data.settings;
  const plans = data.plans[city] ?? {};
  const special = data.special?.[city];
  if (
    !Object.keys(plans).length &&
    !special?.jumuah &&
    !special?.ramadan?.enabled
  )
    return [];
  const start = Temporal.PlainDate.from(date).toZonedDateTime(
    places[city][2],
  ).epochMilliseconds;
  return dailyReview(
    data.settings,
    plans,
    special,
    start,
    data.excluded?.[city],
  ).windows;
}
