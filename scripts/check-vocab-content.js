"use strict";

// Checks the Vocab course and its lesson content. Content batches run this
// before review:
//   node scripts/check-vocab-content.js                      checks src/shared/vocab-lessons-data.js
//   node scripts/check-vocab-content.js draft.js             checks a draft file with the same shape
//   node scripts/check-vocab-content.js draft.js --partial   lets a draft hold part of a lesson
//

const path = require("path");
const course = require("../src/shared/vocab-course");
const grammarLessons = require("../src/shared/grammar-lessons-data");

const args = process.argv.slice(2);
const partial = args.includes("--partial");
const target = args.find((arg) => !arg.startsWith("--"));
const file = target
  ? path.resolve(target)
  : path.join(__dirname, "..", "src", "shared", "vocab-lessons-data.js");
const content = require(file);
const errors = [...course.validateCourse(), ...course.validateContent(content, grammarLessons, { wholeLessons: !partial })];
const words = Object.keys(content.WORDS || {}).length;
const lessons = course.LESSONS.filter((lesson) => course.lessonContent(content, lesson.id)).length;

if (errors.length) {
  process.stderr.write(`${errors.length} problem(s) in ${path.basename(file)}:\n${errors.map((error) => `  - ${error}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`Vocab course and content are sound (${course.LESSONS.length} lessons, ${lessons} with content, ${words} word(s) with content).\n`);
