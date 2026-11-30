"use strict";

// Vocab milestones are the Skoura N5 deck's:
// first card studied, a week of reviews, 50 to 1,000 words Mature and every
// word Known. The rules that counted the old lessons are retired; an award
// already earned stays in the learner's history.

const assert = require("node:assert/strict");
const achievements = require("../src/shared/achievements");
const ledger = require("../src/shared/milestone-ledger");
const srs = require("../src/shared/vocab-srs");

const DAY = 86400000;
const start = new Date(2026, 9, 1, 19, 0, 0).getTime();
const ids = Array.from({ length: 60 }, (_, index) => `word-${index}`);
const evaluate = (vocab) => achievements.evaluateAchievements({ vocab }).filter((item) => item.group === "vocab");
const award = (vocab, id) => evaluate(vocab).find((item) => item.id === id);

// A deck studied on eight days in a row (1 to 8 Oct), a day off, then once more:
// every word goes Mature on 10 Oct, two of them Known on 20 Oct.
const log = [];
for (let day = 0; day < 8; day++) {
  ids.slice(day * 5, day * 5 + 5).forEach((id, index) => log.push({ id, rating: 3, at: start + day * DAY + index * 1000, from: "new", interval: 0 }));
}
ids.forEach((id, index) => log.push({ id, rating: 3, at: start + 9 * DAY + index * 1000, from: "review", interval: 25 }));
ids.slice(0, 2).forEach((id, index) => log.push({ id, rating: 4, at: start + 19 * DAY + index * 1000, from: "review", interval: 70 }));
// A lapse after the 50th word went Mature does not move the date it was reached.
log.push({ id: ids[10], rating: 1, at: start + 20 * DAY, from: "review", interval: 0 });
const cards = Object.fromEntries(ids.map((id, index) => [id, { state: "review", interval: index < 2 ? 70 : index === 10 ? 0 : 25, due: start + 40 * DAY }]));
cards[ids[10]].state = "relearning";
const store = srs.normalise({ cards, log });
const facts = srs.milestoneFacts(store, [...ids, "never-studied"]);

assert.equal(facts.total, 61);
assert.equal(facts.studied, 60);
assert.equal(facts.mature, 59, "Mature or Known now, after the lapse");
assert.equal(facts.known, 2);
assert.equal(facts.bestRun, 8, "eight days in a row, then a gap");
assert.equal(facts.firstAt, start);
assert.equal(facts.weekAt, start + 6 * DAY + 4000, "the seventh day in a row, at its last answer");
assert.equal(facts.matureAt[50], start + 9 * DAY + 49000, "the 50th word to reach Mature");
assert.equal(facts.matureAt[100], undefined);
assert.equal(facts.knownAllAt, 0);
assert.deepEqual(srs.milestoneFacts(srs.normalise(null), ids), {
  studied: 0, mature: 0, known: 0, total: 60, bestRun: 0, firstAt: 0, matureAt: {}, knownAllAt: 0, weekAt: 0
});

// Each rule against the facts.
assert.equal(award(facts, "vocab-deck-first-card").unlocked, true);
assert.equal(award(facts, "vocab-deck-week").unlocked, true);
assert.equal(award(facts, "vocab-mature-50").unlocked, true);
assert.deepEqual([award(facts, "vocab-mature-100").current, award(facts, "vocab-mature-100").target], [59, 0], "a deck smaller than the step has no target");
assert.equal(award(facts, "vocab-deck-known-all").unlocked, false);
assert.deepEqual([award(facts, "vocab-deck-known-all").current, award(facts, "vocab-deck-known-all").target], [2, 61]);
const full = { studied: 1261, mature: 1261, known: 1261, total: 1261, bestRun: 30 };
assert.ok(evaluate(full).every((item) => item.unlocked), "a finished deck earns every Vocab milestone");
assert.ok(evaluate({ total: 1261 }).every((item) => !item.unlocked), "an untouched deck earns none");
assert.deepEqual(evaluate(full).map((item) => item.id), [
  "vocab-deck-first-card", "vocab-deck-week", "vocab-mature-50", "vocab-mature-100", "vocab-mature-250",
  "vocab-mature-500", "vocab-mature-1000", "vocab-deck-known-all"
]);

// Found already met when Vocab first loads: dated from the deck's log, and an
// old lesson award stays earned, listed in history.
const oldLedger = { version: 2, checked: {}, checkedRules: {}, earned: { "vocab-first-50": { at: 5, estimated: false, basis: "recorded" } } };
const rules = evaluate(facts).filter((item) => item.target > 0);
const waiting = ledger.record(oldLedger, rules, { available: ["kana"], now: start + 30 * DAY });
assert.deepEqual(waiting.added, [], "nothing is judged before Vocab has loaded");
const loaded = ledger.record(waiting.record, rules, {
  available: ["vocab"], now: start + 30 * DAY, estimate: () => ledger.estimates({ vocabDeck: facts })
});
assert.deepEqual(loaded.added.sort(), ["vocab-deck-first-card", "vocab-deck-week", "vocab-mature-50"]);
assert.deepEqual(loaded.record.earned["vocab-mature-50"], { at: start + 9 * DAY + 49000, estimated: true, basis: "vocab-deck-dates" });
assert.equal(loaded.record.earned["vocab-deck-first-card"].at, start);
assert.deepEqual(loaded.record.earned["vocab-first-50"], oldLedger.earned["vocab-first-50"]);
assert.deepEqual(achievements.retiredHistory(loaded.record.earned, "N5").map((item) => [item.id, item.title]), [["vocab-first-50", "First Fifty"]]);

// Earned while studying, in the full deck where the rule was already being
// checked: recorded now, not dated back.
const checking = ledger.record(loaded.record, evaluate({ ...facts, mature: 90, total: 1261 }).filter((item) => item.target > 0), {
  available: ["vocab"], now: start + 30 * DAY + 1000, estimate: () => ledger.estimates({ vocabDeck: facts })
});
assert.equal(checking.record.earned["vocab-mature-100"], undefined);
const later = ledger.record(checking.record, evaluate({ ...facts, mature: 100, total: 1261 }).filter((item) => item.target > 0), {
  available: ["vocab"], now: start + 31 * DAY, estimate: () => ledger.estimates({ vocabDeck: facts })
});
assert.deepEqual(later.record.earned["vocab-mature-100"], { at: start + 31 * DAY, estimated: false, basis: "recorded" });

process.stdout.write("Vocab milestone tests passed (the Skoura N5 deck)\n");
