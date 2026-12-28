import { Temporal } from "@js-temporal/polyfill";
import {
  methods,
  places,
  prayers,
  type PrayerId,
  type Settings,
} from "./prayers.ts";

export type Calendar = Record<string, Record<PrayerId, string>>;
export function monthUrl(s: Settings, date: string) {
  const { month, year } = Temporal.PlainDate.from(date);
  const [lat, lon, zone] = places[s.city];
  return `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${lat}&longitude=${lon}&method=${methods[s.method]}&school=${s.hanafi ? 1 : 0}&timezonestring=${encodeURIComponent(zone)}`;
}
type Day = {
  date?: { gregorian?: { date?: string } };
  meta?: {
    timezone?: string;
    method?: { id?: number };
    school?: string;
    latitude?: number;
    longitude?: number;
  };
  timings?: Record<string, unknown>;
};
export function parseMonth(
  input: unknown,
  s: Settings,
  date: string,
): Calendar {
  const body = input as { code?: number; data?: Day[] };
  const first = Temporal.PlainDate.from(date).with({ day: 1 });
  if (
    body?.code !== 200 ||
    !Array.isArray(body.data) ||
    body.data.length !== first.daysInMonth
  )
    throw Error("Incomplete month");
  const [lat, lon, zone] = places[s.city];
  const output: Calendar = {};
  for (const [index, day] of body.data.entries()) {
    const iso = first.add({ days: index }).toString();
    const meta = day?.meta;
    if (
      day?.date?.gregorian?.date !== iso.split("-").reverse().join("-") ||
      meta?.timezone !== zone ||
      meta.method?.id !== methods[s.method] ||
      meta.school !== (s.hanafi ? "HANAFI" : "STANDARD") ||
      meta.latitude !== lat ||
      meta.longitude !== lon
    )
      throw Error("Calendar mismatch");
    const row = {} as Record<PrayerId, string>;
    for (const id of prayers) {
      const value = day.timings?.[id.charAt(0).toUpperCase() + id.slice(1)];
      if (
        typeof value !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d( \([^()]+\))?$/.test(value)
      )
        throw Error("Invalid prayer time");
      row[id] = value.slice(0, 5);
    }
    output[iso] = row;
  }
  return output;
}

// Keep the v1 cache readable while discarding unrelated fields from the API.
// Only persist the validated five clocks and the fields checked by parseMonth.
export function calendarCache(month: Calendar, settings: Settings) {
  const [latitude, longitude, timezone] = places[settings.city];
  const meta = {
    latitude,
    longitude,
    timezone,
    method: { id: methods[settings.method] },
    school: settings.hanafi ? "HANAFI" : "STANDARD",
  };
  return {
    code: 200,
    data: Object.entries(month).map(([iso, times]) => ({
      date: { gregorian: { date: iso.split("-").reverse().join("-") } },
      meta,
      timings: Object.fromEntries(
        prayers.map((id) => [
          id.charAt(0).toUpperCase() + id.slice(1),
          times[id],
        ]),
      ),
    })),
  };
}
