import Storage from "expo-sqlite/kv-store";
import { calendarCache, monthUrl, parseMonth } from "../domain/calendar";
import type { Settings } from "../domain/prayers";

function key(s: Settings, date: string) {
  return "khushu.comparison.v1." + monthUrl(s, date);
}
export function cached(s: Settings, date: string) {
  const raw = Storage.getItemSync(key(s, date));
  if (raw) return parseMonth(JSON.parse(raw), s, date);
}
export async function compare(s: Settings, date: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(monthUrl(s, date), {
      signal: controller.signal,
    });
    if (!response.ok) throw Error("Calendar request failed");
    const body: unknown = await response.json();
    const month = parseMonth(body, s, date);
    Storage.setItemSync(key(s, date), JSON.stringify(calendarCache(month, s)));
    return month;
  } finally {
    clearTimeout(timer);
  }
}
