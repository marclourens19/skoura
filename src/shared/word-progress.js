(function exposeWordProgress(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.WordProgress = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createWordProgress() {
  "use strict";

  // One progress record per word, shared by Vocab and Kanji. Each word id
  // holds up to three parts:
  //   know: knows the word (meaning and use), written by Vocab practice.
  //   lesson: what the Vocab lesson did with it (met, marked known, the Use
  //     drill's answers, the lesson finished), written by the lesson player.
  //   read: can read its kanji, written by the Kanji course's word reviews.
  // A part is left out until there is something in it, so the record stays
  // small. Word ids are kept whatever they are, so ids added by new word data
  // (or ids this version doesn't know) are carried along untouched.
  //
  // Before this record, Vocab kept its stats in the Vocab record
  // (foundation.words) and Kanji kept its word items in the Kanji record
  // (srs.items["word:<id>"]). `migrate` moves both in; it can run any number
  // of times without losing or doubling anything.
  //
  // This module is pure: the renderer passes in the saved records and the time.

  const VERSION = 1;
  const KNOWN_STAGE = 5;
  const FINISHED = 9;
  const KANJI_WORD_PREFIX = "word:";
  const WORD_ID = /^[\w-]{1,80}$/;
  const KNOW_FIELDS = Object.freeze(["shown", "correct", "incorrect", "totalResponseMs", "introducedAt", "metAt", "lastSeenAt"]);
  // metAt: the Meet step showed it. knownAt: "I already know this word".
  // doneAt: its lesson was finished. usedAt, useCorrect, useWrong: the Use
  // drill's answers, every try counted.
  const LESSON_FIELDS = Object.freeze(["metAt", "knownAt", "doneAt", "usedAt", "useCorrect", "useWrong"]);

  function isPlainObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  function isWordId(id) {
    return typeof id === "string" && WORD_ID.test(id);
  }

  function count(value) {
    return Math.max(0, Number(value) || 0);
  }

  // ---- The two parts ---------------------------------------------------------

  // Vocab's word stats, field for field as vocab-foundations.js keeps them.
  function normaliseKnow(value) {
    const source = isPlainObject(value) ? value : {};
    const know = {};
    KNOW_FIELDS.forEach((field) => { know[field] = count(source[field]); });
    return know;
  }

  function knowIsEmpty(know) {
    return KNOW_FIELDS.every((field) => !know[field]);
  }

  // The lesson player's part. Null when nothing is in it.
  function normaliseLesson(value) {
    if (!isPlainObject(value)) return null;
    const lesson = {};
    LESSON_FIELDS.forEach((field) => { lesson[field] = count(value[field]); });
    return LESSON_FIELDS.some((field) => lesson[field]) ? lesson : null;
  }

  // A Kanji word item, field for field as kanji-srs.js keeps it. Null when it
  // has no valid stage, as Kanji drops such items too.
  function normaliseRead(value) {
    if (!isPlainObject(value)) return null;
    const stage = Math.round(Number(value.stage));
    if (!(stage >= 1 && stage <= FINISHED)) return null;
    return {
      stage,
      dueAt: stage >= FINISHED ? 0 : count(value.dueAt),
      learnedAt: count(value.learnedAt),
      reviewedAt: count(value.reviewedAt),
      knownAt: count(value.knownAt),
      correct: Math.round(count(value.correct)),
      incorrect: Math.round(count(value.incorrect)),
      migrated: value.migrated === true
    };
  }

  // Two copies of the same word's Vocab stats. Every field only ever grows
  // (counts go up, dates are set once), so the larger of each is the newer.
  function mergeKnow(left, right) {
    if (!left) return right ? normaliseKnow(right) : null;
    if (!right) return normaliseKnow(left);
    const a = normaliseKnow(left);
    const b = normaliseKnow(right);
    const merged = {};
    KNOW_FIELDS.forEach((field) => { merged[field] = Math.max(a[field], b[field]); });
    return merged;
  }

  function readActivity(read) {
    return Math.max(read.reviewedAt, read.learnedAt);
  }

  // Two copies of the same Kanji word item. Stages go down as well as up, so
  // the whole copy last reviewed wins; with no difference the first is kept.
  function mergeRead(kept, other) {
    const a = normaliseRead(kept);
    const b = normaliseRead(other);
    if (!a || !b) return a || b;
    if (readActivity(b) !== readActivity(a)) return readActivity(b) > readActivity(a) ? b : a;
    const answersA = a.correct + a.incorrect;
    const answersB = b.correct + b.incorrect;
    return answersB > answersA ? b : a;
  }

  // ---- The record ------------------------------------------------------------

  function emptyRecord() {
    return { version: VERSION, words: {}, migratedAt: { vocab: 0, kanji: 0 } };
  }

  function normaliseEntry(value) {
    if (!isPlainObject(value)) return null;
    const entry = {};
    const know = isPlainObject(value.know) ? normaliseKnow(value.know) : null;
    const lesson = normaliseLesson(value.lesson);
    const read = normaliseRead(value.read);
    if (know && !knowIsEmpty(know)) entry.know = know;
    if (lesson) entry.lesson = lesson;
    if (read) entry.read = read;
    return entry.know || entry.lesson || entry.read ? entry : null;
  }

  function normalise(value) {
    const source = isPlainObject(value) ? value : {};
    const record = emptyRecord();
    Object.entries(isPlainObject(source.words) ? source.words : {}).forEach(([id, saved]) => {
      const entry = isWordId(id) ? normaliseEntry(saved) : null;
      if (entry) record.words[id] = entry;
    });
    const migratedAt = isPlainObject(source.migratedAt) ? source.migratedAt : {};
    record.migratedAt.vocab = count(migratedAt.vocab);
    record.migratedAt.kanji = count(migratedAt.kanji);
    return record;
  }

  function entryFor(record, id) {
    return record?.words?.[String(id)] || null;
  }

  function knowPart(record, id) {
    return entryFor(record, id)?.know || null;
  }

  function readPart(record, id) {
    return entryFor(record, id)?.read || null;
  }

  function lessonPart(record, id) {
    return entryFor(record, id)?.lesson || null;
  }

  function setPart(record, id, part, value) {
    if (!isWordId(id)) return false;
    const entry = record.words[id] || {};
    if (value) entry[part] = value;
    else delete entry[part];
    if (entry.know || entry.lesson || entry.read) record.words[id] = entry;
    else delete record.words[id];
    return true;
  }

  // Vocab's stats for one word. Stats with nothing in them are not stored.
  function setKnow(record, id, stats) {
    const know = normaliseKnow(stats);
    return setPart(record, id, "know", knowIsEmpty(know) ? null : know);
  }

  // The lesson player's part for one word, replaced whole; null removes it.
  function setLesson(record, id, lesson) {
    return setPart(record, id, "lesson", normaliseLesson(lesson));
  }

  // One thing the lesson player did with a word (vocab-lesson-player.js):
  //   met      the Meet step showed it (the first time is kept)
  //   known    "I already know this word"; unknown takes it back
  //   correct, wrong   a Use drill answer
  //   done     its lesson was finished (the latest time is kept)
  function recordLesson(record, id, event, now) {
    const lesson = { ...(normaliseLesson(lessonPart(record, id)) || {}) };
    const time = count(now);
    if (event === "met") lesson.metAt ||= time;
    else if (event === "known") { lesson.metAt ||= time; lesson.knownAt = time; }
    else if (event === "unknown") lesson.knownAt = 0;
    else if (event === "correct" || event === "wrong") {
      lesson.usedAt = time;
      if (event === "correct") lesson.useCorrect = count(lesson.useCorrect) + 1;
      else lesson.useWrong = count(lesson.useWrong) + 1;
    } else if (event === "done") { lesson.metAt ||= time; lesson.doneAt = time; }
    else return false;
    return setLesson(record, id, lesson);
  }

  // Kanji's item for one word; null removes it.
  function setRead(record, id, item) {
    return setPart(record, id, "read", normaliseRead(item));
  }

  // ---- What Vocab and Kanji ask -------------------------------------------------

  // The same bar as vocab-foundations.js isStrong: 5+ correct at 80% or
  // more. A word marked "I already know this word" in a lesson is known too.
  function knowsWord(record, id) {
    if (lessonPart(record, id)?.knownAt > 0) return true;
    const know = knowPart(record, id);
    if (!know) return false;
    const answers = know.correct + know.incorrect;
    return know.correct >= 5 && answers > 0 && know.correct / answers >= 0.8;
  }

  // Met in Vocab (studied, answered at least once, or shown in a lesson),
  // known or not.
  function metWord(record, id) {
    if (lessonPart(record, id)?.metAt > 0) return true;
    const know = knowPart(record, id);
    return Boolean(know && (know.metAt > 0 || know.shown > 0 || know.correct + know.incorrect > 0));
  }

  // Its Vocab lesson has been finished.
  function learnedWord(record, id) {
    return (lessonPart(record, id)?.doneAt || 0) > 0;
  }

  // The same bar as Kanji's mastered kanji: stage V or above now.
  function readsKanji(record, id) {
    return (readPart(record, id)?.stage || 0) >= KNOWN_STAGE;
  }

  function wordStatus(record, id) {
    const lesson = lessonPart(record, id);
    return {
      met: metWord(record, id),
      knows: knowsWord(record, id),
      learned: learnedWord(record, id),
      markedKnown: (lesson?.knownAt || 0) > 0,
      useCorrect: lesson?.useCorrect || 0,
      useWrong: lesson?.useWrong || 0,
      kanjiStage: readPart(record, id)?.stage || 0,
      readsKanji: readsKanji(record, id)
    };
  }

  // ---- Kanji's side: srs.items["word:<id>"] ---------------------------------------

  function kanjiItemId(id) {
    return `${KANJI_WORD_PREFIX}${id}`;
  }

  function wordIdFromKanjiItem(itemId) {
    const id = String(itemId);
    return id.startsWith(KANJI_WORD_PREFIX) ? id.slice(KANJI_WORD_PREFIX.length) : "";
  }

  // Splits Kanji's items into its own (kanji and radicals) and the word items
  // that live in this record, keyed by word id. A word item whose id this
  // record can't hold stays with Kanji's own.
  function splitKanjiItems(items) {
    const own = {};
    const words = {};
    Object.entries(isPlainObject(items) ? items : {}).forEach(([itemId, item]) => {
      const id = wordIdFromKanjiItem(itemId);
      if (id && isWordId(id)) words[id] = item;
      else own[itemId] = item;
    });
    return { own, words };
  }

  // Kanji's saved srs with every word item from this record put back in.
  // Word items still in the saved srs (from before the move, or a save that
  // could not reach this record) are merged in too, the newer copy winning.
  function kanjiSrsWithWords(srs, record) {
    const source = isPlainObject(srs) ? srs : {};
    const { own, words } = splitKanjiItems(source.items);
    const items = { ...own };
    Object.entries(record?.words || {}).forEach(([id, entry]) => {
      if (entry.read) items[kanjiItemId(id)] = { ...entry.read };
    });
    Object.entries(words).forEach(([id, item]) => {
      const merged = mergeRead(items[kanjiItemId(id)], item);
      if (merged) items[kanjiItemId(id)] = merged;
    });
    return { ...source, items };
  }

  // Makes the record's read parts exactly Kanji's word items, as Kanji's own
  // save used to, and returns Kanji's srs without them.
  function takeKanjiWords(record, srs) {
    const { own, words } = splitKanjiItems(srs?.items);
    Object.keys(record.words).forEach((id) => { if (!words[id]) setRead(record, id, null); });
    Object.entries(words).forEach(([id, item]) => setRead(record, id, item));
    return { ...srs, items: own };
  }

  // ---- Vocab's side: foundation.words[id] ------------------------------------------

  // Every know part, merged with any stats still in the saved Vocab record.
  function vocabWordsWithRecord(words, record) {
    const merged = {};
    Object.entries(record?.words || {}).forEach(([id, entry]) => {
      if (entry.know) merged[id] = { ...entry.know };
    });
    Object.entries(isPlainObject(words) ? words : {}).forEach(([id, stats]) => {
      if (isWordId(id) && isPlainObject(stats)) merged[id] = mergeKnow(merged[id], stats);
    });
    return merged;
  }

  // Writes Vocab's stats into the know parts. Words Vocab doesn't hold (ids it
  // doesn't know) keep what they have.
  function putVocabWords(record, words) {
    Object.entries(isPlainObject(words) ? words : {}).forEach(([id, stats]) => setKnow(record, id, stats));
  }

  // ---- Moving old saves in ----------------------------------------------------------

  // What still sits in the old places: Vocab stats in the Vocab record, word
  // items in the Kanji record. Stats with nothing in them are left out.
  function legacyParts(savedVocab, savedKanji) {
    const vocabWords = {};
    Object.entries(isPlainObject(savedVocab?.foundation?.words) ? savedVocab.foundation.words : {}).forEach(([id, stats]) => {
      if (isWordId(id) && isPlainObject(stats) && !knowIsEmpty(normaliseKnow(stats))) vocabWords[id] = stats;
    });
    const kanjiWords = {};
    Object.entries(splitKanjiItems(savedKanji?.srs?.items).words).forEach(([id, item]) => {
      if (normaliseRead(item)) kanjiWords[id] = item;
    });
    return { vocabWords, kanjiWords };
  }

  function hasLegacy(legacy) {
    return Boolean(Object.keys(legacy.vocabWords).length || Object.keys(legacy.kanjiWords).length);
  }

  // Merges the old copies into the record. The newer copy of each part wins,
  // so running it again (or after more study) changes nothing.
  function migrate(record, legacy, now) {
    const next = normalise(record);
    const vocabIds = Object.keys(legacy?.vocabWords || {});
    const kanjiIds = Object.keys(legacy?.kanjiWords || {});
    vocabIds.forEach((id) => setKnow(next, id, mergeKnow(knowPart(next, id), legacy.vocabWords[id])));
    kanjiIds.forEach((id) => setRead(next, id, mergeRead(readPart(next, id), legacy.kanjiWords[id])));
    if (vocabIds.length && !next.migratedAt.vocab) next.migratedAt.vocab = now;
    if (kanjiIds.length && !next.migratedAt.kanji) next.migratedAt.kanji = now;
    return next;
  }

  function sameJson(left, right) {
    return JSON.stringify(left) === JSON.stringify(right);
  }

  // True once the record already holds everything in the old copies, so they
  // can be removed: merging them in again would change nothing.
  function holdsLegacy(record, legacy) {
    return Object.entries(legacy.vocabWords).every(([id, stats]) => {
      const know = knowPart(record, id);
      return Boolean(know) && sameJson(mergeKnow(know, stats), know);
    }) && Object.entries(legacy.kanjiWords).every(([id, item]) => {
      const read = readPart(record, id);
      return Boolean(read) && sameJson(mergeRead(read, item), read);
    });
  }

  // The saved Vocab and Kanji records with the moved word progress taken out.
  // Everything else in them is kept exactly as it was.
  function withoutLegacy(savedVocab, savedKanji) {
    const vocab = isPlainObject(savedVocab) && isPlainObject(savedVocab.foundation)
      ? { ...savedVocab, foundation: { ...savedVocab.foundation, words: {} } }
      : savedVocab;
    const kanji = isPlainObject(savedKanji) && isPlainObject(savedKanji.srs)
      ? { ...savedKanji, srs: { ...savedKanji.srs, items: splitKanjiItems(savedKanji.srs.items).own } }
      : savedKanji;
    return { vocab, kanji };
  }

  return Object.freeze({
    VERSION,
    KNOWN_STAGE,
    KNOW_FIELDS,
    LESSON_FIELDS,
    isWordId,
    emptyRecord,
    normalise,
    normaliseKnow,
    normaliseRead,
    normaliseLesson,
    mergeKnow,
    mergeRead,
    knowPart,
    readPart,
    lessonPart,
    setKnow,
    setLesson,
    recordLesson,
    setRead,
    knowsWord,
    metWord,
    learnedWord,
    readsKanji,
    wordStatus,
    kanjiItemId,
    splitKanjiItems,
    kanjiSrsWithWords,
    takeKanjiWords,
    vocabWordsWithRecord,
    putVocabWords,
    legacyParts,
    hasLegacy,
    migrate,
    holdsLegacy,
    withoutLegacy
  });
});
