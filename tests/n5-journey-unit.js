"use strict";

const assert = require("node:assert/strict");
const journey = require("../src/shared/n5-journey");
const rollup = require("../src/shared/study-rollup");
const achievements = require("../src/shared/achievements");
const ledger = require("../src/shared/milestone-ledger");

const today = "2026-11-30";
const session = (completedOn, extras) => ({ level: "N5", completedOn, answers: 1, ...extras });
const day = (date, offset) => new Date(Date.parse(date) + offset * 86400000).toISOString().slice(0, 10);
const award = (id, facts) => achievements.evaluateAchievements({ journey: facts }).find((row) => row.id === `n5-${id}`);
const append = (value, rows) => journey.record(value, rows).record;

const valid = session("2026-11-16");
const nothing = journey.record(null, {
  kana: [
    { ...valid, answers: 0 },
    { ...valid, cancelled: true },
    { ...valid, interrupted: true },
    { ...valid, level: undefined },
    { ...valid, level: "N4" },
    { ...valid, completedOn: "2026-11-31" },
    { level: "N5", dateKey: "2026-11-16", answers: 10 },
    { level: "N5", completed: true, answers: 1 }
  ],
  anki: [valid],
  today: [valid]
});
assert.equal(nothing.changed, false);
assert.deepEqual(journey.measure(nothing.record, today), { dates: [], firstDates: {}, balancedOn: "" });
assert.equal(achievements.evaluateAchievements({ consistency: { studyDays: 1000 }, anki: { hasData: true } })
  .filter((row) => row.group === "journey" && row.unlocked).length, 0);
assert.equal(journey.measure(append(null, { kana: [session("2026-12-01")] }), today).dates.length, 0);

const sameDay = append(null, {
  kana: [valid, valid, { ...valid, id: "other-round", answers: 50 }], vocab: [valid], kanji: [valid], grammar: [valid]
});
const first = journey.measure(sameDay, today);
assert.deepEqual(first.dates, ["2026-11-16"]);
assert.deepEqual(Object.keys(first.firstDates), journey.SECTIONS);
assert.equal(award("four-sections-started", first).unlocked, true);
for (const section of journey.SECTIONS) assert.equal(award(`first-${section}-session`, first).unlocked, true);
assert.equal(award("balanced-week", first).unlocked, false);
assert.equal(journey.record(sameDay, { kana: [valid], vocab: [valid] }).changed, false);

const crossWeek = append(null, {
  kana: [session("2026-11-15")], // Sunday belongs to the preceding week.
  vocab: [session("2026-11-16")], kanji: [session("2026-11-18")], grammar: [session("2026-11-22")]
});
assert.equal(journey.measure(crossWeek, today).balancedOn, "");
const sunday = append(crossWeek, { kana: [session("2026-11-22")] });
assert.equal(journey.measure(sunday, today).balancedOn, "2026-11-22");
assert.equal(award("balanced-week", journey.measure(sunday, today)).unlocked, true);
const newYear = append(null, {
  kana: [session("2025-12-29")], vocab: [session("2025-12-31")],
  kanji: [session("2026-01-04")], grammar: [session("2026-01-04")]
});
assert.equal(journey.measure(newYear, today).balancedOn, "2026-01-04");

const distinctDates = Array.from({ length: 100 }, (_, index) => day("2026-02-01", index * 2));
for (const threshold of [5, 15, 30, 60, 100]) {
  const rows = distinctDates.slice(0, threshold - 1).map((date) => session(date));
  const below = append(null, { vocab: rows });
  assert.equal(award(`study-days-${threshold}`, journey.measure(below, today)).unlocked, false);
  const reached = append(below, { kanji: [session(distinctDates[threshold - 1])] });
  const facts = journey.measure(reached, today);
  assert.equal(award(`study-days-${threshold}`, facts).unlocked, true);
  const when = new Date(`${distinctDates[threshold - 1]}T12:00:00`).getTime();
  assert.deepEqual(ledger.estimates({ journey: facts })[`n5-study-days-${threshold}`], { at: when, basis: "n5-study-dates" });
}

const originalZone = process.env.TZ;
try {
  const endedAt = Date.parse("2026-11-16T00:15:00Z");
  const completedOn = "2026-11-15";
  process.env.TZ = "America/Los_Angeles";
  const atFinish = append(null, { kana: [session(completedOn, { endedAt, dateKey: "2026-11-14" })] });
  process.env.TZ = "Africa/Johannesburg";
  const reread = append(atFinish, { kana: [session(completedOn, { endedAt })] });
  assert.deepEqual(journey.measure(reread, today).dates, [completedOn]);
} finally {
  if (originalZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalZone;
}

const lifetimeRows = Array.from({ length: rollup.MAX_WEEKS + 3 }, (_, index) => {
  const date = day("2014-01-06", index * 7);
  return session(date, { dateKey: date });
});
const weekly = rollup.rebuild(null, { section: "kana", sessions: lifetimeRows });
assert.equal(Object.keys(weekly.weeks).length, rollup.MAX_WEEKS);
assert.equal(weekly.weeks["2014-W02"], undefined);
const saved = append(null, { kana: lifetimeRows });
const reopened = append(JSON.parse(JSON.stringify(saved)), { kana: lifetimeRows.slice(-300) });
assert.deepEqual(reopened, saved);
assert.equal(journey.measure(reopened, today).dates.length, lifetimeRows.length);
assert.equal(journey.measure(reopened, today).firstDates.kana, "2014-01-06");
assert.deepEqual(journey.normalise({ version: 1, days: { "2026-11-31": 15, "2026-11-16": 32 } }).days, {});

console.log("N5 Journey milestone tests passed.");
