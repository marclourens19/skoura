"use strict";

// The weekly roll-up (src/shared/study-rollup.js): per ISO week, level and
// section, the totals of the sessions finished that week, kept after the
// session lists' caps drop old sessions.
const assert = require("assert");
const rollup = require("../src/shared/study-rollup");

const at = (month, day, hour = 12) => new Date(2026, month - 1, day, hour).getTime();
const clone = (value) => JSON.parse(JSON.stringify(value));

// ---- ISO weeks ----------------------------------------------------------------

{
  assert.equal(rollup.isoWeek("2026-11-16"), "2026-W47", "a Monday starts its week");
  assert.equal(rollup.isoWeek("2026-11-22"), "2026-W47", "Sunday ends it");
  assert.equal(rollup.isoWeek("2026-11-23"), "2026-W48");
  assert.equal(rollup.isoWeek("2026-01-01"), "2026-W01", "1 Jan 2026 is a Thursday, so it is in week 1");
  assert.equal(rollup.isoWeek("2027-01-01"), "2026-W53", "1 Jan 2027 is a Friday, so it is in 2026's last week");
  assert.equal(rollup.isoWeek("2024-12-30"), "2025-W01", "a Monday in December can open the next year's week 1");
  assert.equal(rollup.isoWeek("2026-02-30"), null);
  assert.ok(rollup.isWeekKey("2026-W47"));
  assert.ok(!rollup.isWeekKey("2026-W54"));
  assert.ok(!rollup.isWeekKey("2026-47"));
}

// ---- Reading sessions from every section ---------------------------------------

{
  const kana = rollup.readSession({ at: at(11, 18), answers: 20, correct: 18, incorrect: 2, totalResponseMs: 30000, startedAt: at(11, 18, 11), elapsedSeconds: 300 });
  assert.deepEqual(kana, { level: "N5", dateKey: "2026-11-18", answers: 20, correct: 18, totalResponseMs: 30000, seconds: 300 });
  const grammar = rollup.readSession({ startedAt: at(11, 17), endedAt: at(11, 17), correct: 9, incorrect: 1, stopwatchMs: 125000, level: "N5" });
  assert.equal(grammar.seconds, 125, "Grammar keeps its time in milliseconds");
  assert.equal(grammar.answers, 10);
  const vocab = rollup.readSession({ dateKey: "2026-11-16", startedAt: at(11, 16), answers: 30, correct: 25, elapsedSeconds: 99999 });
  assert.equal(vocab.seconds, rollup.MAX_SESSION_SECONDS, "a timer left running is capped");
  assert.equal(rollup.readSession({ startedAt: at(11, 18), correct: 0, incorrect: 0 }), null, "no answers, nothing to count");
  assert.equal(rollup.readSession({ startedAt: at(11, 18), correct: 3, cancelled: true }), null, "a cancelled session is not counted");
  assert.equal(rollup.readSession({ correct: 3 }), null, "a session with no date is not counted");
  assert.equal(rollup.readSession({ startedAt: at(11, 18), correct: 3, level: "N4" }).level, "N4");
}

// ---- Weeks from sessions --------------------------------------------------------

{
  const sessions = [
    { at: at(11, 16), answers: 10, correct: 8, totalResponseMs: 20000, elapsedSeconds: 60 },
    { at: at(11, 16, 20), answers: 10, correct: 10, totalResponseMs: 10000, elapsedSeconds: 60 },
    { at: at(11, 18), answers: 20, correct: 15, totalResponseMs: 80000, elapsedSeconds: 120 },
    { at: at(11, 23), answers: 5, correct: 5, totalResponseMs: 5000 }
  ];
  const weeks = rollup.weeksFromSessions(sessions);
  assert.deepEqual(Object.keys(weeks).sort(), ["2026-W47", "2026-W48"]);
  assert.deepEqual(weeks["2026-W47"].N5, {
    sessions: 3, answers: 40, correct: 33, totalResponseMs: 110000, seconds: 240, medianMs: 2000, days: 2
  }, "sessions, answers, time, the median of session averages and active days");
  assert.equal(weeks["2026-W48"].N5.sessions, 1);
  assert.deepEqual(rollup.weeksFromSessions(null), {});
}

// ---- Rebuilding keeps weeks the caps have trimmed --------------------------------

{
  const full = [
    { at: at(11, 9), answers: 10, correct: 9 },
    { at: at(11, 10), answers: 10, correct: 7 },
    { at: at(11, 16), answers: 10, correct: 10 }
  ];
  const empty = rollup.emptyRecord();
  const before = clone(empty);
  const first = rollup.rebuild(empty, { section: "vocab", sessions: full });
  assert.deepEqual(empty, before, "the record passed in is not changed");
  assert.equal(first.weeks["2026-W46"].N5.vocab.sessions, 2);
  assert.equal(first.weeks["2026-W47"].N5.vocab.sessions, 1);
  assert.deepEqual(rollup.rebuild(first, { section: "vocab", sessions: full }), first, "rebuilding twice changes nothing");

  // The cap drops the oldest session; a new one is added this week.
  const trimmed = [full[1], full[2], { at: at(11, 17), answers: 10, correct: 6 }];
  const second = rollup.rebuild(first, { section: "vocab", sessions: trimmed });
  assert.equal(second.weeks["2026-W46"].N5.vocab.sessions, 2, "a week that lost sessions to the cap keeps its saved figures");
  assert.equal(second.weeks["2026-W46"].N5.vocab.correct, 16);
  assert.equal(second.weeks["2026-W47"].N5.vocab.sessions, 2, "the current week takes the new session");

  // Every session of an old week dropped: the week stays as saved.
  const third = rollup.rebuild(second, { section: "vocab", sessions: [trimmed[2]] });
  assert.equal(third.weeks["2026-W46"].N5.vocab.sessions, 2);

  // Sections sit side by side; Kana never at N4.
  const both = rollup.rebuild(third, { section: "grammar", sessions: [{ startedAt: at(11, 16), correct: 4, incorrect: 1 }] });
  assert.equal(both.weeks["2026-W47"].N5.vocab.sessions, 2);
  assert.equal(both.weeks["2026-W47"].N5.grammar.sessions, 1);
  const kanaN4 = rollup.rebuild(both, { section: "kana", sessions: [{ at: at(11, 16), answers: 3, correct: 3, level: "N4" }] });
  assert.equal(kanaN4.weeks["2026-W47"].N4, undefined, "Kana is N5 only");
  assert.deepEqual(rollup.rebuild(both, { section: "anki", sessions: full }), both, "Anki is not rolled up");
}

// ---- Normalising ---------------------------------------------------------------

{
  assert.deepEqual(rollup.normalise(null), rollup.emptyRecord());
  const messy = rollup.normalise({
    weeks: {
      "2026-W47": { N5: { kana: { sessions: 2, answers: "40", junk: 1 }, reading: { sessions: 1 } }, N4: { kana: { sessions: 1 } } },
      "2026-W99": { N5: { kana: { sessions: 1 } } },
      "2026-W46": { N5: { grammar: { sessions: 0, answers: 4 } } }
    }
  });
  assert.deepEqual(Object.keys(messy.weeks), ["2026-W47"], "bad weeks and empty figures are dropped");
  assert.equal(messy.weeks["2026-W47"].N5.kana.answers, 40);
  assert.equal(messy.weeks["2026-W47"].N5.kana.junk, undefined);
  assert.equal(messy.weeks["2026-W47"].N5.reading, undefined, "unknown sections are dropped");
  assert.equal(messy.weeks["2026-W47"].N4, undefined);
}

console.log("Study roll-up tests passed.");
