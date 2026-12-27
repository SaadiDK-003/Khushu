import assert from "node:assert/strict";
import test from "node:test";
import { acceptStatus, sessionView } from "../src/domain/session.ts";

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

const legacy = {
  ...snapshot,
  state: "unknown",
  supportsRuleState: false,
  requestedState: "active",
  error: "unverified",
  asOf: 110,
};

test("Android 11 shows the sent request without claiming activation", () => {
  const view = sessionView(legacy);
  assert.equal(view.request, "active");
  assert.equal(view.canStop, true);
  assert.equal(view.stopLabel, "stop");
  assert.equal(view.canSchedule, false);
  const future = sessionView({
    ...legacy,
    asOf: 50,
    error: null,
    requestedState: null,
    lastIssue: "unverified",
  });
  assert.equal(future.request, null);
  assert.equal(future.heading, "scheduled");
  assert.equal(future.stopLabel, "cancelSession");
});

test("automatic release and cancellation keep a retry available on older Android", () => {
  for (const patch of [
    { asOf: 200 },
    { cancelled: true },
    { cancelled: true, asOf: 50 },
  ]) {
    const view = sessionView({
      ...legacy,
      ...patch,
      requestedState: "inactive",
    });
    assert.equal(view.request, "inactive");
    assert.equal(view.releaseRequested, true);
    assert.equal(view.canSchedule, true);
    assert.notEqual(view.heading, "inactive");
  }
});

test("time, past warnings, failures and modern unknown states never prove a request", () => {
  for (const patch of [
    { requestedState: null },
    { supportsRuleState: true },
    { supportsRuleState: undefined },
    { policy: false },
    { exact: false },
    { error: "failed" },
    { error: "access" },
    { state: "missing" },
    { state: "disabled" },
    { error: null, lastIssue: "unverified" },
  ]) {
    const view = sessionView({
      ...legacy,
      asOf: 201,
      requestedState: "inactive",
      ...patch,
    });
    assert.equal(view.request, null);
    assert.equal(view.releaseRequested, false);
  }
  const missed = sessionView({ ...legacy, asOf: 201, requestedState: null });
  assert.equal(missed.canStop, true);
  assert.equal(missed.canSchedule, false);
});

test("a late status read cannot undo a disable, even at the same millisecond", () => {
  const on = {
    ...legacy,
    dailySource: "saved",
    dailyEnabled: true,
    applied: false,
  };
  const off = {
    ...on,
    dailyEnabled: false,
    cancelled: true,
    requestedState: "inactive",
  };
  assert.equal(acceptStatus(on, off), off);
  assert.equal(acceptStatus(off, on), off);
  assert.equal(sessionView(off).canSchedule, true);
  const republished = { ...on, revision: on.revision + 1 };
  assert.equal(acceptStatus(off, republished), republished);
  assert.equal(acceptStatus(republished, off), republished);
});
