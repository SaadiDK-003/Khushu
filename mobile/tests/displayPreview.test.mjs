import assert from "node:assert/strict";
import test from "node:test";
import { dailyReview } from "../src/domain/automation.ts";
import { prepareUpcoming } from "../src/domain/daily.ts";
import { karachiDraft } from "../src/domain/karachi.ts";
import { dateAt, preset } from "../src/domain/prayers.ts";
import { previewForDay } from "../src/domain/silencePreview.ts";

const settings = preset("Karachi");
const plans = karachiDraft();
const friday = "2026-12-25";
const at = (clock) => Date.parse(friday + "T" + clock + ":00+05:00");

test("one city day tracks exact Jamaat and end boundaries in either clock direction", () => {
  const lookup = prepareUpcoming(settings, plans, friday);
  assert.equal(lookup(at("06:29")).display.id, "fajr");
  assert.equal(lookup(at("06:30")).display.id, "dhuhr");
  assert.equal(lookup(at("19:59")).display.id, "isha");
  assert.equal(lookup(at("20:00")).display.date, "2026-12-26");
  assert.equal(lookup(at("19:45")).display.id, "isha");
  const edited = { ...plans, isha: { ...plans.isha, jamaat: "20:15" } };
  assert.equal(
    prepareUpcoming(settings, edited, friday)(at("20:00")).display.anchor,
    at("20:15"),
  );
  assert.equal(
    prepareUpcoming(settings, plans, friday, undefined, ["isha"])(at("19:59"))
      .display.id,
    "fajr",
  );
});

test("Friday-only preview finds next week without changing the earlier lookup", () => {
  const lookup = prepareUpcoming(settings, {}, friday, { jumuah: plans.dhuhr });
  assert.equal(lookup(at("13:29")).display.date, friday);
  assert.equal(lookup(at("13:45")).display.date, "2027-01-01");
  assert.equal(lookup(at("13:29")).display.date, friday);
});

test("reused Silence preview agrees with a fresh review across midnight, edits and DST", () => {
  const overnight = {
    ...plans,
    isha: { jamaat: "23:58", lead: 0, duration: 12 },
    fajr: { jamaat: "00:04", lead: 1, duration: 10 },
  };
  for (const [city, date] of [
    ["Karachi", friday],
    ["London", "2026-03-29"],
    ["London", "2026-10-25"],
  ]) {
    const local = preset(city);
    for (const excluded of [[], ["fajr", "isha"]]) {
      const periods = previewForDay(
        {
          settings: local,
          plans: { [city]: overnight },
          excluded: { [city]: excluded },
        },
        date,
      );
      for (const ms of [
        periods[0].end - 1,
        periods[0].end,
        periods[0].start + 1,
        periods[0].end - 60000,
      ]) {
        if (dateAt(ms, city) !== date) continue;
        assert.deepEqual(
          periods.find((w) => w.end > ms),
          dailyReview(local, overnight, undefined, ms, excluded).windows[0],
        );
      }
    }
  }
  assert.deepEqual(previewForDay({ settings, plans: {} }, friday), []);
});
