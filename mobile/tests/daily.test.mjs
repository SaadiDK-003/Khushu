import assert from "node:assert/strict";
import test from "node:test";
import {
  planWindow,
  regularReview,
  upcoming,
  withDuration,
  occurrences,
} from "../src/domain/daily.ts";
import {
  calculate,
  suggestedDelay,
  prayerStatus,
  localClock,
  validPlan,
  preset,
} from "../src/domain/prayers.ts";

const city = preset("Karachi");
const clock = (ms) => localClock(ms, city.city);
const at = (time) => Date.parse("2026-12-24T" + time + ":00+05:00");
const dhuhr = { jamaat: "13:30", lead: 5, duration: 15, useDefault: true };
test("duration changes preserve explicit overrides, legacy plans, clocks and lead times", () => {
  const legacy = { jamaat: "16:30", duration: 15, lead: 0 };
  const custom = {
    ...legacy,
    jamaat: "18:00",
    duration: 10,
    useDefault: false,
  };
  const plans = { dhuhr, asr: legacy, maghrib: custom };
  const next = withDuration(plans, 20);
  assert.deepEqual(next, {
    dhuhr: { ...dhuhr, duration: 20 },
    asr: legacy,
    maghrib: custom,
  });
  assert.equal(plans.dhuhr.duration, 15);
  assert.equal(clock(occurrences(city, "2026-12-24", next)[0].end), "13:50");
  assert.equal(validPlan({ ...dhuhr, useDefault: "true" }), false);
  for (const bad of [1.5, 0, 121, NaN])
    assert.throws(() => withDuration(plans, bad));
});
test("no invented Jamaat and no calculating the next one from prayer order", () => {
  assert.equal(upcoming(city, {}, at("13:00")), undefined);
  const result = upcoming(
    city,
    { isha: { ...dhuhr, jamaat: "19:00" }, dhuhr },
    at("13:26"),
  );
  assert.equal(result.next.id, "dhuhr");
  assert.equal(clock(result.session.start), "13:25");
  assert.equal(clock(result.session.end), "13:45");
  assert.equal(upcoming(city, { dhuhr }, at("13:30")).next.date, "2026-12-25");
});
test("overlap with a previous day extends tomorrow’s quiet preview", () => {
  const plans = {
    isha: { ...dhuhr, jamaat: "23:55" },
    fajr: { ...dhuhr, jamaat: "00:03", duration: 10 },
  };
  const { next, session } = upcoming(city, plans, at("23:59"));
  assert.equal(next.id, "fajr");
  assert.equal(next.date, "2026-12-25");
  assert.deepEqual(session.ids, ["isha", "fajr"]);
  assert.equal(clock(session.start), "23:50");
  assert.equal(clock(session.end), "00:13");
});
test("ambiguous or skipped local times are never silently shifted", () => {
  for (const day of ["2026-03-29", "2026-10-25"])
    assert.throws(() =>
      occurrences(preset("London"), day, {
        fajr: { ...dhuhr, jamaat: "01:30" },
      }),
    );
});

test("current Maghrib and next Isha are independent of a fixed Jamaat", () => {
  const day = calculate(city, "2026-12-24");
  const maghrib = day.find((r) => r.id === "maghrib"),
    isha = day.find((r) => r.id === "isha");
  for (const now of [maghrib.ms, at("17:55"), at("18:00"), isha.ms - 1]) {
    const state = prayerStatus(city, now);
    assert.equal(state.current, "maghrib");
    assert.equal(state.next.id, "isha");
  }
  assert.equal(prayerStatus(city, isha.ms).current, "isha");
  const plans = { maghrib: { jamaat: "18:00", lead: 0, duration: 15 } };
  assert.equal(upcoming(city, plans, at("17:55")).next.anchor, at("18:00"));
  assert.equal(upcoming(city, plans, at("18:14")).display.date, "2026-12-24");
  assert.equal(upcoming(city, plans, at("18:15")).display.date, "2026-12-25");
});
test("Fajr display ends at sunrise and resumes with Dhuhr", () => {
  const [fajr, dhuhr] = calculate(city, "2026-12-24");
  const { sunrise } = prayerStatus(city, fajr.ms);
  assert.equal(prayerStatus(city, fajr.ms - 1).current, "isha");
  assert.equal(prayerStatus(city, fajr.ms).current, "fajr");
  assert.equal(prayerStatus(city, sunrise - 1).current, "fajr");
  assert.equal(prayerStatus(city, sunrise).current, undefined);
  assert.equal(prayerStatus(city, sunrise).next.id, "dhuhr");
  assert.equal(prayerStatus(city, dhuhr.ms).current, "dhuhr");
});
test("offset plans follow city calculations without moving fixed clocks", () => {
  const base = { lead: 5, duration: 15 };
  const summer = "2026-06-24",
    winter = "2026-12-24";
  const clocks = [];
  for (const date of [summer, winter]) {
    const maghrib = calculate(city, date).find((r) => r.id === "maghrib");
    const window = planWindow(city, date, maghrib, { ...base, offset: 10 });
    assert.equal(window.anchor, maghrib.ms + 600000);
    assert.equal(window.start, maghrib.ms + 300000);
    assert.equal(window.end, maghrib.ms + 1500000);
    assert.equal(
      occurrences(city, date, { maghrib: { ...base, offset: 0 } })[0].anchor,
      maghrib.ms,
    );
    assert.equal(
      clock(
        planWindow(city, date, maghrib, { ...base, jamaat: "18:00" }).anchor,
      ),
      "18:00",
    );
    clocks.push(clock(window.anchor));
  }
  assert.notEqual(...clocks);
  for (const edit of [
    { offset: 1, jamaat: "18:00" },
    { offset: -1 },
    { offset: 121 },
    { offset: 0.5 },
    {},
  ])
    assert.equal(validPlan({ ...base, ...edit }), false);
});
test("dynamic Asr respects school and rolls midnight into the following date", () => {
  const plans = { asr: { lead: 0, duration: 15, offset: 5 } };
  const date = "2026-12-24";
  assert.ok(
    occurrences(city, date, plans)[0].anchor >
      occurrences({ ...city, hanafi: false }, date, plans)[0].anchor,
  );
  const late = planWindow(
    city,
    date,
    { id: "isha", ms: at("23:58") },
    plans.asr,
  );
  assert.equal(clock(late.anchor), "00:03");
  assert.equal(late.start, at("23:58") + 300000);
});

test("regular-day Azaan delays apply to all five prayers, including a one-minute Maghrib option", () => {
  const date = "2026-12-24";
  const day = calculate(city, date);
  const expected = [30, 15, 15, 2, 15];
  day.forEach((row, i) => {
    const plan = { offset: suggestedDelay[row.id], lead: 0, duration: 15 };
    const automatic = planWindow(city, date, row, plan);
    assert.equal(automatic.anchor, row.ms + expected[i] * 60000);
    assert.equal(
      planWindow(city, date, row, { ...plan, azaan: row.clock }).anchor,
      automatic.anchor,
    );
  });
  const one = { azaan: "18:00", offset: 1, lead: 0, duration: 15 };
  assert.equal(
    occurrences(city, date, { maghrib: one })[0].anchor,
    at("18:01"),
  );
  assert.equal(
    occurrences(city, date, { maghrib: { ...one, offset: 2 } })[0].anchor,
    at("18:02"),
  );
});
test("fixed Azaan is independent of calculation, Jamaat and quiet lead", () => {
  const plan = { azaan: "13:15", offset: 15, lead: 5, duration: 15 };
  const row = { id: "dhuhr", ms: at("12:30") };
  for (const ms of [row.ms, at("12:34")]) {
    const resolved = planWindow(city, "2026-12-24", { ...row, ms }, plan);
    assert.deepEqual(
      [resolved.start, resolved.anchor, resolved.end],
      [at("13:25"), at("13:30"), at("13:45")],
    );
  }
  for (const patch of [
    { azaan: "" },
    { azaan: "24:00" },
    { offset: 0 },
    { offset: undefined },
    { jamaat: "13:30" },
  ])
    assert.equal(validPlan({ ...plan, ...patch }), false);
  const night = planWindow(
    city,
    "2026-12-24",
    { id: "isha", ms: at("19:00") },
    { ...plan, azaan: "23:55" },
  );
  assert.equal(clock(night.anchor), "00:10");
  assert.throws(() =>
    occurrences(preset("London"), "2026-03-29", {
      fajr: { ...plan, azaan: "01:30" },
    }),
  );
});

test("regular Friday review keeps Dhuhr, separates mosque and calculated times and leaves unset prayers empty", () => {
  const plans = {
    dhuhr,
    asr: { azaan: "16:15", offset: 15, lead: 0, duration: 15 },
    maghrib: { offset: 2, lead: 0, duration: 15 },
    isha: { offset: 0, lead: 0, duration: 15 },
  };
  const [fajr, noon, asr, maghrib, isha] = regularReview(
    city,
    "2026-12-25",
    plans,
  );
  assert.equal(fajr.timing, undefined);
  assert.equal(clock(noon.timing.anchor), "13:30");
  assert.equal(noon.timing.mosqueTime, undefined);
  assert.equal(clock(asr.timing.mosqueTime), "16:15");
  assert.equal(clock(asr.timing.anchor), "16:30");
  assert.equal(maghrib.timing.anchor, maghrib.row.ms + 120000);
  assert.equal(maghrib.timing.mosqueTime, undefined);
  assert.equal(isha.timing.anchor, isha.row.ms);
});

test("a skipped London clock keeps its editor and does not hide other Jamaats", () => {
  const fajr = { ...dhuhr, jamaat: "01:30" };
  const rows = regularReview(preset("London"), "2026-03-29", { fajr, dhuhr });
  assert.equal(rows[0].timing, null);
  assert.equal(rows[0].plan, fajr);
  assert.ok(rows[1].timing);
});
