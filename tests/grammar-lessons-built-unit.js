"use strict";

// Skoura loads Grammar's lessons from the checked copy and the summary that
// scripts/build-grammar-lessons.js builds, never the lessons as written. This
// checks that each gives exactly what the full lessons give: the lessons and
// unit tests the page uses, and Profile's, Today's and Notes' answers from
// the summary, for many learners at random points in the course.

const assert = require("node:assert/strict");
const { spawnSync } = require("child_process");
const engine = require("../src/shared/grammar-lessons-engine");
const source = require("../src/shared/grammar-lessons-data");
const checked = require("../src/shared/grammar-lessons-checked");
const summary = require("../src/shared/grammar-lessons-summary");
const exams = require("../src/shared/grammar-exam-engine");
const examData = require("../src/shared/grammar-exam-data");
const progress = require("../src/shared/grammar-milestone-progress");
const notesProgress = require("../src/main/notes-study-progress");

// ---- The checked copy is the lessons, checked ---------------------------------------
const { CHECKED, ...copy } = checked;
assert.equal(CHECKED, true);
assert.equal({ ...checked }.CHECKED, undefined, "a copy of the data isn't marked checked");
assert.deepEqual(copy, { ...source }, "the checked copy holds exactly the lessons as written");
const unitIds = new Set(source.UNITS.map((unit) => unit.id));
const knownUnit = (id) => unitIds.has(id);
const full = engine.loadLessons(source.LESSONS, { knownUnit });
const trusted = engine.loadLessons(checked.LESSONS, { knownUnit, checked: true });
assert.deepEqual(trusted, full, "loading the checked copy without checks gives the same lessons");
const fullTests = engine.loadUnitTests(source.UNIT_TESTS, full);
assert.deepEqual(engine.loadUnitTests(checked.UNIT_TESTS, trusted, { checked: true }), fullTests, "and the same unit tests");

// checked: true leaves out only the field checks: a repeated id still goes.
const warnings = [];
const twice = engine.loadLessons([full[0], { ...full[1], id: full[0].id }], { knownUnit, checked: true, warn: (message) => warnings.push(message) });
assert.equal(twice.length, 1);
assert.match(warnings[0], /already used/);

// ---- The summary answers as the full lessons do -------------------------------------
// The answers as they were worked out from the full lessons.
const fixedIds = new Set(exams.loadExams(examData).papers.map((paper) => paper.id));
assert.deepEqual(summary.FIXED_PAPER_IDS, [...fixedIds]);
const testLength = (unitId) => {
  const settings = engine.unitTestSettings(source.UNIT_TESTS, unitId);
  const pool = engine.unitTestPool(unitId, full, fullTests.get(unitId) || [], settings);
  return Math.min(settings.length, pool.reduce((sum, group) => sum + group.questions.length, 0));
};
function taskStepFromLessons(lessonProgress) {
  const overview = engine.unitOverview(source.UNITS, full, engine.normaliseProgress(lessonProgress), { hasTest: (id) => testLength(id) > 0 });
  const next = engine.suggestNext(overview);
  if (next.type === "lesson") return { type: "lesson", lessonId: next.lesson.lesson.id, position: next.lesson.position, title: engine.plainText(next.lesson.lesson.title) };
  if (next.type === "test") return { type: "test", unitKey: next.unit.key, unitNumber: next.unit.number };
  return { type: "done" };
}
function nextStepFromLessons(lessonProgress) {
  const saved = engine.normaliseProgress(lessonProgress);
  const overview = engine.unitOverview(source.UNITS, full, saved, { hasTest: (id) => Boolean(fullTests.get(id)?.length) });
  const next = engine.suggestNext(overview);
  const done = full.filter(({ id }) => saved.lessons[id]?.completed).length;
  const unit = next.unit ? { number: next.unit.number, title: next.unit.unit?.title || "" } : null;
  if (next.type === "lesson") return { type: "lesson", lesson: { number: next.lesson.position, title: next.lesson.lesson.title }, unit, done, total: full.length };
  if (next.type === "test") return { type: "test", unit, done, total: full.length };
  return { type: "done", done, total: full.length };
}
function measureFromLessons({ lessonProgress, examProgress }) {
  const saved = engine.normaliseProgress(lessonProgress);
  const completed = full.map(({ id }) => saved.lessons[id]).filter((record) => record?.completed);
  const first = saved.lessons[full[0].id];
  const papers = exams.normaliseProgress(examProgress).papers;
  const passed = [...fixedIds].map((id) => papers[id]).filter((record) => record?.passed);
  return {
    firstLesson: { current: Number(Boolean(first?.completed)), target: 1, completedAt: first?.completed ? first.firstCompletedAt : 0 },
    units: source.UNITS.map(({ id }) => ({
      current: Number(Boolean(saved.units[id]?.passed)),
      target: Number(Boolean(fullTests.get(id)?.length)),
      completedAt: saved.units[id]?.passed ? saved.units[id].firstPassedAt : 0
    })),
    everyLesson: {
      current: completed.length,
      target: full.length,
      completedAt: completed.length === full.length && completed.every((record) => record.firstCompletedAt > 0)
        ? Math.max(...completed.map((record) => record.firstCompletedAt)) : 0
    },
    fixedPapers: {
      current: passed.length,
      target: fixedIds.size >= 3 ? 3 : 0,
      completedAt: passed.every((record) => record.firstPassedAt > 0)
        ? passed.map((record) => record.firstPassedAt).sort((a, b) => a - b)[2] || 0 : 0
    }
  };
}
function notesGrammarFromLessons(lessonProgress) {
  const saved = engine.normaliseProgress(lessonProgress);
  return source.UNITS.map((unit, index) => {
    const unitLessons = full.filter((lesson) => lesson.unit === unit.id);
    return {
      id: unit.id,
      number: index + 1,
      title: unit.title,
      lessons: unitLessons.length,
      done: unitLessons.filter((lesson) => saved.lessons[lesson.id]?.completed).length,
      test: Boolean(fullTests.get(unit.id)?.length),
      passed: Boolean(saved.units[unit.id]?.passed)
    };
  }).filter((unit) => unit.lessons > 0);
}

// Learners at random points: the first n lessons done (with now and then a
// gap), some unit tests passed, some papers passed.
let seed = 11;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const learners = [null, {}];
for (let learner = 0; learner < 300; learner += 1) {
  const reached = Math.floor(random() * (full.length + 1));
  const lessonRecords = {};
  full.slice(0, reached).forEach(({ id }, index) => {
    if (random() < 0.03) return;
    lessonRecords[id] = { completed: true, firstCompletedAt: 1000 + index, attempts: 1 };
  });
  const units = {};
  source.UNITS.forEach(({ id }) => {
    if (random() < 0.5) units[id] = { passed: random() < 0.8, firstPassedAt: random() < 0.9 ? 5000 : 0, attempts: 1 };
  });
  const papers = Object.fromEntries([...fixedIds].filter(() => random() < 0.5).map((id) => [id, { passed: true, firstPassedAt: random() < 0.9 ? 9000 : 0 }]));
  learners.push({ lessons: { lessons: lessonRecords, units }, exams: { papers } });
}
// And two at the end: every lesson done, then every unit test passed too.
const everyLesson = Object.fromEntries(full.map(({ id }, index) => [id, { completed: true, firstCompletedAt: 1000 + index, attempts: 1 }]));
learners.push({ lessons: { lessons: everyLesson, units: {} }, exams: null });
learners.push({
  lessons: { lessons: everyLesson, units: Object.fromEntries(source.UNITS.map(({ id }) => [id, { passed: true, firstPassedAt: 5000, attempts: 1 }])) },
  exams: { papers: Object.fromEntries([...fixedIds].map((id) => [id, { passed: true, firstPassedAt: 9000 }])) }
});
const kinds = new Set();
learners.forEach((learner, index) => {
  kinds.add(progress.taskStep(learner?.lessons ?? learner).type);
  const lessonProgress = learner?.lessons ?? learner;
  const examProgress = learner?.exams ?? null;
  assert.deepEqual(progress.taskStep(lessonProgress), taskStepFromLessons(lessonProgress), `Today's Grammar step, learner ${index}`);
  assert.deepEqual(progress.nextStep(lessonProgress), nextStepFromLessons(lessonProgress), `Profile's next step, learner ${index}`);
  assert.deepEqual(progress.measure({ lessonProgress, examProgress }), measureFromLessons({ lessonProgress, examProgress }), `Profile's milestones, learner ${index}`);
  const data = { [notesProgress.KEYS.lessons]: JSON.stringify(lessonProgress) };
  assert.deepEqual(notesProgress.studyProgress({ data }).grammar, notesGrammarFromLessons(lessonProgress), `Notes' study plan, learner ${index}`);
});

assert.deepEqual([...kinds].sort(), ["done", "lesson", "test"], "the learners reach a lesson, a unit test and the end");

// ---- The main process never loads the lessons -----------------------------------------
const loaded = spawnSync(process.execPath, ["-e", `
  require("./src/main/notes-study-progress");
  console.log(Object.keys(require.cache).filter((file) => /grammar-lessons-(data|checked)/.test(file)).length);
`], { cwd: require("path").resolve(__dirname, ".."), encoding: "utf8" });
assert.equal(loaded.stdout.trim(), "0", "Notes' study progress in the main process doesn't load Grammar's lessons");

console.log(`Grammar lessons built files tests passed (${learners.length} learners).`);
