import assert from "node:assert/strict";
import test from "node:test";
import {
  validateBackupFile,
  importRegularTimes,
  encodeBackup,
  parseBackup,
  maxBackupBytes,
  summary,
} from "../src/domain/backup.ts";
import { preset } from "../src/domain/prayers.ts";
import { karachiDraft } from "../src/domain/karachi.ts";
import { dailySource } from "../src/domain/automation.ts";
const now = new Date("2026-12-26T14:40:58.931Z");
const data = {
  settings: preset("Karachi"),
  plans: {
    Karachi: karachiDraft(12),
    London: { asr: { azaan: "16:00", lead: 2, duration: 10, offset: 15 } },
  },
  special: {
    Karachi: {
      jumuah: { jamaat: "13:45", lead: 10, duration: 20 },
      ramadan: {
        enabled: true,
        first: "2027-02-08",
        days: 30,
        overrides: { isha: { jamaat: "20:10", lead: 5, duration: 45 } },
      },
    },
  },
  excluded: { Karachi: ["fajr", "isha"] },
  durations: { Karachi: 12 },
};
const raw = encodeBackup(data, now);
test("portable schedules round-trip without changing the source or active schedule format", () => {
  const result = parseBackup(raw);
  assert.deepEqual(result.data, data);
  assert.equal(result.createdAt, now.toISOString());
  assert.deepEqual(summary(result.data), {
    cities: ["Karachi", "London"],
    count: 6,
  });
  const source = (d) =>
    dailySource(
      d.settings,
      d.plans.Karachi,
      d.special.Karachi,
      d.excluded.Karachi,
    );
  assert.equal(source(data), source(result.data));
  result.data.plans.Karachi.asr.jamaat = "17:00";
  assert.equal(data.plans.Karachi.asr.jamaat, "16:45");
});
test("temporary state and Android permissions are never exported", () => {
  assert.equal(
    encodeBackup(
      {
        ...data,
        policy: true,
        dailyEnabled: true,
        pauseUntil: 5,
        deferredOn: { Karachi: "2026-12-26" },
      },
      now,
    ),
    raw,
  );
  const minimal = { settings: preset("Dubai"), plans: {} };
  assert.deepEqual(parseBackup(encodeBackup(minimal, now)).data, minimal);
});
test("reject invalid formats, oversized files and unknown versions", () => {
  for (const value of [
    "",
    "null",
    "[]",
    "{}",
    "{",
    raw + " ".repeat(maxBackupBytes),
    raw.replace('"version":1', '"version":2'),
    raw.replace("khushu", "other"),
    raw.replace(now.toISOString(), "yesterday"),
  ])
    assert.throws(() => parseBackup(value));
});
test("reject invalid city, plan, duration, special schedule and extra device fields", () => {
  for (const patch of [
    (d) => (d.settings.city = "Paris"),
    (d) => (d.settings.city = ["London"]),
    (d) => (d.settings.hanafi = 1),
    (d) => (d.settings.method = "wrong"),
    (d) => (d.plans = null),
    (d) => (d.plans.Karachi.fajr.jamaat = "25:10"),
    (d) => (d.plans.Karachi.isha.lead = -1),
    (d) => (d.plans.Karachi.asr.offset = 8),
    (d) => (d.plans.Karachi.fajr.enabled = true),
    (d) => (d.plans.London.asr.azaan = "no"),
    (d) => (d.special.Karachi.ramadan.first = "2027-02-30"),
    (d) => (d.special.Karachi.ramadan.overrides.isha.duration = 0),
    (d) => (d.special.Karachi.jumuah = {}),
    (d) => (d.special.Karachi.ramadan.days = 31),
    (d) => (d.special.Karachi = []),
    (d) => (d.durations.Karachi = 0),
    (d) => (d.excluded.Karachi = ["asr", "asr"]),
    (d) => (d.settings.dailyEnabled = true),
    (d) => (d.plans.constructor = {}),
    (d) => (d.dailyEnabled = true),
  ]) {
    const file = JSON.parse(raw);
    patch(file.data);
    assert.throws(() => parseBackup(JSON.stringify(file)));
  }
});
test("accept only single-extension JSON files and bound the bytes read", () => {
  for (const name of [
    "Khushu-20261226-194338.json",
    "Khushu-2026-12-26T14-40-58-931Z.json",
    "My backup (2).JSON",
  ])
    validateBackupFile(name, maxBackupBytes, "application/json");
  for (const name of [
    "backup.js",
    "backup.js.json",
    "backup.json.js",
    "../backup.json",
    "hidden\u202efile.json",
    "backup.json ",
    ".json",
  ])
    assert.throws(() => validateBackupFile(name, 300, "application/json"));
  for (const size of [0, -1, 1.5, Infinity, NaN, maxBackupBytes + 1])
    assert.throws(() => validateBackupFile("test.json", size));
  assert.throws(() => validateBackupFile("test.json", 55, "text/javascript"));
});
test("reject ambiguous duplicate keys, script text and unrelated JSON", () => {
  for (const file of [
    raw.replace('"version":1', '"version":2,"version":1'),
    raw.replace('"lead":0', '"lead":10,"lead":0'),
    "const backup = " + raw,
    raw + ";",
    "{}",
  ])
    assert.throws(() => parseBackup(file));
  assert.deepEqual(
    parseBackup(JSON.stringify(JSON.parse(raw), null, 2)).data,
    data,
  );
});

test("times only changes matching regular anchors and preserves personal choices", () => {
  const before = structuredClone(data);
  before.plans.Karachi.asr = {
    jamaat: "16:15",
    lead: 4,
    duration: 9,
    useDefault: false,
  };
  before.deferredOn = { Karachi: "2026-12-26" };
  const snapshot = structuredClone(before);
  const file = {
    settings: preset("London"),
    plans: {
      Karachi: {
        asr: {
          azaan: "16:30",
          offset: 15,
          lead: 8,
          duration: 55,
          useDefault: true,
        },
        maghrib: { jamaat: "18:10", lead: 3, duration: 25 },
      },
      London: karachiDraft(),
    },
    durations: { Karachi: 50 },
    excluded: { Karachi: ["asr"] },
  };
  const after = importRegularTimes(before, file);
  assert.deepEqual(before, snapshot);
  snapshot.plans.Karachi.asr = {
    azaan: "16:30",
    offset: 15,
    lead: 4,
    duration: 9,
    useDefault: false,
  };
  snapshot.plans.Karachi.maghrib = {
    jamaat: "18:10",
    lead: 0,
    duration: 12,
    useDefault: true,
  };
  assert.deepEqual(after, snapshot);
  assert.equal(
    importRegularTimes(after, {
      ...data,
      plans: { Karachi: { asr: { offset: 2, lead: 0, duration: 60 } } },
    }).plans.Karachi.asr.azaan,
    undefined,
  );
});

test("new prayers use local duration and keep calculated times dynamic", () => {
  for (const duration of [undefined, 18]) {
    const before = {
      settings: preset("Karachi"),
      plans: {},
      durations: duration ? { Karachi: duration } : {},
    };
    const after = importRegularTimes(before, parseBackup(raw).data);
    assert.deepEqual(after.plans.Karachi, karachiDraft(duration ?? 15));
    assert.equal(after.special, undefined);
    assert.equal(after.excluded, undefined);
  }
});

test("times only refuses missing cities, empty timetables and malformed data", () => {
  for (const plans of [
    {},
    { Karachi: {} },
    { London: data.plans.London },
    { Karachi: { asr: { jamaat: "25:01", duration: 15, lead: 0 } } },
  ]) {
    assert.throws(() => importRegularTimes(data, { ...data, plans }));
  }
});

test("identical times preserve the exact daily schedule snapshot", () => {
  const local = structuredClone(data);
  local.plans.Karachi.fajr = { jamaat: "06:30", duration: 10, lead: 3 };
  const after = importRegularTimes(local, data);
  assert.equal(
    dailySource(local.settings, local.plans.Karachi),
    dailySource(after.settings, after.plans.Karachi),
  );
});
