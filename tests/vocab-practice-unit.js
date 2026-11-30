"use strict";

// Vocab Practice (src/shared/vocab-practice.js): the set up's choices and
// the learned words it offers, a round run as Kana runs one (endless, every
// word once, or a set length, with adaptive weighting and a retry queue),
// the answer check, the stats an answer adds and the summary.
const assert = require("assert");
const practice = require("../src/shared/vocab-practice");
const course = require("../src/shared/vocab-course");
const home = require("../src/shared/vocab-home");
const WordProgress = require("../src/shared/word-progress");

// A seeded random, so the rounds below run the same every time.
function seeded(seed = 7) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

// A learner who has finished Unit 1's Lessons 1 and 2.
const [one, two, three] = course.UNITS[0].lessons;
const record = WordProgress.emptyRecord();
[one, two].forEach((lesson) => lesson.words.forEach((id) => WordProgress.recordLesson(record, id, "done", 1000)));
const status = (id) => WordProgress.wordStatus(record, id);
const rows = home.unitRows(course, status);
const learned = home.learnedWords(rows);
const twelve = [...one.words, ...two.words];

// ---- Settings ------------------------------------------------------------------

{
  assert.deepEqual(practice.normaliseSettings(null), {
    kind: "word", ask: "meaning", unit: "", selected: [], roundLength: "endless", pressEnter: false, font: "rounded"
  }, "a new learner practises meanings, until they end the session");
  const saved = practice.normaliseSettings({ kind: "listening", ask: "both", unit: "u1", selected: ["a", "a", "b", 3, "bad id!"], roundLength: 20, pressEnter: true, font: "mincho" });
  assert.deepEqual(saved, { kind: "listening", ask: "both", unit: "u1", selected: ["a", "b"], roundLength: "20", pressEnter: true, font: "mincho" });
  assert.equal(practice.normaliseSettings({ font: "comic" }).font, "rounded", "Kanji's four fonts only");
  assert.equal(practice.normaliseSettings({ kind: "kanji", ask: "reading", roundLength: "7" }).kind, "word");
  assert.equal(practice.normaliseSettings({ ask: "reading" }).ask, "meaning");
  assert.equal(practice.normaliseSettings({ roundLength: "7" }).roundLength, "endless");
  assert.deepEqual(practice.ROUND_LENGTHS, ["endless", "all", "10", "20", "50"], "Kana's round lengths");
}

// ---- The set up: words from completed lessons, by unit and lesson ---------------------

{
  assert.equal(learned.length, 12, "Lessons 1 and 2 teach 12 words");
  const groups = practice.groupLearned(learned);
  assert.equal(groups.length, 1, "one unit");
  assert.equal(groups[0].id, course.UNITS[0].id);
  assert.deepEqual(groups[0].lessons.map((lesson) => lesson.id), [one.id, two.id], "a row per completed lesson, in order");
  assert.deepEqual(groups[0].ids, twelve, "the unit's words in teaching order");
  assert.ok(!three.words.some((id) => groups[0].ids.includes(id)), "a lesson not completed adds nothing");
  assert.deepEqual(practice.groupLearned([]), [], "nothing to practise before a lesson is completed");

  // A word already counted shows once, in its first lesson.
  const repeated = [...learned, { ...learned[0], lessonRow: learned[11].lessonRow }];
  assert.equal(practice.groupLearned(repeated)[0].ids.length, 12);

  // Kana's row toggle: all, some or none of a lesson selected.
  assert.equal(practice.selectionState(one.words, one.words), "true");
  assert.equal(practice.selectionState(one.words, [one.words[0]]), "mixed");
  assert.equal(practice.selectionState(one.words, new Set(two.words)), "false");
}

// ---- The endless round ----------------------------------------------------------------

{
  const round = practice.createRound(twelve, "endless");
  const random = seeded();
  const seen = new Set();
  let previous = null;
  let missedAt = 0;
  let missedId = "";
  let cameBack = 0;
  for (let index = 1; index <= 300; index += 1) {
    const id = practice.nextWord(round, { random });
    assert.ok(twelve.includes(id), "only selected words come up");
    assert.notEqual(id, previous, "never the same word twice in a row");
    if (missedId && id === missedId && !cameBack) cameBack = index;
    previous = id;
    seen.add(id);
    const correct = index !== 10;
    if (!correct) { missedId = id; missedAt = index; }
    assert.equal(practice.recordAnswer(round, correct, 1200), true);
    assert.equal(practice.recordAnswer(round, true, 1200), false, "only the first attempt at a card counts");
    assert.equal(practice.isFinished(round), false, "an endless round goes on until the learner ends it");
  }
  assert.equal(practice.roundTotal(round), 0, "an endless round has no total");
  assert.equal(seen.size, 12, "every word comes up");
  assert.ok(cameBack - missedAt >= 3 && cameBack - missedAt <= 4, `a missed word comes back three questions later (${missedAt} → ${cameBack})`);
  const summary = practice.summary(round);
  assert.deepEqual({ answers: summary.answers, correct: summary.correct, incorrect: summary.incorrect, accuracy: summary.accuracy, averageMs: summary.averageMs, coverage: summary.coverage, setSize: summary.setSize, missed: summary.missed },
    { answers: 300, correct: 299, incorrect: 1, accuracy: 100, averageMs: 1200, coverage: 12, setSize: 12, missed: [missedId] });
}

// Adaptive weighting: a word missed or answered slowly comes up more.
{
  assert.equal(practice.adaptiveWeight(null), 2, "a word never answered");
  assert.ok(practice.adaptiveWeight({ correct: 2, incorrect: 8, totalResponseMs: 60000 }) > practice.adaptiveWeight({ correct: 10, incorrect: 0, totalResponseMs: 10000 }));
  const weak = twelve[0];
  const stats = Object.fromEntries(twelve.map((id) => [id, id === weak ? { correct: 0, incorrect: 10, totalResponseMs: 80000 } : { correct: 10, incorrect: 0, totalResponseMs: 10000 }]));
  const round = practice.createRound(twelve, "endless");
  const random = seeded(3);
  let weakCount = 0;
  for (let index = 0; index < 600; index += 1) {
    if (practice.nextWord(round, { statsFor: (id) => stats[id], random }) === weak) weakCount += 1;
    practice.recordAnswer(round, true, 1000);
  }
  assert.ok(weakCount > 600 / 12 * 2, `the weak word comes up far more than its share (${weakCount} of 600)`);
}

// Every word once: each word, then any missed ones, then it ends.
{
  const round = practice.createRound(twelve, "all");
  const random = seeded(11);
  assert.equal(practice.roundTotal(round), 12);
  const asked = [];
  let id;
  while ((id = practice.nextWord(round, { random }))) {
    asked.push(id);
    practice.recordAnswer(round, !(asked.length === 2 || asked.length === 5), 900);
    if (asked.length === 2) assert.equal(practice.roundTotal(round), 13, "a miss adds a question");
  }
  assert.equal(asked.length, 14, "twelve words and the two misses again");
  assert.equal(new Set(asked).size, 12);
  assert.equal(practice.isFinished(round), true);
  assert.equal(practice.summary(round).accuracy, 86);
}

// A set number of questions.
{
  const round = practice.createRound(twelve, "10");
  assert.equal(practice.roundTotal(round), 10);
  for (let index = 0; index < 10; index += 1) {
    assert.equal(practice.isFinished(round), false);
    practice.nextWord(round, { random: seeded(index + 1) });
    practice.recordAnswer(round, true, 500);
  }
  assert.equal(practice.isFinished(round), true, "it ends after ten");
}

// A single word can be practised on its own; it never waits on itself.
{
  const round = practice.createRound(["vocab-konnichiwa"], "endless");
  for (let index = 0; index < 5; index += 1) {
    assert.equal(practice.nextWord(round), "vocab-konnichiwa");
    practice.recordAnswer(round, index % 2 === 0, 500);
  }
  assert.deepEqual(round.retries, []);
  assert.equal(practice.nextWord(practice.createRound([], "endless")), null);
}

// ---- Checking an answer ----------------------------------------------------------------

{
  const word = (id) => course.wordById(id);
  const morning = word("vocab-ohayou-gozaimasu");
  const check = (target, ask, value, others) => practice.checkAnswer(target, ask, value, { others });
  assert.deepEqual(check(morning, "meaning", ""), { verdict: "empty" });
  assert.deepEqual(check(morning, "meaning", "good morning"), { verdict: "correct" });
  assert.deepEqual(check(morning, "meaning", "Good Morning!"), { verdict: "correct" });
  assert.deepEqual(check(morning, "meaning", "good mornin"), { verdict: "close", match: "good morning" }, "a small typo counts, with the spelling");
  assert.deepEqual(check(morning, "meaning", "goodbye"), { verdict: "wrong" });
  assert.deepEqual(check(morning, "meaning", "おはよう"), { verdict: "nudge", reason: "kind" }, "Japanese for a meaning is pointed out");
  // A typo never lets another selected word's meaning through.
  const evening = word("vocab-konbanwa");
  assert.deepEqual(check(morning, "meaning", "good evening", [morning, evening]), { verdict: "wrong" });

  assert.deepEqual(check(morning, "japanese", "おはようございます"), { verdict: "correct" });
  assert.deepEqual(check(morning, "japanese", "ohayou gozaimasu"), { verdict: "correct" }, "romaji counts");
  assert.deepEqual(check(morning, "japanese", "good morning"), { verdict: "nudge", reason: "kind" }, "the meaning is pointed out");
  assert.deepEqual(check(morning, "japanese", "こんばんは"), { verdict: "wrong" });
  assert.deepEqual(check(word("vocab-dewa-mata"), "japanese", "dewa mata"), { verdict: "correct" });
  assert.deepEqual(check(word("vocab-ogenkide"), "japanese", "お元気で"), { verdict: "correct" }, "the word typed in kanji counts");
  // Two words for the same meaning: the other one is pointed out.
  const watashi = word("watashi");
  const boku = word("vocab-boku");
  assert.equal(check(watashi, "japanese", "ぼく", [watashi, boku]).reason, "twin");
}

// ---- Word stats --------------------------------------------------------------------------

{
  const first = practice.recordStats(null, true, 1500, 1000);
  assert.deepEqual(first, { shown: 1, correct: 1, incorrect: 0, totalResponseMs: 1500, introducedAt: 0, metAt: 0, lastSeenAt: 1000 });
  const second = practice.recordStats(first, false, 500, 2000);
  assert.deepEqual([second.shown, second.correct, second.incorrect, second.totalResponseMs, second.lastSeenAt], [2, 1, 1, 2000, 2000]);
  // They go to the shared word record as its know part.
  const words = WordProgress.emptyRecord();
  WordProgress.putVocabWords(words, { "vocab-konnichiwa": second });
  assert.equal(WordProgress.knowPart(words, "vocab-konnichiwa").incorrect, 1);
}

process.stdout.write("Vocab Practice unit tests passed\n");
