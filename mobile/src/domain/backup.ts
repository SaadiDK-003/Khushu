import { initialDuration, type Plans } from "./daily.ts";
import {
  methods,
  places,
  prayers,
  validPlan,
  type City,
  type PrayerId,
  type Settings,
} from "./prayers.ts";
import { validExclusions } from "./selection.ts";
import { validSpecial, type Special } from "./special.ts";

export type Timetable = {
  settings: Settings;
  plans: Partial<Record<City, Plans>>;
  special?: Partial<Record<City, Special>>;
  excluded?: Partial<Record<City, PrayerId[]>>;
  durations?: Partial<Record<City, number>>;
};
export type Preferences = Timetable & {
  deferredOn?: Partial<Record<City, string>>;
};
export type Backup = {
  format: "khushu";
  version: 1;
  createdAt: string;
  data: Timetable;
};
export const maxBackupBytes = 65536;

function check(ok: unknown): asserts ok {
  if (!ok) throw Error("Invalid Khushu backup");
}
export function validateBackupFile(
  name: string,
  size: number,
  mimeType?: string,
) {
  // The OS filter alone cannot validate a document or identify its contents.
  check(
    /^[^.\\/\s][^.\\/\r\n]*\.json$/i.test(name) &&
      !/[\u202a-\u202e\u2066-\u2069]/u.test(name),
  );
  check(!mimeType || mimeType.toLowerCase() === "application/json");
  check(Number.isSafeInteger(size) && size > 0 && size <= maxBackupBytes);
}

function record(
  value: unknown,
  keys?: readonly string[],
): asserts value is Record<string, unknown> {
  check(value && typeof value === "object" && !Array.isArray(value));
  if (keys) check(Object.keys(value).every((k) => keys.includes(k)));
}
function plan(value: unknown) {
  record(value, [
    "jamaat",
    "azaan",
    "offset",
    "duration",
    "lead",
    "useDefault",
  ]);
  check(validPlan(value));
}
function plans(value: unknown) {
  record(value, prayers);
  Object.values(value).forEach(plan);
}
function cities(value: unknown, validate: (entry: unknown) => void) {
  record(value, Object.keys(places));
  Object.values(value).forEach(validate);
}

// Only portable prayer preferences are allowed. Android rules, active sessions,
// access grants and temporary reminder dismissals belong to the current phone.
export function validateTimetable(value: unknown): asserts value is Timetable {
  record(value, ["settings", "plans", "special", "excluded", "durations"]);
  const s = value.settings;
  record(s, ["city", "method", "hanafi"]);
  check(
    typeof s.city === "string" &&
      Object.hasOwn(places, s.city) &&
      typeof s.method === "string" &&
      Object.hasOwn(methods, s.method) &&
      typeof s.hanafi === "boolean",
  );
  cities(value.plans, plans);
  if (value.durations !== undefined)
    cities(value.durations, (n) =>
      check(typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 120),
    );
  if (value.excluded !== undefined)
    cities(value.excluded, (ids) => check(validExclusions(ids)));
  if (value.special !== undefined)
    cities(value.special, (profile) => {
      record(profile, ["ramadan", "jumuah"]);
      if (profile.jumuah !== undefined) plan(profile.jumuah);
      if (profile.ramadan !== undefined) {
        record(profile.ramadan, ["enabled", "first", "days", "overrides"]);
        plans(profile.ramadan.overrides);
      }
      check(validSpecial(profile as Special));
    });
}

export function parseBackup(raw: string): Backup {
  check(raw.length > 0 && raw.length <= maxBackupBytes);
  const item: unknown = JSON.parse(raw);
  record(item, ["format", "version", "createdAt", "data"]);
  check(item.format === "khushu" && item.version === 1);
  check(
    typeof item.createdAt === "string" &&
      Number.isFinite(Date.parse(item.createdAt)) &&
      new Date(item.createdAt).toISOString() === item.createdAt,
  );
  validateTimetable(item.data);
  // Version 1 exports use plain ASCII identifiers and clocks. Check after
  // validation so duplicate keys cannot silently change the reviewed settings.
  const compact = raw.replace(/"(?:[^"\\]|\\.)*"|[ \t\r\n]+/g, (token) =>
    token.startsWith('"') ? token : "",
  );
  check(JSON.stringify(item) === compact);
  return {
    format: item.format,
    version: item.version,
    createdAt: item.createdAt,
    data: item.data,
  };
}

export function encodeBackup(
  { settings, plans, special, excluded, durations }: Preferences,
  now: Date,
) {
  const raw = JSON.stringify({
    format: "khushu",
    version: 1,
    createdAt: now.toISOString(),
    data: { settings, plans, special, excluded, durations },
  });
  parseBackup(raw);
  return raw;
}

export function summary(data: Timetable) {
  const cities = new Set([
    data.settings.city,
    ...Object.keys(data.plans),
    ...Object.keys(data.special ?? {}),
    ...Object.keys(data.excluded ?? {}),
    ...Object.keys(data.durations ?? {}),
  ]);
  const count = Object.values(data.plans).reduce(
    (n, rows) => n + Object.keys(rows).length,
    0,
  );
  return { cities: [...cities], count };
}

// Only import the clock or Azaan rule. Quiet windows belong to the recipient.
export function importRegularTimes(
  before: Preferences,
  file: Timetable,
): Preferences {
  validateTimetable(file);
  const city = before.settings.city;
  const shared = file.plans[city];
  check(shared && Object.keys(shared).length);
  const rows = { ...before.plans[city] };
  for (const id of prayers) {
    const incoming = shared[id];
    if (!incoming) continue;
    const previous = rows[id];
    // An unchanged plan must keep its serialized order for dailySource.
    if (
      previous &&
      previous.jamaat === incoming.jamaat &&
      previous.offset === incoming.offset &&
      previous.azaan === incoming.azaan
    )
      continue;
    const quiet = previous
      ? {
          lead: previous.lead,
          duration: previous.duration,
          ...(previous.useDefault !== undefined && {
            useDefault: previous.useDefault,
          }),
        }
      : {
          lead: 0,
          duration: before.durations?.[city] ?? initialDuration,
          useDefault: true,
        };
    rows[id] =
      incoming.offset === undefined
        ? { ...quiet, jamaat: incoming.jamaat }
        : {
            ...quiet,
            offset: incoming.offset,
            ...(incoming.azaan && { azaan: incoming.azaan }),
          };
  }
  return { ...before, plans: { ...before.plans, [city]: rows } };
}
