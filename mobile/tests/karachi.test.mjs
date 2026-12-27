import test from "node:test";
import assert from "node:assert/strict";
import {
  karachiDraft,
  canSuggest,
  reviewKarachi,
} from "../src/domain/karachi.ts";
import { preset, localClock } from "../src/domain/prayers.ts";
const settings = preset("Karachi");
const date = "2026-12-26";
test("only empty Karachi setup offers suggestions", () => {
  assert.ok(canSuggest("Karachi", {}));
  assert.ok(!canSuggest("London", {}));
  assert.ok(!canSuggest("Karachi", { asr: karachiDraft().asr }));
  assert.ok(!canSuggest("Karachi", {}, { jumuah: karachiDraft().dhuhr }));
  assert.ok(!canSuggest("Karachi", {}, { ramadan: { enabled: true } }));
});
test("Karachi draft uses the city duration and a moving Maghrib", () => {
  const draft = karachiDraft(12);
  const rows = reviewKarachi(settings, date, draft);
  assert.deepEqual(
    rows.map((i) => localClock(i.timing.anchor, "Karachi")),
    ["06:30", "13:30", "16:45", "17:52", "19:45"],
  );
  for (const { plan, issue, timing } of rows) {
    assert.equal(issue, undefined);
    assert.equal(plan.useDefault, true);
    assert.equal(timing.end - timing.start, 720000);
  }
  for (const day of [date, "2027-03-12"]) {
    const item = reviewKarachi(settings, day, draft)[3];
    assert.equal(item.timing.anchor - item.row.ms, 120000);
  }
});
test("drafts are independent and flag seasonal mismatches", () => {
  const draft = karachiDraft();
  draft.asr.jamaat = "16:55";
  assert.equal(karachiDraft().asr.jamaat, "16:45");
  const summer = reviewKarachi(settings, "2027-06-21", draft);
  assert.ok(summer[0].issue);
  assert.ok(summer[4].issue);
  assert.throws(() => reviewKarachi(preset("London"), date, draft));
  delete draft.asr;
  assert.throws(() => reviewKarachi(settings, date, draft));
});
