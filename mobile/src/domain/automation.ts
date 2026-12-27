import { quietSchedule } from "./selection.ts";
import { occurrences, type Plans } from "./daily.ts";
import {
  dateAt,
  move,
  places,
  type PrayerId,
  type Settings,
} from "./prayers.ts";
import type { Special } from "./special.ts";
import { merge } from "./windows.ts";

export function dailySource(
  settings: Settings,
  plans: Plans,
  special?: Special,
  excluded?: PrayerId[],
) {
  const [latitude, longitude, zone] = places[settings.city];
  return JSON.stringify({
    version: 1,
    ...settings,
    latitude,
    longitude,
    zone,
    ...quietSchedule(plans, special, excluded),
  });
}

// Send resolved instants too. Android checks the reviewed schedule before replacing it.
export function dailyReview(
  settings: Settings,
  plans: Plans,
  special: Special | undefined,
  now: number,
  excluded?: PrayerId[],
) {
  const selected = quietSchedule(plans, special, excluded);
  const today = dateAt(now, settings.city);
  const rows = Array.from({ length: 10 }, (_, i) =>
    occurrences(settings, move(today, i - 1), selected.plans, selected.special),
  ).flat();
  const windows = merge(rows)
    .map(({ start, end, ids }) => ({
      start: Math.floor(start / 60000) * 60000,
      end: Math.floor(end / 60000) * 60000,
      ids,
    }))
    .filter((w) => w.end > now);
  return {
    source: dailySource(settings, selected.plans, selected.special),
    today,
    now,
    windows,
  };
}
