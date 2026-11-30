"use strict";

const assert = require("node:assert/strict");
const evidence = require("../src/shared/milestone-evidence");
const ledger = require("../src/shared/milestone-ledger");
const achievements = require("../src/shared/achievements");
const journey = require("../src/shared/n5-journey");
const kanji = require("../src/shared/kanji-srs");
const { ALL_WORDS } = require("../src/shared/vocab-foundations");

const DAY = 86400000;
const start = new Date("2026-11-01T12:00:00Z").getTime();
const copy = (value) => JSON.parse(JSON.stringify(value));
const state = evidence.normalise(null);
assert.ok(Object.values(evidence.measure({ version: 0, kana: { "hiragana:あ": { flaggedAt: start } } }))
  .every((facts) => facts.collecting), "old records start collecting without fabricating a baseline");

for (const [section, id] of [["kana", "hiragana:あ"], ["grammar", "topic-wa"]]) {
  assert.equal(evidence.observeRecovery(state, section, id, { recovered: true, at: start }), false);
  assert.ok(evidence.observeRecovery(state, section, id, { flagged: true, at: start }));
  assert.equal(evidence.observeRecovery(state, section, id, { flagged: true, at: start + 1 }), false);
  assert.equal(evidence.observeRecovery(state, section, id, { flagged: true, recovered: true, at: start + 1 }), false);
}
const afterRestart = evidence.normalise(copy(state));
assert.deepEqual(evidence.normalise(afterRestart), afterRestart, "normalising twice does not move a cohort's baseline");
assert.equal(evidence.observeRecovery(afterRestart, "kana", "hiragana:あ", { recovered: true, at: start - 1 }), false);
assert.ok(evidence.observeRecovery(afterRestart, "kana", "hiragana:あ", { recovered: true, at: start + 1, estimated: true }));
assert.ok(evidence.observeRecovery(afterRestart, "grammar", "topic-wa", { recovered: true, at: start + 2 }));
assert.equal(evidence.observeRecovery(afterRestart, "grammar", "topic-wa", { recovered: true, at: start + 3 }), false);
assert.deepEqual(evidence.measure(afterRestart).kana.recovered, [{ at: start + 1, estimated: true }]);
assert.deepEqual(evidence.measure(afterRestart).grammar.recovered, [{ at: start + 2, estimated: false }]);

// Model a lost award write with a test rule. The milestone ledger can replay
// the check from saved evidence even after the progress writer has stopped.
const testRule = (stored) => [{
  id: "test-recovery", group: "kana", status: "released", ruleVersion: 1, contentVersion: "n5-1",
  unlocked: evidence.measure(stored).kana.recovered.length === 1
}];
const options = { now: start + 5, available: ["kana"] };
const beforeEvidence = ledger.record(null, testRule(copy(state)), options).record;
assert.equal(beforeEvidence.earned["test-recovery"], undefined);
const fromStorage = copy(afterRestart);
const wouldEarn = ledger.record(beforeEvidence, testRule(fromStorage), { ...options, now: start + 6 });
const replayed = ledger.record(copy(beforeEvidence), testRule(fromStorage), { ...options, now: start + 6 });
assert.deepEqual(replayed, wouldEarn);
assert.deepEqual(replayed.added, ["test-recovery"]);
assert.deepEqual(ledger.record(replayed.record, testRule(fromStorage), { ...options, now: start + 7 }).added, []);

const words = ALL_WORDS.slice(0, 28).map(({ id }) => id);
const vocabulary = evidence.normalise(null);
assert.equal(evidence.seedStrongWords(vocabulary, words, start), true);
assert.equal(evidence.seedStrongWords(vocabulary, words, start + DAY), false);
const check = (value, id, at, correct, extra) => evidence.observeWord(value, {
  id, at, correct, firstPass: true, beforeStrong: true, afterStrong: true, ...extra
});
assert.ok(check(vocabulary, words[25], start + 6 * DAY, true));
assert.ok(check(vocabulary, words[26], start + 7 * DAY, true, { firstPass: false }));
assert.ok(check(vocabulary, words[27], start + 7 * DAY, true, { previousPracticeAt: start + DAY }));
assert.equal(evidence.measure(vocabulary).vocab.checked, 0);
for (const [index, id] of words.slice(0, 25).entries()) {
  assert.ok(check(vocabulary, id, start + 7 * DAY, index < 22));
  assert.equal(check(vocabulary, id, start + 7 * DAY, true), false, "replaying delivery does not replace the first check");
}
assert.deepEqual(evidence.measure(vocabulary).vocab.best, { correct: 22, at: start + 7 * DAY });
assert.equal(evidence.measure(vocabulary).vocab.qualifiedAt, 0);
const afterFailedSet = evidence.normalise(copy(vocabulary));
for (const [index, id] of words.slice(0, 25).entries()) {
  assert.ok(check(afterFailedSet, id, start + 14 * DAY, index < 23));
}
const afterPassingSet = evidence.normalise(copy(afterFailedSet));
assert.equal(evidence.measure(afterPassingSet).vocab.qualifiedAt, start + 14 * DAY);
assert.equal(Object.keys(afterPassingSet.vocab.best.checks).length, 25);
assert.deepEqual(Object.keys(afterPassingSet.vocab.lastSeen[words[0]]).sort(), ["at", "strong"]);
assert.equal(typeof afterPassingSet.vocab.best.checks[words[0]], "boolean");

const srs = kanji.emptySrs();
const id = kanji.kanjiItemId(kanji.LEVELS[0][0]);
srs.items[id] = { stage: 4, knownAt: 0, correct: 0, incorrect: 0 };
kanji.reviewItem(srs, id, 0, start);
assert.deepEqual(kanji.lapseEvidence(srs), [], "ordinary progression to Known is not a recovery");
const before = { ...srs.items[id] };
kanji.reviewItem(srs, id, 1, start + DAY);
assert.deepEqual(kanji.lapseEvidence(srs, { id, before }), [], "Retype can still take back a pending lapse");
const lapsed = kanji.normaliseSrs(copy(srs));
assert.equal(evidence.measure(null, { kanji: kanji.lapseEvidence(lapsed) }).kanji.flagged, 1);
kanji.reviewItem(lapsed, id, 0, start + 2 * DAY);
kanji.reviewItem(lapsed, id, 0, start + 3 * DAY);
assert.deepEqual(evidence.measure(null, { kanji: kanji.lapseEvidence(kanji.normaliseSrs(copy(lapsed))) }).kanji.recovered,
  [{ at: start + 3 * DAY, estimated: false }]);
const wordId = "word:example";
lapsed.items[wordId] = { stage: 5, knownAt: start, correct: 5, incorrect: 0 };
kanji.reviewItem(lapsed, wordId, 1, start + DAY);
assert.equal(lapsed.items[wordId].lapsedAt, undefined);

const completion = (completedOn, level = "N5") => ({ level, completedOn, answers: 1 });
const old = journey.record(null, { kana: [completion("2026-10-01")] }).record;
assert.equal(evidence.measure(null, { activity: old.activity }).journey.collecting, true);
const observed = journey.recordCompletion(old, "kana", completion("2026-11-01")).record;
assert.equal(observed.activity.returnedOn, "");
assert.equal(journey.recordCompletion(observed, "grammar", completion("2026-11-14", "N4")).changed, false);
assert.equal(journey.recordCompletion(observed, "grammar", completion("2026-11-14")).record.activity.returnedOn, "");
const returned = journey.recordCompletion(observed, "grammar", completion("2026-11-15")).record;
assert.deepEqual(journey.normalise(copy(returned)).activity, {
  lastDate: "2026-11-15", returnFrom: "2026-11-01", returnedOn: "2026-11-15"
});
assert.equal(journey.recordCompletion(returned, "vocab", completion("2026-11-15")).record.activity.returnedOn, "2026-11-15");
assert.equal(journey.normalise({ ...returned, activity: { ...returned.activity, returnFrom: "2026-11-14" } }).activity.returnedOn, "");

const malformed = evidence.normalise(JSON.parse('{"version":1,"kana":{"hiragana:あ":{"flaggedAt":100,"recoveredAt":99,"answer":"discard"}},'
  + '"grammar":{"constructor":{"flaggedAt":99},"topic-wa":{"flaggedAt":"100"}},"vocab":{"best":{"at":100,"correct":25}}}'));
assert.deepEqual(malformed.kana, { "hiragana:あ": { flaggedAt: 100 } });
assert.deepEqual(malformed.grammar, {});
assert.equal(malformed.vocab.best, null);

const tracked = (recovery) => achievements.evaluateAchievements({ recovery }).filter((row) => row.requiresProof);
const evaluate = (stored, context) => tracked(evidence.measure(stored, context));
const award = (rows, id) => rows.find((row) => row.id === id);
const emptyAwards = evaluate(null);
// Four awards need proof; the Vocab recheck retired with the old lessons
//, though its evidence is still measured above.
assert.equal(emptyAwards.length, 4);
assert.ok(!emptyAwards.some((row) => row.id === "vocab-delayed-recall"));
assert.ok(emptyAwards.every((row) => row.collecting && !row.unlocked));
assert.equal(award(evaluate(null, { activity: observed.activity }), "n5-returned-to-study").unlocked, false);
assert.equal(award(evaluate(null, { kanji: kanji.lapseEvidence(srs) }), "kanji-lapse-recovery").unlocked, false);

const completed = evidence.normalise(copy(afterPassingSet));
for (const [section, ids, awardId] of [
  ["kana", ["hiragana:あ", "hiragana:い", "hiragana:う", "hiragana:え", "hiragana:お"], "kana-focus-recovery"],
  ["grammar", ["topic-wa", "subject-ga", "copula-desu", "particle-mo", "question-ka"], "grammar-weak-points-rebuilt"]
]) {
  for (const [index, id] of ids.entries()) {
    assert.equal(evidence.observeRecovery(completed, section, id, { recovered: true, at: start + DAY }), false);
    assert.equal(evidence.observeRecovery(completed, section, id, { flagged: true, at: start + DAY }), true);
    assert.equal(evidence.observeRecovery(completed, section, id, { recovered: true, at: start + 2 * DAY + index, estimated: index === 0 }), true);
    assert.equal(award(evaluate(completed), awardId).unlocked, index === 4);
  }
}
const resolved = evaluate(completed, { activity: returned.activity, kanji: kanji.lapseEvidence(lapsed) });
assert.ok(resolved.every((row) => row.unlocked && !row.collecting));
const activeGroups = ["kana", "vocab", "kanji", "grammar", "journey"];
const saved = ledger.record(null, resolved, { now: start + 30 * DAY, available: activeGroups }).record;
assert.deepEqual(saved.earned["kana-focus-recovery"], { at: start + 2 * DAY + 4, estimated: true, basis: "recovery-evidence" });
assert.equal(ledger.normalise(copy(saved)).earned["n5-returned-to-study"].dateKey, "2026-11-15");
assert.equal(ledger.record(saved, emptyAwards, { now: start + 31 * DAY, available: activeGroups }).added.length, 0);
const invalid = resolved.map((row) => ({ ...row, proof: { at: start + 40 * DAY } }));
assert.deepEqual(ledger.record(null, invalid, { now: start + 30 * DAY, available: activeGroups }).added, []);
assert.deepEqual(ledger.record(null, [{ ...resolved.at(-1), proof: { dateKey: "2026-11-31" } }], { now: start + 30 * DAY, available: activeGroups }).added, []);
console.log("Milestone evidence tests passed.");
