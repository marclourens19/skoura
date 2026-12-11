"use strict";

// Grammar lessons engine: validation, the unlock rule, scoring, retrying
// missed questions, saved progress, and the evidence it feeds to practice.

const assert = require("assert");
const engine = require("../src/shared/grammar-lessons-engine");
const data = require("../src/shared/grammar-lessons-data");
const practice = require("../src/shared/grammar-practice-engine");

const clone = (value) => JSON.parse(JSON.stringify(value));
const base = data.LESSONS.find((lesson) => lesson.id === "ko-so-a-do");
const blockOf = (lesson, type) => lesson.sections.flatMap((section) => section.blocks).find((block) => block.type === type);
// A longer course built from the first lesson, so the unlock rule can be
// tested beyond the three lessons that ship today.
const course = (count) => Array.from({ length: count }, (_, index) => ({
  ...clone(base),
  id: `lesson-${index + 1}`,
  order: (index + 1) * 1000,
  title: `Lesson ${index + 1}`
}));

// ---- Markup -------------------------------------------------------------------
{
  const parsed = engine.parseMarkup("{この}[本|ほん]は[私|わたし]のです。");
  assert.ok(parsed.ok);
  assert.deepEqual(parsed.runs, [
    { highlight: true, segments: ["この"] },
    { highlight: false, segments: [{ base: "本", reading: "ほん" }, "は", { base: "私", reading: "わたし" }, "のです。"] }
  ], "markup becomes runs of Vocab-style furigana segments");
  assert.equal(engine.plainText("{この}[本|ほん]は"), "この本は");
  assert.deepEqual(engine.highlightedText("{これ}は{[本|ほん]}"), ["これ", "本"]);
  assert.equal(engine.parseMarkup("この本").ok, false, "a kanji without furigana is rejected");
  assert.equal(engine.parseMarkup("[本|hon]").ok, false, "romaji is not furigana");
  assert.equal(engine.parseMarkup("[ほん|ほん]").ok, false, "furigana needs a kanji base");
  assert.equal(engine.parseMarkup("{これ").ok, false, "an open highlight is rejected");
  assert.equal(engine.parseMarkup("{{これ}}").ok, false, "highlights do not nest");
  assert.equal(engine.parseMarkup("[本|ほん").ok, false, "an open bracket is rejected");
  assert.equal(engine.plainText("[本"), "[本", "plain text falls back to the raw string for broken markup");
}

// ---- A fill question's answer sentence -----------------------------------------
{
  const fill = (sentence, answer) => engine.filledSentence({ sentence, choices: [{ text: answer }], answer: 0 });
  assert.equal(fill("あした＿＿[飲|の]みます。", "コーヒーを"), "あした{コーヒーを}[飲|の]みます。");
  assert.equal(fill("コーヒーを＿＿。", "[飲|の]みません"), "コーヒーを{[飲|の]みません}。", "the answer keeps its furigana");
  assert.equal(fill("うち＿＿[日本語|にほんご]＿＿べんきょうします。", "で・を"), "うち{で}[日本語|にほんご]{を}べんきょうします。", "a two-gap answer fills each gap");
  assert.equal(fill("まいにち＿＿べんきょうします。", "No particle"), "まいにちべんきょうします。", "an English answer leaves its gap empty");
  const questions = [...data.LESSONS.flatMap((lesson) => lesson.practice.questions), ...data.UNIT_TESTS.flatMap((test) => test.questions)];
  questions.filter((question) => question.sentence?.includes(engine.BLANK)).forEach((question) => {
    const markup = engine.filledSentence(question);
    assert.ok(engine.parseMarkup(markup).ok && !markup.includes(engine.BLANK), `${question.id} must show a readable answer sentence`);
  });
}

const pendingChecks = [];

// ---- Validation and loading -------------------------------------------------------
{
  const warnings = [];
  const shipped = engine.loadLessons(data.LESSONS, { warn: (message) => warnings.push(message) });
  assert.deepEqual(warnings, [], "the shipped lessons are valid");
  assert.deepEqual(shipped.map((lesson) => lesson.id), ["wa-topic", "desu", "ka-question", "no-possession", "ko-so-a-do", "kore-kono", "koko-soko-asoko", "dare-no", "mo-also", "janai", "ne-yo", "o-go-prefix", "masu-masen", "verb-groups", "wo-object", "de-place", "ni-he", "time-ni", "masen-ka", "frequency", "word-order", "aru-iru", "position-words", "douyatte-kata", "counters", "unit-review", "deshita", "mashita", "to-and-with", "mo-particles", "duration", "takusan", "soshite-shikashi", "i-adjectives", "i-negative", "i-past", "ii-yoi", "na-adjectives", "adjective-noun", "suki-kirai", "totemo-amari", "adjective-adverb", "te-form-ru", "te-form-u", "te-linking", "mae-ni-before", "te-kudasai", "temo-ii", "tewa-ikenai", "teiru-now", "teiru-habit", "teiru-state", "teiru-wearing", "teiru-past", "dictionary-form", "nai-form", "plain-da", "naa-feeling", "to-omoimasu", "to-itte-imashita", "ta-form", "nakatta", "datta", "toki-when", "mou-mada", "ta-koto-ga-aru", "tari-tari", "yori", "hou-ga", "dochira", "hodo-not-as", "ichiban", "adjective-no", "ku-naru", "ni-naru", "naru-suru", "tai", "hoshii", "tsumori", "hou-ga-ii", "kara-reason", "wants-review", "deshou-darou", "ndesu", "no-question", "tte-quotation", "explaining-review", "ta-relative", "ga-no-subject", "ga-aru-modifier", "no-nominaliser", "koto-nominaliser", "describing-review", "ageru", "kureru", "morau", "giving-review", "kute-de", "kute-chains", "naide-without", "kedo-ga", "keredomo", "linking-review", "nakuteha-ikenai", "nakuteha-naranai", "naito-ikenai", "nakutemo-ii", "nakucha", "cha-dame", "obligation-review", "nanika", "dareka-daremo", "made-verb", "sugiru-kekkou", "degree-review"]);

  const missingQuestions = { ...clone(base), id: "no-quiz", order: 50, practice: { questions: [] } };
  const badPoint = clone(base);
  Object.assign(badPoint, { id: "bad-point", order: 51 });
  badPoint.practice.questions[0].pointIds = ["not-a-point"];
  const noFurigana = clone(base);
  Object.assign(noFurigana, { id: "no-furigana", order: 52 });
  blockOf(noFurigana, "table").rows[0].cells[0] = "これは本です。";
  const noFeedback = clone(base);
  Object.assign(noFeedback, { id: "no-feedback", order: 53 });
  delete noFeedback.practice.questions[1].choices[1].feedback;
  const badAnswer = clone(base);
  Object.assign(badAnswer, { id: "bad-answer", order: 54 });
  badAnswer.practice.questions[0].answer = 7;
  const badBlock = clone(base);
  Object.assign(badBlock, { id: "bad-block", order: 57 });
  badBlock.sections[0].blocks.push({ type: "video", url: "x" });
  const badTable = clone(base);
  Object.assign(badTable, { id: "bad-table", order: 58 });
  blockOf(badTable, "table").rows[0].cells.pop();
  const oneSound = clone(base);
  Object.assign(oneSound, { id: "one-sound", order: 59 });
  blockOf(oneSound, "sounds").items.splice(1);
  const emDash = clone(base);
  Object.assign(emDash, { id: "em-dash", order: 55, description: `A${String.fromCharCode(0x2014)}B` });
  const duplicateId = { ...clone(base), order: 56 };
  const duplicateOrder = { ...clone(base), id: "same-order" };
  const reversed = [...course(2)].reverse();

  const loadWarnings = [];
  let loaded;
  assert.doesNotThrow(() => {
    loaded = engine.loadLessons([
      ...data.LESSONS, null, "nonsense", 42, missingQuestions, badPoint, noFurigana, noFeedback,
      badAnswer, badBlock, badTable, oneSound, emDash, duplicateId, duplicateOrder, ...reversed
    ], { warn: (message) => loadWarnings.push(message) });
  }, "malformed lessons never throw");
  assert.deepEqual(loaded.map((lesson) => lesson.id), ["wa-topic", "desu", "ka-question", "no-possession", "ko-so-a-do", "kore-kono", "koko-soko-asoko", "dare-no", "mo-also", "janai", "ne-yo", "o-go-prefix", "masu-masen", "verb-groups", "wo-object", "de-place", "ni-he", "time-ni", "masen-ka", "frequency", "word-order", "aru-iru", "position-words", "douyatte-kata", "counters", "unit-review", "deshita", "mashita", "to-and-with", "mo-particles", "duration", "takusan", "soshite-shikashi", "i-adjectives", "i-negative", "i-past", "ii-yoi", "na-adjectives", "adjective-noun", "suki-kirai", "totemo-amari", "adjective-adverb", "te-form-ru", "te-form-u", "te-linking", "mae-ni-before", "te-kudasai", "temo-ii", "tewa-ikenai", "teiru-now", "teiru-habit", "teiru-state", "teiru-wearing", "teiru-past", "dictionary-form", "nai-form", "plain-da", "naa-feeling", "to-omoimasu", "to-itte-imashita", "ta-form", "nakatta", "datta", "toki-when", "mou-mada", "ta-koto-ga-aru", "tari-tari", "yori", "hou-ga", "dochira", "hodo-not-as", "ichiban", "adjective-no", "ku-naru", "ni-naru", "naru-suru", "tai", "hoshii", "tsumori", "hou-ga-ii", "kara-reason", "wants-review", "deshou-darou", "ndesu", "no-question", "tte-quotation", "explaining-review", "ta-relative", "ga-no-subject", "ga-aru-modifier", "no-nominaliser", "koto-nominaliser", "describing-review", "ageru", "kureru", "morau", "giving-review", "kute-de", "kute-chains", "naide-without", "kedo-ga", "keredomo", "linking-review", "nakuteha-ikenai", "nakuteha-naranai", "naito-ikenai", "nakutemo-ii", "nakucha", "cha-dame", "obligation-review", "nanika", "dareka-daremo", "made-verb", "sugiru-kekkou", "degree-review", "lesson-1", "lesson-2"],
    "only valid lessons load, in order");
  assert.equal(loadWarnings.length, 14, "each skipped lesson is reported once");
  assert.ok(loadWarnings.some((message) => message.includes("unknown type")), "an unknown block type is reported");
  assert.ok(loadWarnings.some((message) => message.includes("one cell per column")), "a short table row is reported");
  assert.ok(loadWarnings.some((message) => message.includes("2 to 4 items")), "a single sound card is reported");
  assert.ok(loadWarnings.some((message) => message.includes("not-a-point")), "the warning names the problem");
  assert.ok(loadWarnings.some((message) => message.includes("needs furigana")));
  assert.ok(loadWarnings.some((message) => message.includes("no feedback")));
  assert.ok(loadWarnings.some((message) => message.includes("em dash")));
  assert.ok(loadWarnings.some((message) => message.includes("already used")));
  assert.deepEqual(engine.loadLessons(undefined), [], "missing data loads as no lessons");
  // Loading in steps gives the same lessons and the same warnings.
  const stepWarnings = [];
  const mixed = [...data.LESSONS, null, "nonsense", missingQuestions, badPoint, duplicateId, duplicateOrder, ...reversed];
  const inSteps = engine.loadLessonsInSteps(mixed, { warn: (message) => stepWarnings.push(message) }, 7);
  pendingChecks.push(inSteps.then((stepped) => {
    const plainWarnings = [];
    assert.deepEqual(stepped, engine.loadLessons(mixed, { warn: (message) => plainWarnings.push(message) }), "loading in steps keeps the same lessons");
    assert.deepEqual(stepWarnings, plainWarnings, "and reports the same problems");
    assert.ok(Object.isFrozen(stepped));
  }));
  assert.deepEqual(engine.validateLesson(base), []);
}

// ---- Units and lesson length ----------------------------------------------------
{
  const shipped = engine.loadLessons(data.LESSONS);
  const groups = engine.groupByUnit(shipped, data.UNITS);
  assert.deepEqual(groups.map((group) => group.unit.id), ["first-sentences", "pointing-and-asking", "everyday-actions", "plans-habits-places", "the-past", "describing-things", "te-form", "te-iru", "casual-speech", "casual-past", "comparing-changing", "wants-plans-advice", "guessing-explaining", "describing-sentences", "giving-receiving", "linking-contrasting", "must-dont-have-to", "someone-until-too-much"], "lessons are grouped by unit, in unit order");
  assert.deepEqual(groups[0].lessons.map((lesson) => lesson.id), ["wa-topic", "desu", "ka-question", "no-possession"]);
  const loose = { ...clone(base), id: "no-unit", order: 90 };
  delete loose.unit;
  const looseGroups = engine.groupByUnit([...shipped, loose], data.UNITS);
  assert.equal(looseGroups.at(-1).unit, null, "a lesson without a unit is listed last");
  const units = new Set(data.UNITS.map((unit) => unit.id));
  assert.ok(engine.validateLesson({ ...clone(base), unit: "nowhere" }, { knownUnit: (id) => units.has(id) })
    .some((error) => error.includes("unknown unit")), "an unknown unit is rejected");
  assert.equal(engine.MAX_SECTIONS, 7);
  assert.equal(engine.MAX_QUESTIONS, 10);
  const long = clone(base);
  long.practice.questions = Array.from({ length: 10 }, (_, index) => ({ ...clone(base.practice.questions[index % 5]), id: `long-${index}` }));
  assert.deepEqual(engine.validateLesson(long), [], "a deeper lesson may have 10 questions");
  long.practice.questions.push({ ...clone(base.practice.questions[0]), id: "long-10" });
  assert.ok(engine.validateLesson(long).some((error) => error.includes("3 to 10")), "but not 11");
}

// ---- Unlock rule ----------------------------------------------------------------
{
  const lessons = engine.loadLessons(course(8));
  const fresh = engine.normaliseProgress(null);
  const open = (value) => engine.lessonStates(lessons, value).map((row) => row.unlocked);
  let states = engine.lessonStates(lessons, fresh);
  assert.deepEqual(open(fresh), [true, false, false, false, false, false, false, false], "a fresh install opens only the first lesson");
  assert.deepEqual(states.map((row) => row.lessonsToUnlock), [0, 1, 2, 3, 4, 5, 6, 7],
    "a locked lesson says how many more lessons to complete");
  assert.equal(engine.isUnlocked(lessons, fresh, "lesson-2"), false);

  const failed = { correct: 7, total: 10, percent: 70, missedQuestionIds: [], missedPointIds: [] };
  const score = { correct: 8, total: 10, percent: 80, missedQuestionIds: [], missedPointIds: [] };
  let progress = engine.recordAttempt(fresh, "lesson-1", failed, { now: 500 });
  assert.deepEqual(open(progress).slice(0, 2), [true, false], "a quiz below the pass mark does not complete the lesson");
  assert.deepEqual([progress.lessons["lesson-1"].completed, progress.lessons["lesson-1"].attempts, progress.lessons["lesson-1"].bestCorrect],
    [false, 1, 7], "but it counts as an attempt and keeps the best score");
  progress = engine.recordAttempt(progress, "lesson-1", score, { now: 1000 });
  assert.deepEqual(open(progress).slice(0, 3), [true, true, false], "passing a lesson's quiz, 8 of 10, completes it and opens the next");
  assert.equal(engine.isUnlocked(lessons, progress, "lesson-2"), true);
  progress = engine.recordAttempt(progress, "lesson-1", score, { now: 2000 });
  assert.deepEqual(open(progress).slice(0, 3), [true, true, false], "redoing a lesson does not open more");
  progress = engine.recordAttempt(progress, "lesson-3", score, { now: 3000 });
  assert.deepEqual(open(progress), [true, true, true, true, false, false, false, false],
    "a lesson completed out of turn opens the one after it, not the gap before it");
  ["lesson-2", "lesson-4", "lesson-5", "lesson-6", "lesson-7"].forEach((id, index) => {
    progress = engine.recordAttempt(progress, id, score, { now: 4000 + index });
  });
  states = engine.lessonStates(lessons, progress);
  assert.ok(states.every((row) => row.unlocked));

  // Completed lessons stay open if new lessons are inserted before them.
  const longer = engine.loadLessons([...course(8), ...course(4).map((lesson, index) => ({ ...lesson, id: `early-${index}`, order: index + 1 }))]);
  const late = engine.recordAttempt(fresh, "lesson-8", score);
  const lateState = engine.lessonStates(longer, late).find((row) => row.lesson.id === "lesson-8");
  assert.equal(lateState.unlocked, true, "a completed lesson is always open");
  assert.equal(engine.completedCount(lessons, { lessons: { "gone-lesson": { completed: true } } }), 0,
    "only lessons that exist count toward unlocking");
}

// ---- Quiz scoring and retrying missed questions ----------------------------------------
{
  const lesson = engine.loadLessons(data.LESSONS).find((row) => row.id === "ko-so-a-do");
  const questions = lesson.practice.questions;
  const [first, second, third] = questions;
  const right = engine.judge(first, first.answer);
  assert.equal(right.correct, true);
  assert.equal(right.message, first.correct, "a correct answer reinforces the rule");
  assert.equal(right.rule, "");
  const wrongIndex = first.answer === 0 ? 1 : 0;
  const wrong = engine.judge(first, wrongIndex);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.message, first.choices[wrongIndex].feedback, "a wrong answer explains that choice");
  assert.equal(wrong.rule, first.rule, "and states the rule");
  assert.equal(wrong.pointId, first.pointIds[0]);
  assert.equal(wrong.confusedPointId, first.choices[wrongIndex].pointId, "the chosen form is recorded as a confusion");
  assert.equal(engine.judge(first, 9), null, "an impossible choice is ignored");
  const fallback = clone(first);
  delete fallback.choices[wrongIndex].feedback;
  fallback.explain = "General feedback.";
  assert.equal(engine.judge(fallback, wrongIndex).message, "General feedback.", "general feedback covers a choice without its own");

  const answers = questions.map((question, index) => ({
    questionId: question.id,
    choiceIndex: index < 2 ? (question.answer + 1) % question.choices.length : question.answer
  }));
  const score = engine.scoreAnswers(questions, answers);
  assert.equal(score.correct, questions.length - 2);
  assert.equal(score.total, questions.length);
  assert.equal(score.percent, Math.round(((questions.length - 2) / questions.length) * 100));
  assert.deepEqual(score.missedQuestionIds, [first.id, second.id]);
  assert.ok(score.missedPointIds.includes(first.pointIds[0]) && score.missedPointIds.includes(second.pointIds[0]),
    "missed questions name the grammar points behind them");
  assert.equal(engine.scoreAnswers(questions, []).correct, 0, "unanswered questions count as missed");

  const retry = engine.questionsForRun(lesson, [third.id, first.id]);
  assert.deepEqual(retry.map((question) => question.id), [first.id, third.id], "retrying missed questions keeps lesson order");
  assert.equal(engine.questionsForRun(lesson).length, questions.length, "a full run uses every question");

  const order = engine.choiceOrder(questions[4], 3);
  assert.deepEqual([...order].sort(), questions[4].choices.map((choice, index) => index), "choice order is a permutation");
  assert.deepEqual(engine.choiceOrder(questions[4], 3), order, "and stable for one attempt");
}

// ---- Saved progress ---------------------------------------------------------------
{
  const empty = engine.normaliseProgress(null);
  assert.deepEqual(empty, { version: 1, lessons: {}, units: {} });
  assert.deepEqual(engine.normaliseProgress([1, 2]), empty, "an array is not progress");

  const messy = engine.normaliseProgress({
    settings: { furigana: false },
    lessons: {
      "kore-kono": { completed: 1, attempts: -3, bestCorrect: 9, bestTotal: 5, lastMissedQuestionIds: ["kore-kono-2", "Bad Id", "kore-kono-2"], lastMissedPointIds: ["kore", "nope"] },
      "future-lesson": { completed: true, attempts: 2, bestCorrect: 4, bestTotal: 4 },
      "BAD ID": { completed: true },
      "__proto__": { completed: true }
    }
  });
  assert.ok(!("settings" in messy), "the old furigana setting is dropped: furigana are always on");
  assert.deepEqual(Object.keys(messy.lessons).sort(), ["future-lesson", "kore-kono"], "malformed ids are dropped, unknown lessons kept");
  assert.equal(messy.lessons["kore-kono"].completed, true);
  assert.equal(messy.lessons["kore-kono"].attempts, 0, "negative counts clamp to zero");
  assert.equal(messy.lessons["kore-kono"].bestCorrect, 5, "a best score cannot exceed its question count");
  assert.deepEqual(messy.lessons["kore-kono"].lastMissedQuestionIds, ["kore-kono-2"]);
  assert.deepEqual(messy.lessons["kore-kono"].lastMissedPointIds, ["kore"]);
  assert.deepEqual(engine.normaliseProgress(messy), messy, "normalising twice changes nothing");

  const full = { correct: 4, total: 5, percent: 80, missedQuestionIds: ["kore-kono-1"], missedPointIds: ["kono", "kore"] };
  let progress = engine.recordAttempt(empty, "kore-kono", full, { now: 100 });
  let record = progress.lessons["kore-kono"];
  assert.deepEqual([record.completed, record.attempts, record.bestCorrect, record.bestTotal, record.firstCompletedAt],
    [true, 1, 4, 5, 100], "a passed quiz saves completion, attempt and best score");
  progress = engine.recordAttempt(progress, "kore-kono", { ...full, correct: 2, missedQuestionIds: ["kore-kono-1", "kore-kono-2", "kore-kono-3"] }, { now: 200 });
  record = progress.lessons["kore-kono"];
  assert.deepEqual([record.completed, record.attempts, record.bestCorrect, record.lastCorrect, record.firstCompletedAt, record.lastCompletedAt],
    [true, 2, 4, 2, 100, 100], "a later failed quiz keeps the lesson complete and the best score");
  progress = engine.recordAttempt(progress, "kore-kono", { correct: 1, total: 1, percent: 100, missedQuestionIds: [], missedPointIds: [] }, { kind: "missed" });
  record = progress.lessons["kore-kono"];
  assert.deepEqual([record.attempts, record.bestCorrect, record.missedPractice, record.lastMissedQuestionIds],
    [2, 4, 1, []], "practising missed questions does not count as an attempt or change the best score");
  progress = engine.recordAttempt(progress, "kore-kono", { correct: 5, total: 5, percent: 100, missedQuestionIds: [], missedPointIds: [] });
  assert.equal(progress.lessons["kore-kono"].bestCorrect, 5, "a better score replaces the best");
  assert.equal(engine.recordFor(progress, "missing").completed, false, "a lesson without a record starts fresh");

  // A backup holds the stored object as JSON; restoring it gives the same progress.
  const restored = engine.normaliseProgress(JSON.parse(JSON.stringify({ data: { lessons: progress } })).data.lessons);
  assert.deepEqual(restored, progress, "lesson progress survives a backup and restore");
}

// ---- Lesson evidence feeds Grammar Practice ---------------------------------------------
{
  // A point that was solid in practice...
  let stats = null;
  for (let day = 1; day <= 4; day += 1) {
    stats = practice.recordAnswer(stats, "form", { correct: true, firstPass: true, responseMs: 900, dateKey: `2026-10-0${day}` });
  }
  assert.equal(practice.isWeak(stats), false);
  // ...is missed once in a lesson.
  stats = practice.recordAnswer(stats, "lesson", { correct: false, firstPass: true, responseMs: 900, dateKey: "2026-10-16", confusedPointId: "kore" });
  assert.equal(stats.modes.lesson.incorrect, 1, "lesson answers are their own evidence mode");
  assert.equal(stats.lessonRepairDue, true);
  assert.ok(stats.lastMissedAt > 0, "the miss time is kept for later spacing");
  assert.equal(stats.confusions.kore, 1);
  assert.equal(practice.isWeak(stats), true, "one lesson mistake puts the point in the repair round");
  stats = practice.recordAnswer(stats, "form", { correct: true, firstPass: true, responseMs: 900, dateKey: "2026-10-17" });
  assert.equal(stats.lessonRepairDue, false, "a later correct answer repairs it");
  assert.equal(practice.isWeak(stats), false);
  // Within one run, a right answer after the miss doesn't repair it, and a
  // right second try never does; a right first answer in a later run does.
  let run = practice.recordAnswer(null, "lesson", { correct: false, firstPass: true, responseMs: 900, dateKey: "2026-10-16", runId: "lesson-1" });
  run = practice.recordAnswer(run, "lesson", { correct: true, firstPass: true, responseMs: 900, dateKey: "2026-10-16", runId: "lesson-1" });
  assert.equal(run.lessonRepairDue, true, "a right answer later in the same quiz leaves the miss to review");
  run = practice.recordAnswer(run, "lesson", { correct: true, firstPass: false, responseMs: 900, dateKey: "2026-10-16", runId: "practice-2" });
  assert.equal(run.lessonRepairDue, true, "a right second try doesn't clear it");
  run = practice.recordAnswer(run, "lesson", { correct: true, firstPass: true, responseMs: 900, dateKey: "2026-10-17", runId: "practice-3" });
  assert.equal(run.lessonRepairDue, false, "a right first answer in a later run does");
  assert.equal(practice.normaliseStats({ repairRun: 5 }).repairRun, "5", "the repair's run is kept as text");
  assert.equal(practice.normaliseStats({ lessonRepairDue: "yes" }).lessonRepairDue, true);
  assert.equal(practice.normaliseStats(null).modes.lesson.shown, 0, "older saved stats gain an empty lesson mode");
  const practiceMiss = practice.recordAnswer(null, "form", { correct: false, firstPass: true, responseMs: 900, dateKey: "2026-10-16" });
  assert.equal(practiceMiss.lessonRepairDue, false, "practice mistakes keep their existing repair rules");
  // A point missed many times leaves the review list once it's answered
  // right on the first try, however long its record of misses.
  let shaky = null;
  for (let miss = 0; miss < 5; miss += 1) shaky = practice.recordAnswer(shaky, "lesson", { correct: false, firstPass: true, responseMs: 900, dateKey: "2026-10-16" });
  assert.equal(practice.isWeak(shaky), true);
  shaky = practice.recordAnswer(shaky, "lesson", { correct: true, firstPass: false, responseMs: 900, dateKey: "2026-10-16" });
  shaky.lastMissedAt -= 1;
  assert.equal(practice.isWeak(shaky), true, "a right second try doesn't clear it");
  shaky = practice.recordAnswer(shaky, "lesson", { correct: true, firstPass: true, responseMs: 900, dateKey: "2026-10-17" });
  shaky.lastMissedAt -= 1;
  assert.equal(practice.isWeak(shaky), false, "a right first try clears it, despite five lifetime misses");
}

// ---- Dictionary links ---------------------------------------------------------------
{
  const lessons = engine.loadLessons(data.LESSONS);
  assert.deepEqual(engine.lessonsForPoint(lessons, "kono").map((lesson) => lesson.id), ["ko-so-a-do", "kore-kono"]);
  assert.ok(engine.examplesForPoint(lessons, "asoko").length >= 1);
  assert.deepEqual(engine.examplesForPoint(lessons, "dore").map(({ example }) => engine.plainText(example.ja)),
    ["どれですか。", "どれが私のですか。"], "dictionary examples come from linked table rows and example lists");
  assert.deepEqual(engine.lessonsForPoint(lessons, "no-such-point"), []);
  assert.ok(engine.examplesForPoint(lessons, "topic-wa").some(({ example }) => engine.plainText(example.ja) === "私は学生です。"),
    "a breakdown's sentence is a dictionary example too");
  const desu = data.LESSONS.find((lesson) => lesson.id === "desu");
  const firstBlock = (lesson, type) => lesson.sections.flatMap((section) => section.blocks).find((block) => block.type === type);
  const badCards = clone(desu);
  firstBlock(badCards, "cards").items.splice(1);
  const badTone = clone(desu);
  firstBlock(badTone, "breakdown").parts[0].tone = "loud";
  const noSentence = clone(desu);
  delete firstBlock(noSentence, "breakdown").sentence;
  assert.ok(engine.validateLesson(badCards).some((error) => error.includes("2 to 4 cards")), "a single overview card is rejected");
  assert.ok(engine.validateLesson(badTone).some((error) => error.includes("unknown tone")), "an unknown colour role is rejected");
  assert.ok(engine.validateLesson(noSentence).some((error) => error.includes("sentence is missing")), "a breakdown needs its sentence");
}

// ---- Pass mark --------------------------------------------------------------------
{
  assert.equal(engine.PASS_PERCENT, 80);
  assert.deepEqual([10, 25, 5, 3].map((total) => engine.passMark(total)), [8, 20, 4, 3], "the pass mark is 80 percent, rounded up");
  assert.equal(engine.isPass({ correct: 8, total: 10 }), true);
  assert.equal(engine.isPass({ correct: 7, total: 10 }), false);
  assert.equal(engine.isPass({ correct: 0, total: 0 }), false, "an empty quiz never passes");
}

// ---- Unit tests -------------------------------------------------------------------
{
  const lessons = engine.loadLessons(data.LESSONS);
  const warnings = [];
  const tests = engine.loadUnitTests(data.UNIT_TESTS, lessons, { warn: (message) => warnings.push(message) });
  assert.deepEqual(warnings, [], "the shipped unit tests are valid");
  assert.deepEqual([...tests.keys()], data.UNITS.map((unit) => unit.id), "every unit has a test");

  // Each unit draws 50 questions, spread evenly over its lessons, from the
  // lesson quizzes and the unit's own questions.
  let seed = 7;
  const random = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (const unit of data.UNITS) {
    const pool = engine.unitTestPool(unit.id, lessons, tests.get(unit.id));
    const unitLessons = lessons.filter((lesson) => lesson.unit === unit.id);
    assert.deepEqual(pool.map((group) => group.lesson.id), unitLessons.map((lesson) => lesson.id));
    const drawn = engine.drawUnitTest(pool, { random });
    assert.equal(drawn.length, engine.UNIT_TEST_LENGTH, `${unit.id} draws 50 questions`);
    assert.equal(new Set(drawn.map((question) => question.id)).size, drawn.length, "no question appears twice");
    const lessonOf = (question) => pool.find((group) => group.questions.includes(question)).lesson.id;
    const counts = unitLessons.map((lesson) => drawn.filter((question) => lessonOf(question) === lesson.id).length);
    assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `${unit.id} spreads the test evenly: ${counts}`);
    assert.ok(counts.every((value, index) => index === 0 || value <= counts[index - 1]), "earlier lessons take any remainder");
  }
  // Unit 4's test is longer and mixes in the lessons' practice exercises.
  const unit4 = engine.unitTestSettings(data.UNIT_TESTS, "plans-habits-places");
  assert.deepEqual(unit4, { length: 50, practice: true });
  assert.deepEqual(engine.unitTestSettings(data.UNIT_TESTS, "first-sentences"), { length: 50, practice: true });
  assert.deepEqual(engine.unitTestSettings([{ unit: "pointing-and-asking" }], "pointing-and-asking"), { length: 50, practice: false }, "a unit without practice: true keeps quiz questions only");
  const unit4Pool = engine.unitTestPool("plans-habits-places", lessons, tests.get("plans-habits-places"), unit4);
  const unit4Test = engine.drawUnitTest(unit4Pool, { length: unit4.length, random });
  assert.equal(unit4Test.length, 50);
  assert.ok(unit4Test.some((item) => engine.EXERCISE_TYPES.includes(item.type)) && unit4Test.some((item) => item.format), "the test mixes quiz questions and exercises");
  const unit4Counts = unit4Pool.map((group) => unit4Test.filter((item) => group.questions.includes(item)).length);
  assert.ok(Math.max(...unit4Counts) - Math.min(...unit4Counts) <= 1, "and still spreads them evenly over the lessons");
  assert.equal(engine.passMark(50, engine.UNIT_PASS_PERCENT), 30, "a unit test passes with 30 of 50");
  assert.equal(engine.passMark(10), 8, "a lesson quiz still needs 8 of 10");
  const exercise = lessons.find((lesson) => lesson.id === "masen-ka").exercises.find((row) => row.type === "particle");
  const judged = engine.judgeParticle(exercise, [["を", "に", "で"].find((tile) => !exercise.blanks[0].answers.includes(tile))]);
  assert.equal(engine.scoreAnswers([exercise], [{ questionId: exercise.id, result: judged }]).correct, 0, "a judged exercise scores with the quiz questions");
  const tiny = engine.drawUnitTest([{ questions: [{ id: "a" }, { id: "b" }] }, { questions: [{ id: "c" }] }], { random });
  assert.deepEqual(tiny.map((question) => question.id).sort(), ["a", "b", "c"], "a small pool gives every question once");

  // A unit test opens once every lesson in its unit is complete.
  const pass = { correct: 10, total: 10, percent: 100, missedQuestionIds: [], missedPointIds: [] };
  let progress = engine.normaliseProgress(null);
  let units = engine.unitStates(data.UNITS, lessons, progress);
  assert.deepEqual(units.map((row) => [row.unit.id, row.unlocked, row.lessonsToUnlock]),
    [["first-sentences", false, 4], ["pointing-and-asking", false, 8], ["everyday-actions", false, 6], ["plans-habits-places", false, 8], ["the-past", false, 7], ["describing-things", false, 9], ["te-form", false, 7], ["te-iru", false, 5], ["casual-speech", false, 6], ["casual-past", false, 7], ["comparing-changing", false, 9], ["wants-plans-advice", false, 6], ["guessing-explaining", false, 5], ["describing-sentences", false, 6], ["giving-receiving", false, 4], ["linking-contrasting", false, 6], ["must-dont-have-to", false, 7], ["someone-until-too-much", false, 5]]);
  ["wa-topic", "desu", "ka-question", "no-possession"].forEach((id) => {
    progress = engine.recordAttempt(progress, id, pass);
  });
  units = engine.unitStates(data.UNITS, lessons, progress);
  assert.equal(units[0].unlocked, true, "completing a unit's lessons opens its test");
  assert.equal(units[1].unlocked, false);

  progress = engine.recordUnitTest(progress, "first-sentences", { correct: 29, total: 50 }, { now: 10 });
  let record = engine.unitRecordFor(progress, "first-sentences");
  assert.deepEqual([record.passed, record.attempts, record.bestCorrect, record.lastTakenAt], [false, 1, 29, 10], "29 of 50 does not pass");
  progress = engine.recordUnitTest(progress, "first-sentences", { correct: 30, total: 50 }, { now: 20 });
  progress = engine.recordUnitTest(progress, "first-sentences", { correct: 12, total: 50 }, { now: 30 });
  record = engine.unitRecordFor(progress, "first-sentences");
  assert.deepEqual([record.passed, record.firstPassedAt, record.attempts, record.bestCorrect, record.lastCorrect],
    [true, 20, 3, 30, 12], "30 of 50 passes, and a later lower score keeps the pass and the best");
  assert.deepEqual(engine.normaliseProgress(JSON.parse(JSON.stringify(progress))), progress, "unit results survive a backup and restore");
  assert.equal(engine.normaliseProgress({ units: { "BAD ID": { passed: true } } }).units["BAD ID"], undefined, "malformed unit ids are dropped");

  // A unit test question must name a lesson in its unit and test its point.
  const bad = clone(data.UNIT_TESTS);
  bad[0].questions[0].lesson = "ne-yo";
  bad[0].questions[1].pointIds = ["particle-mo"];
  bad[0].questions[2].id = "wa-topic-1";
  const badWarnings = [];
  const loaded = engine.loadUnitTests(bad, lessons, { warn: (message) => badWarnings.push(message) });
  assert.equal(loaded.get("first-sentences").length, data.UNIT_TESTS[0].questions.length - 3, "invalid unit test questions are skipped");
  assert.ok(badWarnings[0].includes("must name a lesson in its unit"));
  assert.ok(badWarnings[1].includes("must test a point its lesson teaches"));
  assert.ok(badWarnings[2].includes("is already used"));
}

// ---- Practice exercises ------------------------------------------------------------
{
  const lesson = data.LESSONS.find((item) => item.id === "masen-ka");
  const byType = (type) => lesson.exercises.filter((exercise) => exercise.type === type);
  assert.deepEqual(engine.validateLesson(lesson), [], "the shipped exercises are valid");

  // Particle gaps: every gap must be right; a wrong one explains itself and
  // records the confusion with the particle's own point.
  const twoGaps = byType("particle").find((exercise) => exercise.blanks.length === 2 && exercise.blanks[0].answers[0] === "で");
  const right = engine.judgeParticle(twoGaps, ["で", "を"]);
  assert.equal(right.correct, true);
  assert.equal(engine.plainText(right.answerText), "図書館で日本語をべんきょうしませんか。");
  const wrong = engine.judgeParticle(twoGaps, ["に", "を"]);
  assert.deepEqual([wrong.correct, wrong.blanks.map((blank) => blank.correct)], [false, [false, true]]);
  assert.equal(wrong.message, twoGaps.blanks[0].feedback["に"], "a wrong particle gets its own feedback");
  assert.equal(wrong.confusedPointId, "ni-core", "and is recorded as a confusion with に");
  assert.equal(engine.plainText(wrong.givenText), "図書館に日本語をべんきょうしませんか。");
  assert.equal(engine.judgeParticle(twoGaps, ["で"]), null, "every gap needs a pick");
  const either = byType("particle").find((exercise) => exercise.blanks[0].answers.includes("へ"));
  assert.ok(engine.judgeParticle(either, ["に"]).correct && engine.judgeParticle(either, ["へ"]).correct, "a gap can accept more than one particle");
  const none = byType("particle").find((exercise) => exercise.blanks[0].answers.includes(""));
  assert.ok(engine.particleTiles(none).includes(""), "the No particle tile appears when a gap needs it");
  assert.ok(!engine.particleTiles(either).includes(""), "and only then");
  // One tile per number key (1–9 and 0): never more than ten, and the
  // answers always stay.
  byType("particle").forEach((exercise) => {
    const tiles = engine.particleTiles(exercise);
    assert.ok(tiles.length <= 10, `${exercise.id} offers at most ten tiles`);
    exercise.blanks.forEach((blank) => assert.ok(blank.answers.some((answer) => tiles.includes(answer)), `${exercise.id} keeps its answer among the tiles`));
  });

  // Ordering: the natural order and any listed alternative pass; decoys and
  // a verb that isn't last explain what went wrong.
  const order = byType("order").find((exercise) => exercise.also && exercise.decoys);
  assert.equal(engine.judgeOrder(order, [0, 1, 2]).correct, true);
  assert.equal(engine.judgeOrder(order, order.also[0]).correct, true, "an accepted alternative order passes");
  const withDecoy = engine.judgeOrder(order, [0, 3, 2]);
  assert.equal(withDecoy.correct, false);
  assert.ok(withDecoy.message.startsWith("One of your pieces doesn't belong"), "a decoy is pointed out");
  const lateEnding = engine.judgeOrder(order, [0, 2, 1]).message;
  assert.ok(lateEnding.startsWith("Those are the right pieces") && lateEnding.includes("The ending (the verb, adjective or です) goes last."), "a misplaced ending is pointed out");
  assert.ok(!lateEnding.includes(order.explain), "an order mistake isn't explained with the decoy's note");
  // A noun phrase has no ending to keep last: the note names the order instead.
  const phrase = { id: "phrase-x1", type: "order", tiles: ["[日本語|にほんご]の", "しんぶん"], explain: "の links the nouns.", correct: "[日本語|にほんご]のしんぶん", rule: "A の B.", pointIds: ["no-possession"] };
  const swapped = engine.judgeOrder(phrase, [1, 0]).message;
  assert.ok(!swapped.includes("goes last") && swapped.includes(`Here, ${phrase.tiles[0]} comes before ${phrase.tiles[1]}.`), "a swapped noun phrase names the order");
  assert.ok(engine.judgeOrder(order, [0, 1]).message.startsWith("Use every piece"), "a missing piece is pointed out");

  // Find and fix: both steps must be right.
  const fix = byType("fix")[0];
  assert.equal(engine.judgeFix(fix, fix.wrong, fix.answer).correct, true);
  const missedPart = engine.judgeFix(fix, (fix.wrong + 1) % fix.parts.length, fix.answer);
  assert.deepEqual([missedPart.correct, missedPart.found, missedPart.fixed], [false, false, true], "spotting the wrong part counts");
  assert.ok(missedPart.message.includes("Your fix was right"));
  const badFix = engine.judgeFix(fix, fix.wrong, (fix.answer + 1) % fix.choices.length);
  assert.equal(badFix.message, fix.choices[(fix.answer + 1) % fix.choices.length].feedback);

  // Validation catches the shapes that would break the page.
  const broken = clone(lesson);
  const firstOf = (type) => broken.exercises.find((exercise) => exercise.type === type);
  firstOf("particle").blanks.push({ answers: ["に"] });
  firstOf("order").also = [[0, 0, 1]];
  const brokenFix = firstOf("fix");
  brokenFix.choices[1].text = brokenFix.parts[brokenFix.wrong];
  broken.exercises.push({ ...clone(lesson.exercises[1]) });
  const errors = engine.validateLesson(broken);
  assert.ok(errors.some((error) => error.includes("one blank entry for each")));
  assert.ok(errors.some((error) => error.includes("must use every tile once")));
  assert.ok(errors.some((error) => error.includes("offers the mistake itself")));
  assert.ok(errors.some((error) => error.includes("repeats an exercise id")));

  // Practice keeps its own record and never completes a lesson.
  let progress = engine.recordPractice(engine.normaliseProgress(null), "masen-ka", { correct: 10, total: 14 }, { now: 5 });
  progress = engine.recordPractice(progress, "masen-ka", { correct: 8, total: 14 }, { now: 6 });
  const record = engine.recordFor(progress, "masen-ka");
  assert.deepEqual([record.completed, record.practiceAttempts, record.practiceBestCorrect, record.lastPracticedAt], [false, 2, 10, 6]);
  assert.deepEqual(engine.normaliseProgress(JSON.parse(JSON.stringify(progress))), progress, "practice progress survives a backup");
}

// ---- Lessons home ---------------------------------------------------------------
{
  const lessons = engine.loadLessons(data.LESSONS);
  assert.deepEqual([1, 6, 7, 23].map(engine.lessonColour), ["indigo", "amber", "indigo", "teal"], "lesson colours repeat every six lessons");
  assert.ok(lessons.every((lesson) => lesson.glyph), "every shipped lesson has a glyph for its tile");

  const done = (ids, units = {}) => engine.normaliseProgress({
    version: 1,
    lessons: Object.fromEntries(ids.map((id) => [id, { completed: true, attempts: 1, bestCorrect: 10, bestTotal: 10 }])),
    units
  });
  const ids = lessons.map((lesson) => lesson.id);

  // A fresh start: Unit 1 is begun and every later unit waits for it.
  let overview = engine.unitOverview(data.UNITS, lessons, done([]));
  assert.deepEqual(overview.map((row) => row.state), ["progress", "locked", "locked", "locked", "locked", "locked", "locked", "locked", "locked", "locked", "locked", "locked", "locked", "locked", "locked", "locked", "locked", "locked"]);
  assert.deepEqual([overview[0].upNext, overview[1].waitsForUnit, overview[2].waitsForUnit], ["wa-topic", "first-sentences", "pointing-and-asking"]);
  assert.deepEqual(engine.suggestNext(overview).lesson.lesson.id, "wa-topic");

  // Unit 1's lessons are done: Unit 2 still waits for its test.
  overview = engine.unitOverview(data.UNITS, lessons, done(ids.slice(0, 4)));
  assert.deepEqual([overview[0].state, overview[1].state], ["ready", "locked"]);
  let step = engine.suggestNext(overview);
  assert.deepEqual([step.type, step.unit.unit.id], ["test", "first-sentences"]);
  // Passing it opens Unit 2.
  const unitOnePassed = { "first-sentences": { attempts: 1, passed: true } };
  overview = engine.unitOverview(data.UNITS, lessons, done(ids.slice(0, 4), unitOnePassed));
  assert.deepEqual([overview[0].state, overview[1].state, overview[2].state], ["complete", "progress", "locked"]);
  step = engine.suggestNext(overview);
  assert.deepEqual([step.type, step.lesson.lesson.id], ["lesson", "ko-so-a-do"]);
  assert.equal(engine.isUnlocked(lessons, done(ids.slice(0, 4)), "ko-so-a-do"), false, "a unit's lessons wait for the unit before it");
  assert.equal(engine.isUnlocked(lessons, done(ids.slice(0, 4)), "ko-so-a-do", { hasTest: () => false }), true, "a unit without a test is complete with its lessons");

  // A passed test completes the unit; with every lesson done, the first test
  // still to pass is next, and then nothing is.
  overview = engine.unitOverview(data.UNITS, lessons, done(ids, { "first-sentences": { attempts: 1, passed: true } }));
  assert.deepEqual(overview.map((row) => row.state), ["complete", "ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready"]);
  assert.equal(engine.suggestNext(overview).unit.unit.id, "pointing-and-asking");
  const allPassed = Object.fromEntries(data.UNITS.map((unit) => [unit.id, { attempts: 1, passed: true }]));
  assert.deepEqual(engine.suggestNext(engine.unitOverview(data.UNITS, lessons, done(ids, allPassed))), { type: "done" });
  assert.equal(engine.unitOverview(data.UNITS, lessons, done(ids), { hasTest: () => false })[1].state, "complete", "a unit without a test completes with its lessons");

  // Review: items whose first point is a point to review, from open lessons
  // only, spread across the points.
  const items = engine.reviewItems(lessons, ["wa-topic", "desu"], ["topic-wa", "copula-desu", "object-wo"], { length: 6, random: () => 0 });
  assert.equal(items.length, 6);
  assert.ok(items.every((item) => ["topic-wa", "copula-desu"].includes(item.pointIds[0])), "only open lessons and listed points are drawn");
  assert.deepEqual([...new Set(items.map((item) => item.pointIds[0]))].sort(), ["copula-desu", "topic-wa"], "both points are covered");
  assert.deepEqual(engine.reviewItems(lessons, [], ["topic-wa"]), [], "nothing is drawn from locked lessons");
}

// Exam Practice: papers, star questions, scoring and progress.
{
  const exams = require("../src/shared/grammar-exam-engine");
  const examData = require("../src/shared/grammar-exam-data");
  const warnings = [];
  const loaded = exams.loadExams(examData, { warn: (message) => warnings.push(message) });
  assert.deepEqual(warnings, [], "the shipped papers load");
  const paper = loaded.papers[0];
  const items = exams.paperItems(paper);
  assert.deepEqual(items.map((item) => item.number), Array.from({ length: 17 }, (_, index) => index + 1), "a paper numbers 17 questions in order");
  assert.deepEqual(items.map((item) => item.kind).join(","), [...Array(9).fill("gap"), ...Array(4).fill("star"), ...Array(4).fill("passage")].join(","), "gaps, then stars, then the passage");
  assert.equal(exams.paperSeconds(paper), 17 * 60, "a minute a question");
  assert.equal(exams.passMark(17), 12, "a paper passes at 12 of 17");

  // A star question: its choices are its pieces in a shuffled order, and the
  // answer is the piece that lands on the ★.
  const star = { id: "test-star", sentence: "あ ＿＿ ★ ＿＿ ＿＿ い", pieces: ["一", "二", "三", "四"], pointIds: ["topic-wa"], explain: "x", translation: "x" };
  const starred = exams.starChoices(star);
  assert.equal(starred.starSlot, 1, "the ★ is the second slot");
  assert.equal(starred.choices[starred.answer], "二", "the answer is the second piece");
  assert.notDeepEqual(starred.choices, star.pieces, "the pieces are never listed in order");
  assert.deepEqual([...starred.choices].sort(), [...star.pieces].sort(), "every piece is a choice");

  // Scoring by question type; unanswered questions count as wrong.
  const answers = Object.fromEntries(items.map((item) => [item.number, item.answer]));
  const perfect = exams.scorePaper(items, answers);
  assert.equal(perfect.correct, 17, "all right");
  assert.deepEqual(perfect.missedPointIds, [], "nothing missed");
  delete answers[1];
  answers[10] = (items[9].answer + 1) % 4;
  const scored = exams.scorePaper(items, answers);
  assert.equal(scored.correct, 15, "two wrong");
  assert.equal(scored.unanswered, 1, "one unanswered");
  assert.deepEqual(scored.byKind.gap, { correct: 8, total: 9 }, "gap score");
  assert.deepEqual(scored.byKind.star, { correct: 3, total: 4 }, "star score");
  assert.deepEqual(scored.byKind.passage, { correct: 4, total: 4 }, "passage score");
  assert.deepEqual(scored.missedPointIds, [items[0].question.pointIds[0], items[9].question.pointIds[0]], "missed points in paper order");
  assert.equal(exams.readiness(14, 17), "comfortable", "82% is comfortable");
  assert.equal(exams.readiness(11, 17), "borderline", "65% is borderline");
  assert.equal(exams.readiness(9, 17), "not-yet", "53% is not yet");

  // Progress: a fixed paper passes once and stays passed; the random paper
  // keeps scores but never passes.
  let progress = exams.recordAttempt(null, paper.id, { correct: 11, total: 17 }, { now: 1000 });
  assert.equal(exams.recordFor(progress, paper.id).passed, false, "11 of 17 does not pass");
  progress = exams.recordAttempt(progress, paper.id, { correct: 12, total: 17 }, { now: 2000 });
  progress = exams.recordAttempt(progress, paper.id, { correct: 5, total: 17 }, { now: 3000 });
  const record = exams.recordFor(progress, paper.id);
  assert.deepEqual([record.passed, record.firstPassedAt, record.attempts, record.bestCorrect, record.lastCorrect], [true, 2000, 3, 12, 5], "passed stays passed, best and last kept");
  assert.deepEqual(record.history, [
    { at: 1000, correct: 11, total: 17, passed: false },
    { at: 2000, correct: 12, total: 17, passed: true },
    { at: 3000, correct: 5, total: 17, passed: false }
  ], "every attempt is kept, each marked passed or not");
  progress = exams.recordAttempt(progress, exams.RANDOM_ID, { correct: 17, total: 17 }, { now: 4000 });
  assert.equal(exams.recordFor(progress, exams.RANDOM_ID).passed, false, "the random paper never passes");
  assert.equal(exams.recordFor(progress, exams.RANDOM_ID).bestCorrect, 17, "but keeps its score");
  assert.deepEqual(exams.normaliseProgress({ kana: true, papers: { "Bad Id": {}, [paper.id]: { attempts: -2 } } }).papers, { [paper.id]: exams.recordFor(null, "x") }, "bad ids and counts are cleaned");

  // A random paper has the same shape, from the papers and the bank.
  let seed = 1;
  const random = exams.drawRandomPaper(loaded, () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  });
  assert.equal(random.id, exams.RANDOM_ID, "the random paper's id");
  assert.equal(exams.paperItems(random).length, 17, "17 questions");
  assert.equal(new Set(exams.paperItems(random).map((item) => item.id)).size, 17, "no question twice");

  // Kana only: furigana groups become their readings.
  assert.equal(exams.kanaOnly("[私|わたし]は [学生|がくせい]です。"), "わたしは がくせいです。", "kana only");

  // A malformed paper is skipped with a warning.
  const skipped = [];
  const broken = exams.loadExams({ PAPERS: [{ ...paper, id: "broken", gaps: paper.gaps.slice(1) }], BANK: {} }, { warn: (message) => skipped.push(message) });
  assert.equal(broken.papers.length, 0, "a short paper is skipped");
  assert.ok(/needs 9 gap questions/.test(skipped[0]), "with a reason");
}

// Learn more: one page about the point, on an approved site.
{
  const ok = { source: "tofugu", url: "https://www.tofugu.com/japanese-grammar/wa-particle/" };
  assert.deepEqual(engine.learnMoreErrors(undefined), [], "a lesson may still be waiting for its link");
  assert.deepEqual(engine.learnMoreErrors(ok), [], "an approved page passes");
  assert.deepEqual(engine.learnMoreErrors({ source: "tae-kim", url: "https://guidetojapanese.org/learn/grammar/particlesintro" }), []);
  assert.ok(engine.learnMoreErrors({ source: "wikipedia", url: "https://en.wikipedia.org/wiki/Wa" })[0].includes("unapproved source"));
  assert.ok(engine.learnMoreErrors({ source: "tofugu", url: "https://imabi.org/the-particle-wa/" })[0].includes("not on Tofugu"),
    "the url must be on the named source");
  assert.ok(engine.learnMoreErrors({ source: "tofugu", url: "http://www.tofugu.com/japanese-grammar/wa-particle/" })[0].includes("https"));
  assert.ok(engine.learnMoreErrors({ source: "imabi", url: "https://imabi.org/" })[0].includes("home page"), "a home page is not a page about the point");
  assert.ok(engine.learnMoreErrors({ source: "tofugu", url: "not a url" })[0].includes("no valid url"));
  const lesson = data.LESSONS[0];
  assert.deepEqual(engine.validateLesson({ ...lesson, learnMore: ok }), [], "a lesson with a good link is valid");
  assert.ok(engine.validateLesson({ ...lesson, learnMore: { source: "blog", url: "https://example.com/wa" } }).some((error) => error.includes("Learn more")),
    "a lesson with a bad link is not");
}

Promise.all(pendingChecks).then(() => {
  process.stdout.write("Grammar lessons unit tests passed\n");
}, (error) => {
  console.error(error);
  process.exitCode = 1;
});
