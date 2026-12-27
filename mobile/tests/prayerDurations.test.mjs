import test from "node:test";
import assert from "node:assert/strict";
import { durationRows } from "../src/domain/prayerDurations.ts";
import { dailyReview } from "../src/domain/automation.ts";
import { withDuration } from "../src/domain/daily.ts";
import { preset } from "../src/domain/prayers.ts";
import { reminderSource } from "../src/domain/reminders.ts";

const now = Date.parse("2026-12-25T01:00:00+05:00");
const settings = preset("Karachi");
const fixed = (jamaat) => ({ jamaat, lead: 5, duration: 15, useDefault: true });
const regular = {
  fajr: fixed("06:30"),
  dhuhr: fixed("13:30"),
  isha: fixed("19:45"),
};
const data = { settings, plans: { Karachi: regular } };

test("duration list respects exclusions, Friday replacement and Ramadan evenings", () => {
  const special = {
    jumuah: fixed("13:01"),
    ramadan: {
      enabled: true,
      first: "2026-12-25",
      days: 30,
      overrides: { isha: fixed("20:00"), dhuhr: fixed("13:45") },
    },
  };
  const rows = durationRows(
    { ...data, excluded: { Karachi: ["fajr"] }, special: { Karachi: special } },
    now,
  );
  assert.deepEqual(
    rows.map((r) => [r.id, r.scope, r.date]),
    [
      ["dhuhr", "regular", "2027-01-24"],
      ["dhuhr", "jumuah", "2026-12-25"],
      ["isha", "regular", "2027-01-23"],
      ["dhuhr", "ramadan", "2026-12-26"],
      ["isha", "ramadan", "2026-12-25"],
    ],
  );
  assert.equal(
    durationRows({ ...data, settings: preset("Lahore") }, now).length,
    0,
  );
});
test("custom end leaves the lead, other windows and reminders untouched", () => {
  const changed = {
    ...regular,
    fajr: { ...regular.fajr, duration: 20, useDefault: false },
  };
  const a = dailyReview(settings, regular, undefined, now).windows;
  const b = dailyReview(settings, changed, undefined, now).windows;
  assert.equal(b[0].start, a[0].start);
  assert.equal(b[0].end, a[0].end + 300000);
  assert.deepEqual(b.slice(1, 3), a.slice(1, 3));
  assert.equal(
    reminderSource(data),
    reminderSource({ ...data, plans: { Karachi: changed } }),
  );
  assert.equal(withDuration(changed, 10).fajr.duration, 20);
  assert.equal(withDuration(changed, 10).isha.duration, 10);
});
