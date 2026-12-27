import { timeConflict } from "./seasonal.ts";
import { initialDuration, planWindow, type Plans } from "./daily.ts";
import {
  prayerDay,
  dateAt,
  prayers,
  type City,
  type Settings,
} from "./prayers.ts";
import type { Special } from "./special.ts";

export function canSuggest(city: City, saved?: Plans, special?: Special) {
  return (
    city === "Karachi" &&
    !Object.keys(saved ?? {}).length &&
    !special?.jumuah &&
    !special?.ramadan?.enabled
  );
}

// Example regular times from December 2026. Only Maghrib follows the solar calendar.
export function karachiDraft(duration = initialDuration): Plans {
  const common = { lead: 0, duration, useDefault: true };
  return {
    fajr: { ...common, jamaat: "06:30" },
    dhuhr: { ...common, jamaat: "13:30" },
    asr: { ...common, jamaat: "16:45" },
    maghrib: { ...common, offset: 2 },
    isha: { ...common, jamaat: "19:45" },
  };
}

export function reviewKarachi(settings: Settings, date: string, draft: Plans) {
  if (
    settings.city !== "Karachi" ||
    Object.keys(draft).length !== prayers.length
  )
    throw Error("Invalid Karachi draft");
  const { day, sunrise } = prayerDay(settings, date);
  return day.map((row, i) => {
    const plan = draft[row.id];
    if (!plan) throw Error("Incomplete timetable");
    const timing = planWindow(settings, date, row, plan);
    const limit = row.id === "fajr" ? sunrise : day[i + 1]?.ms;
    const reason = timeConflict(row, timing.anchor, limit);
    const issue =
      reason === "early"
        ? "Before prayer start"
        : reason === "sunrise"
          ? "Choose a time before sunrise"
          : reason === "late"
            ? "Choose an earlier time"
            : dateAt(timing.anchor, settings.city) !== date
              ? "Choose a time today"
              : undefined;
    return { row, plan, timing, issue };
  });
}
