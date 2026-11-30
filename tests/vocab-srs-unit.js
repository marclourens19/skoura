"use strict";
// The Skoura N5 deck's scheduler (src/shared/vocab-srs.js): FSRS memory
// states, learning steps, the order of the day's queue, limits and stats.
const assert = require("assert");
const srs = require("../src/shared/vocab-srs.js");

const MIN = 60 * 1000;
const noon = new Date(2026, 10, 26, 12).getTime();
const label = (result) => srs.label(result.wait);

// FSRS: at t = S, recall is 90%; the interval for 90% retention is S.
{
  assert.ok(Math.abs(srs.retrievability(10, 10) - 0.9) < 1e-9);
  assert.ok(Math.abs(srs.intervalFor(10, 0.9) - 10) < 1e-9);
  assert.ok(srs.intervalFor(10, 0.95) < 10 && srs.intervalFor(10, 0.8) > 10, "higher retention, shorter intervals");
  assert.ok(srs.retrievability(10, 20) > srs.retrievability(10, 5), "more stable, more likely to survive");
}

// A new card: the learning steps 1m and 10m; Easy skips them.
{
  const preview = srs.preview(null, noon, {}, "w");
  assert.deepEqual([label(preview.again), label(preview.hard), label(preview.good)], ["1m", "6m", "10m"]);
  assert.equal(preview.easy.card.state, "review");
  assert.equal(preview.easy.card.interval, 4);
  assert.deepEqual(["again", "hard", "good", "easy"].map((name) => srs.when(preview[name])), ["<1m", "<6m", "<10m", "4d"]);
  const good = srs.answer(null, "good", noon, {}, "w").card;
  assert.deepEqual([good.state, good.step], ["learning", 1]);
  // Good on the last step graduates, with a later review for Easy than Good.
  const later = noon + 10 * MIN;
  const step2 = srs.preview(good, later, {}, "w");
  assert.equal(step2.good.card.state, "review");
  assert.ok(step2.good.card.interval >= 1);
  assert.ok(step2.easy.card.interval > step2.good.card.interval);
  assert.equal(label(step2.again), "1m", "Again goes back to the first step");
}

// Reviews: Hard <= Good < Easy, and each Good on time spreads further out.
{
  let card = srs.answer(srs.answer(null, "good", noon, {}, "w").card, "good", noon + 10 * MIN, {}, "w").card;
  let last = card.interval;
  for (let i = 0; i < 4; i += 1) {
    const at = card.due;
    const p = srs.preview(card, at, {}, "w");
    assert.ok(p.hard.card.interval <= p.good.card.interval && p.good.card.interval < p.easy.card.interval, "Hard <= Good < Easy");
    card = p.good.card;
    assert.ok(card.interval > last, "intervals grow");
    last = card.interval;
  }
  // A lapse: relearning at 10m, stability lower, one lapse counted.
  const lapse = srs.answer(card, "again", card.due, {}, "w");
  assert.equal(lapse.card.state, "relearning");
  assert.equal(srs.label(lapse.wait), "10m");
  assert.ok(lapse.card.stability < card.stability);
  assert.equal(lapse.card.lapses, 1);
  const back = srs.answer(lapse.card, "good", card.due + 10 * MIN, {}, "w").card;
  assert.equal(back.state, "review", "Good after relearning returns to review");
  assert.ok(back.interval < card.interval, "a lapse shortens the next interval");
}

// The maximum interval caps every review.
{
  let card = srs.answer(null, "easy", noon, { maximumInterval: 30 }, "w").card;
  for (let i = 0; i < 6; i += 1) card = srs.answer(card, "easy", card.due, { maximumInterval: 30 }, "w").card;
  assert.ok(card.interval <= 30);
}

// The day's queue: learning due now, then reviews, then new; limits.
{
  const store = srs.normalise(null);
  const ids = ["a", "b", "c", "d", "e"];
  const limits = { newPerDay: 2, maxReviews: 9999 };
  let next = srs.nextCard(store, ids, noon, limits);
  assert.equal(next.id, "a");
  assert.deepEqual(next.queue.counts, { new: 2, learn: 0, due: 0 });
  srs.record(store, "a", "good", noon, {});
  next = srs.nextCard(store, ids, noon + MIN, limits);
  assert.equal(next.id, "b", "a new card before a learning card that isn't due yet");
  assert.deepEqual(next.queue.counts, { new: 1, learn: 1, due: 0 });
  srs.record(store, "b", "good", noon + MIN, {});
  next = srs.nextCard(store, ids, noon + 2 * MIN, limits);
  assert.equal(next.id, "a", "the new limit reached: a learning card within 20 minutes is shown early");
  next = srs.nextCard(store, ids, noon + 11 * MIN, limits);
  assert.equal(next.id, "a", "learning cards that are due come first");
  // A review due today comes before new cards on another day.
  const store2 = srs.normalise({ cards: { x: { state: "review", stability: 5, difficulty: 5, due: noon - 1000, interval: 5, last: noon - 5 * 86400000, reps: 3 } } });
  next = srs.nextCard(store2, ["y", "x"], noon, { newPerDay: 10, maxReviews: 9999 });
  assert.equal(next.id, "x", "reviews before new cards");
  // Maximum reviews a day hides the rest.
  assert.equal(srs.today(store2, ["y", "x"], noon, { newPerDay: 10, maxReviews: 0 }).counts.due, 0);
  // New cards a day = 0 shows none.
  assert.equal(srs.today(store2, ["y", "x"], noon, { newPerDay: 0, maxReviews: 9999 }).counts.new, 0);
}

// Days start at 4am: 3am still belongs to the day before.
{
  const threeAm = new Date(2026, 10, 27, 3).getTime();
  const fiveAm = new Date(2026, 10, 27, 5).getTime();
  assert.equal(srs.dayNumber(threeAm), srs.dayNumber(noon));
  assert.equal(srs.dayNumber(fiveAm), srs.dayNumber(noon) + 1);
}

// Stats: forecast, correct reviews, stages; and a damaged record is tidied.
{
  const store = srs.normalise({ cards: {
    r1: { state: "review", interval: 3, due: noon + 86400000, stability: 3, difficulty: 5 },
    r2: { state: "review", interval: 40, due: noon + 3 * 86400000, stability: 40, difficulty: 5 },
    l1: { state: "learning", due: noon + 5 * MIN, stability: 1, difficulty: 5 },
    bad: { state: "nonsense" }
  }, log: [{ id: "r1", rating: 3, at: noon - 1000, from: "review" }, { id: "r2", rating: 1, at: noon - 2000, from: "review" }, { id: "x", rating: 9 }] });
  assert.equal(store.cards.bad, undefined);
  assert.equal(store.log.length, 2);
  const days = srs.forecast(store, ["r1", "r2", "l1"], noon);
  assert.deepEqual(days.map((day) => day.count), [0, 1, 0, 1, 0, 0, 0]);
  const stats = srs.reviewStats(store, noon);
  assert.equal(stats.week, 0.5);
  assert.equal(stats.month, 0.5);
  assert.equal(stats.forgotten, 1);
  assert.equal(stats.weekReviews, 2);
  assert.equal(stats.today, 2);
  assert.deepEqual(srs.stages(store, ["r1", "r2", "l1", "n"]), { new: 1, learning: 1, young: 1, mature: 1, known: 0 });
  assert.deepEqual([null, { state: "learning" }, { state: "relearning" }, { state: "review", interval: 5 }, { state: "review", interval: 21 }, { state: "review", interval: 59 }, { state: "review", interval: 60 }].map(srs.stageOf),
    ["new", "learning", "learning", "young", "mature", "mature", "known"]);
}

// Words studied by day, and pace: different words, answers by rating, and
// the average time an answer took (a long pause counts as MAX_TOOK).
{
  const store = srs.normalise(null);
  const now = new Date(2026, 10, 27, 12).getTime();
  srs.record(store, "a", "good", now, {}, 4000);
  srs.record(store, "b", "again", now, {}, 8000);
  srs.record(store, "a", "easy", now, {});
  srs.record(store, "c", "hard", now - 86400000, {}, 10 * 60 * 1000);
  const days = srs.history(store, now);
  assert.equal(days.length, 7);
  assert.deepEqual([days[0].words, days[0].answers, days[0].ratings, days[0].pace, days[0].timed], [2, 3, [1, 0, 1, 1], 6000, 2]);
  assert.deepEqual([days[1].words, days[1].ratings, days[1].pace], [1, [0, 1, 0, 0], srs.MAX_TOOK]);
  assert.equal(days[0].time, 4000 + 8000 + srs.UNTIMED_ANSWER, "time studied, an untimed answer at 8s");
  assert.equal(days[1].time, srs.MAX_TOOK);
  assert.equal(srs.weekPace(store, now), (4000 + 8000 + srs.MAX_TOOK) / 3);
  assert.equal(srs.weekPace(srs.normalise(null), now), null);
  assert.equal(store.log[2].took, undefined);
}

// Review buttons show whole days.
assert.equal(srs.when({ card: { state: "review", interval: 8 }, wait: 7.5 * 86400000 }), "8d");

// Labels.
assert.deepEqual([30 * 1000, 6 * MIN, 3 * 3600 * 1000, 5 * 86400000, 90 * 86400000, 800 * 86400000].map(srs.label), ["<1m", "6m", "3h", "5d", "3mo", "2.2y"]);

// For Profile: figures, one session a day, and the cards waiting.
{
  const day = (d, h) => new Date(2026, 10, d, h, 0, 0).getTime();
  const store = srs.normalise(null);
  const ids = ["a", "b", "c", "d"];
  srs.record(store, "a", "good", day(20, 9), {}, 3000);
  srs.record(store, "a", "good", day(20, 9) + 11 * MIN, {}, 5000);
  srs.record(store, "b", "again", day(20, 21), {});
  srs.record(store, "a", "good", day(25, 8), {}, 4000);
  store.cards.c = { ...store.cards.a, state: "review", interval: 30 };
  store.cards.d = { ...store.cards.a, state: "review", interval: 70 };
  assert.deepEqual(srs.figures(store, ids), { total: 4, met: 4, strong: 2, new: 0, learning: 1, young: 1, mature: 1, known: 1 });
  assert.deepEqual(srs.figures(srs.normalise(null), ids), { total: 4, met: 0, strong: 0, new: 4, learning: 0, young: 0, mature: 0, known: 0 });

  const sessions = srs.daySessions(store);
  assert.deepEqual(sessions.map((s) => s.dateKey), ["2026-11-25", "2026-11-20"], "newest day first");
  const first = sessions[1];
  assert.deepEqual([first.id, first.level, first.answers, first.correct, first.incorrect, first.completed], ["vocab-deck-2026-11-20", "N5", 3, 2, 1, true]);
  assert.equal(first.totalResponseMs, 8000, "only measured answers count as response time");
  assert.equal(first.timedAnswers, 2);
  assert.equal(first.elapsedSeconds, (3000 + 5000 + srs.UNTIMED_ANSWER) / 1000, "an untimed answer counts as 8 seconds of study");
  assert.deepEqual([first.startedAt, first.endedAt, first.at], [day(20, 9), day(20, 21), day(20, 9)]);
  assert.deepEqual(srs.daySessions(srs.normalise(null)), []);
  assert.deepEqual(srs.daySessions(null), []);

  const dues = srs.dues(store);
  assert.equal(dues.length, 4, "every studied card is waiting");
  assert.ok(dues.every((due) => due.kind === "vocab" && due.dueAt > 0));
  assert.deepEqual(srs.dues(null), []);
  assert.deepEqual([srs.STAGE_NUMBER.new, srs.STAGE_NUMBER.known], [0, 4]);
}

// Retention for Profile: reviews only, per local day.
{
  const day = (d, h) => new Date(2026, 10, d, h, 0, 0).getTime();
  const store = srs.normalise({ log: [
    { id: "a", rating: 3, at: day(20, 9), from: "new" },
    { id: "a", rating: 3, at: day(24, 9), from: "review" },
    { id: "b", rating: 1, at: day(24, 10), from: "review" },
    { id: "c", rating: 4, at: day(24, 11), from: "review" },
    { id: "b", rating: 3, at: day(24, 10) + 600000, from: "relearning" }
  ] });
  assert.deepEqual(srs.reviewDays(store), [{ dateKey: "2026-11-24", answers: 3, correct: 2 }], "new and relearning answers are not reviews");
  assert.deepEqual(srs.reviewDays(null), []);
}

process.stdout.write("Vocab scheduler tests passed (FSRS, steps, queue, limits, days, stats)\n");
