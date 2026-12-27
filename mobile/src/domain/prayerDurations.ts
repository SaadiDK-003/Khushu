import { dateAt, move, prayers, type PrayerId, type Plan } from "./prayers.ts";
import { nextFriday, scopeOn, type Scope } from "./special.ts";
import type { Timetable } from "./backup.ts";

export type DurationRow = {
  id: PrayerId;
  scope: Scope;
  date: string;
  plan: Plan;
};

// Pick a real date for the preview, skipping days replaced by a special plan.
export function durationRows(data: Timetable, now: number) {
  const city = data.settings.city;
  const today = dateAt(now, city);
  const plans = data.plans[city];
  const special = data.special?.[city];
  const excluded = data.excluded?.[city] ?? [];
  const rows: DurationRow[] = [];
  const ramadan = special?.ramadan;
  for (const id of prayers) {
    if (excluded.includes(id)) continue;
    const plan = plans?.[id];
    if (plan) {
      let date = today;
      if (scopeOn(date, id, special) === "jumuah") date = move(date, 1);
      if (ramadan?.overrides[id] && scopeOn(date, id, special) === "ramadan")
        date = move(ramadan.first, ramadan.days - (id === "isha" ? 1 : 0));
      if (scopeOn(date, id, special) === "jumuah") date = move(date, 1);
      rows.push({ id, plan, scope: "regular", date });
    }
    if (id === "dhuhr" && special?.jumuah)
      rows.push({
        id,
        plan: special.jumuah,
        scope: "jumuah",
        date: nextFriday(today),
      });
  }
  if (ramadan?.enabled) {
    for (const id of prayers) {
      const plan = ramadan.overrides[id];
      if (!plan || excluded.includes(id)) continue;
      const first = move(ramadan.first, id === "isha" ? -1 : 0);
      let date = today > first ? today : first;
      if (scopeOn(date, id, special) === "jumuah") date = move(date, 1);
      if (scopeOn(date, id, special) === "ramadan")
        rows.push({ id, plan, scope: "ramadan", date });
    }
  }
  return rows;
}
