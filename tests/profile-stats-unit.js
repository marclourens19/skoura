"use strict";

// Profile's stat cards (src/shared/profile-stats.js): today, answers per day,
// retention, the hour of day, right and wrong, reviews due ahead, item
// states, answer speed and items learned per day, all for one level.
const assert = require("assert");
const stats = require("../src/shared/profile-stats");

const at = (month, day, hour = 12) => new Date(2026, month - 1, day, hour).getTime();
const todayKey = "2026-11-18";

const practices = [
  { section: "kana", sessions: [
    { at: at(11, 18, 9), answers: 40, correct: 36, elapsedSeconds: 600, level: "N5" },
    { at: at(11, 17, 21), answers: 20, correct: 10, elapsedSeconds: 300 },
    // A timer left running counts as three hours at most.
    { at: at(10, 1, 8), answers: 10, correct: 10, elapsedSeconds: 50000 }
  ] },
  { section: "vocab", sessions: [{ startedAt: at(11, 18, 9), answers: 60, correct: 45, elapsedSeconds: 900, level: "N5" }] },
  // Another level's session and an account section are left out.
  { section: "grammar", sessions: [{ startedAt: at(11, 17, 10), correct: 8, incorrect: 2, stopwatchMs: 240000, level: "N4" }] },
  { section: "anki", sessions: [{ startedAt: at(11, 18), attempts: 30, durationSeconds: 1200 }] },
  // Kanji's review days have a date and no time of day.
  { section: "kanji", sessions: [{ dateKey: "2026-11-16", answers: 12, correct: 12 }] }
];
const rows = stats.studyRows({ practices, level: "N5" });

{
  assert.equal(rows.length, 5, "Only N5 rows of the four levelled sections count.");
  assert.ok(!rows.some((row) => row.section === "grammar" || row.section === "anki"));
  assert.equal(rows.find((row) => row.dateKey === "2026-10-01").seconds, 10800, "A runaway timer is capped at three hours.");
  assert.equal(stats.studyRows({ practices, level: "N4" }).filter((row) => row.section === "kana").length, 0, "Kana teaches N5 only.");
}

{
  const day = stats.today(rows, todayKey);
  assert.equal(day.answers, 100);
  assert.equal(day.correct, 81);
  assert.equal(day.seconds, 1500);
  assert.equal(day.sessions, 2);
  assert.equal(day.sections.vocab.answers, 60);
  assert.equal(Math.round(day.accuracy * 100), 81);
  assert.equal(stats.today(rows, "2026-11-19").accuracy, null, "A day with no answers has no accuracy.");
}

{
  const month = stats.daily(rows, todayKey, 30);
  assert.equal(month.keys.length, 30);
  assert.equal(month.keys.at(-1), todayKey);
  assert.equal(month.series.kana.at(-1), 40);
  assert.equal(month.series.vocab.at(-1), 60);
  assert.equal(month.series.kanji.at(-3), 12);
  assert.equal(month.totals.at(-2), 20);
  assert.equal(month.daysStudied, 3);
  assert.equal(month.total, 132);
  assert.equal(month.averageStudied, 44);
  const minutes = stats.daily(rows, todayKey, 30, "minutes");
  assert.equal(minutes.series.kana.at(-1), 10);
  assert.equal(minutes.series.vocab.at(-1), 15);
  const year = stats.daily(rows, todayKey, 365);
  assert.equal(year.daysStudied, 4, "The year holds the October session too.");
}

{
  const table = stats.retention(rows, todayKey);
  assert.deepEqual(table.map((row) => row.id), ["today", "yesterday", "week", "month", "year"]);
  assert.equal(Math.round(table[0].rates.kana * 100), 90);
  assert.equal(table[0].rates.grammar, null, "A section with no answers has no rate.");
  assert.equal(table[1].answers, 20);
  assert.equal(table[2].answers, 132);
  assert.equal(table[4].answers, 142);
}

{
  const hours = stats.hourly(rows, todayKey, 30);
  assert.equal(hours.length, 24);
  assert.equal(hours[9].answers, 100);
  assert.equal(hours[21].answers, 20);
  assert.equal(hours[21].accuracy, 0.5);
  assert.equal(hours.reduce((total, hour) => total + hour.answers, 0), 120, "Rows with no time of day are left out.");
}

{
  const split = stats.rightWrong(rows, todayKey, 30);
  assert.equal(split.kana.answers, 60);
  assert.equal(split.kana.wrong, 14);
  assert.equal(split.grammar.accuracy, null);
}

{
  const now = at(11, 18, 15);
  const due = stats.futureDue([
    { kind: "kanji", dueAt: at(11, 18, 8) },
    { kind: "kanji", dueAt: at(11, 18, 20) },
    { kind: "words", dueAt: at(11, 19, 10) },
    { kind: "kanji", dueAt: at(11, 19, 11) },
    { kind: "kanji", dueAt: at(12, 30, 11) },
    { kind: "kanji", dueAt: 0 }
  ], now, 30);
  assert.equal(due.backlog, 1, "Reviews already due are the backlog.");
  assert.equal(due.days[0].total, 1, "Day 0 is the rest of today.");
  assert.equal(due.dueTomorrow, 2);
  assert.equal(due.days[1].kinds.words, 1);
  assert.equal(due.total, 3, "A review past the range is left out.");
  assert.deepEqual(due.kinds, ["kanji", "words"]);
}

{
  const states = stats.itemStates({
    kana: { total: 208, seen: 50, learning: 20, developing: 10, mastered: 20 },
    vocab: { total: 600, met: 40, strong: 15 },
    kanji: { total: 104, known: 6, stages: [80, 5, 4, 3, 6, 4, 2, 0, 0, 0] },
    grammar: { total: 148, new: 120, learning: 10, developing: 8, secure: 10 }
  });
  assert.deepEqual(states.sections.kana, { notStarted: 158, learning: 20, developing: 10, known: 20 });
  assert.deepEqual(states.sections.vocab, { notStarted: 560, learning: 25, developing: 0, known: 15 });
  assert.deepEqual(states.sections.kanji, { notStarted: 80, learning: 9, developing: 9, known: 6 });
  assert.equal(states.all.known, 51);
  assert.equal(states.total, 208 + 600 + 104 + 148);
  assert.equal(stats.itemStates(null).total, 0);
}

{
  const now = at(11, 18, 15);
  const result = stats.speed([
    { at: now - 1000, ms: 800 }, { at: now - 2000, ms: 1500 }, { at: now - 3000, ms: 2500 },
    { at: now - 4000, ms: 20000 }, { at: now - 40 * 86400000, ms: 1200 }, { at: now, ms: 0 }
  ], now, 30);
  assert.equal(result.answers, 4);
  assert.equal(result.buckets[0].count, 1);
  assert.equal(result.buckets.at(-1).count, 1, "Long answers land in the last bucket.");
  assert.equal(result.medianMs, 2000);
  assert.equal(stats.speed([], now, 30).medianMs, null);
}

{
  const snapshots = [
    { dateKey: "2026-11-10", row: { levels: { N5: { kana: { mastered: 10 }, kanji: { known: 2 } } } } },
    { dateKey: "2026-11-16", row: { levels: { N5: { kana: { mastered: 14 }, kanji: { known: 2 } } } } },
    { dateKey: "2026-11-18", row: { levels: { N5: { kana: { mastered: 13 }, kanji: { known: 5 }, vocab: { strong: 3 } } } } }
  ];
  const added = stats.learned(snapshots, "N5", todayKey, 30);
  assert.equal(added.series.kana.at(-3), 4);
  assert.equal(added.series.kana.at(-1), 0, "Forgotten items never count as negative.");
  assert.equal(added.series.kanji.at(-1), 3);
  assert.equal(added.series.vocab.at(-1), 0, "A section's first saved figure only sets where counting starts.");
  assert.equal(added.total, 7);
}

// Vocab from the Skoura N5 deck's stages, and a row from before the deck.
{
  const deck = stats.itemStates({ vocab: { total: 10, met: 6, strong: 3, new: 4, learning: 1, young: 2, mature: 2, known: 1 } }).sections.vocab;
  assert.deepEqual(deck, { notStarted: 4, learning: 1, developing: 2, known: 3 });
  const old = stats.itemStates({ vocab: { total: 10, met: 6, strong: 3, new: 0, learning: 0, young: 0, mature: 0, known: 0 } }).sections.vocab;
  assert.deepEqual(old, { notStarted: 4, learning: 3, developing: 0, known: 3 });
}

// The study streak: up to today, or up to yesterday while today is open.
{
  const rows = ["2026-11-20", "2026-11-21", "2026-11-22", "2026-11-25", "2026-11-26"].map((dateKey) => ({ dateKey }));
  assert.deepEqual(stats.streak(rows, "2026-11-27"), { current: 2, best: 3, studiedToday: false });
  assert.deepEqual(stats.streak([...rows, { dateKey: "2026-11-27" }], "2026-11-27"), { current: 3, best: 3, studiedToday: true });
  assert.deepEqual(stats.streak(rows, "2026-11-29"), { current: 0, best: 3, studiedToday: false }, "a missed day ends the run");
  assert.deepEqual(stats.streak([], "2026-11-27"), { current: 0, best: 0, studiedToday: false });
}

// Retention can take a section's rows from elsewhere: the deck's reviews.
{
  const rows = [
    { section: "vocab", dateKey: "2026-11-27", answers: 10, correct: 5 },
    { section: "kana", dateKey: "2026-11-27", answers: 10, correct: 9 }
  ];
  const plain = stats.retention(rows, "2026-11-27")[0];
  assert.equal(plain.rates.vocab, 0.5);
  const replaced = stats.retention(rows, "2026-11-27", { replace: { vocab: [{ dateKey: "2026-11-27", answers: 4, correct: 3 }] } })[0];
  assert.equal(replaced.rates.vocab, 0.75, "the deck's reviews stand in for its sessions");
  assert.equal(replaced.rates.kana, 0.9);
  assert.equal(replaced.answers, 14);
  assert.equal(stats.retention(rows, "2026-11-27", { replace: { vocab: [] } })[0].rates.vocab, null, "no reviews yet is a dash");
}

console.log("Profile stats unit tests passed.");
