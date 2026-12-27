import test from "node:test";
import assert from "node:assert/strict";
import { batteryWarning, readRestriction } from "../src/domain/battery.ts";

test("only enabled schedules with a confirmed restriction show battery advice", () => {
  for (const enabled of [true, false]) {
    for (const restricted of [false, null])
      assert.equal(batteryWarning(enabled, restricted), false);
  }
  assert.equal(batteryWarning(false, true), false);
  assert.equal(batteryWarning(true, true), true);
});

test("unsupported or failed checks leave the restriction unknown", async () => {
  for (const bridge of [
    null,
    {},
    {
      isBackgroundRestricted: async () => {
        throw Error("unavailable");
      },
    },
    { isBackgroundRestricted: async () => "false" },
  ]) {
    assert.equal(await readRestriction(bridge), null);
  }
});

test("a fresh restriction check reflects a settings change without touching the schedule", async () => {
  let restricted = true;
  const bridge = {
    isBackgroundRestricted: async () => restricted,
    getStatus: () => assert.fail("unexpected reconciliation"),
  };
  assert.equal(await readRestriction(bridge), true);
  restricted = false;
  assert.equal(await readRestriction(bridge), false);
});
