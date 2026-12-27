import test from "node:test";
import assert from "node:assert/strict";
import { seasonalReminders, timeConflict } from "../src/domain/seasonal.ts";
import { preset } from "../src/domain/prayers.ts";
import { karachiDraft } from "../src/domain/karachi.ts";
const city = preset("Karachi");
const winter = "2026-12-26";
const fixed = (jamaat) => ({ jamaat, duration: 15, lead: 0 });
test("winter timetable is checked against summer sunrise and prayer starts", () => {
  const plans = karachiDraft();
  const copy = structuredClone(plans);
  assert.deepEqual(seasonalReminders(city, winter, plans), []);
  assert.deepEqual(
    seasonalReminders(city, "2027-06-21", plans).map((r) => [
      r.row.id,
      r.reason,
    ]),
    [
      ["fajr", "sunrise"],
      ["asr", "early"],
      ["isha", "early"],
    ],
  );
  assert.deepEqual(plans, copy);
});
test("warn once before the start crosses a fixed time, ignore quiet lead", () => {
  const result = seasonalReminders(city, winter, {
    asr: fixed("16:17"),
    maghrib: { lead: 15, offset: 2, duration: 15 },
  });
  assert.equal(result.length, 1);
  assert.ok(result[0].date > winter && result[0].date <= "2027-01-02");
  assert.equal(result[0].row.id, "asr");
  assert.equal(result[0].reason, "early");
  assert.deepEqual(
    seasonalReminders(city, winter, { asr: fixed("16:45") }),
    [],
  );
});
test("Friday replaces regular Dhuhr, and the first Ramadan evening uses the override", () => {
  const special = {
    jumuah: fixed("11:00"),
    ramadan: {
      enabled: true,
      first: "2026-12-27",
      days: 29,
      overrides: { isha: fixed("18:15") },
    },
  };
  const issues = seasonalReminders(
    city,
    winter,
    { dhuhr: fixed("13:30"), isha: fixed("19:45") },
    special,
  );
  assert.deepEqual(
    issues.map((r) => [r.date, r.scope]),
    [
      [winter, "ramadan"],
      ["2027-01-01", "jumuah"],
    ],
  );
});
test("check mosque offsets, missing plans, and the exact upper boundary", () => {
  assert.deepEqual(seasonalReminders(city, winter, {}), []);
  const bad = seasonalReminders(city, winter, {
    asr: { azaan: "15:30", offset: 15, duration: 15, lead: 0 },
    dhuhr: fixed("17:00"),
  });
  assert.deepEqual(
    bad.map((r) => r.reason),
    ["late", "early"],
  );
  const row = { id: "fajr", ms: 100 };
  assert.equal(timeConflict(row, 100, 200), undefined);
  assert.equal(timeConflict(row, 200, 200), "sunrise");
});
test("Asr suggestion covers the coming week without silently replacing the timetable", () => {
  const original = { asr: { ...fixed("16:17"), lead: 10, duration: 25 } };
  const [reminder] = seasonalReminders(city, winter, original);
  assert.ok(reminder.date > winter);
  assert.equal(reminder.suggestion.clock, "16:35");
  const proposed = {
    asr: { ...original.asr, jamaat: reminder.suggestion.clock },
  };
  assert.deepEqual(seasonalReminders(city, winter, proposed), []);
  assert.equal(original.asr.jamaat, "16:17");
  assert.equal(original.asr.duration, 25);
});
test("summer suggestions fit the sunrise, Asr and Isha limits on every day", () => {
  const summer = "2027-06-21";
  const draft = karachiDraft();
  const issues = seasonalReminders(city, summer, draft);
  for (const { row, suggestion } of issues)
    draft[row.id] = fixed(suggestion.clock);
  assert.deepEqual(seasonalReminders(city, summer, draft), []);
  assert.equal(draft.maghrib.offset, 2);
});
test("Jummah and Ramadan suggestions respect scoped schedules", () => {
  const plans = { dhuhr: fixed("13:30"), isha: fixed("19:45") };
  const special = {
    jumuah: fixed("11:30"),
    ramadan: {
      enabled: true,
      first: "2026-12-27",
      days: 29,
      overrides: { isha: fixed("18:00") },
    },
  };
  const issues = seasonalReminders(city, winter, plans, special);
  assert.deepEqual(
    issues.map((r) => r.scope),
    ["ramadan", "jumuah"],
  );
  special.ramadan.overrides.isha = fixed(issues[0].suggestion.clock);
  special.jumuah = fixed(issues[1].suggestion.clock);
  assert.deepEqual(seasonalReminders(city, winter, plans, special), []);
  assert.equal(plans.dhuhr.jamaat, "13:30");
});
