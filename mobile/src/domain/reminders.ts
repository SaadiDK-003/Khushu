import { dailySource } from "./automation.ts";
import type { Timetable } from "./backup.ts";
import { hasRecurringPrayer } from "./selection.ts";
import type { Plans } from "./daily.ts";
import type { Plan } from "./prayers.ts";

export const reminderChoices = [0, 5, 10, 15] as const;
export type ReminderMinutes = (typeof reminderChoices)[number];

// Reuse the native city clock and special-day resolver. Each unmerged row
// starts at Jamaat, independent of every silence preference.
function anchor(plan: Plan): Plan {
  return { ...plan, lead: 0, duration: 1, useDefault: false };
}
function anchors(plans: Plans) {
  return Object.fromEntries(
    Object.entries(plans).flatMap(([id, plan]) =>
      plan ? [[id, anchor(plan)]] : [],
    ),
  );
}
export function reminderSource(data: Timetable) {
  const { settings } = data;
  const plans = data.plans[settings.city] ?? {};
  const special = data.special?.[settings.city];
  if (!hasRecurringPrayer(plans, special, [])) return "";
  const ramadan = special?.ramadan;
  return dailySource(settings, anchors(plans), {
    jumuah: special?.jumuah && anchor(special.jumuah),
    ramadan: ramadan?.enabled
      ? { ...ramadan, overrides: anchors(ramadan.overrides) }
      : undefined,
  });
}
