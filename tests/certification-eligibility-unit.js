"use strict";

// When the certification exam unlocks (src/shared/certification-eligibility.js).

const assert = require("node:assert/strict");
const eligibility = require("../src/shared/certification-eligibility.js");
const catalogue = require("../src/shared/milestone-catalogue.js");

// Every milestone it relies on is a real, released one.
const released = new Set(catalogue.entries.filter((entry) => entry.status === "released").map((entry) => entry.id));
[...eligibility.KANA, ...eligibility.KANJI, ...eligibility.GRAMMAR_UNITS, eligibility.GRAMMAR_LESSONS].forEach((id) => {
  assert.ok(released.has(id), `${id} is a released milestone`);
});

const all = new Set([...eligibility.KANA, ...eligibility.KANJI, ...eligibility.GRAMMAR_UNITS, eligibility.GRAMMAR_LESSONS]);
const cards = ["w1", "w2", "w3"];
const matureStore = {
  cards: { w1: { state: "review", interval: 30 }, w2: { state: "review", interval: 5 }, w3: { state: "review", interval: 2 } },
  // w2 lapsed after reaching 25 days: it still counts. w3 never got past 20.
  log: [{ id: "w2", interval: 25, at: 1 }, { id: "w2", interval: 1, at: 2 }, { id: "w3", interval: 20, at: 3 }, { id: "other", interval: 99, at: 4 }]
};

{
  const result = eligibility.check({ earned: (id) => all.has(id), vocabStore: matureStore, cardIds: cards });
  assert.equal(result.eligible, false, "one card never Mature keeps it locked");
  const vocab = result.parts.find((part) => part.id === "vocab");
  assert.deepEqual([vocab.have, vocab.need, vocab.done], [2, 3, false]);
}

{
  matureStore.log.push({ id: "w3", interval: 21, at: 5 });
  const result = eligibility.check({ earned: (id) => all.has(id), vocabStore: matureStore, cardIds: cards });
  assert.equal(result.eligible, true, "everything reached at least once unlocks it");
  assert.ok(result.parts.every((part) => part.done));
}

{
  const missingUnit = new Set(all);
  missingUnit.delete("grammar-unit-7-passed");
  const result = eligibility.check({ earned: (id) => missingUnit.has(id), vocabStore: matureStore, cardIds: cards });
  assert.equal(result.eligible, false);
  const grammar = result.parts.find((part) => part.id === "grammar");
  assert.deepEqual([grammar.have, grammar.need, grammar.done], [18, 19, false]);
}

{
  const result = eligibility.check({ earned: () => true, vocabStore: null, cardIds: [] });
  assert.equal(result.eligible, false, "an empty deck can't count as complete");
}

// The Kana Test: a script passed in the test counts like its Complete
// milestone; the part says which way each script got there.
{
  const noKana = new Set(all);
  eligibility.KANA.forEach((id) => noKana.delete(id));
  const earned = (id) => noKana.has(id);
  const kanaOf = (testedOut) => eligibility.check({ earned, vocabStore: matureStore, cardIds: cards, testedOut });

  let result = kanaOf(undefined);
  let kana = result.parts.find((part) => part.id === "kana");
  assert.deepEqual([kana.have, kana.done, result.eligible], [0, false, false], "no milestones and no test: kana not done");
  assert.deepEqual(kana.how, { hiragana: null, katakana: null });

  result = kanaOf({ hiragana: true, katakana: false });
  kana = result.parts.find((part) => part.id === "kana");
  assert.deepEqual([kana.have, kana.done, result.eligible], [1, false, false], "one script tested out is half");
  assert.deepEqual(kana.how, { hiragana: "tested", katakana: null });

  result = kanaOf({ hiragana: true, katakana: true });
  kana = result.parts.find((part) => part.id === "kana");
  assert.deepEqual([kana.have, kana.done, result.eligible], [2, true, true], "both tested out unlocks the kana part");
  assert.deepEqual(kana.how, { hiragana: "tested", katakana: "tested" });

  // Mixed: hiragana by practice, katakana by the test.
  const mixed = new Set([...noKana, "hiragana-complete"]);
  result = eligibility.check({ earned: (id) => mixed.has(id), vocabStore: matureStore, cardIds: cards, testedOut: { katakana: true } });
  kana = result.parts.find((part) => part.id === "kana");
  assert.deepEqual([kana.have, kana.done], [2, true]);
  assert.deepEqual(kana.how, { hiragana: "complete", katakana: "tested" }, "a milestone is named before the test");

  // Only a real true counts: damaged values don't.
  [null, "yes", 1, [], { hiragana: "true", katakana: 1 }, { hiragana: {}, katakana: [] }].forEach((testedOut) => {
    const damaged = kanaOf(testedOut).parts.find((part) => part.id === "kana");
    assert.equal(damaged.have, 0, `testedOut ${JSON.stringify(testedOut)} counts nothing`);
  });
}

console.log("Certification eligibility tests passed.");
