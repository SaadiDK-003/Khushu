import assert from "node:assert/strict";
import test from "node:test";
import { periodStatus } from "../src/domain/history.ts";

const row = { started: 100, end: 200, startConfirmed: false };

test("history never infers an end from the clock", () => {
  assert.equal(periodStatus(row, 150), "Start requested");
  assert.equal(
    periodStatus({ ...row, startConfirmed: true }, 150),
    "Start confirmed",
  );
  assert.equal(periodStatus(row, 200), "End not recorded");
});

test("history distinguishes rule observations from Android requests", () => {
  const done = { ...row, ended: 201, endConfirmed: false };
  assert.equal(periodStatus(done, 250), "Requests sent");
  assert.equal(
    periodStatus({ ...done, endConfirmed: true }, 250),
    "End confirmed",
  );
  assert.equal(
    periodStatus({ ...done, startConfirmed: true }, 250),
    "End requested",
  );
  assert.equal(
    periodStatus({ ...done, startConfirmed: true, endConfirmed: true }, 250),
    "Confirmed",
  );
});
