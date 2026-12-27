import assert from "node:assert/strict";
import test from "node:test";
import { dailyReview } from "../src/domain/automation.ts";
import { preset, localClock } from "../src/domain/prayers.ts";
import { sessionView } from "../src/domain/session.ts";

const settings = preset("Karachi");
const now = Date.parse("2026-12-25T00:00:00+05:00");
const fixed = (jamaat) => ({ jamaat, duration: 15, lead: 0 });
const plans = {
  fajr: { azaan: "06:00", offset: 30, duration: 15, lead: 0 },
  dhuhr: fixed("13:30"),
  asr: { azaan: "16:15", offset: 15, duration: 15, lead: 5 },
  maghrib: { offset: 2, duration: 10, lead: 0 },
  isha: fixed("19:30"),
};
test("daily review covers all saved prayers, uses the city clock and retains the regular source", () => {
  const { windows, source, today } = dailyReview(
    settings,
    plans,
    { jumuah: fixed("13:45") },
    now,
  );
  assert.equal(today, "2026-12-25");
  assert.deepEqual(
    windows
      .slice(0, 5)
      .map((w) => [
        w.ids[0],
        localClock(w.start, "Karachi"),
        localClock(w.end, "Karachi"),
      ]),
    [
      ["fajr", "06:30", "06:45"],
      ["jumuah", "13:45", "14:00"],
      ["asr", "16:25", "16:45"],
      ["maghrib", "17:52", "18:02"],
      ["isha", "19:30", "19:45"],
    ],
  );
  assert.deepEqual(windows[6].ids, ["dhuhr"]);
  assert.deepEqual(JSON.parse(source).plans, plans);
});
test("no missing prayer is synthesized and a Friday-only plan remains available", () => {
  assert.deepEqual(dailyReview(settings, {}, undefined, now).windows, []);
  const { windows } = dailyReview(
    settings,
    {},
    { jumuah: fixed("13:45") },
    now + 86400000,
  );
  assert.equal(windows.length, 1);
  assert.deepEqual(windows[0].ids, ["jumuah"]);
});
test("review preserves cross-midnight contributors and excludes the exact end", () => {
  const rows = { isha: fixed("23:55"), fajr: fixed("00:10") };
  const w = dailyReview(settings, rows, undefined, now).windows[0];
  assert.deepEqual(w, {
    ids: ["isha", "fajr"],
    start: now - 300000,
    end: now + 1500000,
  });
  assert.ok(
    dailyReview(settings, rows, undefined, w.end).windows[0].start > w.end,
  );
});
test("an active daily schedule excludes one-time tests even between Jamaats", () => {
  const state = {
    dailyEnabled: true,
    policy: true,
    exact: true,
    state: "inactive",
    asOf: now,
  };
  assert.equal(sessionView(state).canSchedule, false);
  assert.equal(
    sessionView({
      ...state,
      dailyEnabled: false,
      dailySource: "{}",
      cancelled: true,
      state: "unknown",
      revision: 1,
    }).canSchedule,
    true,
  );
});
