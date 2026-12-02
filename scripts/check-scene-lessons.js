"use strict";

// Checks every scene lesson against the lesson template
//. Each writing session runs
// it before the tests; the content tests run it too.
//   node scripts/check-scene-lessons.js

const fs = require("fs");
const path = require("path");
const course = require("../src/shared/vocab-course");
const scenesData = require("../src/shared/vocab-scene-lessons-data");
const scene = require("../src/shared/vocab-scene-lesson");
const engine = require("../src/shared/grammar-lessons-engine");
const grammar = require("../src/shared/grammar-lessons-data");

const KANJI = /[㐀-鿿豈-﫿]/u;
const ROLES = ["say", "recognise"];

// Kanji left outside [漢字|かんじ] furigana markup.
function bareKanji(markup) {
  return KANJI.test(String(markup ?? "").replace(/\[[^|\]]*\|[^\]]*\]/gu, ""));
}

// Grammar first. Vocab Unit N is studied alongside Grammar Units 1 to N, so
// its Japanese may only use grammar those units teach. Each entry is grammar
// a learner meets later, the Grammar lesson that teaches it, and how to spot
// it in plain text. Set phrases with a taught word in them are let through
// by `except` (こちらこそ isn't こちら).
const LATER_GRAMMAR = Object.freeze([
  { lesson: "ko-so-a-do", what: "こ・そ・あ・ど words", pattern: /これ|それ|あれ|どれ|この|その|あの|どの|ここ|そこ|あそこ|どこ|こちら|そちら|あちら|どちら/u, except: /こちらこそ/gu },
  { lesson: "janai", what: "じゃないです", pattern: /じゃない/u },
  { lesson: "wo-object", what: "を", pattern: /を/u },
  { lesson: "te-kudasai", what: "〜てください", pattern: /[てで]ください/u },
  { lesson: "teiru-now", what: "〜ている", pattern: /[てで]い(?:ます|ません|る|た)/u }
]);
const GRAMMAR_UNIT_NUMBER = new Map(grammar.UNITS.map((unit, index) => [unit.id, index + 1]));
const GRAMMAR_LESSON_UNIT = new Map(grammar.LESSONS.map((lesson) => [lesson.id, GRAMMAR_UNIT_NUMBER.get(lesson.unit)]));

// The Japanese a learner meets in any text of a lesson: every string in it,
// furigana and highlights removed. How a phrase sounds is about kana, not
// grammar, so its sounds and sound note are left out.
const SOUND_KEYS = new Set(["sounds", "soundNote", "romaji"]);
function japaneseOf(value, found = []) {
  if (typeof value === "string") found.push(scene.plain(value));
  else if (Array.isArray(value)) value.forEach((item) => japaneseOf(item, found));
  else if (value && typeof value === "object") Object.entries(value).forEach(([key, item]) => { if (!SOUND_KEYS.has(key)) japaneseOf(item, found); });
  return found;
}

// Problems with grammar the unit hasn't met yet.
function laterGrammar(value, unitNumber) {
  const problems = [];
  japaneseOf(value).forEach((said) => {
    LATER_GRAMMAR.forEach((rule) => {
      const unit = GRAMMAR_LESSON_UNIT.get(rule.lesson);
      if (!unit || unit <= unitNumber) return;
      const text = rule.except ? said.replace(rule.except, "") : said;
      if (rule.pattern.test(text)) problems.push(`uses ${rule.what}, which Grammar teaches in Unit ${unit}: ${said}`);
    });
  });
  return [...new Set(problems)];
}

// The stretch of Japanese in an English prompt that holds the highlighted
// phrase, as plain text: "She says {[僕|ぼく]}はタロウです. What…" → 僕はタロウです.
const JAPANESE_RUN = /[\p{sc=Hira}\p{sc=Kana}\p{sc=Han}ー～〜。、！？・{}[\]|〇＿]+/gu;
const endless = (text) => String(text).replace(/[。、！？!?]+$/u, "");
function highlightedRun(prompt) {
  const run = (String(prompt ?? "").match(JAPANESE_RUN) || []).find((item) => item.includes("{"));
  return run ? endless(scene.plain(run)) : "";
}

// The same words, as a reader sees them, for comparing situations.
const sameText = (text) => scene.plain(text).replace(/\s+/gu, " ").trim().toLowerCase();

// lessons and unitFiles default to the real ones; the tests pass broken copies.
function checkSceneLessons({ loaderText = null, lessons = scenesData.LESSONS, unitFiles = scenesData.UNIT_FILES, tests = null } = {}) {
  const errors = [];
  const where = (lessonId, part) => `${lessonId}${part ? ` · ${part}` : ""}`;

  // A "what does it mean?" question, in a lesson check or a unit test: the
  // line it plays, and every wrong choice explained in its own words.
  const meaningQuestion = (lessonId, part, question) => {
    const run = highlightedRun(question.prompt);
    if (question.heard !== undefined) {
      text(lessonId, `${part} heard`, question.heard);
      if (run && !scene.plain(question.heard).includes(run)) errors.push(`${where(lessonId, part)}: heard must be the line in the prompt (${run})`);
    } else if (run && run !== endless(scene.plain(highlights(question.prompt)))) {
      errors.push(`${where(lessonId, part)}: the prompt's line is more than the phrase, so it needs heard: "${run}"`);
    }
    const wrong = (question.choices || []).map((_, index) => index).filter((index) => index !== question.answer).map(String);
    if (JSON.stringify(Object.keys(question.feedback || {}).sort()) !== JSON.stringify(wrong)) errors.push(`${where(lessonId, part)}: every wrong choice is explained (feedback by choice index)`);
    Object.entries(question.feedback || {}).forEach(([index, value]) => text(lessonId, `${part} feedback ${index}`, value));
  };
  const highlights = (markup) => (String(markup ?? "").match(/\{([^}]*)\}/u) || ["", ""])[1];

  // No wrong-choice explanation said twice in a lesson: each miss is its
  // own near miss, so a stock line ("Not quite. Listen again…") can't pass.
  const explainedOnce = (lessonId, explanations) => {
    const seen = new Map();
    explanations.forEach(({ part, value }) => {
      const key = sameText(value);
      if (seen.has(key)) errors.push(`${where(lessonId, part)}: the same explanation as ${seen.get(key)}; explain this miss in its own words`);
      else seen.set(key, part);
    });
  };
  // Japanese and English text alike: markup that parses, kanji with furigana.
  const text = (lessonId, part, value, { required = true } = {}) => {
    if (value === undefined || value === null || value === "") {
      if (required) errors.push(`${where(lessonId, part)}: missing`);
      return;
    }
    if (typeof value !== "string") { errors.push(`${where(lessonId, part)}: not text`); return; }
    if (!engine.parseMarkup(value.replace(/\{_\}/gu, "")).ok) errors.push(`${where(lessonId, part)}: markup doesn't parse: ${value}`);
    if (bareKanji(value)) errors.push(`${where(lessonId, part)}: kanji without furigana: ${value}`);
  };

  // Every unit file is listed in the index and loaded by the app.
  unitFiles.forEach((name) => {
    const file = path.join(__dirname, "..", "src", "shared", "vocab-scene-lessons", `${name}.js`);
    if (!fs.existsSync(file)) errors.push(`vocab-scene-lessons/${name}.js is listed but missing`);
    const unit = require(file);
    const unitNumber = Number(name.replace(/\D/gu, ""));
    if (unit.unit !== unitNumber) errors.push(`vocab-scene-lessons/${name}.js says it is unit ${unit.unit}`);
    Object.keys(unit.LESSONS).forEach((id) => {
      const lesson = course.lessonById(id);
      if (!lesson || !course.LESSONS.includes(lesson)) errors.push(`${name}: ${id} isn't a lesson in the course`);
      else if (lesson.unitNumber !== unitNumber) errors.push(`${name}: ${id} belongs to unit ${lesson.unitNumber}`);
    });
    if (loaderText && !loaderText.includes(`"shared/vocab-scene-lessons/${name}.js"`)) errors.push(`feature-loader.js doesn't load vocab-scene-lessons/${name}.js`);
  });

  Object.entries(lessons).forEach(([lessonId, content]) => {
    const lesson = course.lessonById(lessonId);
    if (!lesson) return;
    const words = [...lesson.words].sort();
    const taughtBy = new Set(course.LESSONS.slice(0, course.LESSONS.indexOf(lesson) + 1).flatMap((item) => item.words));

    // Today's words and scenes: every word once, with what the page needs.
    if (!Number.isInteger(content.minutes) || content.minutes < 3) errors.push(where(lessonId, "minutes"));
    text(lessonId, "intro", content.intro);
    const phrases = scene.phrases(content);
    const phraseIds = phrases.map((phrase) => phrase.id);
    if (JSON.stringify([...phraseIds].sort()) !== JSON.stringify(words)) errors.push(`${lessonId}: the scenes' phrases must be the lesson's words, once each`);
    if (!Array.isArray(content.scenes) || content.scenes.length < 1 || content.scenes.length > 3) errors.push(`${lessonId}: one to three scenes`);
    const sceneContexts = new Set();
    content.scenes.forEach((item, at) => {
      const part = `scene ${at + 1}`;
      if (!item.key || !item.title || !item.summary) errors.push(`${where(lessonId, part)}: needs a key, title and summary`);
      if (!item.lines?.length || !item.phrases?.length) errors.push(`${where(lessonId, part)}: needs lines and phrases`);
      (item.lines || []).forEach((line, index) => {
        const linePart = `${part} line ${index + 1}`;
        if (line.narration !== undefined) { text(lessonId, linePart, line.narration); return; }
        text(lessonId, `${linePart} who`, line.who);
        text(lessonId, `${linePart} ja`, line.ja);
        text(lessonId, `${linePart} en`, line.en);
        if (line.context) { text(lessonId, `${linePart} context`, line.context); sceneContexts.add(line.context); }
      });
      (item.phrases || []).forEach((phrase) => {
        if (!ROLES.includes(phrase.role)) errors.push(`${where(lessonId, phrase.id)}: role must be say or recognise`);
        if (!phrase.romaji || /[^\x20-\x7eāīūēōâîûêô·]/u.test(phrase.romaji.replace(/[はわ]/gu, ""))) errors.push(`${where(lessonId, phrase.id)}: romaji`);
        text(lessonId, `${phrase.id} meaning`, phrase.meaning);
        text(lessonId, `${phrase.id} note`, phrase.note);
      });
    });

    // Grammar first: nothing the unit's Grammar hasn't taught yet.
    laterGrammar(content, lesson.unitNumber).forEach((problem) => errors.push(`${lessonId}: ${problem}`));

    // The quick checks in the lesson: every wrong choice explained, and a
    // listen-first check plays the line its prompt quotes, not a bare word.
    const explanations = [];
    const quickPrompts = new Map();
    (content.sections || []).forEach((section, sectionAt) => (section.blocks || []).forEach((block, blockAt) => {
      if (block.type !== "check") return;
      const part = `section ${sectionAt + 1} quick check ${blockAt + 1}`;
      quickPrompts.set(sameText(block.prompt), part);
      (block.choices || []).forEach((choice, index) => {
        if (index === block.answer) return;
        if (!choice.feedback) errors.push(`${where(lessonId, part)}: wrong choice ${index + 1} is explained`);
        else explanations.push({ part: `${part} choice ${index + 1}`, value: choice.feedback });
      });
      const run = highlightedRun(block.prompt);
      if (block.listen && run && !scene.plain(block.listen).includes(run)) errors.push(`${where(lessonId, part)}: listen must be the line in the prompt (${run}), not "${block.listen}"`);
    }));

    // The check: one question per word, the right kind for its role, new
    // situations, near misses that are explained.
    (content.check || []).forEach((question) => {
      const part = `check ${question.id}`;
      const asked = sameText(question.situation || question.prompt || "");
      if (asked && quickPrompts.has(asked)) errors.push(`${where(lessonId, part)}: the same question as ${quickPrompts.get(asked)}; the check needs a new situation`);
      if (question.type === "meaning") {
        meaningQuestion(lessonId, part, question);
        Object.entries(question.feedback || {}).forEach(([index, value]) => explanations.push({ part: `${part} feedback ${index}`, value }));
      }
      Object.entries(question.type === "gap" ? question.feedback || {} : {}).forEach(([id, value]) => explanations.push({ part: `${part} feedback ${id}`, value }));
    });
    explainedOnce(lessonId, explanations);
    const checkIds = (content.check || []).map((question) => question.id);
    if (JSON.stringify([...checkIds].sort()) !== JSON.stringify(words)) errors.push(`${lessonId}: one check question per word`);
    const sayWords = phrases.filter((phrase) => phrase.role === "say");
    let said = 0;
    (content.check || []).forEach((question) => {
      const part = `check ${question.id}`;
      const phrase = phrases.find((item) => item.id === question.id);
      if (!phrase) return;
      if (phrase.role === "recognise" && question.type !== "meaning") errors.push(`${where(lessonId, part)}: a recognise-it word is asked for its meaning`);
      if (phrase.role === "say" && !["gap", "say", "order"].includes(question.type)) errors.push(`${where(lessonId, part)}: a say-it word is a gap, say or order question`);
      if (phrase.role === "say") text(lessonId, `${part} situation`, question.situation);
      if (question.context) {
        text(lessonId, `${part} context`, question.context);
        if (sceneContexts.has(question.context)) errors.push(`${where(lessonId, part)}: a new situation, not the scene's own ("${question.context}")`);
      }
      if (question.type === "say") {
        said += 1;
        if (!question.context) errors.push(`${where(lessonId, part)}: a say question needs a context`);
      } else if (question.type === "gap") {
        text(lessonId, `${part} en`, question.en);
        if (question.choices?.[0] !== question.id) errors.push(`${where(lessonId, part)}: the first choice is the answer`);
        if (!Array.isArray(question.choices) || question.choices.length < 3 || new Set(question.choices).size !== question.choices.length) errors.push(`${where(lessonId, part)}: three or more different choices`);
        (question.choices || []).forEach((id) => { if (!taughtBy.has(id)) errors.push(`${where(lessonId, part)}: choice ${id} isn't taught by this lesson`); });
        const wrong = (question.choices || []).slice(1).sort();
        if (JSON.stringify(Object.keys(question.feedback || {}).sort()) !== JSON.stringify(wrong)) errors.push(`${where(lessonId, part)}: every wrong choice is explained`);
        Object.entries(question.feedback || {}).forEach(([id, value]) => text(lessonId, `${part} feedback ${id}`, value));
        const gaps = (question.lines || []).filter((line) => String(line.ja).includes("{_}"));
        if (gaps.length !== 1 || String(gaps[0].ja).split("{_}").length !== 2) errors.push(`${where(lessonId, part)}: exactly one gap`);
        (question.lines || []).forEach((line, index) => { text(lessonId, `${part} line ${index + 1} who`, line.who); text(lessonId, `${part} line ${index + 1}`, line.ja); });
      } else if (question.type === "meaning") {
        text(lessonId, `${part} prompt`, question.prompt);
        text(lessonId, `${part} correct`, question.correct);
        if (!Array.isArray(question.choices) || question.choices.length < 3 || !question.choices[question.answer]) errors.push(`${where(lessonId, part)}: three choices and a valid answer`);
        (question.choices || []).forEach((choice, index) => text(lessonId, `${part} choice ${index + 1}`, choice));
      } else if (question.type === "order") {
        text(lessonId, `${part} en`, question.en);
        if (!question.tiles?.length || question.tiles.length < 2) errors.push(`${where(lessonId, part)}: two or more tiles`);
        [...(question.tiles || []), ...(question.decoys || [])].forEach((tile, index) => text(lessonId, `${part} tile ${index + 1}`, tile));
      } else errors.push(`${where(lessonId, part)}: unknown type ${question.type}`);
    });
    if (sayWords.length >= 2 && said < 2) errors.push(`${lessonId}: two or more say-it phrases are said out loud`);
    if (said > Math.ceil(sayWords.length / 2)) errors.push(`${lessonId}: no more than half the say-it phrases are said out loud (the rest are checked)`);

    // The bigger last task.
    const use = content.use || {};
    ["title", "prompt", "translation", "correct", "reply", "replyEn"].forEach((key) => text(lessonId, `use ${key}`, use[key]));
    if (!Array.isArray(use.tiles) || use.tiles.length < 3) errors.push(`${lessonId}: the Use it task has three or more tiles`);
    if (!Array.isArray(use.decoys) || use.decoys.length < 2) errors.push(`${lessonId}: the Use it task has two or more decoys`);
    [...(use.tiles || []), ...(use.decoys || [])].forEach((tile, index) => text(lessonId, `use tile ${index + 1}`, tile));
    if (use.tiles?.length && engine.judgeOrder(scene.orderExercise({ id: "use", tiles: use.tiles, decoys: use.decoys, en: use.translation }), use.tiles.map((_, index) => index))?.correct !== true) {
      errors.push(`${lessonId}: the Use it tiles in order aren't accepted`);
    }

    // The two Anki cards shown on the page.
    const cards = content.cards || {};
    if (!sayWords.some((phrase) => phrase.id === cards.say)) errors.push(`${lessonId}: cards.say is a say-it word`);
    if (!content.check?.find((question) => question.id === cards.say)?.situation) errors.push(`${lessonId}: cards.say has a situation`);
    if (!phraseIds.includes(cards.meaning)) errors.push(`${lessonId}: cards.meaning is a word of the lesson`);
    text(lessonId, "cards sayNote", cards.sayNote);
    text(lessonId, "cards meaningNote", cards.meaningNote);
  });

  // The unit tests: the same rules for their own questions.
  const unitTests = tests || Object.fromEntries(unitFiles.map((name) => {
    const unit = require(path.join(__dirname, "..", "src", "shared", "vocab-scene-lessons", `${name}.js`));
    return [unit.unit, unit.TEST || {}];
  }));
  Object.entries(unitTests).forEach(([unitNumber, bank]) => {
    const testId = `unit ${unitNumber} test`;
    laterGrammar(bank, Number(unitNumber)).forEach((problem) => errors.push(`${testId}: ${problem}`));
    const explanations = [];
    Object.entries(bank).forEach(([lessonId, questions]) => questions.forEach((question) => {
      const part = `${lessonId} ${question.id}`;
      if (question.type === "meaning") {
        meaningQuestion(testId, part, question);
        Object.entries(question.feedback || {}).forEach(([index, value]) => explanations.push({ part: `${part} feedback ${index}`, value }));
      } else if (question.type === "gap") {
        const wrong = (question.choices || []).slice(1).sort();
        if (JSON.stringify(Object.keys(question.feedback || {}).sort()) !== JSON.stringify(wrong)) errors.push(`${where(testId, part)}: every wrong choice is explained`);
        Object.entries(question.feedback || {}).forEach(([id, value]) => explanations.push({ part: `${part} feedback ${id}`, value }));
      }
    }));
    explainedOnce(testId, explanations);
  });
  return errors;
}

module.exports = { checkSceneLessons };

if (require.main === module) {
  const loaderText = fs.readFileSync(path.join(__dirname, "..", "src", "renderer", "feature-loader.js"), "utf8");
  const errors = checkSceneLessons({ loaderText });
  const lessons = Object.keys(scenesData.LESSONS).length;
  if (errors.length) {
    process.stderr.write(`${errors.length} problem(s) in the scene lessons:\n${errors.map((error) => `  - ${error}`).join("\n")}\n`);
    process.exit(1);
  }
  process.stdout.write(`Scene lessons are sound (${lessons} of ${course.LESSONS.length} lessons written, ${scenesData.UNIT_FILES.length} unit file${scenesData.UNIT_FILES.length === 1 ? "" : "s"}).\n`);
}
