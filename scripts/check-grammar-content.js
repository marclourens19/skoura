"use strict";

// Grammar content checker. Proves the course's mechanical rules hold across
// the whole course. Part of
// `npm run test:content`.
//
//   node scripts/check-grammar-content.js
//
// Fails on:
//   - any lesson, unit test or exam the engines would skip (their own checks:
//     markup, furigana, answers in range, wrong choices explained, known
//     grammar points, 3 to 10 quiz questions, unique ids);
//   - a kanji written without furigana anywhere a learner reads Japanese;
//   - a quiz or unit test using a kanji before the lessons introduce it, or an
//     exam using one the course never introduces;
//   - an exam item with no explanation;
//   - the same question twice within a unit (lesson quizzes and unit test);
//   - a Learn more link that is not an approved page, and, once every lesson
//     has one, a lesson without one.
// Reports, without failing: lessons still waiting for a Learn more link, and
// exam sentences used twice.

const lessonsEngine = require("../src/shared/grammar-lessons-engine");
const examEngine = require("../src/shared/grammar-exam-engine");
const course = require("./lib/grammar-course");

// Every lesson needs a Learn more link.
const REQUIRE_LEARN_MORE = true;

const { lessonsData, examData, grammar } = course;
const problems = [];
const notes = [];
const fail = (message) => problems.push(message);

// 1. The engines' own validation.
const warnings = [];
const lessons = lessonsEngine.loadLessons(lessonsData.LESSONS, { warn: (message) => warnings.push(message) });
if (lessons.length !== lessonsData.LESSONS.length) fail(`${lessonsData.LESSONS.length - lessons.length} lessons would be skipped`);
lessonsEngine.loadUnitTests(lessonsData.UNIT_TESTS, lessons, { warn: (message) => warnings.push(message) });
examEngine.loadExams(examData, { knownPoint: (id) => Boolean(grammar.pointById(id)), warn: (message) => warnings.push(message) });
warnings.forEach((message) => fail(message));

// 2. Furigana on every kanji a learner reads.
const texts = course.texts();
for (const text of texts) {
  if (!text.japanese) continue;
  const bare = course.bareKanji(text.text);
  if (bare.length) fail(`${text.where}: kanji without furigana (${[...new Set(bare)].join("")})`);
}

// 3. Kanji in course order. A kanji is introduced by the first unit whose
// lessons (teaching or exercises) use it.
const introducedIn = new Map();
for (const text of texts) {
  if (text.kind !== "lesson" && text.kind !== "practice") continue;
  for (const kanji of course.kanjiIn(text.text)) {
    if (!introducedIn.has(kanji) || introducedIn.get(kanji) > text.unit) introducedIn.set(kanji, text.unit);
  }
}
for (const text of texts) {
  if (text.kind === "quiz" || text.kind === "unit test") {
    const early = course.kanjiIn(text.text).filter((kanji) => !introducedIn.has(kanji) || introducedIn.get(kanji) > text.unit);
    if (early.length) fail(`${text.where}: uses ${[...new Set(early)].join("")} before the lessons introduce it`);
  } else if (text.kind === "exam") {
    const unknown = course.kanjiIn(text.text).filter((kanji) => !introducedIn.has(kanji));
    if (unknown.length) fail(`${text.where}: uses ${[...new Set(unknown)].join("")}, which the course never introduces`);
  }
}

// 4. Every exam item explains its answer.
const examItems = [
  ...examData.PAPERS.flatMap((paper) => [
    ...(paper.gaps || []).map((item) => [paper.id, item]),
    ...(paper.stars || []).map((item) => [paper.id, item]),
    ...(paper.passage?.questions || []).map((item) => [paper.id, item])
  ]),
  ...Object.entries(examData.BANK).flatMap(([kind, items]) => kind === "passages"
    ? items.flatMap((passage) => (passage.questions || []).map((item) => [`bank ${passage.id}`, item]))
    : items.map((item) => [`bank ${kind}`, item]))
];
for (const [where, item] of examItems) {
  if (!String(item.explain || "").trim()) fail(`${where} ${item.id}: no explanation`);
}

// 5. No question twice within a unit.
const squash = (value) => String(value || "").replace(/\s+/g, "");
const questionKey = (question) => [
  squash(question.prompt),
  squash(question.sentence),
  (question.choices || []).map((choice) => squash(choice.text)).sort().join("/")
].join("|");
lessonsData.UNITS.forEach((unit, index) => {
  const seen = new Map();
  const visit = (question) => {
    const key = questionKey(question);
    if (seen.has(key)) fail(`Unit ${index + 1}: ${question.id} repeats ${seen.get(key)}`);
    else seen.set(key, question.id);
  };
  lessonsData.LESSONS.filter((lesson) => lesson.unit === unit.id).forEach((lesson) => lesson.practice.questions.forEach(visit));
  (lessonsData.UNIT_TESTS.find((test) => test.unit === unit.id)?.questions || []).forEach(visit);
});
const examSentences = new Map();
const examRepeats = [];
for (const [, item] of examItems) {
  if (!item.sentence) continue;
  const key = squash(item.sentence);
  if (examSentences.has(key)) examRepeats.push(`${examSentences.get(key)} = ${item.id}`);
  else examSentences.set(key, item.id);
}
if (examRepeats.length) notes.push(`exam sentences used twice: ${examRepeats.join(", ")}`);

// 6. Spoken text. A say line is plain Japanese for the voice: no furigana
// brackets or highlights, one entry per spoken line at most, and only where
// something is said (lessons, answers, exam reviews, the Dictionary).
const speech = require("../src/shared/grammar-speech");
for (const item of course.courseSpeech()) {
  if (item.say === undefined) continue;
  if (!item.lines.length) {
    fail(`${item.where}: has a say text but nothing is said there`);
    continue;
  }
  const says = Array.isArray(item.say) ? item.say : [item.say];
  if (says.length > item.lines.length) fail(`${item.where}: say has more lines than the text`);
  says.filter((line) => line !== null).forEach((line) => {
    if (/[[\]{}|]/.test(line) || !speech.hasJapanese(line)) fail(`${item.where}: say must be plain Japanese (${line})`);
  });
}

// 7. Learn more.
const missing = [];
for (const lesson of lessonsData.LESSONS) {
  if (lesson.learnMore === undefined) {
    missing.push(lesson.order);
    continue;
  }
  lessonsEngine.learnMoreErrors(lesson.learnMore, `lesson ${lesson.order} (${lesson.id}) Learn more`).forEach(fail);
}
if (missing.length && REQUIRE_LEARN_MORE) fail(`${missing.length} lessons have no Learn more link`);
notes.push(`Learn more links: ${lessonsData.LESSONS.length - missing.length} of ${lessonsData.LESSONS.length} lessons`);

if (problems.length) {
  console.error(`Grammar content check failed (${problems.length}):\n${problems.map((line) => `  - ${line}`).join("\n")}`);
  process.exit(1);
}
console.log(`Grammar content check passed (${lessons.length} lessons, ${lessonsData.UNIT_TESTS.length} unit tests, `
  + `${examData.PAPERS.length} exam papers, ${texts.length.toLocaleString("en")} texts, ${introducedIn.size} kanji in course order).`);
notes.forEach((note) => console.log(`  ${note}`));
