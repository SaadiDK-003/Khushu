import test from "node:test";
import assert from "node:assert/strict";
import { reminderSource, reminderChoices } from "../src/domain/reminders.ts";
import { preset } from "../src/domain/prayers.ts";
import { dailySource } from "../src/domain/automation.ts";

const settings = preset("Karachi");
const plan = { jamaat: "06:30", lead: 5, duration: 15, useDefault: true };
test("reminders start off and need a saved repeating Jamaat in the selected city", () => {
  assert.deepEqual(reminderChoices, [0, 5, 10, 15]);
  assert.equal(
    reminderSource({ settings, plans: { Lahore: { fajr: plan } } }),
    "",
  );
  assert.ok(
    reminderSource({
      settings,
      plans: {},
      special: { Karachi: { jumuah: plan } },
    }),
  );
});
test("reminders keep excluded prayers and ignore silence leads without changing daily silence", () => {
  const plans = { fajr: plan, maghrib: { offset: 2, lead: 3, duration: 10 } };
  const special = {
    jumuah: { ...plan, jamaat: "13:00" },
    ramadan: {
      enabled: true,
      first: "2027-02-08",
      days: 30,
      overrides: { isha: { ...plan, jamaat: "20:00" } },
    },
  };
  const data = {
    settings,
    plans: { Karachi: plans },
    special: { Karachi: special },
    excluded: { Karachi: ["fajr"] },
  };
  const before = dailySource(settings, plans, special, ["fajr"]);
  const source = JSON.parse(reminderSource(data));
  assert.equal(source.plans.fajr.lead, 0);
  assert.equal(source.plans.maghrib.offset, 2);
  assert.equal(source.special.jumuah.lead, 0);
  assert.equal(source.special.ramadan.overrides.isha.lead, 0);
  assert.equal(source.special.ramadan.overrides.isha.jamaat, "20:00");
  assert.equal(plan.lead, 5);
  assert.equal(dailySource(settings, plans, special, ["fajr"]), before);
  const changed = { ...plans, fajr: { ...plan, jamaat: "06:45" } };
  assert.notEqual(
    reminderSource(data),
    reminderSource({ ...data, plans: { Karachi: changed } }),
  );
});
