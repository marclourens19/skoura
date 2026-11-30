(function exposeVocabCourse(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const vocabulary = isNode ? require("./n5-vocabulary-data.js") : root.N5VocabularyData;
  const supplement = isNode ? require("./vocab-supplement-data.js") : root.VocabSupplementData;
  const kanji = isNode ? require("./kanji-foundation-data.js") : root.KanjiFoundation;
  const course = isNode ? require("./vocab-course-data.js") : root.VocabCourseData;
  const api = factory(vocabulary, supplement, kanji, course);
  if (isNode) module.exports = api;
  else root.VocabCourse = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabCourse(vocabulary, supplement, kanji, course) {
  "use strict";

  if (!vocabulary?.WORDS || !supplement?.WORDS || !kanji?.SUPPLEMENTAL_WORDS || !course?.UNITS) {
    throw new Error("Vocab course data did not load.");
  }

  // One record per word, whichever file holds it. Vocab and Kanji share the
  // record, so a kanji-foundation-* word is the Kanji course's own.
  const WORD_BY_ID = new Map([...vocabulary.WORDS, ...supplement.WORDS, ...kanji.SUPPLEMENTAL_WORDS]
    .map((word) => [word.id, word]));
  const UNITS = course.UNITS;
  const COLLECTIONS = course.COLLECTIONS || Object.freeze([]);
  const ALL_UNITS = Object.freeze([...UNITS, ...COLLECTIONS]);
  const flatten = (units) => Object.freeze(units.flatMap((unit) => [unit.lessons, unit.optionalLessons || []].flatMap((lessons) => lessons.map((lesson, index) => Object.freeze({
    ...lesson, unitId: unit.id, unitNumber: unit.number, index, track: lesson.track || unit.track || "core"
  })))));
  const LESSONS = flatten(ALL_UNITS);
  const CORE_LESSONS = Object.freeze(LESSONS.filter((lesson) => lesson.track === "core"));
  const LEGACY_UNITS = course.LEGACY_UNITS || UNITS;
  const LEGACY_LESSONS = flatten(LEGACY_UNITS);
  const LEGACY_LESSON_BY_ID = new Map(LEGACY_LESSONS.map((lesson) => [lesson.id, lesson]));
  const LEGACY_UNIT_BY_ID = new Map(LEGACY_UNITS.map((unit) => [unit.id, unit]));
  const LEGACY_PLACEMENT = new Map();
  LEGACY_LESSONS.forEach((lesson, lessonOrder) => lesson.words.forEach((id, position) => LEGACY_PLACEMENT.set(id, Object.freeze({ lessonId: lesson.id, unitId: lesson.unitId, lessonOrder, position }))));
  const LESSON_BY_ID = new Map(LESSONS.map((lesson) => [lesson.id, lesson]));
  const UNIT_BY_ID = new Map(ALL_UNITS.map((unit) => [unit.id, unit]));
  // Where each word is taught: its lesson and its position in the course.
  const PLACEMENT = new Map();
  LESSONS.forEach((lesson, lessonOrder) => lesson.words.forEach((id, position) => {
    if (!PLACEMENT.has(id)) PLACEMENT.set(id, Object.freeze({ lessonId: lesson.id, unitId: lesson.unitId, lessonOrder, position }));
  }));

  const KANJI = /[㐀-鿿豈-﫿]/u;
  const KANJI_GLOBAL = /[㐀-鿿豈-﫿]/gu;
  const KANA_ONLY = /^[ぁ-ゖァ-ヺー～]+$/u;

  function wordById(id) {
    return WORD_BY_ID.get(id) || null;
  }

  function lessonById(id) {
    return LESSON_BY_ID.get(id) || LEGACY_LESSON_BY_ID.get(id) || null;
  }

  function unitById(id) {
    return UNIT_BY_ID.get(id) || LEGACY_UNIT_BY_ID.get(id) || null;
  }

  function placementOf(wordId) {
    return PLACEMENT.get(wordId) || null;
  }

  // The Grammar unit whose grammar a unit may use: its pair, or for a topic
  // unit the Grammar unit before it.
  function grammarUnitFor(unit) {
    return unit?.grammarUnit || unit?.afterGrammarUnit || null;
  }

  // Every problem with the course data, as readable lines. Empty when sound.
  function validateCourse() {
    const errors = [];
    const placed = LESSONS.flatMap((lesson) => lesson.words);
    const seen = new Set();
    placed.forEach((id) => {
      if (seen.has(id)) errors.push(`${id} is placed more than once`);
      seen.add(id);
      if (!WORD_BY_ID.has(id)) errors.push(`${id} is placed but has no word record`);
    });
    vocabulary.WORDS.forEach((word) => {
      if (!seen.has(word.id)) errors.push(`N5 word ${word.id} is not placed`);
    });
    supplement.WORDS.forEach((word) => {
      if (!seen.has(word.id)) errors.push(`supplement word ${word.id} is not placed`);
    });
    course.KANJI_ONLY_WORDS.forEach((id) => {
      if (seen.has(id)) errors.push(`Kanji-only word ${id} is placed`);
      if (!WORD_BY_ID.has(id)) errors.push(`Kanji-only word ${id} has no record`);
    });
    const ids = (items) => items.map((item) => item.id);
    [ids(ALL_UNITS), ids(LESSONS)].forEach((list) => list.forEach((id, index) => {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) errors.push(`${id} is not a lowercase hyphenated id`);
      if (list.indexOf(id) !== index) errors.push(`${id} is used by two units or lessons`);
    }));
    ALL_UNITS.forEach((unit) => {
      const index = (unit.kind === "collection" ? COLLECTIONS : UNITS).indexOf(unit);
      if (unit.number !== index + 1) errors.push(`${unit.id} should be number ${index + 1}`);
      if (unit.kind === "grammar" && !unit.grammarUnit) errors.push(`${unit.id} has no grammarUnit`);
      if (!["grammar", "topic", "collection"].includes(unit.kind)) errors.push(`${unit.id} has an unknown kind`);
      if (!unit.title || !unit.description || !unit.lessons.length) errors.push(`${unit.id} needs a title, a description and lessons`);
    });
    LESSONS.forEach((lesson, order) => {
      if (!lesson.title || !lesson.words.length) errors.push(`${lesson.id} needs a title and words`);
      (lesson.review || []).forEach((id) => {
        const placement = PLACEMENT.get(id);
        if (!placement || placement.lessonOrder >= order) errors.push(`${lesson.id} reviews ${id}, which is not taught before it`);
      });
    });
    seen.forEach((id) => {
      const word = WORD_BY_ID.get(id);
      if (!word) return;
      if (!word.kana || !word.expression) errors.push(`${id} needs an expression and a reading`);
      if (!Array.isArray(word.meanings) || !word.meanings.length) errors.push(`${id} needs a meaning`);
      if (!Array.isArray(word.romaji) || !word.romaji.length) errors.push(`${id} needs a romaji reading`);
      if (!word.partOfSpeech) errors.push(`${id} needs a part of speech`);
      if (KANJI.test(word.expression)) {
        const segments = Array.isArray(word.segments) ? word.segments : [];
        const bases = segments.map((segment) => typeof segment === "string" ? segment : segment?.base || "").join("");
        if (bases !== word.expression) errors.push(`${id}'s furigana segments do not spell ${word.expression}`);
        segments.forEach((segment) => {
          if (typeof segment === "string" && KANJI.test(segment)) errors.push(`${id} has kanji without furigana: ${segment}`);
          if (segment && typeof segment === "object" && !KANA_ONLY.test(segment.reading || "")) errors.push(`${id} has a furigana reading that is not kana`);
        });
      }
    });
    return errors;
  }

  // Lesson content (vocab-lessons-data.js; scripts/check-vocab-content.js checks its format).
  // Grammar met by a unit: every point taught by its Grammar unit and the
  // ones before it, and the points its own Grammar unit teaches. Kanji met:
  // every kanji the Grammar lessons have written by then.
  function grammarScope(grammarLessons) {
    const scope = new Map();
    const points = new Set();
    const kanjiSeen = new Set();
    grammarLessons.UNITS.forEach((unit) => {
      const own = new Set();
      grammarLessons.LESSONS.filter((lesson) => lesson.unit === unit.id).forEach((lesson) => {
        (lesson.pointIds || []).forEach((id) => { points.add(id); own.add(id); });
        (JSON.stringify(lesson).match(KANJI_GLOBAL) || []).forEach((character) => kanjiSeen.add(character));
      });
      scope.set(unit.id, { points: new Set(points), own, kanji: new Set(kanjiSeen) });
    });
    return scope;
  }

  // Japanese markup as Grammar writes it: [漢字|かんじ] furigana, {text}
  // highlight. Returns the problems and the text with markup removed.
  function checkMarkup(text) {
    const problems = [];
    let depth = 0;
    const plain = String(text).replace(/\[([^|\]]*)\|([^\]]*)\]/gu, (match, base, reading) => {
      if (!base || !KANJI.test(base)) problems.push(`furigana on "${base}", which has no kanji`);
      if (!KANA_ONLY.test(reading)) problems.push(`furigana reading "${reading}" is not kana`);
      return "\u0000".repeat(base.length);
    });
    for (const character of plain) {
      if (character === "{") depth += 1;
      if (character === "}") depth -= 1;
      if (depth > 1 || depth < 0) problems.push("highlights must not nest");
      if (character === "[" || character === "]" || character === "|") problems.push(`stray "${character}"`);
    }
    if (depth) problems.push("a highlight is not closed");
    if (KANJI.test(plain)) problems.push(`kanji without furigana: ${plain.match(KANJI_GLOBAL).join("")}`);
    return { problems, kanji: String(text).match(KANJI_GLOBAL) || [] };
  }

  // The text a reader sees: furigana and highlights removed.
  function plainMarkup(text) {
    return String(text ?? "").replace(/\[([^|\]]*)\|[^\]]*\]/gu, "$1").replace(/[{}]/gu, "");
  }

  // The highlighted spans of a sentence, as markup.
  function highlights(text) {
    return [...String(text ?? "").matchAll(/\{([^}]*)\}/gu)].map((match) => match[1]);
  }

  // How a word reads in a sentence: its spelling without the ～ of a
  // prefix or suffix.
  function wordText(word) {
    return String(word?.expression || "").replace(/[～〜]/gu, "");
  }

  const STEPS = Object.freeze(["meet", "notice", "use"]);
  const USE_TYPES = Object.freeze(["order", "gap"]);
  const PARTS_OF_SPEECH = Object.freeze(["Noun", "Pronoun", "Verb", "い-adjective", "な-adjective", "Adverb", "Conjunction", "Expression", "Particle", "Suffix", "Prefix", "Question word", "Pre-noun word", "Number / counter", "Time expression"]);
  const VERB_GROUPS = Object.freeze(["う-verb", "る-verb", "irregular"]);
  const ENTRY_FIELDS = Object.freeze(["partOfSpeech", "group", "example", "parts", "note", "use"]);
  // Vocab has no audio, no pictures for now, and no Check step.
  const NOT_ALLOWED = /audio|sound|listen|picture|image|photo|check/i;

  // wholeLessons: false checks entries on their own, for a draft or a test.
  function validateContent(content, grammarLessons, { wholeLessons = true } = {}) {
    const errors = [];
    if (!content || typeof content !== "object") return ["content is missing"];
    const scope = grammarScope(grammarLessons);
    // Existing examples were authored against the old course. Retain that
    // context for validation, without pretending they author regrouped lessons.
    const legacy = content.PLACEMENT_VERSION !== 2;
    const placementIndex = legacy ? LEGACY_PLACEMENT : PLACEMENT;
    const unitsById = legacy ? LEGACY_UNIT_BY_ID : UNIT_BY_ID;
    const authoredLessons = legacy ? LEGACY_LESSONS : LESSONS.filter((lesson) => lesson.contentStatus !== "planned");
    const words = content.WORDS || {};
    Object.entries(words).forEach(([wordId, entry]) => {
      const where = (part) => `${wordId} ${part}`;
      const placement = placementIndex.get(wordId);
      const word = WORD_BY_ID.get(wordId);
      if (!placement || !word) { errors.push(`${wordId} has content but is not placed in the course`); return; }
      const unit = unitsById.get(placement.unitId);
      const met = scope.get(grammarUnitFor(unit));
      if (!met) { errors.push(where("needs an explicit grammar scope before lesson content is authored")); return; }
      const ownKanji = new Set(word.expression.match(KANJI_GLOBAL) || []);
      Object.keys(entry).filter((key) => NOT_ALLOWED.test(key))
        .forEach((key) => errors.push(where(`has a ${key} field; Vocab lessons have no audio, pictures or Check step`)));
      Object.keys(entry).filter((key) => !NOT_ALLOWED.test(key) && !ENTRY_FIELDS.includes(key))
        .forEach((key) => errors.push(where(`has an unknown field ${key}`)));

      // A word id a sentence may use: taught before this word (Meet comes
      // word by word), or for the Use step anywhere in this lesson or earlier.
      function taughtBy(id, { wholeLesson = false } = {}) {
        const other = placementIndex.get(id);
        if (!other || (id === wordId && !wholeLesson)) return false;
        if (other.lessonOrder !== placement.lessonOrder) return other.lessonOrder < placement.lessonOrder;
        return wholeLesson || other.position < placement.position;
      }

      // Japanese text: markup, and kanji only if Grammar has written them by
      // then, or they are in the taught word or a course word the sentence
      // lists in `words` (`listed`, already met).
      function checkText(text, label, listed) {
        const allowed = new Set([...met.kanji, ...ownKanji,
          ...listed.flatMap((id) => WORD_BY_ID.get(id)?.expression.match(KANJI_GLOBAL) || [])]);
        const { problems, kanji: used } = checkMarkup(text);
        problems.forEach((problem) => errors.push(where(`${label}: ${problem}`)));
        [...new Set(used.filter((character) => !allowed.has(character)))]
          .forEach((character) => errors.push(where(`${label} writes ${character}, which Grammar has not written by ${grammarUnitFor(unit)} and no listed word has; use kana`)));
      }

      // A set phrase (an Expression, like こんにちは) may use no grammar point.
      const setPhrase = (entry.partOfSpeech || word.partOfSpeech) === "Expression";

      // A sentence: markup, English, the grammar it uses and the words in it.
      function sentence(item, part, { wholeLesson = false } = {}) {
        if (!item || typeof item.ja !== "string" || !item.ja.trim()) { errors.push(where(`${part} needs ja`)); return false; }
        if (typeof item.en !== "string" || !item.en.trim()) errors.push(where(`${part} needs en`));
        if (!Array.isArray(item.words)) errors.push(where(`${part} needs words (the other course words it uses, or [])`));
        const listed = Array.isArray(item.words) ? item.words : [];
        listed.forEach((id) => {
          if (!taughtBy(id, { wholeLesson })) errors.push(where(`${part} uses ${id}, which is not taught by then`));
        });
        checkText(item.ja, part, listed.filter((id) => taughtBy(id, { wholeLesson })));
        if (highlights(item.ja).length !== 1) errors.push(where(`${part} must highlight the word once with {…}`));
        if (!Array.isArray(item.pointIds) || (!item.pointIds.length && !setPhrase)) errors.push(where(`${part} needs pointIds (only a set phrase may have none)`));
        (item.pointIds || []).filter((id) => !met.points.has(id))
          .forEach((id) => errors.push(where(`${part} uses grammar ${id}, not met by ${grammarUnitFor(unit)}`)));
        return true;
      }

      if (entry.partOfSpeech !== undefined && !PARTS_OF_SPEECH.includes(entry.partOfSpeech)) errors.push(where(`has an unknown partOfSpeech ${entry.partOfSpeech}`));
      if (entry.group !== undefined && (!VERB_GROUPS.includes(entry.group) || !/^Verb/u.test(entry.partOfSpeech || word.partOfSpeech))) errors.push(where("group must be a verb group, on a verb"));

      // Meet: one example sentence that shows the word.
      sentence(entry.example, "example");

      // Notice: optional word parts and a usage note.
      if (entry.parts !== undefined) {
        const parts = Array.isArray(entry.parts) ? entry.parts : [];
        if (parts.length < 2) errors.push(where("parts needs two or more pieces"));
        const spelled = parts.map((piece, index) => {
          if (typeof piece === "string") {
            const other = WORD_BY_ID.get(piece);
            if (!other || !placementIndex.has(piece) || piece === wordId) errors.push(where(`part ${index + 1} ${piece} is not another course word`));
            return wordText(other);
          }
          if (!piece || typeof piece.ja !== "string" || typeof piece.en !== "string" || !piece.en.trim()) {
            errors.push(where(`part ${index + 1} needs a course word id, or ja and en`));
            return "";
          }
          checkMarkup(piece.ja).problems.forEach((problem) => errors.push(where(`part ${index + 1}: ${problem}`)));
          return plainMarkup(piece.ja);
        }).join("");
        if (spelled !== word.expression) errors.push(where(`parts spell ${spelled}, not ${word.expression}`));
      }
      if (entry.note !== undefined) {
        if (typeof entry.note !== "string" || !entry.note.trim() || entry.note.length > 220) errors.push(where("note must be one short line"));
        else checkMarkup(entry.note).problems.forEach((problem) => errors.push(where(`note: ${problem}`)));
      }

      // Use: one drill on the unit's Grammar pattern.
      const use = entry.use;
      if (!use || typeof use !== "object" || Array.isArray(use)) { errors.push(where("needs one use item")); return; }
      if (!USE_TYPES.includes(use.type)) { errors.push(where(`use has unknown type ${use.type}`)); return; }
      if (!sentence(use, "use", { wholeLesson: true })) return;
      if (unit.kind === "grammar" && use.pointIds?.length && !met.own.has(use.pointIds[0])) {
        errors.push(where(`use's first point ${use.pointIds[0]} is not taught by Grammar unit ${grammarUnitFor(unit)}`));
      }
      const [answer = ""] = highlights(use.ja);
      if (use.type === "order") {
        const tiles = Array.isArray(use.tiles) ? use.tiles : [];
        const decoys = use.decoys === undefined ? [] : use.decoys;
        if (tiles.length < 2 || tiles.length > 8) errors.push(where("use needs 2 to 8 tiles"));
        if (!Array.isArray(decoys) || decoys.length > 3) errors.push(where("use can have up to three decoys"));
        [...tiles, ...(Array.isArray(decoys) ? decoys : [])].forEach((tile, index) => {
          if (typeof tile !== "string" || !tile.trim()) { errors.push(where(`use tile ${index + 1} is empty`)); return; }
          if (/[{}]/u.test(tile)) errors.push(where(`use tile ${index + 1} must not highlight`));
          checkText(tile, `use tile ${index + 1}`, (Array.isArray(use.words) ? use.words : []).filter((id) => taughtBy(id, { wholeLesson: true })));
        });
        const plainTiles = [...tiles, ...(Array.isArray(decoys) ? decoys : [])].map(plainMarkup);
        if (new Set(plainTiles).size !== plainTiles.length) errors.push(where("use repeats a tile"));
        if (tiles.map(plainMarkup).join("") !== plainMarkup(use.ja)) errors.push(where("use tiles in order must spell its ja"));
        (use.also || []).forEach((order, index) => {
          const valid = Array.isArray(order) && order.length === tiles.length
            && [...order].sort((left, right) => left - right).every((value, position) => value === position);
          if (!valid) errors.push(where(`use accepted order ${index + 1} must use every tile once`));
        });
        if (use.choices !== undefined) errors.push(where("an order item has tiles, not choices"));
      } else {
        if (plainMarkup(answer) !== word.expression) errors.push(where(`a gap item highlights the word itself, ${word.expression}; use an order item for a word that changes or has ～`));
        const choices = Array.isArray(use.choices) ? use.choices : [];
        if (choices.length < 2 || choices.length > 3) errors.push(where("a gap item needs 2 or 3 other words as choices"));
        choices.forEach((id) => {
          if (id === wordId) errors.push(where("a gap item lists the word itself as a choice"));
          else if (!taughtBy(id, { wholeLesson: true })) errors.push(where(`gap choice ${id} is not a word met by the Use step`));
          else if (wordText(WORD_BY_ID.get(id)) === word.expression) errors.push(where(`gap choice ${id} is spelled like the word`));
          else if (/[～〜]/u.test(WORD_BY_ID.get(id).expression)) errors.push(where(`gap choice ${id} is a prefix or suffix, which can't fill a gap`));
        });
        if (new Set(choices).size !== choices.length) errors.push(where("a gap item repeats a choice"));
        if (use.tiles !== undefined) errors.push(where("a gap item has choices, not tiles"));
      }
    });

    // A lesson is written in full or not at all.
    if (wholeLessons) authoredLessons.forEach((lesson) => {
      const written = lesson.words.filter((id) => words[id]);
      if (written.length && written.length !== lesson.words.length) {
        errors.push(`${lesson.id} has content for ${written.length} of its ${lesson.words.length} words; write every word or none`);
      }
    });
    return errors;
  }

  // The content for a lesson, or null while it has none.
  function lessonContent(content, lessonId) {
    const lesson = lessonById(lessonId);
    if (!lesson || !content?.WORDS || lesson.contentStatus === "planned") return null;
    return lesson.words.every((id) => content.WORDS[id]) ? Object.freeze(Object.fromEntries(lesson.words.map((id) => [id, content.WORDS[id]]))) : null;
  }

  return Object.freeze({
    UNITS,
    COLLECTIONS,
    ALL_UNITS,
    CORE_LESSONS,
    LESSONS,
    LEGACY: Object.freeze({ UNITS: LEGACY_UNITS, LESSONS: LEGACY_LESSONS,
      KANJI_ONLY_WORDS: course.LEGACY_KANJI_ONLY_WORDS || [], wordById, plainMarkup,
      lessonById: (id) => LEGACY_LESSON_BY_ID.get(id) || null,
      unitById: (id) => LEGACY_UNIT_BY_ID.get(id) || null,
      placementOf: (id) => LEGACY_PLACEMENT.get(id) || null,
      lessonContent: (content, id) => {
        const lesson = LEGACY_LESSON_BY_ID.get(id);
        return lesson && content?.WORDS && lesson.words.every((word) => content.WORDS[word])
          ? Object.freeze(Object.fromEntries(lesson.words.map((word) => [word, content.WORDS[word]]))) : null;
      } }),
    KANJI_ONLY_WORDS: course.KANJI_ONLY_WORDS,
    GENKI_LESSONS: course.GENKI_LESSONS,
    STEPS,
    USE_TYPES,
    PARTS_OF_SPEECH,
    VERB_GROUPS,
    wordById,
    lessonById,
    unitById,
    placementOf,
    grammarUnitFor,
    validateCourse,
    validateContent,
    lessonContent,
    plainMarkup,
    highlights,
    wordText
  });
});
