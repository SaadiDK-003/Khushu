import { Temporal } from "@js-temporal/polyfill";

type Prayer = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha" | "jumuah";
type Rule = {
  id: Prayer;
  source: "jamaat" | "beginning" | "azaan";
  jamaat?: string;
  offset?: number;
  lead: number;
  duration?: number;
  until?: string;
  nextDay?: boolean;
};
type Day = { date: string; zone: string; beginning?: string; azaan?: string };
type Window = { start: number; end: number; ids: Prayer[] };

function minutes(value: number, min = 0) {
  if (!Number.isInteger(value) || value < min || value >= 1440)
    throw Error("Invalid minutes");
  return value;
}

export function resolve(
  day: Day,
  recurring: Rule,
  override?: Rule | "skip",
  friday?: Rule,
): Window | null {
  if (override === "skip") return null;
  const date = Temporal.PlainDate.from(day.date);
  const replace =
    recurring.id === "dhuhr" && date.dayOfWeek === 5 && friday?.id === "jumuah";
  const rule = override ?? (replace ? friday : recurring);
  function local(time: string, tomorrow = false) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw Error("Invalid clock");
    return date
      .add({ days: tomorrow ? 1 : 0 })
      .toPlainDateTime(time)
      .toZonedDateTime(day.zone, { disambiguation: "reject" });
  }
  const clock = rule.source === "jamaat" ? rule.jamaat : day[rule.source];
  if (!clock) throw Error("Missing " + rule.source);
  const offset = minutes(rule.offset ?? 0, -1439);
  if (rule.source === "jamaat" && offset)
    throw Error("Fixed Jamaat cannot shift");
  const anchor = local(clock).add({ minutes: offset });
  if ((rule.duration === undefined) === (rule.until === undefined))
    throw Error("Choose one end");
  if (rule.nextDay && !rule.until) throw Error("Unexpected rollover");
  const end =
    rule.duration !== undefined
      ? anchor.add({ minutes: minutes(rule.duration, 1) })
      : local(rule.until!, rule.nextDay);
  if (
    end.epochMilliseconds <= anchor.epochMilliseconds ||
    end.epochMilliseconds - anchor.epochMilliseconds >= 86400000
  )
    throw Error("Check rollover");
  return {
    start: anchor.subtract({ minutes: minutes(rule.lead) }).epochMilliseconds,
    end: end.epochMilliseconds,
    ids: [rule.id],
  };
}

export function merge(windows: Window[]) {
  const result: Window[] = [];
  for (const item of [...windows].sort((a, b) => a.start - b.start)) {
    const last = result[result.length - 1];
    if (last && last.end >= item.start) {
      last.end = Math.max(last.end, item.end);
      last.ids = [...new Set([...last.ids, ...item.ids])];
    } else result.push({ ...item });
  }
  return result;
}

export function current(
  windows: Window[],
  clock: () => number,
  suppressedUntil = 0,
) {
  const now = clock();
  return merge(windows).find(
    (w) => now >= suppressedUntil && w.start <= now && now < w.end,
  );
}

export const testDurations = [1, 2, 3, 10, 15] as const;
export type TestDuration = (typeof testDurations)[number];

export function preview(duration: TestDuration, clock: () => number) {
  if (!testDurations.includes(duration))
    throw new RangeError("Invalid test duration");
  const start = clock() + (duration === 1 ? 60000 : 120000);
  return { start, end: start + duration * 60000 };
}
