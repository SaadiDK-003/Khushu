import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";
import { Temporal } from "@js-temporal/polyfill";

export const prayers = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;
export type PrayerId = (typeof prayers)[number];
export const methods = {
  Karachi: 1,
  MuslimWorldLeague: 3,
  UmmAlQura: 4,
} as const;
export type Settings = {
  city: City;
  method: keyof typeof methods;
  hanafi: boolean;
};
export const places = {
  Karachi: [24.8607, 67.0011, "Asia/Karachi"],
  Lahore: [31.5204, 74.3587, "Asia/Karachi"],
  Islamabad: [33.6844, 73.0479, "Asia/Karachi"],
  Rawalpindi: [33.5651, 73.0169, "Asia/Karachi"],
  Peshawar: [34.0151, 71.5249, "Asia/Karachi"],
  Quetta: [30.1798, 66.975, "Asia/Karachi"],
  Multan: [30.1575, 71.5249, "Asia/Karachi"],
  Hyderabad: [25.396, 68.3578, "Asia/Karachi"],
  Faisalabad: [31.4504, 73.135, "Asia/Karachi"],
  Makkah: [21.4225, 39.8262, "Asia/Riyadh"],
  Madinah: [24.4672, 39.6111, "Asia/Riyadh"],
  Dubai: [25.2048, 55.2708, "Asia/Dubai"],
  London: [51.5074, -0.1278, "Europe/London"],
} as const;
export type City = keyof typeof places;
export function preset(city: City): Settings {
  const zone = places[city][2];
  return {
    city,
    method:
      zone === "Asia/Karachi"
        ? "Karachi"
        : zone === "Asia/Riyadh"
          ? "UmmAlQura"
          : "MuslimWorldLeague",
    hanafi: zone === "Asia/Karachi",
  };
}
export function dateAt(ms: number, city: City) {
  return Temporal.Instant.fromEpochMilliseconds(ms)
    .toZonedDateTimeISO(places[city][2])
    .toPlainDate()
    .toString();
}
// The city date is already resolved. Format in UTC to keep the same day on
// every handset and avoid Temporal's dependency on resolvedOptions().calendar.
export function dateLabel(date: string, locale: string, weekday = false) {
  const { year, month, day } = Temporal.PlainDate.from(date);
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    calendar: "gregory",
    month: "short",
    day: "numeric",
    weekday: weekday ? "short" : undefined,
  }).format(Date.UTC(year, month - 1, day));
}

export function move(date: string, days: number) {
  return Temporal.PlainDate.from(date).add({ days }).toString();
}
export function localClock(ms: number, city: City) {
  return Temporal.Instant.fromEpochMilliseconds(ms)
    .toZonedDateTimeISO(places[city][2])
    .toPlainTime()
    .toString({ smallestUnit: "minute" });
}
function solarTimes(settings: Settings, date: string) {
  const { city, method, hanafi } = settings;
  const [lat, lon] = places[city];
  const { year, month, day } = Temporal.PlainDate.from(date);
  const params = CalculationMethod[method]();
  params.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi;
  // Adhan reads local Gregorian fields and returns absolute instants.
  return new PrayerTimes(
    new Coordinates(lat, lon),
    new Date(year, month - 1, day, 12),
    params,
  );
}
export function prayerDay(settings: Settings, date: string) {
  const times = solarTimes(settings, date);
  const { city } = settings;
  const day = prayers.map((id) => {
    const ms = times[id].getTime();
    if (!Number.isFinite(ms)) throw Error("Unavailable prayer time");
    return { id, ms, clock: localClock(ms, city) };
  });
  return { day, sunrise: times.sunrise.getTime() };
}
export function calculate(settings: Settings, date: string) {
  return prayerDay(settings, date).day;
}
export type Entry = ReturnType<typeof calculate>[number];
// Editable suggestions for regular days. No prayer is configured until saved.
export const suggestedDelay: Record<PrayerId, number> = {
  fajr: 30,
  dhuhr: 15,
  asr: 15,
  maghrib: 2,
  isha: 15,
};
const clockPattern = /^([01]\d|2[0-3]):[0-5]\d$/;
export type Plan = {
  useDefault?: boolean;
  lead: number;
  duration: number;
} & (
  | { jamaat: string; offset?: never; azaan?: never }
  | { offset: number; jamaat?: never; azaan?: string }
);
export function validPlan(value: unknown): value is Plan {
  if (!value || typeof value !== "object") return false;
  const v = value as Plan;
  return (
    (v.useDefault === undefined || typeof v.useDefault === "boolean") &&
    (v.offset === undefined
      ? v.azaan === undefined &&
        typeof v.jamaat === "string" &&
        clockPattern.test(v.jamaat)
      : v.jamaat === undefined &&
        (v.azaan === undefined ||
          (typeof v.azaan === "string" &&
            clockPattern.test(v.azaan) &&
            v.offset > 0)) &&
        Number.isInteger(v.offset) &&
        v.offset >= 0 &&
        v.offset <= 120) &&
    Number.isInteger(v.lead) &&
    v.lead >= 0 &&
    v.lead <= 60 &&
    Number.isInteger(v.duration) &&
    v.duration > 0 &&
    v.duration <= 120
  );
}
export function nextPrayer(settings: Settings, today: string, now: number) {
  return (
    calculate(settings, today).find((item) => item.ms > now) ??
    calculate(settings, move(today, 1))[0]!
  );
}

// Fajr stops at sunrise. During the daytime gap show the next prayer only.
export function prayerStatus(settings: Settings, now: number) {
  const today = dateAt(now, settings.city);
  const times = solarTimes(settings, today);
  const sunrise = times.sunrise.getTime();
  const current = prayers
    .slice()
    .reverse()
    .find((id) => times[id].getTime() <= now);
  const next = nextPrayer(settings, today, now);
  return {
    current:
      current === "fajr" && now >= sunrise ? undefined : (current ?? "isha"),
    next,
    sunrise,
  };
}
