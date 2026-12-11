"use strict";

// Checks Grammar's lessons and builds the two files Skoura loads from them.
// The lessons are written in src/shared/grammar-lessons-data.js, which Skoura
// itself never loads:
//
//   src/shared/grammar-lessons-checked.js
//     the same data, every lesson and unit test question checked here, as
//     JSON text read with JSON.parse (much quicker to load than the same data
//     written as JavaScript). It carries CHECKED: true, so the app does not
//     check the lessons again on the learner's computer. CHECKED isn't
//     enumerable, so a copy of the data ({ ...data }, as tests make to try
//     other lessons) doesn't carry it and is checked in full.
//   src/shared/grammar-lessons-summary.js
//     what Profile, Today's Grammar task and Notes' study plan need without
//     the lessons themselves: the units, the lessons as they are written
//     (id, unit, order, title, grammar points), each unit test's own
//     questions and length, and the fixed exam papers.
//
//   npm run build:grammar-lessons        checks the lessons, writes both files
//   node scripts/build-grammar-lessons.js --check
//                                        fails if a lesson has a problem or a
//                                        committed file is out of date

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const SHARED = path.join(root, "src", "shared");
const SOURCE = path.join(SHARED, "grammar-lessons-data.js");
const CHECKED = path.join(SHARED, "grammar-lessons-checked.js");
const SUMMARY = path.join(SHARED, "grammar-lessons-summary.js");

const engine = require(path.join(SHARED, "grammar-lessons-engine.js"));
const exams = require(path.join(SHARED, "grammar-exam-engine.js"));
const examData = require(path.join(SHARED, "grammar-exam-data.js"));

// Every lesson and unit test question must pass, or nothing is built.
function checkedLessons(data) {
  const problems = [];
  const warn = (message) => problems.push(message);
  const unitIds = new Set(data.UNITS.map((unit) => unit.id));
  const lessons = engine.loadLessons(data.LESSONS, { warn, knownUnit: (id) => unitIds.has(id) });
  const unitTests = engine.loadUnitTests(data.UNIT_TESTS, lessons, { warn });
  if (lessons.length !== data.LESSONS.length) problems.push(`${data.LESSONS.length - lessons.length} lessons were skipped`);
  if (problems.length) throw new Error(`Grammar lessons have problems:\n- ${problems.join("\n- ")}`);
  // JSON keeps exactly this data: no undefined fields, functions or the like.
  assert.deepStrictEqual(JSON.parse(JSON.stringify(data)), { ...data }, "The lessons must be plain data that JSON keeps exactly");
  return { lessons, unitTests };
}

const header = (what) => [
  "// Built by scripts/build-grammar-lessons.js from grammar-lessons-data.js:",
  "// edit the lessons there and run npm run build:grammar-lessons.",
  ...what.map((line) => `// ${line}`)
].join("\n");

// A classic script for the page, a module for Node, from JSON text.
const script = (name, comment, value, { checked = false } = {}) => {
  const parsed = `JSON.parse(${JSON.stringify(JSON.stringify(value))})`;
  return `${header(comment)}
(function expose${name}(root, api) {
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.${name} = api;
})(typeof globalThis !== "undefined" ? globalThis : this, Object.freeze(${checked ? `Object.defineProperty(${parsed}, "CHECKED", { value: true })` : parsed}));
`;
};

function build() {
  delete require.cache[require.resolve(SOURCE)];
  const data = require(SOURCE);
  const { lessons, unitTests } = checkedLessons(data);
  const checked = script("GrammarLessonsData", [
    "Every lesson and unit test question here passed the engine's checks, so",
    "the app loads them without checking again (CHECKED)."
  ], data, { checked: true });
  const testLength = (unitId) => {
    const settings = engine.unitTestSettings(data.UNIT_TESTS, unitId);
    const pool = engine.unitTestPool(unitId, lessons, unitTests.get(unitId) || [], settings);
    return Math.min(settings.length, pool.reduce((sum, group) => sum + group.questions.length, 0));
  };
  const summary = script("GrammarLessonsSummary", [
    "The course without its lessons' pages: for Profile, Today and Notes."
  ], {
    UNITS: data.UNITS.map(({ id, title }) => ({ id, title })),
    // As they are written (every one passed); sorted by order, they unlock
    // in that order.
    LESSONS: data.LESSONS.map(({ id, unit, order, title, pointIds }) => ({ id, unit, order, title, pointIds })),
    // Each unit test's own questions, and how many questions it asks
    // (its own and its lessons' quiz questions).
    UNIT_QUESTIONS: Object.fromEntries(data.UNITS.map(({ id }) => [id, (unitTests.get(id) || []).length])),
    UNIT_TEST_LENGTH: Object.fromEntries(data.UNITS.map(({ id }) => [id, testLength(id)])),
    FIXED_PAPER_IDS: exams.loadExams(examData).papers.map((paper) => paper.id)
  });
  return { [CHECKED]: checked, [SUMMARY]: summary };
}

// Skoura loads the checked copy, never the source.
function sourceNeverLoaded() {
  const found = [];
  const walk = (directory) => fs.readdirSync(directory, { withFileTypes: true }).forEach((entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(file);
    if (!/\.(js|html)$/.test(entry.name) || file === SOURCE) return;
    if (/["'`][./]*(shared\/)?grammar-lessons-data(\.js)?["'`]/.test(fs.readFileSync(file, "utf8"))) found.push(path.relative(root, file));
  });
  walk(path.join(root, "src"));
  if (found.length) throw new Error(`These load grammar-lessons-data.js instead of grammar-lessons-checked.js: ${found.join(", ")}`);
}

const files = build();
sourceNeverLoaded();
if (process.argv.includes("--check")) {
  const stale = Object.entries(files).filter(([file, text]) => !fs.existsSync(file) || fs.readFileSync(file, "utf8") !== text);
  if (stale.length) {
    throw new Error(`Out of date: ${stale.map(([file]) => path.relative(root, file)).join(", ")}. Run npm run build:grammar-lessons.`);
  }
  console.log("Grammar lessons checked; the built files are up to date.");
} else {
  Object.entries(files).forEach(([file, text]) => fs.writeFileSync(file, text));
  console.log(`Grammar lessons checked; wrote ${Object.keys(files).map((file) => path.relative(root, file)).join(" and ")}.`);
}
