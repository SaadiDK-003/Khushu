import assert from "node:assert/strict";
import test from "node:test";
import {
  calculate,
  dateAt,
  nextPrayer,
  preset,
  prayers,
  validPlan,
} from "../src/domain/prayers.ts";
import { calendarCache, monthUrl, parseMonth } from "../src/domain/calendar.ts";

const pk = preset("Karachi");
const date = "2026-12-24";
test("selected city determines the date independently of the handset", () => {
  const ms = Date.parse(date + "T20:00:00Z");
  assert.equal(dateAt(ms, "Karachi"), "2026-12-25");
  assert.equal(dateAt(ms, "London"), date);
});
test("five ordered beginnings, later Hanafi Asr and tomorrow after Isha", () => {
  const day = calculate(pk, date);
  assert.deepEqual(
    day.map((x) => x.id),
    prayers,
  );
  assert.ok(
    day.every(
      (x, i) => dateAt(x.ms, pk.city) === date && (!i || x.ms > day[i - 1].ms),
    ),
  );
  assert.ok(day[2].ms > calculate({ ...pk, hanafi: false }, date)[2].ms);
  assert.deepEqual(
    nextPrayer(pk, date, day[4].ms),
    calculate(pk, "2026-12-25")[0],
  );
});
test("only valid local clocks and integer lead and duration are saved", () => {
  const plan = { jamaat: "13:30", lead: 5, duration: 15 };
  assert.ok(validPlan(plan));
  for (const edit of [
    { jamaat: "24:00" },
    { lead: -1 },
    { duration: 0 },
    { duration: 1.5 },
    { duration: 121 },
  ]) {
    assert.equal(validPlan({ ...plan, ...edit }), false);
  }
});
const feb = "2028-02-10";
function fixture() {
  return {
    code: 200,
    data: Array.from({ length: 29 }, (_, i) => ({
      date: {
        gregorian: { date: String(i + 1).padStart(2, "0") + "-02-2028" },
      },
      meta: {
        timezone: "Asia/Karachi",
        school: "HANAFI",
        latitude: 24.8607,
        longitude: 67.0011,
        method: { id: 1 },
      },
      timings: {
        Fajr: "05:10 (PKT)",
        Dhuhr: "12:20",
        Asr: "16:15",
        Maghrib: "18:02",
        Isha: "19:33",
      },
    })),
  };
}
test("compare the complete leap month and isolate the cache by settings", () => {
  assert.equal(parseMonth(fixture(), pk, feb)["2028-02-29"].fajr, "05:10");
  for (const choice of [
    preset("Lahore"),
    { ...pk, hanafi: false },
    { ...pk, method: "MuslimWorldLeague" },
  ]) {
    assert.notEqual(monthUrl(pk, feb), monthUrl(choice, feb));
    assert.throws(() => parseMonth(fixture(), choice, feb));
  }
});
test("calendar cache preserves validated times and drops unrelated response fields", () => {
  const response = fixture();
  response.data[0].meta.extra = "discard-me";
  response.data[0].timings.Sunrise = "discard-me";
  response.data[0].date.extra = "discard-me";
  const month = parseMonth(response, pk, feb);
  const stored = JSON.stringify(calendarCache(month, pk));
  assert.ok(!stored.includes("discard-me"));
  assert.deepEqual(parseMonth(JSON.parse(stored), pk, feb), month);
  assert.throws(() => parseMonth(JSON.parse(stored), preset("Lahore"), feb));
});
test("one malformed date, time or zone invalidates the entire comparison", () => {
  for (const corrupt of [
    (days) => days.pop(),
    (days) => (days[4] = days[3]),
    (days) => (days[2].meta.timezone = "Europe/London"),
    (days) => (days[28].timings.Asr = "25:10"),
    (days) => delete days[12].timings.Fajr,
  ]) {
    const response = fixture();
    corrupt(response.data);
    assert.throws(() => parseMonth(response, pk, feb));
  }
});
