import assert from "node:assert/strict";
import test from "node:test";
import { dateAt, dateLabel } from "../src/domain/prayers.ts";

test("dashboard and Jamaat editor tolerate Intl without calendar metadata", (t) => {
  const original = Intl.DateTimeFormat.prototype.resolvedOptions;
  t.mock.method(Intl.DateTimeFormat.prototype, "resolvedOptions", function () {
    const options = original.call(this);
    delete options.calendar;
    return options;
  });
  const day = dateAt(Date.parse("2026-12-23T20:00:00Z"), "Karachi");
  assert.equal(dateLabel(day, "en", true), "Thu, Dec 24");
  assert.equal(dateLabel(day, "en"), "Dec 24");
});
