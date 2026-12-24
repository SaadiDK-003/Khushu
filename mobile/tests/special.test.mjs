import assert from "node:assert/strict";
import test from "node:test";
import {
  nextFriday,
  scopeOn,
  selectedPlan,
  validSpecial,
  fastingDay,
  approachingRamadan,
} from "../src/domain/special.ts";
import { occurrences, upcoming } from "../src/domain/daily.ts";
import { move, preset, localClock } from "../src/domain/prayers.ts";

const first = "2026-12-24",
  friday = move(first, 1),
  city = preset("Karachi");
const plan = { jamaat: "13:30", lead: 0, duration: 15 };
const plans = { dhuhr: plan, isha: { ...plan, jamaat: "20:00" } };
const jumuah = { ...plan, jamaat: "13:45", lead: 20, duration: 30 };
const ramadan = {
  first,
  days: 29,
  enabled: true,
  overrides: {
    dhuhr: { ...plan, jamaat: "13:15" },
    isha: { ...plans.isha, duration: 90 },
  },
};
const at = (date, clock) => Date.parse(date + "T" + clock + ":00+05:00");
test("Friday replaces only Dhuhr with explicit Jummah and Khutbah lead", () => {
  assert.equal(nextFriday(first), friday);
  assert.equal(nextFriday(friday), friday);
  const [w] = occurrences(city, friday, plans, { jumuah });
  assert.deepEqual(w.ids, ["jumuah"]);
  assert.equal(localClock(w.start, city.city), "13:25");
  assert.equal(localClock(w.end, city.city), "14:15");
  assert.equal(selectedPlan(friday, "dhuhr", plans, {}), plan);
  assert.equal(selectedPlan(move(friday, 1), "dhuhr", plans, { jumuah }), plan);
  assert.equal(
    selectedPlan(friday, "dhuhr", plans, { jumuah: { ...plan, duration: 0 } }),
    plan,
  );
});
test("Friday-only plan finds the following Friday in the selected city", () => {
  const summary = upcoming(city, {}, at(friday, "16:00"), { jumuah });
  assert.equal(summary.next.date, move(friday, 7));
  assert.equal(summary.display.scope, "jumuah");
  assert.deepEqual(summary.session.ids, ["jumuah"]);
});
test("Ramadan inherits regular times, Friday takes precedence, disabling restores original plans", () => {
  const special = { jumuah, ramadan };
  const before = JSON.stringify(plans);
  assert.equal(
    selectedPlan(first, "dhuhr", plans, special),
    ramadan.overrides.dhuhr,
  );
  assert.equal(selectedPlan(friday, "dhuhr", plans, special), jumuah);
  assert.equal(selectedPlan(first, "fajr", plans, special), undefined);
  assert.equal(
    selectedPlan(first, "dhuhr", plans, {
      ramadan: { ...ramadan, enabled: false },
    }),
    plan,
  );
  assert.equal(JSON.stringify(plans), before);
});
for (const days of [29, 30])
  test(
    days +
      " fasts include the preceding Taraweeh evening and exclude the night after the last fast",
    () => {
      const r = { ...ramadan, days },
        s = { ramadan: r };
      const previous = move(first, -1),
        last = move(first, days - 1);
      assert.equal(fastingDay(previous, r), false);
      assert.equal(fastingDay(last, r), true);
      assert.equal(fastingDay(move(last, 1), r), false);
      assert.equal(scopeOn(previous, "isha", s), "ramadan");
      assert.equal(scopeOn(previous, "maghrib", s), "regular");
      assert.equal(scopeOn(last, "maghrib", s), "ramadan");
      assert.equal(scopeOn(last, "isha", s), "regular");
      assert.equal(
        occurrences(city, previous, plans, s)[1].end,
        at(previous, "21:30"),
      );
      assert.equal(occurrences(city, last, plans, s)[1].end, at(last, "20:15"));
    },
  );
test("invalid dates, durations and unknown prayer overrides cannot be saved", () => {
  assert.ok(validSpecial({ jumuah, ramadan }));
  for (const patch of [
    { days: 31 },
    { first: "2026-02-30" },
    { overrides: { fake: plan } },
    { overrides: { isha: { ...plan, duration: 0 } } },
  ]) {
    assert.equal(validSpecial({ ramadan: { ...ramadan, ...patch } }), false);
  }
  assert.equal(approachingRamadan(first), false);
});
