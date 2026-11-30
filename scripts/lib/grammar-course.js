"use strict";

// The whole Grammar course as one list of texts, each with where it lives,
// for scripts/check-grammar-content.js. Every learner-facing Japanese
// field is visited once, in course order.

const lessonsData = require("../../src/shared/grammar-lessons-data");
const examData = require("../../src/shared/grammar-exam-data");
const grammar = require("../../src/shared/n5-grammar-data");

const KANJI = /[㐀-䶿一-鿿豈-﫿々]/gu;

// Kanji that appear outside furigana brackets would be read without help.
// Inside [漢字|かな], the kanji is the base.
function kanjiIn(markup) {
  const text = String(markup || "");
  const found = [];
  for (const match of text.matchAll(/\[([^\]|]+)\|[^\]]+\]/g)) {
    found.push(...(match[1].match(KANJI) || []));
  }
  return found;
}

// Kanji written with no furigana around them.
function bareKanji(markup) {
  const outside = String(markup || "").replace(/\[[^\]|]+\|[^\]]+\]/g, "");
  return outside.match(KANJI) || [];
}

const unitIndex = new Map(lessonsData.UNITS.map((unit, index) => [unit.id, index]));

// Each text: { where, unit (index or null), kind, text, japanese (bool) }.
function texts() {
  const out = [];
  const add = (where, unit, kind, text, japanese = true) => {
    if (text === undefined || text === null || text === "") return;
    out.push({ where, unit, kind, text: String(text), japanese });
  };
  const addQuestion = (where, unit, kind, question) => {
    add(`${where} prompt`, unit, kind, question.prompt);
    add(`${where} sentence`, unit, kind, question.sentence);
    add(`${where} translation`, unit, kind, question.translation, false);
    (question.choices || []).forEach((choice, index) => {
      add(`${where} choice ${index + 1}`, unit, kind, typeof choice === "string" ? choice : choice?.text);
      if (choice && typeof choice === "object") add(`${where} choice ${index + 1} feedback`, unit, kind, choice.feedback);
    });
    add(`${where} correct`, unit, kind, question.correct);
    add(`${where} rule`, unit, kind, question.rule);
    add(`${where} explain`, unit, kind, question.explain);
  };
  const addBlock = (where, unit, block) => {
    const kind = "lesson";
    add(`${where} title`, unit, kind, block.title);
    add(`${where} text`, unit, kind, block.text);
    add(`${where} caption`, unit, kind, block.caption);
    add(`${where} prompt`, unit, kind, block.prompt);
    (block.columns || []).forEach((column, index) => add(`${where} column ${index + 1}`, unit, kind, column));
    (block.rows || []).forEach((row, rowIndex) => {
      add(`${where} row ${rowIndex + 1} label`, unit, kind, row.label);
      (row.cells || []).forEach((cell, index) => add(`${where} row ${rowIndex + 1} cell ${index + 1}`, unit, kind, cell));
    });
    (block.items || []).forEach((item, index) => {
      const at = `${where} item ${index + 1}`;
      if (typeof item === "string") return add(at, unit, kind, item);
      ["ja", "kana", "symbol", "main", "eyebrow", "sub", "label", "meaning", "wrong", "fix", "why", "text", "feedback", "note", "example"]
        .forEach((field) => {
          const value = item[field];
          // A card example is a sentence of its own: { ja, en }.
          if (value && typeof value === "object") {
            add(`${at} ${field}`, unit, kind, value.ja);
            add(`${at} ${field} en`, unit, kind, value.en, false);
          } else {
            add(`${at} ${field}`, unit, kind, value);
          }
        });
      add(`${at} en`, unit, kind, item.en, false);
    });
    (block.parts || []).forEach((part, index) => {
      add(`${where} part ${index + 1}`, unit, kind, part.ja);
      add(`${where} part ${index + 1} label`, unit, kind, part.label);
    });
    if (typeof block.sentence === "string") add(`${where} sentence`, unit, kind, block.sentence);
    else if (block.sentence) {
      add(`${where} sentence`, unit, kind, block.sentence.ja);
      add(`${where} sentence en`, unit, kind, block.sentence.en, false);
    }
    add(`${where} note`, unit, kind, block.note);
    (block.choices || []).forEach((choice, index) => {
      add(`${where} choice ${index + 1}`, unit, kind, choice.text);
      add(`${where} choice ${index + 1} feedback`, unit, kind, choice.feedback);
    });
    add(`${where} correct`, unit, kind, block.correct);
  };

  lessonsData.LESSONS.forEach((lesson) => {
    const unit = unitIndex.get(lesson.unit) ?? null;
    const at = `lesson ${lesson.order} (${lesson.id})`;
    ["title", "description", "intro", "glyph", "cardTitle"].forEach((field) => add(`${at} ${field}`, unit, "lesson", lesson[field]));
    (lesson.lead || []).forEach((block, index) => addBlock(`${at} lead ${index + 1}`, unit, block));
    [...lesson.sections, ...(lesson.closing || [])].forEach((section, sectionIndex) => {
      add(`${at} section ${sectionIndex + 1} title`, unit, "lesson", section.title);
      section.blocks.forEach((block, blockIndex) => addBlock(`${at} section ${sectionIndex + 1} block ${blockIndex + 1} (${block.type})`, unit, block));
    });
    if (lesson.takeaway) {
      add(`${at} takeaway title`, unit, "lesson", lesson.takeaway.title);
      add(`${at} takeaway`, unit, "lesson", lesson.takeaway.text);
    }
    (lesson.exercises || []).forEach((exercise) => {
      const where = `${at} exercise ${exercise.id}`;
      add(`${where} sentence`, unit, "practice", exercise.sentence);
      add(`${where} translation`, unit, "practice", exercise.translation, false);
      add(`${where} prompt`, unit, "practice", exercise.prompt);
      ["explain", "correct", "rule"].forEach((field) => add(`${where} ${field}`, unit, "practice", exercise[field]));
      ["tiles", "decoys", "parts"].forEach((field) => (exercise[field] || []).forEach((piece, index) => add(`${where} ${field} ${index + 1}`, unit, "practice", piece)));
      (exercise.also || []).forEach((order, index) => add(`${where} also ${index + 1}`, unit, "practice", Array.isArray(order) ? order.join("") : order));
      (exercise.choices || []).forEach((choice, index) => {
        add(`${where} choice ${index + 1}`, unit, "practice", choice.text);
        add(`${where} choice ${index + 1} feedback`, unit, "practice", choice.feedback);
      });
      (exercise.blanks || []).forEach((blank, index) => {
        (blank.answers || []).forEach((answer) => add(`${where} blank ${index + 1} answer`, unit, "practice", answer));
        Object.entries(blank.feedback || {}).forEach(([pick, text]) => add(`${where} blank ${index + 1} if ${pick}`, unit, "practice", text));
      });
    });
    (lesson.practice?.questions || []).forEach((question) => addQuestion(`${at} quiz ${question.id}`, unit, "quiz", question));
  });
  lessonsData.UNIT_TESTS.forEach((test) => {
    const unit = unitIndex.get(test.unit) ?? null;
    test.questions.forEach((question) => addQuestion(`unit test ${unit + 1} ${question.id}`, unit, "unit test", question));
  });
  examData.PAPERS.forEach((paper) => {
    (paper.gaps || []).forEach((gap) => addQuestion(`${paper.id} ${gap.id}`, null, "exam", gap));
    (paper.stars || []).forEach((star) => {
      add(`${paper.id} ${star.id} sentence`, null, "exam", star.sentence);
      (star.pieces || []).forEach((piece, index) => add(`${paper.id} ${star.id} piece ${index + 1}`, null, "exam", piece));
      add(`${paper.id} ${star.id} explain`, null, "exam", star.explain);
    });
    if (paper.passage) {
      add(`${paper.id} passage intro`, null, "exam", paper.passage.intro);
      add(`${paper.id} passage`, null, "exam", paper.passage.text);
      (paper.passage.questions || []).forEach((question) => addQuestion(`${paper.id} ${question.id}`, null, "exam", question));
    }
  });
  Object.entries(examData.BANK).forEach(([kind, items]) => items.forEach((item, index) => {
    const where = `bank ${kind} ${item.id || index + 1}`;
    if (kind === "passages") {
      add(`${where} intro`, null, "exam", item.intro);
      add(`${where} text`, null, "exam", item.text);
      (item.questions || []).forEach((question) => addQuestion(`${where} ${question.id}`, null, "exam", question));
    } else if (kind === "stars") {
      add(`${where} sentence`, null, "exam", item.sentence);
      (item.pieces || []).forEach((piece, i) => add(`${where} piece ${i + 1}`, null, "exam", piece));
      add(`${where} explain`, null, "exam", item.explain);
    } else {
      addQuestion(where, null, "exam", item);
    }
  }));
  grammar.POINTS.forEach((point) => {
    const furigana = point.furigana || {};
    add(`dictionary ${point.id} pattern`, null, "dictionary", furigana.pattern || point.pattern);
    add(`dictionary ${point.id} formation`, null, "dictionary", furigana.formation || point.formation);
    add(`dictionary ${point.id} example`, null, "dictionary", furigana.example || point.example?.japanese);
    add(`dictionary ${point.id} meaning`, null, "dictionary", point.meaning, false);
    add(`dictionary ${point.id} note`, null, "dictionary", point.note, false);
  });
  return out;
}

// Every line Grammar can say, with where it is: lesson pages,
// then the finished sentence after each quiz, practice and
// unit-test answer, each exam item in the review after a paper, and each
// Dictionary example. An item with a say text but nothing to say is kept,
// with no lines, so the content check can catch it.
function courseSpeech() {
  const speech = require("../../src/shared/grammar-speech");
  const out = [];
  const add = (where, markup, say) => {
    const lines = speech.speechLines(markup, say);
    if (lines.length || say !== undefined) out.push({ where, markup, say, lines });
  };
  for (const lesson of lessonsData.LESSONS) {
    out.push(...speech.lessonSpeech(lesson));
    const at = `lesson ${lesson.order} (${lesson.id})`;
    lesson.practice.questions.forEach((question) => add(`${at} quiz ${question.id}`, speech.answerLine(question), question.say));
    (lesson.exercises || []).forEach((exercise) => add(`${at} practice ${exercise.id}`, speech.answerLine(exercise), exercise.say));
  }
  lessonsData.UNIT_TESTS.forEach((test, index) => test.questions.forEach((question) => (
    add(`unit test ${index + 1} ${question.id}`, speech.answerLine(question), question.say))));
  const papers = [...examData.PAPERS, { id: "bank", gaps: examData.BANK.gaps, stars: examData.BANK.stars, passages: examData.BANK.passages }];
  papers.forEach((paper) => {
    (paper.gaps || []).forEach((question) => add(`${paper.id} ${question.id}`, speech.examLine("gap", question), question.say));
    (paper.stars || []).forEach((question) => add(`${paper.id} ${question.id}`, speech.examLine("star", question), question.say));
    [paper.passage, ...(paper.passages || [])].filter(Boolean).forEach((passage) => (
      add(`${paper.id} ${passage.id || "passage"}`, speech.examLine("passage", null, passage), passage.say)));
  });
  grammar.POINTS.forEach((point) => add(`dictionary ${point.id}`, point.furigana?.example || point.example?.japanese, point.furigana?.say));
  return out;
}

module.exports = { lessonsData, examData, grammar, texts, kanjiIn, bareKanji, unitIndex, courseSpeech };
