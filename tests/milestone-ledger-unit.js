"use strict";

// When each milestone was first earned (src/shared/milestone-ledger.js), and
// the level each milestone belongs to (src/shared/achievements.js).
const assert = require("assert");
const ledger = require("../src/shared/milestone-ledger");
const achievements = require("../src/shared/achievements");

const at = (day, hour = 12) => new Date(2026, 10, day, hour).getTime();
const clone = (value) => JSON.parse(JSON.stringify(value));
const item = (id, group, unlocked = true) => ({
  id, group, unlocked, status: "released", ruleVersion: 1, contentVersion: "n5-1"
});

// ---- Levels on milestones -----------------------------------------------------

{
  const evaluated = achievements.evaluateAchievements({});
  assert.ok(evaluated.every((row) => "level" in row && Number.isInteger(row.order)), "every milestone says its level and order");
  assert.deepEqual(evaluated.map((row) => row.order), evaluated.map((_, index) => index), "order is the catalogue order");
  const levelOf = (group) => [...new Set(evaluated.filter((row) => row.group === group).map((row) => row.level))];
  ["kana", "vocab", "kanji", "grammar"].forEach((group) => assert.deepEqual(levelOf(group), ["N5"], `${group} milestones are N5`));
  assert.deepEqual(levelOf("consistency"), [null], "study consistency is account-wide");
  assert.deepEqual(levelOf("anki"), [null], "Anki discipline is account-wide");
  assert.equal(achievements.levelOf("hiragana-core"), "N5");
  assert.equal(achievements.levelOf("no-such-milestone"), null);
}

// ---- The record ---------------------------------------------------------------

{
  assert.deepEqual(ledger.emptyRecord(), { version: 2, checked: {}, checkedRules: {}, earned: {} });
  assert.deepEqual(ledger.normalise(null), ledger.emptyRecord());
  const messy = ledger.normalise({
    checked: { kana: at(1), "Bad Group": at(1), vocab: -1 },
    earned: {
      "hiragana-core": { at: at(2), estimated: true, basis: "kanji-known-dates" },
      "vowel-foundation": { at: at(3), basis: "made-up" },
      "Bad Id": { at: at(3) },
      "kanji-first-five": { at: 0 }
    }
  });
  assert.deepEqual(messy.checked, { kana: at(1) });
  assert.deepEqual(Object.keys(messy.earned).sort(), ["hiragana-core", "vowel-foundation"]);
  assert.equal(messy.earned["vowel-foundation"].basis, "recorded", "an unknown basis on an exact date reads as recorded");
  assert.equal(messy.earned["vowel-foundation"].estimated, false);
  assert.deepEqual(ledger.normalise(messy), messy, "normalising twice changes nothing");
}

// ---- First check: earlier milestones get estimated dates ------------------------

{
  const saved = ledger.emptyRecord();
  const before = clone(saved);
  let estimateCalls = 0;
  const evaluated = [
    item("kanji-first-five", "kanji"),
    item("kanji-first-twenty-five", "kanji"),
    item("kanji-first-fifty", "kanji", false),
    item("kanji-course-finished", "kanji"),
    item("vocab-first-50", "vocab")
  ];
  const first = ledger.record(saved, evaluated, {
    now: at(18),
    available: ["kanji"],
    estimate: () => {
      estimateCalls += 1;
      return { "kanji-first-five": { at: at(3), basis: "kanji-known-dates" }, "kanji-first-twenty-five": { at: at(30), basis: "kanji-known-dates" } };
    }
  });
  assert.deepEqual(saved, before, "the record passed in is not changed");
  assert.equal(estimateCalls, 1, "estimates are worked out once, and only when needed");
  assert.deepEqual(first.added, ["kanji-first-five", "kanji-first-twenty-five", "kanji-course-finished"]);
  assert.deepEqual(first.record.earned["kanji-first-five"], { at: at(3), estimated: true, basis: "kanji-known-dates" });
  assert.equal(first.record.earned["kanji-first-twenty-five"].at, at(18), "an estimate after now is brought back to now");
  assert.deepEqual(first.record.earned["kanji-course-finished"], { at: at(18), estimated: true, basis: "first-check" },
    "a milestone nothing can date is earned on or before the first check");
  assert.equal(first.record.earned["vocab-first-50"], undefined, "a group whose data did not load is not checked");
  assert.equal(first.record.earned["kanji-first-fifty"], undefined);
  assert.equal(first.record.checkedRules["kanji-first-fifty"].at, at(18));
  assert.equal(first.record.checkedRules["vocab-first-50"], undefined);

  // Later: Fifty Known is earned, and Vocab loads for the first time.
  let laterCalls = 0;
  const second = ledger.record(first.record, [
    ...evaluated.slice(0, 2),
    item("kanji-first-fifty", "kanji"),
    item("vocab-first-50", "vocab")
  ], { now: at(20), available: ["kanji", "vocab"], estimate: () => { laterCalls += 1; return {}; } });
  assert.deepEqual(second.added, ["kanji-first-fifty", "vocab-first-50"]);
  assert.deepEqual(second.record.earned["kanji-first-fifty"], { at: at(20), estimated: false, basis: "recorded" },
    "a milestone earned after its group's first check is dated exactly");
  assert.deepEqual(second.record.earned["vocab-first-50"], { at: at(20), estimated: true, basis: "first-check" },
    "Vocab's first check treats what it finds as earned earlier");
  assert.equal(laterCalls, 1);
  assert.equal(second.record.earned["kanji-first-five"].at, at(3), "dates already saved never change");

  // Milestones are permanent: a lapse never removes one.
  const lapsed = ledger.record(second.record, [item("kanji-first-fifty", "kanji", false)], { now: at(25), available: ["kanji"] });
  assert.deepEqual(lapsed.added, []);
  assert.ok(ledger.earnedOf(lapsed.record, "kanji-first-fifty"), "a milestone stays earned after a lapse");
  assert.equal(ledger.earnedOf(lapsed.record, "nothing"), null);
}

// ---- Migrating old checks and observing new rule versions -----------------------

{
  const retiredStamp = { at: at(2), estimated: true, basis: "kana-sessions" };
  const saved = {
    version: 1,
    checked: { kana: at(3) },
    earned: {
      "under-two-seconds": retiredStamp,
      "future-award": { at: at(4), estimated: false, basis: "recorded" }
    }
  };
  const legacy = { ...item("vowel-foundation", "kana"), legacy: true };
  const newlyIntroduced = item("kana-katakana-vowels", "kana");
  const planned = { ...item("kana-both-scripts", "kana"), status: "planned" };
  const first = ledger.record(saved, [legacy, newlyIntroduced, planned], { now: at(15), available: ["kana"] });
  assert.equal(first.record.version, 2);
  assert.deepEqual(first.record.earned["vowel-foundation"], { at: at(15), estimated: false, basis: "recorded" });
  assert.deepEqual(first.record.earned[newlyIntroduced.id], { at: at(15), estimated: true, basis: "first-check" });
  assert.deepEqual(first.record.earned["under-two-seconds"], retiredStamp);
  assert.deepEqual(first.record.earned["future-award"], saved.earned["future-award"]);
  assert.equal(first.record.earned[planned.id], undefined);
  assert.equal(first.record.checkedRules[planned.id], undefined);
  const reopen = JSON.parse(JSON.stringify(first.record));
  assert.deepEqual(ledger.normalise(reopen), first.record);
  assert.deepEqual(ledger.record(reopen, [legacy, newlyIntroduced], { now: at(16), available: ["kana"] }).record, first.record);
  assert.equal(ledger.earnedOf(reopen, "constructor"), null);
}

{
  const before = item("vocab-complete", "vocab", false);
  const after = { ...before, unlocked: true };
  const initial = ledger.record({}, [before], { now: at(3), available: ["vocab"] }).record;
  const options = { now: at(5), available: ["vocab"] };
  const unchanged = ledger.record(initial, [after], options).record;
  assert.equal(unchanged.earned[before.id].estimated, false);
  for (const changed of [{ ...after, ruleVersion: 2 }, { ...after, contentVersion: "n5-2" }]) {
    const expanded = ledger.record(initial, [changed], options).record;
    assert.deepEqual(expanded.earned[before.id], { at: at(5), estimated: true, basis: "first-check" });
    const alreadyEarned = ledger.record(unchanged, [{ ...changed, unlocked: false }], options).record;
    assert.deepEqual(alreadyEarned.earned[before.id], unchanged.earned[before.id]);
  }
  const future = { ...initial, checkedRules: { [before.id]: { ...initial.checkedRules[before.id], at: at(9) } } };
  const corrected = ledger.record(future, [after], options).record;
  assert.equal(corrected.earned[before.id].estimated, true);
  assert.equal(corrected.checkedRules[before.id].at, at(5));
  assert.deepEqual(ledger.normalise({ checkedRules: { [before.id]: { at: true, ruleVersion: 1, contentVersion: "n5-1" } } }), ledger.emptyRecord());
}

// ---- Estimates ------------------------------------------------------------------

{
  const days = (from, count) => Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(2026, 9, from + index));
    return date.toISOString().slice(0, 10);
  });
  const studyDates = [...days(1, 3), ...days(10, 8), "2026-10-05", "2026-10-05"];
  const guesses = ledger.estimates({
    studyDates,
    sessionTimes: Array.from({ length: 120 }, (_, index) => at(1) + index * 1000),
    kanjiKnownAt: [at(9), at(2), at(5), at(4), at(3), 0],
    kanjiTotal: 104,
    ankiDates: days(1, 31)
  });
  assert.equal(guesses["consistency-first-five"].at, new Date(2026, 9, 10, 12).getTime(), "the fifth different study day, repeats counted once");
  assert.equal(guesses["consistency-seven-day-rhythm"].at, new Date(2026, 9, 16, 12).getTime(), "the seventh day of the first seven-day run");
  assert.equal(guesses["consistency-thirty-days"], undefined, "fewer than thirty days, no estimate");
  assert.equal(guesses["consistency-hundred-sessions"].at, at(1) + 99000);
  assert.equal(guesses["kanji-first-five"].at, at(9), "the fifth kanji to reach Known");
  assert.equal(guesses["kanji-first-twenty-five"], undefined);
  assert.equal(guesses["anki-streak-30"].at, new Date(2026, 9, 30, 12).getTime());
  assert.ok(Object.values(guesses).every((guess) => ledger.BASES.includes(guess.basis)));
  assert.ok(Object.keys(guesses).every((id) => achievements.CATALOG.some((milestone) => milestone.id === id)),
    "every estimate is for a real milestone");
  assert.deepEqual(ledger.estimates(), {});
}

console.log("Milestone ledger tests passed.");
