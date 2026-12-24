import { Temporal } from "@js-temporal/polyfill";
import {
  move,
  prayers,
  validPlan,
  type Plan,
  type PrayerId,
} from "./prayers.ts";
import type { Plans } from "./daily.ts";

export type Ramadan = {
  first: string;
  days: 29 | 30;
  enabled: boolean;
  overrides: Plans;
};
export type Special = { jumuah?: Plan; ramadan?: Ramadan };
export type Scope = "regular" | "jumuah" | "ramadan";

export function validSpecial(s: Special) {
  if (
    !s ||
    typeof s !== "object" ||
    (s.jumuah !== undefined && !validPlan(s.jumuah))
  )
    return false;
  const r = s.ramadan;
  if (r === undefined) return true;
  if (
    !r ||
    typeof r.first !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(r.first) ||
    ![29, 30].includes(r.days) ||
    typeof r.enabled !== "boolean" ||
    !r.overrides ||
    typeof r.overrides !== "object" ||
    Array.isArray(r.overrides)
  )
    return false;
  try {
    move(r.first, r.days);
  } catch {
    return false;
  }
  return Object.entries(r.overrides).every(
    ([id, p]) => prayers.includes(id as PrayerId) && validPlan(p),
  );
}

export function nextFriday(date: string) {
  return move(date, (12 - Temporal.PlainDate.from(date).dayOfWeek) % 7);
}
export function fastingDay(date: string, r?: Ramadan) {
  return !!r?.enabled && date >= r.first && date < move(r.first, r.days);
}
export function scopeOn(date: string, id: PrayerId, s?: Special): Scope {
  if (!s) return "regular";
  if (
    id === "dhuhr" &&
    s.jumuah &&
    validPlan(s.jumuah) &&
    nextFriday(date) === date
  )
    return "jumuah";
  // The first Taraweeh night precedes the first fast.
  if (fastingDay(id === "isha" ? move(date, 1) : date, s.ramadan))
    return "ramadan";
  return "regular";
}
export function selectedPlan(
  date: string,
  id: PrayerId,
  plans: Plans,
  s?: Special,
) {
  const scope = scopeOn(date, id, s);
  return scope === "jumuah"
    ? s?.jumuah
    : scope === "ramadan"
      ? (s?.ramadan?.overrides[id] ?? plans[id])
      : plans[id];
}
// Advisory only. Never activate a profile using an estimated calendar.
export function approachingRamadan(date: string) {
  try {
    const formatter = new Intl.DateTimeFormat("en-US-u-ca-islamic-civil", {
      month: "numeric",
      day: "numeric",
      timeZone: "UTC",
    });
    if (formatter.resolvedOptions().calendar !== "islamic-civil") return false;
    const parts = formatter.formatToParts(new Date(date + "T12:00:00Z"));
    const month = Number(parts.find((p) => p.type === "month")?.value);
    const day = Number(parts.find((p) => p.type === "day")?.value);
    return month === 9 || (month === 8 && day >= 22);
  } catch {
    return false;
  }
}
