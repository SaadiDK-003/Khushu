import test from "node:test";
import assert from "node:assert/strict";
import {
  editMode,
  editReview,
  updateConfirmed,
} from "../src/domain/editSilence.ts";
import { dailySource } from "../src/domain/automation.ts";
import { preset, localClock } from "../src/domain/prayers.ts";
const settings = preset("Karachi");
const fixed = (jamaat) => ({ jamaat, lead: 0, duration: 15 });
const plans = { asr: fixed("16:30"), dhuhr: fixed("13:30") };
const saved = { settings, plans };
const status = {
  revision: 7,
  policy: true,
  exact: true,
  dailyEnabled: true,
  dailyCity: "Karachi",
  dailySource: dailySource(settings, plans),
};
const now = Date.parse("2026-12-25T09:00:00+05:00");
test("only an enabled matching idle timetable can update silence inline", () => {
  assert.equal(editMode(status, saved, false), "update");
  assert.equal(editMode(undefined, saved, false), "save");
  assert.equal(
    editMode({ ...status, dailyEnabled: false }, saved, false),
    "save",
  );
  assert.equal(editMode(status, saved, true), "review");
  for (const patch of [
    { dailyCity: "London" },
    { pauseUntil: now + 1000, asOf: now },
    { policy: false },
    { exact: false },
    { state: "disabled" },
    { state: "missing" },
    { dailySource: "other" },
    { error: "failed" },
  ])
    assert.equal(editMode({ ...status, ...patch }, saved, false), "review");
  for (const patch of [{ applied: true }, { state: "active" }])
    assert.equal(editMode({ ...status, ...patch }, saved, false), "active");
});
test("edited schedule preserves other prayers, Friday and the previous snapshot", () => {
  const special = { jumuah: fixed("13:01") };
  const before = {
    ...status,
    dailySource: dailySource(settings, plans, special),
  };
  const updated = {
    ...saved,
    special,
    plans: { ...plans, asr: { ...fixed("16:45"), lead: 5 } },
  };
  const review = editReview(before, updated, now);
  assert.equal(review.editingRevision, 7);
  assert.deepEqual(
    review.windows
      .slice(0, 3)
      .map((w) => [
        w.ids[0],
        localClock(w.start, "Karachi"),
        localClock(w.end, "Karachi"),
      ]),
    [
      ["jumuah", "13:01", "13:16"],
      ["asr", "16:40", "17:00"],
      ["dhuhr", "13:30", "13:45"],
    ],
  );
  assert.equal(plans.asr.jamaat, "16:30");
});
test("a missed or immediate start requires separate review", () => {
  assert.equal(editReview(status, { settings, plans: {} }, now), undefined);
  assert.equal(
    editReview(status, { settings, plans: { asr: fixed("09:00") } }, now),
    undefined,
  );
  assert.equal(
    editReview({ ...status, dailyEnabled: false }, saved, now),
    undefined,
  );
  assert.equal(
    editReview({ ...status, dailyCity: "London" }, saved, now),
    undefined,
  );
});
test("an update needs an exact native revision and a matching schedule", () => {
  const review = editReview(
    status,
    { settings, plans: { ...plans, asr: fixed("16:40") } },
    now,
  );
  const result = { ...status, revision: 8, dailySource: review.source };
  assert.equal(updateConfirmed(result, review), true);
  for (const patch of [
    { revision: 7 },
    { revision: 9 },
    { dailySource: status.dailySource },
    { dailyEnabled: false },
    { error: "failed" },
  ])
    assert.equal(updateConfirmed({ ...result, ...patch }, review), false);
});

test("older Android can edit the next prayer after a release request", () => {
  const legacy = {
    ...status,
    state: "unknown",
    error: "unverified",
    supportsRuleState: false,
    requestedState: "inactive",
  };
  assert.equal(editMode(legacy, saved, false), "update");
  assert.equal(
    editMode({ ...legacy, requestedState: null }, saved, false),
    "review",
  );
});
test("edits preserve merged periods and Ramadan overrides", () => {
  const special = {
    ramadan: {
      enabled: true,
      first: "2026-12-25",
      days: 29,
      overrides: { asr: fixed("13:40") },
    },
  };
  const review = editReview(
    { ...status, dailySource: dailySource(settings, plans, special) },
    { settings, plans: { ...plans, dhuhr: fixed("13:35") }, special },
    now,
  );
  assert.deepEqual(review.windows[0].ids, ["dhuhr", "asr"]);
  assert.equal(localClock(review.windows[0].start, "Karachi"), "13:35");
  assert.equal(localClock(review.windows[0].end, "Karachi"), "13:55");
});
