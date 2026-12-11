(function exposeGrammarLessonsEngine(root, factory) {
  const grammar = typeof module === "object" && module.exports
    ? require("./n5-grammar-data.js")
    : root.N5GrammarData;
  const api = factory(grammar);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.GrammarLessonsEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createGrammarLessonsEngine(grammar) {
  "use strict";

  if (!grammar?.POINTS?.length) throw new Error("Grammar lessons need the N5 grammar data.");

  // Harder grammar gets longer lessons, up to these limits.
  const MAX_SECTIONS = 7;
  const MAX_QUESTIONS = 10;
  // A quiz is passed with 80 percent or better: 8 of 10 for a lesson quiz,
  // 30 of 50 for a unit test. Passing a lesson's quiz completes the lesson.
  const PASS_PERCENT = 80;
  // A unit test is longer and wider, so it passes at 60 percent: 30 of 50.
  const UNIT_PASS_PERCENT = 60;
  // Optional practice before the quiz: hands-on exercises that build
  // sentences rather than recognise them.
  const MAX_EXERCISES = 20;
  const EXERCISE_TYPES = Object.freeze(["particle", "order", "fix"]);
  const EXERCISE_LABELS = Object.freeze({
    particle: "Choose the particles",
    order: "Put the pieces in order",
    fix: "Find and fix the mistake"
  });
  // The particle tiles, in this order. "" is the "No particle" tile.
  const PARTICLE_TILES = Object.freeze(["は", "が", "を", "に", "へ", "で", "と", "も", "の", "か", ""]);
  // A wrong particle records a confusion with the point it belongs to.
  // Sentence endings an exercise can offer as its own tiles.
  const ENDING_TILES = Object.freeze(["ね", "よ"]);
  const PARTICLE_POINTS = Object.freeze({ "は": "topic-wa", "が": "subject-ga", "を": "object-wo", "に": "ni-core", "へ": "particle-e", "で": "de-location", "と": "to-with", "も": "particle-mo", "の": "no-possession", "か": "question-ka", "ね": "ending-ne", "よ": "ending-yo" });
  const BLANK = "＿＿";
  const UNIT_TEST_LENGTH = 50;
  const STORAGE_VERSION = 1;
  const FORMATS = Object.freeze(["choice", "expression", "fill", "situation"]);
  // A lesson's Learn more link: one page about its grammar point from an
  // approved source,
  // in this order of preference. The main process allows these hosts too.
  const LEARN_MORE_SOURCES = Object.freeze({
    tofugu: Object.freeze({ name: "Tofugu", hosts: Object.freeze(["www.tofugu.com", "tofugu.com"]) }),
    "tae-kim": Object.freeze({ name: "Tae Kim's Guide to Japanese", hosts: Object.freeze(["guidetojapanese.org", "www.guidetojapanese.org"]) }),
    "jlpt-sensei": Object.freeze({ name: "JLPT Sensei", hosts: Object.freeze(["jlptsensei.com"]) }),
    imabi: Object.freeze({ name: "IMABI", hosts: Object.freeze(["imabi.org"]) })
  });

  // Problems with a lesson's Learn more link, or none. The link is optional
  // until every lesson has one (scripts/check-grammar-content.js).
  function learnMoreErrors(learnMore, label = "Learn more") {
    if (learnMore === undefined) return [];
    if (!learnMore || typeof learnMore !== "object") return [`${label} is not an object`];
    const source = LEARN_MORE_SOURCES[learnMore.source];
    if (!source) return [`${label} names an unapproved source "${learnMore.source}"`];
    let url;
    try {
      url = new URL(String(learnMore.url));
    } catch {
      return [`${label} has no valid url`];
    }
    const errors = [];
    if (url.protocol !== "https:") errors.push(`${label} must use https`);
    if (!source.hosts.includes(url.hostname)) errors.push(`${label} url is not on ${source.name}`);
    if (url.pathname === "/" || url.pathname === "") errors.push(`${label} must open a page about the point, not the site's home page`);
    return errors;
  }
  const FORMAT_LABELS = Object.freeze({
    choice: "Multiple choice",
    expression: "Choose the correct expression",
    fill: "Fill the blank",
    situation: "Pick the right words for the situation"
  });
  // Project rule: authored text never uses an em dash.
  const EM_DASH = String.fromCharCode(0x2014);
  const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const KANJI = /[㐀-䶿一-鿿豈-﫿々]/u;
  const KANA_READING = /^[ぁ-ゟ゠-ヿー]+$/u;

  // ---- Japanese markup --------------------------------------------------------
  // "[漢字|かんじ]" is a word with furigana and "{...}" a highlighted span (see
  // grammar-lessons-data.js). The result is a list of runs, each holding
  // segments in the shape VocabPresentation.renderWord already renders: a plain
  // string, or { base, reading }.

  function parseMarkup(markup) {
    const text = String(markup ?? "");
    const runs = [];
    let current = { highlight: false, segments: [] };
    let plain = "";
    const flushPlain = () => {
      if (plain) current.segments.push(plain);
      plain = "";
    };
    const closeRun = (highlight) => {
      flushPlain();
      if (current.segments.length) runs.push(current);
      current = { highlight, segments: [] };
    };
    for (let index = 0; index < text.length; index += 1) {
      const character = text[index];
      if (character === "{") {
        if (current.highlight) return { ok: false, error: "highlights cannot nest" };
        closeRun(true);
      } else if (character === "}") {
        if (!current.highlight) return { ok: false, error: "a highlight closes without opening" };
        if (!current.segments.length && !plain) return { ok: false, error: "a highlight is empty" };
        closeRun(false);
      } else if (character === "[") {
        const end = text.indexOf("]", index);
        if (end < 0) return { ok: false, error: "a furigana bracket is not closed" };
        const inner = text.slice(index + 1, end);
        const parts = inner.split("|");
        if (parts.length !== 2 || !parts[0] || !parts[1] || /[[{}]/.test(inner)) {
          return { ok: false, error: `furigana "${inner}" must look like [漢字|かんじ]` };
        }
        if (!KANJI.test(parts[0])) return { ok: false, error: `furigana base "${parts[0]}" has no kanji` };
        if (!KANA_READING.test(parts[1])) return { ok: false, error: `furigana reading "${parts[1]}" must be kana` };
        flushPlain();
        current.segments.push({ base: parts[0], reading: parts[1] });
        index = end;
      } else if (character === "]" || character === "|") {
        return { ok: false, error: `unexpected "${character}"` };
      } else {
        if (KANJI.test(character)) return { ok: false, error: `kanji "${character}" needs furigana` };
        plain += character;
      }
    }
    if (current.highlight) return { ok: false, error: "a highlight is not closed" };
    closeRun(false);
    return { ok: true, runs };
  }

  function plainText(markup) {
    const parsed = parseMarkup(markup);
    if (!parsed.ok) return String(markup ?? "");
    return parsed.runs.flatMap((run) => run.segments)
      .map((segment) => typeof segment === "string" ? segment : segment.base)
      .join("");
  }

  // Like plainText, but keeps each reading, so 来(こ)ない and 来(き)ない stay
  // different choices.
  function choiceKey(markup) {
    const parsed = parseMarkup(markup);
    if (!parsed.ok) return String(markup ?? "");
    return parsed.runs.flatMap((run) => run.segments)
      .map((segment) => typeof segment === "string" ? segment : `${segment.base}(${segment.reading})`)
      .join("");
  }

  function highlightedText(markup) {
    const parsed = parseMarkup(markup);
    if (!parsed.ok) return [];
    return parsed.runs.filter((run) => run.highlight).map((run) => run.segments
      .map((segment) => typeof segment === "string" ? segment : segment.base)
      .join(""));
  }

  // ---- Validation -------------------------------------------------------------

  const isText = (value) => typeof value === "string" && value.trim().length > 0;

  function checkMarkup(errors, label, value, { required = true } = {}) {
    if (value === undefined && !required) return;
    if (!isText(value)) {
      errors.push(`${label} is missing`);
      return;
    }
    if (value.includes(EM_DASH)) errors.push(`${label} uses an em dash`);
    const parsed = parseMarkup(value);
    if (!parsed.ok) errors.push(`${label}: ${parsed.error}`);
  }

  function checkPointIds(errors, label, ids, knownPoint) {
    if (!Array.isArray(ids) || !ids.length) {
      errors.push(`${label} needs at least one grammar point`);
      return;
    }
    ids.forEach((id) => {
      if (!knownPoint(id)) errors.push(`${label} refers to unknown grammar point "${id}"`);
    });
    if (new Set(ids).size !== ids.length) errors.push(`${label} repeats a grammar point`);
  }

  function validateQuestion(question, label, knownPoint) {
    const errors = [];
    if (!question || typeof question !== "object") return [`${label} is not an object`];
    if (!isText(question.id) || !ID_PATTERN.test(question.id)) errors.push(`${label} needs a lowercase id`);
    if (!FORMATS.includes(question.format)) errors.push(`${label} has an unknown format`);
    checkMarkup(errors, `${label} prompt`, question.prompt);
    checkMarkup(errors, `${label} sentence`, question.sentence, { required: false });
    checkMarkup(errors, `${label} translation`, question.translation, { required: false });
    if (question.format === "fill" && !String(question.sentence || "").includes("＿＿")) {
      errors.push(`${label} is a fill-the-blank question without ＿＿ in its sentence`);
    }
    checkMarkup(errors, `${label} correct feedback`, question.correct);
    checkMarkup(errors, `${label} rule`, question.rule);
    checkMarkup(errors, `${label} explanation`, question.explain, { required: false });
    checkPointIds(errors, `${label}`, question.pointIds, knownPoint);
    const choices = Array.isArray(question.choices) ? question.choices : [];
    if (choices.length < 2 || choices.length > 4) errors.push(`${label} needs 2 to 4 choices`);
    if (!Number.isInteger(question.answer) || question.answer < 0 || question.answer >= choices.length) {
      errors.push(`${label} answer must point at one of its choices`);
    }
    const texts = choices.map((choice) => choiceKey(choice?.text));
    if (new Set(texts).size !== texts.length) errors.push(`${label} repeats a choice`);
    choices.forEach((choice, index) => {
      const choiceLabel = `${label} choice ${index + 1}`;
      if (!choice || typeof choice !== "object") {
        errors.push(`${choiceLabel} is not an object`);
        return;
      }
      checkMarkup(errors, choiceLabel, choice.text);
      checkMarkup(errors, `${choiceLabel} feedback`, choice.feedback, { required: false });
      if (choice.pointId !== undefined && !knownPoint(choice.pointId)) {
        errors.push(`${choiceLabel} refers to unknown grammar point "${choice.pointId}"`);
      }
      if (index !== question.answer && !isText(choice.feedback) && !isText(question.explain)) {
        errors.push(`${choiceLabel} is wrong but has no feedback`);
      }
    });
    return errors;
  }

  const BLOCK_TYPES = Object.freeze(["text", "sounds", "distance", "table", "list", "examples", "tip", "cards", "breakdown", "rule", "check", "spot"]);
  // Colour roles for the parts of a sentence breakdown and for cards.
  const TONES = Object.freeze(["topic", "particle", "info", "polite"]);

  function checkTone(errors, label, tone) {
    if (tone !== undefined && !TONES.includes(tone)) errors.push(`${label} has an unknown tone`);
  }

  // A sentence: Japanese, optional romaji, English.
  function checkSentence(errors, label, sentence, knownPoint) {
    if (!sentence || typeof sentence !== "object") {
      errors.push(`${label} is missing`);
      return;
    }
    checkMarkup(errors, label, sentence.ja);
    checkMarkup(errors, `${label} romaji`, sentence.romaji, { required: false });
    checkMarkup(errors, `${label} translation`, sentence.en);
    if (sentence.pointIds !== undefined) checkPointIds(errors, label, sentence.pointIds, knownPoint);
  }

  function validateBlock(block, label, knownPoint) {
    const errors = [];
    if (!block || typeof block !== "object" || !BLOCK_TYPES.includes(block.type)) return [`${label} has an unknown type`];
    const items = Array.isArray(block.items) ? block.items : [];
    if (block.type === "text" || block.type === "tip" || block.type === "rule") {
      checkMarkup(errors, label, block.text);
      checkMarkup(errors, `${label} title`, block.title, { required: false });
    } else if (block.type === "check") {
      // A quick question inside a section: 2 to 4 choices, one answer, and
      // feedback for every wrong choice.
      const choices = Array.isArray(block.choices) ? block.choices : [];
      checkMarkup(errors, `${label} prompt`, block.prompt);
      checkMarkup(errors, `${label} sentence`, block.sentence, { required: false });
      checkMarkup(errors, `${label} correct`, block.correct);
      if (choices.length < 2 || choices.length > 4) errors.push(`${label} needs 2 to 4 choices`);
      if (!Number.isInteger(block.answer) || block.answer < 0 || block.answer >= choices.length) errors.push(`${label} needs an answer`);
      choices.forEach((choice, index) => {
        checkMarkup(errors, `${label} choice ${index + 1}`, choice?.text);
        if (index !== block.answer) checkMarkup(errors, `${label} choice ${index + 1} feedback`, choice?.feedback);
      });
    } else if (block.type === "spot") {
      // Spot the mistake: each row is a wrong sentence, its fix and why.
      checkMarkup(errors, `${label} title`, block.title, { required: false });
      if (items.length < 2 || items.length > 6) errors.push(`${label} needs 2 to 6 items`);
      items.forEach((item, index) => {
        checkMarkup(errors, `${label} item ${index + 1} wrong`, item?.wrong);
        checkMarkup(errors, `${label} item ${index + 1} fix`, item?.fix);
        checkMarkup(errors, `${label} item ${index + 1} why`, item?.why);
        checkMarkup(errors, `${label} item ${index + 1} meaning`, item?.meaning, { required: false });
      });
    } else if (block.type === "sounds" || block.type === "distance") {
      if (items.length < 2 || items.length > 4) errors.push(`${label} needs 2 to 4 items`);
      items.forEach((item, index) => {
        const itemLabel = `${label} item ${index + 1}`;
        if (block.type === "sounds") {
          checkMarkup(errors, `${itemLabel} kana`, item?.kana);
          checkMarkup(errors, `${itemLabel} romaji`, item?.romaji);
          checkMarkup(errors, `${itemLabel} meaning`, item?.meaning);
        } else {
          checkMarkup(errors, `${itemLabel} symbol`, item?.symbol);
          checkMarkup(errors, `${itemLabel} label`, item?.label);
          checkMarkup(errors, `${itemLabel} kana`, item?.kana);
        }
      });
    } else if (block.type === "table") {
      const columns = Array.isArray(block.columns) ? block.columns : [];
      const rows = Array.isArray(block.rows) ? block.rows : [];
      checkMarkup(errors, `${label} caption`, block.caption, { required: false });
      if (columns.length < 2 || !rows.length) errors.push(`${label} needs at least two columns and one row`);
      columns.forEach((column, index) => checkMarkup(errors, `${label} column ${index + 1}`, column));
      rows.forEach((row, index) => {
        const rowLabel = `${label} row ${index + 1}`;
        const cells = Array.isArray(row?.cells) ? row.cells : [];
        checkMarkup(errors, `${rowLabel} label`, row?.label, { required: false });
        if (cells.length + (row?.label === undefined ? 0 : 1) !== columns.length) errors.push(`${rowLabel} needs one cell per column`);
        cells.forEach((cell, cellIndex) => checkMarkup(errors, `${rowLabel} cell ${cellIndex + 1}`, cell));
        if (row?.pointIds !== undefined) {
          checkPointIds(errors, rowLabel, row.pointIds, knownPoint);
          if (cells.length < 2) errors.push(`${rowLabel} links a point but has no translation`);
        }
      });
    } else if (block.type === "cards") {
      checkMarkup(errors, `${label} title`, block.title, { required: false });
      if (items.length < 2 || items.length > 4) errors.push(`${label} needs 2 to 4 cards`);
      items.forEach((item, index) => {
        const itemLabel = `${label} card ${index + 1}`;
        checkMarkup(errors, `${itemLabel} eyebrow`, item?.eyebrow, { required: false });
        checkMarkup(errors, `${itemLabel} main`, item?.main);
        checkMarkup(errors, `${itemLabel} sub`, item?.sub, { required: false });
        checkMarkup(errors, `${itemLabel} note`, item?.note, { required: false });
        checkTone(errors, itemLabel, item?.tone);
        if (item?.example !== undefined) checkSentence(errors, `${itemLabel} example`, item.example, knownPoint);
      });
    } else if (block.type === "breakdown") {
      checkMarkup(errors, `${label} title`, block.title, { required: false });
      const parts = Array.isArray(block.parts) ? block.parts : [];
      if (parts.length < 2 || parts.length > 5) errors.push(`${label} needs 2 to 5 parts`);
      parts.forEach((part, index) => {
        const partLabel = `${label} part ${index + 1}`;
        checkMarkup(errors, partLabel, part?.ja);
        checkMarkup(errors, `${partLabel} romaji`, part?.romaji, { required: false });
        checkMarkup(errors, `${partLabel} label`, part?.label);
        checkTone(errors, partLabel, part?.tone);
      });
      checkSentence(errors, `${label} sentence`, block.sentence, knownPoint);
      checkMarkup(errors, `${label} note`, block.note, { required: false });
    } else {
      checkMarkup(errors, `${label} title`, block.title, { required: false });
      if (!items.length) errors.push(`${label} needs items`);
      items.forEach((item, index) => {
        const itemLabel = `${label} item ${index + 1}`;
        if (block.type === "list") {
          checkMarkup(errors, itemLabel, item);
          return;
        }
        checkMarkup(errors, `${itemLabel} label`, item?.label, { required: false });
        checkSentence(errors, itemLabel, item, knownPoint);
        checkMarkup(errors, `${itemLabel} note`, item?.note, { required: false });
      });
    }
    return errors;
  }

  const isPermutation = (list, size) => Array.isArray(list) && list.length === size
    && [...list].sort((left, right) => left - right).every((value, index) => value === index);

  // Exercise shapes (see grammar-lessons-data.js):
  //   particle  sentence with ＿＿ blanks, blanks: [{ answers: [particles], feedback?: { particle: text } }]
  //   order     tiles in their natural order, also?: other accepted orders as tile indexes, decoys?: extra tiles
  //   fix       parts of a sentence with one mistake at parts[wrong], choices to fix it, answer
  function validateExercise(exercise, label, knownPoint) {
    const errors = [];
    if (!exercise || typeof exercise !== "object") return [`${label} is not an object`];
    if (!isText(exercise.id) || !ID_PATTERN.test(exercise.id)) errors.push(`${label} needs a lowercase id`);
    if (!EXERCISE_TYPES.includes(exercise.type)) return [...errors, `${label} has an unknown exercise type`];
    checkMarkup(errors, `${label} prompt`, exercise.prompt, { required: false });
    checkMarkup(errors, `${label} translation`, exercise.translation, { required: false });
    checkMarkup(errors, `${label} correct feedback`, exercise.correct);
    checkMarkup(errors, `${label} rule`, exercise.rule);
    checkMarkup(errors, `${label} explanation`, exercise.explain, { required: exercise.type !== "fix" });
    checkPointIds(errors, label, exercise.pointIds, knownPoint);

    if (exercise.type === "particle") {
      checkMarkup(errors, `${label} sentence`, exercise.sentence);
      const blanks = Array.isArray(exercise.blanks) ? exercise.blanks : [];
      const gaps = String(exercise.sentence || "").split(BLANK).length - 1;
      const known = [...PARTICLE_TILES, ...ENDING_TILES];
      if (exercise.tiles !== undefined && (!Array.isArray(exercise.tiles) || exercise.tiles.length < 2 || exercise.tiles.length > 9
        || !exercise.tiles.every((tile) => known.includes(tile)) || new Set(exercise.tiles).size !== exercise.tiles.length)) {
        errors.push(`${label} tiles must be 2 to 9 different particles`);
      }
      const offered = Array.isArray(exercise.tiles) ? exercise.tiles : PARTICLE_TILES;
      if (!blanks.length || blanks.length > 4 || gaps !== blanks.length) errors.push(`${label} needs one blank entry for each ＿＿, up to four`);
      blanks.forEach((blank, index) => {
        const answers = Array.isArray(blank?.answers) ? blank.answers : [];
        if (!answers.length || !answers.every((answer) => offered.includes(answer))) {
          errors.push(`${label} blank ${index + 1} needs answers from the particle tiles`);
        }
        Object.entries(blank?.feedback || {}).forEach(([particle, text]) => {
          if (!offered.includes(particle)) errors.push(`${label} blank ${index + 1} has feedback for an unknown particle`);
          checkMarkup(errors, `${label} blank ${index + 1} feedback`, text);
        });
      });
    } else if (exercise.type === "order") {
      const tiles = Array.isArray(exercise.tiles) ? exercise.tiles : [];
      if (tiles.length < 2 || tiles.length > 8) errors.push(`${label} needs 2 to 8 tiles`);
      tiles.forEach((tile, index) => checkMarkup(errors, `${label} tile ${index + 1}`, tile));
      (exercise.decoys || []).forEach((tile, index) => checkMarkup(errors, `${label} decoy ${index + 1}`, tile));
      if (exercise.decoys !== undefined && (!Array.isArray(exercise.decoys) || exercise.decoys.length > 3)) errors.push(`${label} can have up to three decoys`);
      const all = [...tiles, ...(exercise.decoys || [])].map(plainText);
      if (new Set(all).size !== all.length) errors.push(`${label} repeats a tile`);
      (exercise.also || []).forEach((order, index) => {
        if (!isPermutation(order, tiles.length)) errors.push(`${label} accepted order ${index + 1} must use every tile once`);
      });
    } else {
      const parts = Array.isArray(exercise.parts) ? exercise.parts : [];
      if (parts.length < 2 || parts.length > 6) errors.push(`${label} needs 2 to 6 parts`);
      parts.forEach((part, index) => checkMarkup(errors, `${label} part ${index + 1}`, part));
      if (!Number.isInteger(exercise.wrong) || exercise.wrong < 0 || exercise.wrong >= parts.length) errors.push(`${label} must point at the wrong part`);
      const choices = Array.isArray(exercise.choices) ? exercise.choices : [];
      if (choices.length < 2 || choices.length > 4) errors.push(`${label} needs 2 to 4 fixes to choose from`);
      if (!Number.isInteger(exercise.answer) || exercise.answer < 0 || exercise.answer >= choices.length) errors.push(`${label} answer must point at one of its fixes`);
      const texts = choices.map((choice) => choiceKey(choice?.text));
      if (new Set(texts).size !== texts.length) errors.push(`${label} repeats a fix`);
      if (texts.includes(choiceKey(parts[exercise.wrong]))) errors.push(`${label} offers the mistake itself as a fix`);
      choices.forEach((choice, index) => {
        checkMarkup(errors, `${label} fix ${index + 1}`, choice?.text);
        checkMarkup(errors, `${label} fix ${index + 1} feedback`, choice?.feedback, { required: false });
        if (index !== exercise.answer && !isText(choice?.feedback) && !isText(exercise.explain)) errors.push(`${label} fix ${index + 1} is wrong but has no feedback`);
      });
    }
    return errors;
  }

  function validateLesson(lesson, { knownPoint = (id) => Boolean(grammar.pointById(id)), knownUnit = () => true } = {}) {
    if (!lesson || typeof lesson !== "object" || Array.isArray(lesson)) return ["the lesson is not an object"];
    const errors = [];
    const label = isText(lesson.id) ? `lesson "${lesson.id}"` : "a lesson";
    if (!isText(lesson.id) || !ID_PATTERN.test(lesson.id)) errors.push(`${label} needs a lowercase id`);
    if (!Number.isInteger(lesson.order) || lesson.order < 1) errors.push(`${label} needs a positive whole order`);
    if (!isText(lesson.level)) errors.push(`${label} needs a level`);
    checkMarkup(errors, `${label} title`, lesson.title);
    checkMarkup(errors, `${label} description`, lesson.description);
    checkMarkup(errors, `${label} intro`, lesson.intro, { required: false });
    checkMarkup(errors, `${label} card title`, lesson.cardTitle, { required: false });
    checkMarkup(errors, `${label} glyph`, lesson.glyph, { required: false });
    if (isText(lesson.glyph) && [...plainText(lesson.glyph)].length > 6) errors.push(`${label} glyph must be 6 characters or fewer`);
    if (lesson.romaji !== undefined && !(isText(lesson.romaji) && /^[a-z ·]+$/.test(lesson.romaji))) errors.push(`${label} romaji must be lowercase Latin letters`);
    if (!Number.isInteger(lesson.minutes) || lesson.minutes < 2 || lesson.minutes > 5) {
      errors.push(`${label} must take 2 to 5 minutes`);
    }
    checkPointIds(errors, label, lesson.pointIds, knownPoint);

    const checkSections = (list, name) => list.forEach((section, index) => {
      const sectionLabel = `${label} ${name} ${index + 1}`;
      checkMarkup(errors, `${sectionLabel} title`, section?.title);
      const blocks = Array.isArray(section?.blocks) ? section.blocks : [];
      if (!blocks.length) errors.push(`${sectionLabel} needs at least one block`);
      blocks.forEach((block, blockIndex) => errors.push(...validateBlock(block, `${sectionLabel} block ${blockIndex + 1}`, knownPoint)));
    });
    const sections = Array.isArray(lesson.sections) ? lesson.sections : [];
    if (sections.length < 1 || sections.length > MAX_SECTIONS) errors.push(`${label} needs 1 to ${MAX_SECTIONS} sections`);
    checkSections(sections, "section");
    if (lesson.lead !== undefined) {
      const lead = Array.isArray(lesson.lead) ? lesson.lead : [];
      if (!lead.length || lead.length > 3) errors.push(`${label} lead needs 1 to 3 blocks`);
      lead.forEach((block, index) => errors.push(...validateBlock(block, `${label} lead block ${index + 1}`, knownPoint)));
    }
    if (lesson.closing !== undefined) {
      const closing = Array.isArray(lesson.closing) ? lesson.closing : [];
      if (!closing.length || closing.length > 2) errors.push(`${label} needs 1 or 2 closing sections`);
      checkSections(closing, "closing section");
    }

    const practice = lesson.practice && typeof lesson.practice === "object" ? lesson.practice : {};
    checkMarkup(errors, `${label} practice title`, practice.title, { required: false });
    const questions = Array.isArray(practice.questions) ? practice.questions : [];
    if (questions.length < 3 || questions.length > MAX_QUESTIONS) errors.push(`${label} needs 3 to ${MAX_QUESTIONS} practice questions`);
    if (lesson.unit !== undefined && !(isText(lesson.unit) && ID_PATTERN.test(lesson.unit) && knownUnit(lesson.unit))) {
      errors.push(`${label} belongs to an unknown unit`);
    }
    questions.forEach((question, index) => {
      errors.push(...validateQuestion(question, `${label} question ${index + 1}`, knownPoint));
    });
    const questionIds = questions.map((question) => question?.id);
    if (new Set(questionIds).size !== questionIds.length) errors.push(`${label} repeats a question id`);
    if (lesson.exercises !== undefined) {
      const exercises = Array.isArray(lesson.exercises) ? lesson.exercises : [];
      if (!exercises.length || exercises.length > MAX_EXERCISES) errors.push(`${label} needs 1 to ${MAX_EXERCISES} exercises`);
      exercises.forEach((exercise, index) => errors.push(...validateExercise(exercise, `${label} exercise ${index + 1}`, knownPoint)));
      const ids = [...questionIds, ...exercises.map((exercise) => exercise?.id)];
      if (new Set(ids).size !== ids.length) errors.push(`${label} repeats an exercise id`);
    }
    errors.push(...learnMoreErrors(lesson.learnMore, `${label} Learn more`));
    if (lesson.takeaway !== undefined) {
      checkMarkup(errors, `${label} takeaway title`, lesson.takeaway?.title);
      checkMarkup(errors, `${label} takeaway`, lesson.takeaway?.text);
    }
    return errors;
  }

  // Valid lessons in unlock order. A malformed lesson, or one whose id or
  // order repeats an earlier lesson, is skipped with a warning so one bad
  // entry never takes the rest of Grammar down with it. With checked: true
  // (data from grammar-lessons-checked.js, which
  // scripts/build-grammar-lessons.js has already checked in full) each
  // lesson's fields aren't checked again; repeated ids and orders still are.
  function loadLessons(source, options = {}) {
    const loader = lessonLoader(options);
    (Array.isArray(source) ? source : []).forEach(loader.add);
    return loader.done();
  }

  // The same, a few lessons at a time, giving the page back in between:
  // for building something in the background while the learner works.
  async function loadLessonsInSteps(source, options = {}, step = 20) {
    const loader = lessonLoader(options);
    const list = Array.isArray(source) ? source : [];
    for (let index = 0; index < list.length; index += 1) {
      loader.add(list[index], index);
      if (index % step === step - 1) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    return loader.done();
  }

  function lessonLoader({ warn = () => {}, knownPoint, knownUnit, checked = false } = {}) {
    const valid = [];
    const ids = new Set();
    const orders = new Set();
    return {
      add(lesson, index) {
        const errors = checked ? [] : validateLesson(lesson, { ...(knownPoint ? { knownPoint } : {}), ...(knownUnit ? { knownUnit } : {}) });
        if (!errors.length && ids.has(lesson.id)) errors.push(`lesson id "${lesson.id}" is already used`);
        if (!errors.length && orders.has(lesson.order)) errors.push(`lesson order ${lesson.order} is already used`);
        if (errors.length) {
          warn(`Skipped grammar lesson ${lesson?.id ? `"${lesson.id}"` : `at position ${index + 1}`}: ${errors.join("; ")}`);
          return;
        }
        ids.add(lesson.id);
        orders.add(lesson.order);
        valid.push(lesson);
      },
      done: () => Object.freeze(valid.sort((left, right) => left.order - right.order))
    };
  }

  // ---- Saved progress ---------------------------------------------------------

  const count = (value) => Math.max(0, Math.floor(Number(value) || 0));
  const stamp = (value) => Math.max(0, Number(value) || 0);
  const idList = (value) => [...new Set((Array.isArray(value) ? value : []).map(String).filter((id) => ID_PATTERN.test(id)))].slice(0, 50);

  function normaliseRecord(value) {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const bestTotal = count(source.bestTotal);
    const lastTotal = count(source.lastTotal);
    return {
      completed: Boolean(source.completed),
      firstCompletedAt: stamp(source.firstCompletedAt),
      lastCompletedAt: stamp(source.lastCompletedAt),
      attempts: count(source.attempts),
      bestCorrect: Math.min(count(source.bestCorrect), bestTotal),
      bestTotal,
      lastCorrect: Math.min(count(source.lastCorrect), lastTotal),
      lastTotal,
      lastMissedQuestionIds: idList(source.lastMissedQuestionIds),
      lastMissedPointIds: idList(source.lastMissedPointIds).filter((id) => grammar.pointById(id)),
      missedPractice: count(source.missedPractice),
      practiceAttempts: count(source.practiceAttempts),
      practiceBestCorrect: Math.min(count(source.practiceBestCorrect), count(source.practiceBestTotal)),
      practiceBestTotal: count(source.practiceBestTotal),
      lastPracticedAt: stamp(source.lastPracticedAt)
    };
  }

  // Records are kept for every well-formed id, including lessons this build
  // does not ship, so a restored backup from a newer lesson set loses nothing.
  function normaliseProgress(value) {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const lessons = {};
    const rows = source.lessons && typeof source.lessons === "object" && !Array.isArray(source.lessons) ? source.lessons : {};
    Object.entries(rows).slice(0, 500).forEach(([id, record]) => {
      if (ID_PATTERN.test(id)) lessons[id] = normaliseRecord(record);
    });
    const units = {};
    const unitRows = source.units && typeof source.units === "object" && !Array.isArray(source.units) ? source.units : {};
    Object.entries(unitRows).slice(0, 100).forEach(([id, record]) => {
      if (ID_PATTERN.test(id)) units[id] = normaliseUnitRecord(record);
    });
    return { version: STORAGE_VERSION, lessons, units };
  }

  function recordFor(progress, lessonId) {
    return normaliseRecord(progress?.lessons?.[lessonId]);
  }

  function normaliseUnitRecord(value) {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const bestTotal = count(source.bestTotal);
    const lastTotal = count(source.lastTotal);
    return {
      passed: Boolean(source.passed),
      firstPassedAt: stamp(source.firstPassedAt),
      lastTakenAt: stamp(source.lastTakenAt),
      attempts: count(source.attempts),
      bestCorrect: Math.min(count(source.bestCorrect), bestTotal),
      bestTotal,
      lastCorrect: Math.min(count(source.lastCorrect), lastTotal),
      lastTotal
    };
  }

  function unitRecordFor(progress, unitId) {
    return normaliseUnitRecord(progress?.units?.[unitId]);
  }

  // ---- Unlocking ----------------------------------------------------------------

  function completedCount(lessons, progress) {
    return lessons.filter((lesson) => progress?.lessons?.[lesson.id]?.completed).length;
  }

  // One row per lesson, in order. Lessons open one at a time: the first
  // lesson is open, and each later one opens once the lesson before it is
  // completed. A completed lesson always stays open, even if lessons were
  // inserted before it later.
  // A unit is complete once all its lessons are done and, when it has a test
  // (hasTest), the test is passed. Lessons of a later unit wait for every
  // earlier unit to be complete; waitsForUnit names the closest one still open,
  // so each unit points at the unit just before it.
  function lessonStates(lessons, progress, { hasTest = () => true } = {}) {
    const unitDone = new Map();
    lessons.forEach((lesson) => {
      if (!lesson.unit) return;
      const done = recordFor(progress, lesson.id).completed && unitDone.get(lesson.unit) !== false;
      unitDone.set(lesson.unit, done);
    });
    const complete = (unitId) => unitDone.get(unitId) && (!hasTest(unitId) || unitRecordFor(progress, unitId).passed);
    const earlierUnits = [];
    return lessons.map((lesson, index) => {
      const record = recordFor(progress, lesson.id);
      if (lesson.unit && !earlierUnits.includes(lesson.unit)) earlierUnits.push(lesson.unit);
      const waitsForUnit = lesson.unit ? earlierUnits.slice(0, earlierUnits.indexOf(lesson.unit)).findLast((unitId) => !complete(unitId)) || "" : "";
      const previousDone = index === 0 || recordFor(progress, lessons[index - 1].id).completed;
      const unlocked = record.completed || (previousDone && !waitsForUnit);
      const earlierLeft = lessons.slice(0, index).filter((earlier) => !recordFor(progress, earlier.id).completed).length;
      return {
        lesson,
        position: index + 1,
        unlocked,
        completed: record.completed,
        lessonsToUnlock: unlocked ? 0 : Math.max(1, earlierLeft),
        waitsForUnit: unlocked ? "" : waitsForUnit,
        record
      };
    });
  }

  function isUnlocked(lessons, progress, lessonId, options) {
    return lessonStates(lessons, progress, options).some((row) => row.lesson.id === lessonId && row.unlocked);
  }

  // ---- Quiz -----------------------------------------------------------------------

  // A stable shuffle, so a retry shows the choices in a new order while one
  // attempt keeps the same order if the screen is drawn again.
  function choiceOrder(question, seed = 0) {
    const indexes = (question?.choices || []).map((_, index) => index);
    const rank = (index) => {
      let hash = 2166136261;
      for (const character of `${question.id}:${seed}:${index}`) {
        hash ^= character.charCodeAt(0);
        hash = Math.imul(hash, 16777619);
      }
      return hash >>> 0;
    };
    return indexes.sort((left, right) => rank(left) - rank(right));
  }

  function judge(question, choiceIndex) {
    const index = Number(choiceIndex);
    const choice = question?.choices?.[index];
    if (!choice) return null;
    const correct = index === question.answer;
    const primary = question.pointIds[0];
    return {
      questionId: question.id,
      choiceIndex: index,
      correct,
      message: correct ? question.correct : (choice.feedback || question.explain || ""),
      rule: correct ? "" : question.rule,
      answerText: question.choices[question.answer].text,
      pointId: primary,
      confusedPointId: !correct && choice.pointId && choice.pointId !== primary ? choice.pointId : ""
    };
  }

  // A fill question's sentence with the answer highlighted in its gap, as
  // markup. An answer for two gaps, like で・を, fills them in turn, and an
  // English answer, like "No particle", leaves its gap empty.
  function filledSentence(question) {
    const pieces = String(question?.sentence ?? "").split(BLANK);
    const answer = String(question?.choices?.[question?.answer]?.text ?? "");
    const fills = pieces.length > 2 ? answer.split("・") : [answer];
    return pieces.map((piece, index) => {
      const fill = index < pieces.length - 1 ? fills[index] ?? "" : "";
      return piece + (/[぀-ヿ㐀-鿿]/u.test(fill) ? `{${fill}}` : "");
    }).join("");
  }

  // answers: [{ questionId, choiceIndex }], in the order they were given.
  function scoreAnswers(questions, answers) {
    const byId = new Map((Array.isArray(answers) ? answers : []).map((answer) => [answer.questionId, answer]));
    const rows = questions.map((question) => {
      const given = byId.get(question.id);
      // Practice exercises are judged as they are answered and arrive with
      // their result; quiz questions arrive with the choice picked.
      const result = given ? (given.result || judge(question, given.choiceIndex)) : null;
      return { question, result, correct: Boolean(result?.correct) };
    });
    const correct = rows.filter((row) => row.correct).length;
    const missed = rows.filter((row) => !row.correct);
    return {
      correct,
      total: questions.length,
      percent: questions.length ? Math.round(correct / questions.length * 100) : 0,
      missedQuestionIds: missed.map((row) => row.question.id),
      missedPointIds: [...new Set(missed.flatMap((row) => row.question.pointIds.slice(0, 1)
        .concat(row.result?.confusedPointId ? [row.result.confusedPointId] : [])))],
      rows
    };
  }

  function questionsForRun(lesson, missedQuestionIds = null) {
    const questions = lesson.practice.questions;
    if (!Array.isArray(missedQuestionIds)) return [...questions];
    const wanted = new Set(missedQuestionIds);
    return questions.filter((question) => wanted.has(question.id));
  }

  function passMark(total, percent = PASS_PERCENT) {
    return Math.ceil(count(total) * percent / 100);
  }

  function isPass(score, percent = PASS_PERCENT) {
    return Boolean(score?.total) && score.correct >= passMark(score.total, percent);
  }

  // kind "lesson" is a full quiz: it counts as an attempt, and a pass
  // completes the lesson. A lesson stays completed after a later lower score.
  // kind "missed" only replays missed questions, so it neither completes the
  // lesson nor changes the best score.
  function recordAttempt(progressValue, lessonId, score, { kind = "lesson", now = Date.now() } = {}) {
    const progress = normaliseProgress(progressValue);
    const record = recordFor(progress, lessonId);
    if (kind === "missed") {
      record.missedPractice += 1;
      const stillMissed = new Set(score.missedQuestionIds);
      record.lastMissedQuestionIds = record.lastMissedQuestionIds.filter((id) => stillMissed.has(id));
      record.lastMissedPointIds = score.missedPointIds.filter((id) => grammar.pointById(id));
    } else {
      record.attempts += 1;
      if (isPass(score)) {
        record.completed = true;
        record.firstCompletedAt ||= now;
        record.lastCompletedAt = now;
      }
      record.lastCorrect = score.correct;
      record.lastTotal = score.total;
      const currentBest = record.bestTotal ? record.bestCorrect / record.bestTotal : -1;
      if (score.total && score.correct / score.total >= currentBest) {
        record.bestCorrect = score.correct;
        record.bestTotal = score.total;
      }
      record.lastMissedQuestionIds = [...score.missedQuestionIds];
      record.lastMissedPointIds = score.missedPointIds.filter((id) => grammar.pointById(id));
    }
    progress.lessons[lessonId] = record;
    return progress;
  }

  // Lessons grouped by unit, in lesson order. A lesson without a known unit
  // goes in a final group with no title.
  function groupByUnit(lessons, units) {
    const list = Array.isArray(units) ? units : [];
    const groups = list.map((unit) => ({ unit, lessons: lessons.filter((lesson) => lesson.unit === unit.id) }))
      .filter((group) => group.lessons.length);
    const known = new Set(list.map((unit) => unit.id));
    const rest = lessons.filter((lesson) => !known.has(lesson.unit));
    if (rest.length) groups.push({ unit: null, lessons: rest });
    return groups;
  }

  // ---- Practice exercises -------------------------------------------------------

  function particleTiles(exercise) {
    if (Array.isArray(exercise.tiles)) return [...exercise.tiles];
    const needsNone = exercise.blanks.some((blank) => blank.answers.includes(""));
    const tiles = PARTICLE_TILES.filter((tile) => tile !== "" || needsNone);
    // Ten tiles at most, one per number key (1–9 and 0): with No particle
    // added, the last particle that answers no gap makes way for it.
    if (tiles.length > 10) {
      const answers = new Set(exercise.blanks.flatMap((blank) => blank.answers));
      const drop = tiles.findLastIndex((tile) => tile !== "" && !answers.has(tile));
      if (drop >= 0) tiles.splice(drop, 1);
    }
    return tiles;
  }

  function fillBlanks(sentence, picks) {
    const pieces = String(sentence).split(BLANK);
    return pieces.map((piece, index) => (index < picks.length ? piece + (picks[index] ?? "") : piece)).join("");
  }

  function confusionFor(primary, particle) {
    const point = PARTICLE_POINTS[particle] || "";
    return point && point !== primary && grammar.pointById(point) ? point : "";
  }

  // picks: one particle ("" for none) per blank, in order.
  function judgeParticle(exercise, picks) {
    if (!Array.isArray(picks) || picks.length !== exercise.blanks.length) return null;
    const blanks = exercise.blanks.map((blank, index) => ({ pick: picks[index], answers: blank.answers, correct: blank.answers.includes(picks[index]) }));
    const correct = blanks.every((blank) => blank.correct);
    const firstWrong = blanks.findIndex((blank) => !blank.correct);
    const primary = exercise.pointIds[0];
    return {
      questionId: exercise.id,
      correct,
      blanks,
      message: correct ? exercise.correct : (exercise.blanks[firstWrong].feedback?.[picks[firstWrong]] || exercise.explain),
      rule: correct ? "" : exercise.rule,
      answerText: fillBlanks(exercise.sentence, exercise.blanks.map((blank) => blank.answers[0])),
      givenText: fillBlanks(exercise.sentence, picks),
      pointId: primary,
      confusedPointId: correct ? "" : confusionFor(primary, picks[firstWrong])
    };
  }

  // order: tile indexes as placed, counting decoys after the real tiles.
  function judgeOrder(exercise, order) {
    if (!Array.isArray(order) || !order.length) return null;
    const accepted = [exercise.tiles.map((_, index) => index), ...(exercise.also || [])];
    const correct = accepted.some((candidate) => candidate.length === order.length && candidate.every((value, index) => value === order[index]));
    const all = [...exercise.tiles, ...(exercise.decoys || [])];
    const finalTiles = new Set(accepted.map((candidate) => candidate.at(-1)));
    const notes = [];
    // The right pieces in a wrong order get feedback about the order; the
    // item's explain is written about its decoy, so it isn't shown then.
    let aboutOrder = false;
    if (!correct && order.some((index) => index >= exercise.tiles.length)) notes.push("One of your pieces doesn't belong in this sentence.");
    else if (!correct && order.length < exercise.tiles.length) notes.push("Use every piece.");
    else if (!correct) {
      aboutOrder = true;
      notes.push("Those are the right pieces, in a different order.");
      // A sentence ends in its predicate; a noun phrase has none to keep last.
      const hasEnding = /[。？！?!]$/.test(plainText(exercise.tiles.at(-1)));
      if (hasEnding && !finalTiles.has(order.at(-1))) notes.push("The ending (the verb, adjective or です) goes last.");
      else {
        const target = accepted[0];
        const at = order.findIndex((value, index) => value !== target[index]);
        if (at >= 0) notes.push(`Here, ${exercise.tiles[target[at]]} comes before ${exercise.tiles[order[at]]}.`);
      }
    }
    return {
      questionId: exercise.id,
      correct,
      message: correct ? exercise.correct : (aboutOrder ? notes : [...notes, exercise.explain]).join(" "),
      rule: correct ? "" : exercise.rule,
      answerText: exercise.tiles.join(""),
      givenText: order.map((index) => all[index] ?? "").join(""),
      pointId: exercise.pointIds[0],
      confusedPointId: ""
    };
  }

  // partIndex: the part picked as the mistake; choiceIndex: the fix chosen.
  function judgeFix(exercise, partIndex, choiceIndex) {
    const choice = exercise.choices?.[choiceIndex];
    if (!choice || !Number.isInteger(partIndex)) return null;
    const found = partIndex === exercise.wrong;
    const fixed = choiceIndex === exercise.answer;
    const correct = found && fixed;
    const fixedParts = exercise.parts.map((part, index) => (index === exercise.wrong ? exercise.choices[exercise.answer].text : part));
    const notes = [];
    if (!found) {
      // Keep the part's markup so its furigana show.
      const part = exercise.parts[exercise.wrong];
      notes.push(`The mistake was in ${part}${plainText(part).endsWith("。") ? "" : "."}`);
    }
    if (!fixed) notes.push(choice.feedback || exercise.explain || "");
    else if (!found) notes.push("Your fix was right.");
    return {
      questionId: exercise.id,
      correct,
      found,
      fixed,
      message: correct ? exercise.correct : notes.filter(Boolean).join(" "),
      rule: correct ? "" : exercise.rule,
      answerText: fixedParts.join(""),
      pointId: exercise.pointIds[0],
      confusedPointId: ""
    };
  }

  // A practice run never completes a lesson; it keeps its own attempts and
  // best first-try score.
  function recordPractice(progressValue, lessonId, score, { now = Date.now() } = {}) {
    const progress = normaliseProgress(progressValue);
    const record = recordFor(progress, lessonId);
    record.practiceAttempts += 1;
    record.lastPracticedAt = now;
    const currentBest = record.practiceBestTotal ? record.practiceBestCorrect / record.practiceBestTotal : -1;
    if (score.total && score.correct / score.total >= currentBest) {
      record.practiceBestCorrect = score.correct;
      record.practiceBestTotal = score.total;
    }
    progress.lessons[lessonId] = record;
    return progress;
  }

  // ---- Unit tests -----------------------------------------------------------------
  // Each unit ends with a test drawn from its lessons' quizzes and its own
  // question bank. Unit test questions are lesson questions with one more
  // field, lesson: the id of the lesson in the unit whose grammar they test.

  // checked: true, as for loadLessons, leaves out each question's own checks.
  function loadUnitTests(source, lessons, { warn = () => {}, knownPoint = (id) => Boolean(grammar.pointById(id)), checked = false } = {}) {
    const tests = new Map();
    const ids = new Set(lessons.flatMap((lesson) => lesson.practice.questions.map((question) => question.id)));
    (Array.isArray(source) ? source : []).forEach((test, index) => {
      const unitLessons = lessons.filter((lesson) => lesson.unit === test?.unit);
      if (test?.length !== undefined && !(Number.isInteger(test.length) && test.length >= 10 && test.length <= 60)) {
        warn(`Unit test "${test?.unit}" length must be 10 to 60; using ${UNIT_TEST_LENGTH}`);
      }
      if (!unitLessons.length) {
        warn(`Skipped unit test ${index + 1}: unit "${test?.unit}" has no lessons`);
        return;
      }
      const questions = [];
      (Array.isArray(test.questions) ? test.questions : []).forEach((question, questionIndex) => {
        const label = `unit test "${test.unit}" question ${questionIndex + 1}`;
        const errors = checked ? [] : validateQuestion(question, label, knownPoint);
        const lesson = unitLessons.find((row) => row.id === question?.lesson);
        if (!lesson) errors.push(`${label} must name a lesson in its unit`);
        else if (!lesson.pointIds.includes(question.pointIds?.[0])) errors.push(`${label} must test a point its lesson teaches`);
        if (ids.has(question?.id)) errors.push(`${label} id "${question.id}" is already used`);
        if (errors.length) {
          warn(`Skipped ${label}: ${errors.join("; ")}`);
          return;
        }
        ids.add(question.id);
        questions.push(question);
      });
      tests.set(test.unit, Object.freeze(questions));
    });
    return tests;
  }

  // A unit's test settings: how many questions it draws, and whether the
  // lessons' practice exercises join the pool.
  function unitTestSettings(source, unitId) {
    const test = (Array.isArray(source) ? source : []).find((entry) => entry?.unit === unitId) || {};
    const length = Number.isInteger(test.length) ? Math.min(60, Math.max(10, test.length)) : UNIT_TEST_LENGTH;
    return { length, practice: test.practice === true };
  }

  // Every question a unit test can use, grouped by lesson in lesson order.
  function unitTestPool(unitId, lessons, unitQuestions = [], { practice = false } = {}) {
    return lessons.filter((lesson) => lesson.unit === unitId).map((lesson) => ({
      lesson,
      questions: [
        ...lesson.practice.questions,
        ...unitQuestions.filter((question) => question.lesson === lesson.id),
        ...(practice ? lesson.exercises || [] : [])
      ]
    }));
  }

  // Draws one test. Each lesson gets an even share (earlier lessons take any
  // remainder), questions are picked at random within a lesson, and the
  // final order is shuffled. random() returns [0, 1), like Math.random.
  function drawUnitTest(pool, { length = UNIT_TEST_LENGTH, random = Math.random } = {}) {
    const shuffle = (list) => {
      const copy = [...list];
      for (let index = copy.length - 1; index > 0; index -= 1) {
        const other = Math.floor(random() * (index + 1));
        [copy[index], copy[other]] = [copy[other], copy[index]];
      }
      return copy;
    };
    const groups = pool.map((group) => shuffle(group.questions)).filter((questions) => questions.length);
    const picked = [];
    for (let round = 0; picked.length < length; round += 1) {
      const before = picked.length;
      groups.forEach((questions) => {
        if (picked.length < length && round < questions.length) picked.push(questions[round]);
      });
      if (picked.length === before) break;
    }
    return shuffle(picked);
  }

  function recordUnitTest(progressValue, unitId, score, { now = Date.now() } = {}) {
    const progress = normaliseProgress(progressValue);
    const record = unitRecordFor(progress, unitId);
    record.attempts += 1;
    record.lastTakenAt = now;
    record.lastCorrect = score.correct;
    record.lastTotal = score.total;
    if (isPass(score, UNIT_PASS_PERCENT)) {
      record.passed = true;
      record.firstPassedAt ||= now;
    }
    const currentBest = record.bestTotal ? record.bestCorrect / record.bestTotal : -1;
    if (score.total && score.correct / score.total >= currentBest) {
      record.bestCorrect = score.correct;
      record.bestTotal = score.total;
    }
    progress.units[unitId] = record;
    return progress;
  }

  // One row per unit that has lessons. A unit test opens once every lesson
  // in the unit is completed.
  function unitStates(units, lessons, progress) {
    return groupByUnit(lessons, units).filter((group) => group.unit).map((group) => {
      const done = group.lessons.filter((lesson) => progress?.lessons?.[lesson.id]?.completed).length;
      return {
        unit: group.unit,
        lessons: group.lessons,
        unlocked: done === group.lessons.length,
        lessonsToUnlock: group.lessons.length - done,
        record: unitRecordFor(progress, group.unit.id)
      };
    });
  }

  // ---- Lessons home ---------------------------------------------------------------

  // Each lesson keeps one colour everywhere it appears, in a repeating cycle.
  const LESSON_COLOURS = Object.freeze(["indigo", "terracotta", "green", "plum", "teal", "amber"]);

  function lessonColour(position) {
    return LESSON_COLOURS[(Math.max(1, Math.floor(Number(position) || 1)) - 1) % LESSON_COLOURS.length];
  }

  // One row per unit, in order, for the lessons home and the unit pages.
  // Lessons without a known unit form a last group with no unit. state is
  // "locked" (no lesson open yet), "progress" (lessons left to do), "ready"
  // (every lesson done, the test not passed yet) or "complete".
  function unitOverview(units, lessons, progress, { hasTest = () => true } = {}) {
    const rows = lessonStates(lessons, progress, { hasTest });
    const byId = new Map(rows.map((row) => [row.lesson.id, row]));
    const upNext = rows.find((row) => row.unlocked && !row.completed)?.lesson.id || "";
    return groupByUnit(lessons, units).map((group, index) => {
      const lessonRows = group.lessons.map((lesson) => byId.get(lesson.id));
      const done = lessonRows.filter((row) => row.completed).length;
      const record = group.unit ? unitRecordFor(progress, group.unit.id) : null;
      const test = Boolean(group.unit) && Boolean(hasTest(group.unit.id));
      const open = lessonRows.some((row) => row.unlocked);
      let state = "progress";
      if (!open) state = "locked";
      else if (done === lessonRows.length) state = test && !record.passed ? "ready" : "complete";
      return {
        key: group.unit?.id || "more-lessons",
        number: index + 1,
        unit: group.unit,
        lessons: lessonRows,
        done,
        total: lessonRows.length,
        state,
        hasTest: test,
        testPassed: Boolean(record?.passed),
        testAttempts: record?.attempts || 0,
        lessonsToOpen: open ? 0 : lessonRows[0].lessonsToUnlock,
        waitsForUnit: open ? "" : lessonRows[0].waitsForUnit,
        upNext: lessonRows.some((row) => row.lesson.id === upNext) ? upNext : ""
      };
    });
  }

  // What the lessons home suggests next: the next open lesson, or a unit's
  // test straight after its last lesson, before the next unit is begun, and
  // any test still to pass once every lesson is done.
  function suggestNext(overview) {
    const rows = Array.isArray(overview) ? overview : [];
    const lessonRow = rows.flatMap((row) => row.lessons).find((row) => row.unlocked && !row.completed);
    const ready = rows.filter((row) => row.state === "ready");
    if (!lessonRow) return ready.length ? { type: "test", unit: ready[0] } : { type: "done" };
    const home = rows.find((row) => row.lessons.includes(lessonRow));
    const before = rows[rows.indexOf(home) - 1];
    if (before?.state === "ready" && !home.done && !before.testAttempts) return { type: "test", unit: before };
    return { type: "lesson", lesson: lessonRow, unit: home };
  }

  // A short review for points the learner keeps missing: quiz questions and
  // exercises from open lessons that test each point first, spread evenly
  // across the points and shuffled.
  function reviewItems(lessons, openIds, pointIds, { length = 10, random = Math.random } = {}) {
    const open = new Set(openIds);
    const items = (Array.isArray(lessons) ? lessons : []).filter((lesson) => open.has(lesson.id))
      .flatMap((lesson) => [...lesson.practice.questions, ...(lesson.exercises || [])]);
    const pool = [...new Set(pointIds)].map((pointId) => ({ questions: items.filter((item) => item.pointIds?.[0] === pointId) }));
    return drawUnitTest(pool, { length, random });
  }

  function lessonsForPoint(lessons, pointId) {
    return lessons.filter((lesson) => lesson.pointIds.includes(pointId));
  }

  // Example sentences a lesson links to a point: rows of its tables and items
  // of its example lists that carry pointIds.
  function examplesForPoint(lessons, pointId) {
    return lessons.flatMap((lesson) => [...lesson.sections, ...(lesson.closing || [])].flatMap((section) => section.blocks.flatMap((block) => {
      if (block.type === "table") {
        return block.rows.filter((row) => row.pointIds?.includes(pointId))
          .map((row) => ({ lesson, example: { ja: row.cells[0], en: row.cells[1] } }));
      }
      if (block.type === "examples") {
        return block.items.filter((item) => item.pointIds?.includes(pointId))
          .map((item) => ({ lesson, example: { ja: item.ja, en: item.en } }));
      }
      if (block.type === "breakdown" && block.sentence.pointIds?.includes(pointId)) {
        return [{ lesson, example: { ja: block.sentence.ja, en: block.sentence.en } }];
      }
      return [];
    })));
  }

  return Object.freeze({
    STORAGE_VERSION,
    FORMATS,
    FORMAT_LABELS,
    BLOCK_TYPES,
    MAX_SECTIONS,
    MAX_QUESTIONS,
    PASS_PERCENT,
    UNIT_PASS_PERCENT,
    UNIT_TEST_LENGTH,
    ENDING_TILES,
    MAX_EXERCISES,
    EXERCISE_TYPES,
    EXERCISE_LABELS,
    PARTICLE_TILES,
    BLANK,
    groupByUnit,
    TONES,
    parseMarkup,
    plainText,
    highlightedText,
    validateLesson,
    loadLessons,
    loadLessonsInSteps,
    normaliseProgress,
    recordFor,
    completedCount,
    lessonStates,
    isUnlocked,
    choiceOrder,
    judge,
    filledSentence,
    scoreAnswers,
    questionsForRun,
    recordAttempt,
    passMark,
    isPass,
    validateExercise,
    particleTiles,
    judgeParticle,
    judgeOrder,
    judgeFix,
    recordPractice,
    loadUnitTests,
    unitTestPool,
    unitTestSettings,
    drawUnitTest,
    recordUnitTest,
    unitRecordFor,
    unitStates,
    LESSON_COLOURS,
    lessonColour,
    unitOverview,
    suggestNext,
    reviewItems,
    lessonsForPoint,
    examplesForPoint,
    LEARN_MORE_SOURCES,
    learnMoreErrors
  });
});
