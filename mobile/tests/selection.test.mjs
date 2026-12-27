import test from "node:test";
import assert from "node:assert/strict";
import {
  configuredPrayers,
  hasRecurringPrayer,
  quietSchedule,
  validExclusions,
} from "../src/domain/selection.ts";
import { dailyReview, dailySource } from "../src/domain/automation.ts";
import { upcoming } from "../src/domain/daily.ts";
import { editMode, editReview } from "../src/domain/editSilence.ts";
import { karachiDraft } from "../src/domain/karachi.ts";
import { preset, prayers, localClock } from "../src/domain/prayers.ts";
const settings = preset("Karachi");
const plans = karachiDraft();
const now = Date.parse("2026-12-25T05:00:00+05:00");
const excluded = prayers.filter((id) => id !== "dhuhr");
const fixed = (jamaat) => ({ jamaat, duration: 15, lead: 0 });
const special = {
  jumuah: fixed("13:45"),
  ramadan: {
    first: "2026-12-25",
    enabled: true,
    days: 29,
    overrides: { fajr: fixed("06:15"), dhuhr: fixed("13:00") },
  },
};

test("legacy preferences keep all five prayers and the same native source", () => {
  assert.deepEqual(configuredPrayers(plans), prayers);
  assert.deepEqual(
    dailyReview(settings, plans, special, now, []),
    dailyReview(settings, plans, special, now),
  );
  assert.equal(
    dailySource(settings, plans, special, []),
    JSON.stringify({
      version: 1,
      ...settings,
      latitude: 24.8607,
      longitude: 67.0011,
      zone: "Asia/Karachi",
      plans,
      special,
    }),
  );
  assert.ok(validExclusions([]));
  assert.ok(validExclusions(excluded));
  for (const bad of [null, "asr", ["isha", "isha"], ["jumuah"], ["bad"]])
    assert.equal(validExclusions(bad), false);
});
test("Dhuhr-only silence keeps all Jamaats and removes other starts from Android", () => {
  const original = structuredClone(plans);
  const review = dailyReview(settings, plans, undefined, now, excluded);
  assert.deepEqual(JSON.parse(review.source).plans, { dhuhr: plans.dhuhr });
  assert.ok(review.windows.length >= 7);
  assert.ok(
    review.windows.every(
      (w) =>
        w.ids.join() === "dhuhr" &&
        localClock(w.start, "Karachi") === "13:30" &&
        localClock(w.end, "Karachi") === "13:45",
    ),
  );
  const result = upcoming(settings, plans, now, undefined, excluded);
  assert.equal(result.next.id, "fajr");
  assert.equal(result.session, undefined);
  assert.deepEqual(plans, original);
});
test("Friday and Ramadan use the same prayer switches, with no Dhuhr fallback", () => {
  const original = structuredClone(special);
  const review = dailyReview(settings, plans, special, now, excluded);
  const source = JSON.parse(review.source);
  assert.deepEqual(source.special.ramadan.overrides, {
    dhuhr: special.ramadan.overrides.dhuhr,
  });
  assert.deepEqual(
    review.windows
      .slice(0, 2)
      .map((w) => [w.ids[0], localClock(w.start, "Karachi")]),
    [
      ["jumuah", "13:45"],
      ["dhuhr", "13:00"],
    ],
  );
  const off = dailyReview(settings, plans, special, now, ["dhuhr"]);
  assert.equal(JSON.parse(off.source).special.jumuah, undefined);
  assert.ok(
    off.windows.every(
      (w) => !w.ids.includes("jumuah") && !w.ids.includes("dhuhr"),
    ),
  );
  assert.deepEqual(special, original);
  assert.deepEqual(configuredPrayers({}, special), ["fajr", "dhuhr"]);
});
test("filter before merging overnight windows and keep a separate Friday-only option", () => {
  const merged = { isha: fixed("23:55"), fajr: fixed("00:10") };
  const windows = dailyReview(settings, merged, undefined, now, [
    "isha",
  ]).windows;
  assert.deepEqual(windows[0].ids, ["fajr"]);
  assert.equal(localClock(windows[0].start, "Karachi"), "00:10");
  assert.deepEqual(
    dailyReview(settings, plans, undefined, now, prayers).windows,
    [],
  );
  assert.deepEqual(
    quietSchedule({}, { jumuah: special.jumuah }, excluded).special.jumuah,
    special.jumuah,
  );
});
test("edits preserve exclusions and cannot silently apply pending selection changes", () => {
  const schedule = { settings, plans, excluded };
  const status = {
    dailyEnabled: true,
    dailyCity: "Karachi",
    policy: true,
    exact: true,
    revision: 5,
    asOf: now,
    dailySource: dailySource(settings, plans, undefined, excluded),
  };
  assert.equal(editMode(status, schedule, false), "update");
  assert.equal(
    editMode(status, { ...schedule, excluded: [] }, false),
    "review",
  );
  const altered = { ...plans, fajr: fixed("06:40") };
  assert.equal(
    dailySource(settings, altered, undefined, excluded),
    status.dailySource,
  );
  const review = editReview(
    status,
    { ...schedule, plans: { ...altered, dhuhr: fixed("13:35") } },
    now,
  );
  assert.deepEqual(JSON.parse(review.source).plans, { dhuhr: fixed("13:35") });
  assert.equal(review.editingRevision, 5);
  assert.equal(localClock(review.windows[0].start, "Karachi"), "13:35");
});

test("keep at least one recurring prayer, including Friday-only schedules", () => {
  assert.ok(!hasRecurringPrayer(plans, special, prayers));
  assert.ok(!hasRecurringPrayer({}, special, ["dhuhr"]));
  assert.ok(hasRecurringPrayer({}, special, excluded));
  assert.ok(hasRecurringPrayer(plans, undefined, excluded));
});
