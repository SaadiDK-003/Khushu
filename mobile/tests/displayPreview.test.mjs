import assert from "node:assert/strict";
import test from "node:test";
import { dailyReview } from "../src/domain/automation.ts";
import { prepareUpcoming } from "../src/domain/daily.ts";
import {
  seasonalForDisplay,
  silenceForDisplay,
  upcomingForDisplay,
} from "../src/domain/displayCache.ts";
import { karachiDraft } from "../src/domain/karachi.ts";
import { dateAt, preset } from "../src/domain/prayers.ts";
import { previewForDay } from "../src/domain/silencePreview.ts";

const settings = preset("Karachi");
const plans = karachiDraft();
const friday = "2026-12-25";
const at = (clock) => Date.parse(friday + "T" + clock + ":00+05:00");

test("reopening tabs reuses only the unchanged display inputs", () => {
  const data = { settings, plans: { Karachi: plans } };
  const lookup = upcomingForDisplay(settings, plans, friday);
  const periods = silenceForDisplay(data, friday);
  const issues = seasonalForDisplay(settings, friday, plans);
  assert.equal(upcomingForDisplay(settings, plans, friday), lookup);
  assert.equal(silenceForDisplay(data, friday), periods);
  assert.equal(seasonalForDisplay(settings, friday, plans), issues);
  assert.equal(lookup(at("06:29")).display.id, "fajr");
  assert.equal(lookup(at("06:30")).display.id, "dhuhr");
  assert.equal(lookup(at("06:29")).display.id, "fajr");

  const edited = { ...plans, fajr: { ...plans.fajr, jamaat: "04:00" } };
  const after = { ...data, plans: { Karachi: edited } };
  assert.equal(silenceForDisplay(after, friday)[0].start, at("04:00"));
  assert.ok(
    seasonalForDisplay(settings, friday, edited).some(
      (x) => x.row.id === "fajr",
    ),
  );
  assert.equal(
    upcomingForDisplay(settings, edited, friday)(at("06:29")).display.id,
    "dhuhr",
  );
  assert.notEqual(silenceForDisplay(data, friday), periods);
  assert.notEqual(
    silenceForDisplay(data, "2026-12-26")[0].start,
    periods[0].start,
  );
});

test("Friday replacements and exclusions invalidate display results independently of live reviews", () => {
  const special = { jumuah: { ...plans.dhuhr, jamaat: "13:00" } };
  const data = {
    settings,
    plans: { Karachi: plans },
    special: { Karachi: special },
  };
  const noon = at("12:00");
  const next = upcomingForDisplay(settings, plans, friday, special);
  assert.equal(next(noon).display.anchor, at("13:00"));
  const periods = silenceForDisplay(data, friday);
  assert.deepEqual(periods[1].ids, ["jumuah"]);
  const excluded = ["dhuhr"];
  assert.equal(
    upcomingForDisplay(settings, plans, friday, special, excluded)(noon)
      .session,
    undefined,
  );
  const subset = silenceForDisplay(
    { ...data, excluded: { Karachi: excluded } },
    friday,
  );
  assert.deepEqual(subset[1].ids, ["asr"]);
  const live = dailyReview(settings, plans, special, noon);
  assert.deepEqual(live.windows[0], periods[1]);
  assert.notEqual(live.windows[0], periods[1]);
});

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
