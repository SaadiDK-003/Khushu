import type { Plans } from "./daily.ts";
import { prayers, type PrayerId } from "./prayers.ts";
import type { Special } from "./special.ts";

export function configuredPrayers(plans: Plans, special?: Special) {
  return prayers.filter(
    (id) =>
      plans[id] ||
      (id === "dhuhr" && special?.jumuah) ||
      (special?.ramadan?.enabled && special.ramadan.overrides[id]),
  );
}

export function validExclusions(value: unknown): value is PrayerId[] {
  return (
    Array.isArray(value) &&
    value.length === new Set(value).size &&
    value.every((id) => prayers.includes(id))
  );
}

// The daily receiver needs at least one plan that repeats beyond Ramadan.
export function hasRecurringPrayer(
  plans: Plans,
  special: Special | undefined,
  excluded: PrayerId[],
) {
  return prayers.some(
    (id) =>
      !excluded.includes(id) &&
      (plans[id] || (id === "dhuhr" && special?.jumuah)),
  );
}

// Publish a subset of the existing schedule format. Never remove timetable entries.
// Dhuhr and its Friday replacement share one switch. Ramadan follows the same choices.
export function quietSchedule(
  plans: Plans,
  special?: Special,
  excluded: PrayerId[] = [],
) {
  if (!excluded.length) return { plans, special };
  const selected = { ...plans };
  const overrides = { ...special?.ramadan?.overrides };
  for (const id of excluded) {
    delete selected[id];
    delete overrides[id];
  }
  const profile = special && { ...special };
  if (profile && excluded.includes("dhuhr")) delete profile.jumuah;
  if (profile?.ramadan) profile.ramadan = { ...profile.ramadan, overrides };
  return { plans: selected, special: profile };
}
