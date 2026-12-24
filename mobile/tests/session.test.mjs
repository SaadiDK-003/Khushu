import assert from "node:assert/strict";
import test from "node:test";
import { sessionView } from "../src/domain/session.ts";

const snapshot = {
  revision: 1,
  start: 100,
  end: 200,
  asOf: 50,
  cancelled: false,
  policy: true,
  exact: true,
  state: "inactive",
  error: null,
};
test("Expo Go and missing access cannot schedule or claim activation", () => {
  assert.equal(sessionView().canSchedule, false);
  for (const key of ["policy", "exact"]) {
    const view = sessionView({ ...snapshot, [key]: false });
    assert.equal(view.canSchedule, false);
    assert.equal(view.heading, "unknown");
    assert.equal(view.canStop, true);
  }
});
test("a future appointment can be cancelled but never implies activation", () => {
  const view = sessionView(snapshot);
  assert.equal(view.heading, "scheduled");
  assert.equal(view.stopLabel, "cancelSession");
  assert.equal(sessionView({ ...snapshot, asOf: 100 }).heading, "unknown");
});
test("active or unverified rules keep End now available past the deadline", () => {
  for (const state of ["active", "unknown"]) {
    const view = sessionView({ ...snapshot, state, asOf: 201 });
    assert.equal(view.canStop, true);
    assert.equal(view.heading, state);
    assert.equal(view.stopLabel, "stop");
    assert.equal(view.canSchedule, false);
  }
});
test("only an idle or released, enabled rule allows another session", () => {
  assert.equal(sessionView({ ...snapshot, cancelled: true }).canSchedule, true);
  for (const state of ["disabled", "missing"])
    assert.equal(
      sessionView({ ...snapshot, asOf: 300, state }).canSchedule,
      false,
    );
  assert.equal(sessionView({ ...snapshot, asOf: 200 }).canSchedule, true);
});
