import test from "node:test";
import assert from "node:assert/strict";
import { resolve, merge, current, preview } from "../src/domain/windows.ts";
const day = {
  date: "2026-12-25",
  zone: "Asia/Karachi",
  beginning: "12:30",
  azaan: "13:15",
};
const base = {
  id: "dhuhr",
  source: "jamaat",
  jamaat: "13:30",
  lead: 0,
  duration: 15,
};
const at = (time, date = day.date) =>
  Date.parse(date + "T" + time + ":00+05:00");
const make = (options = {}, fields = {}) =>
  resolve({ ...day, ...fields }, { ...base, ...options });
const range = (w, start, end) =>
  assert.deepEqual([w.start, w.end], [at(start), at(end)]);
test("fixed Jamaat survives refresh and lead leaves end unchanged", () => {
  range(make(), "13:30", "13:45");
  assert.deepEqual(make(), make({}, { beginning: "12:31" }));
  range(make({ lead: 5 }), "13:25", "13:45");
  range(make({ id: "asr", jamaat: "16:30" }), "16:30", "16:45");
});
test("exclusive explicit end and stale callback", () => {
  const w = make({
    id: "maghrib",
    jamaat: "18:00",
    duration: undefined,
    until: "18:10",
  });
  for (const t of ["18:00", "18:09"]) assert.ok(current([w], () => at(t)));
  for (const t of ["18:10", "18:11"])
    assert.equal(
      current([w], () => at(t)),
      undefined,
    );
});
test("offset follows known source across days", () => {
  for (const [date, beginning, time] of [
    ["2026-12-25", "18:01", "18:06"],
    ["2026-12-26", "18:02", "18:07"],
  ])
    assert.equal(
      make(
        { id: "maghrib", source: "beginning", offset: 5 },
        { date, beginning },
      ).start,
      at(time, date),
    );
  range(make({ source: "azaan", offset: -5 }), "13:10", "13:25");
});
test("merge, touch, durable suppression and independent next session", () => {
  const a = make({ lead: 5 }),
    b = make({ jamaat: "13:40", id: "asr" });
  const [w] = merge([b, a]);
  range(w, "13:25", "13:55");
  assert.deepEqual(w.ids, ["dhuhr", "asr"]);
  assert.equal(merge([w, make({ jamaat: "13:55" })]).length, 1);
  const saved = JSON.parse(JSON.stringify({ until: w.end }));
  assert.equal(
    current([a, b], () => at("13:50"), saved.until),
    undefined,
  );
  assert.ok(
    current([a, b, make({ jamaat: "14:00" })], () => at("14:00"), saved.until),
  );
});
test("midnight boundaries", () => {
  const w = make({ jamaat: "00:03", lead: 5, duration: 10 });
  assert.equal(w.start, at("23:58", "2026-12-24"));
  assert.equal(w.end, at("00:13"));
  assert.equal(
    make({
      jamaat: "23:50",
      duration: undefined,
      until: "00:05",
      nextDay: true,
    }).end,
    at("00:05", "2026-12-26"),
  );
});
test("Friday replacement and overrides", () => {
  const friday = { ...base, id: "jumuah", jamaat: "13:00" };
  range(resolve(day, base, undefined, friday), "13:00", "13:15");
  assert.equal(
    resolve({ ...day, date: "2026-12-26" }, base, undefined, friday).ids[0],
    "dhuhr",
  );
  assert.equal(resolve(day, base, "skip", friday), null);
  range(resolve(day, base, base, friday), "13:30", "13:45");
});
test("reject invalid inputs, DST gaps and folds", () => {
  for (const r of [
    { duration: 0 },
    { duration: -1 },
    { until: "14:00" },
    { duration: undefined },
    { duration: undefined, until: "12:00" },
    { jamaat: "24:00" },
    { jamaat: undefined },
    { lead: 0.5 },
  ])
    assert.throws(() => make(r));
  for (const [date, jamaat] of [
    ["2026-03-08", "02:30"],
    ["2026-11-01", "01:30"],
  ])
    assert.throws(() => make({ jamaat }, { date, zone: "America/New_York" }));
});
test("two minute preview", () =>
  assert.deepEqual(
    preview(10, () => 0),
    { start: 120000, end: 720000 },
  ));

test("short and long developer tests retain the two-minute countdown", () => {
  for (const duration of [2, 3, 10, 15]) {
    const { start, end } = preview(duration, () => 5000);
    assert.equal(start, 125000);
    assert.equal(end - start, duration * 60000);
  }
  for (const duration of [0, 4, 9, 16])
    assert.throws(() => preview(duration, () => 0));
});

test("quick developer trial starts in one minute and ends one minute later", () => {
  assert.deepEqual(preview(1, () => 5000), { start: 65000, end: 125000 });
});
