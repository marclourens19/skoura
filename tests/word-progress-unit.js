"use strict";

// The shared word record (src/shared/word-progress.js): one progress record
// per word id, with "knows the word" from Vocab and "can read its kanji" from
// Kanji. Kanji's own SRS runs on the same items it always did, so these tests
// also drive it through the split and rejoin to show nothing changes.
const assert = require("assert");
const words = require("../src/shared/word-progress");
const srsApi = require("../src/shared/kanji-srs");
const kanjiFoundation = require("../src/shared/kanji-foundation-data");
const vocabFoundations = require("../src/shared/vocab-foundations");

const HOUR = srsApi.HOUR;
const DAY = srsApi.DAY;
const now = new Date(2026, 9, 23, 9, 30).getTime();
const clone = (value) => JSON.parse(JSON.stringify(value));

// ---- The record's shape -------------------------------------------------------

{
  const empty = words.emptyRecord();
  assert.deepEqual(empty, { version: 1, words: {}, migratedAt: { vocab: 0, kanji: 0 } }, "an empty record is small and versioned");
  assert.deepEqual(words.normalise(null), empty, "nothing saved reads as empty");
  assert.deepEqual(words.normalise("junk"), empty);
  assert.deepEqual(words.normalise({ words: [] }), empty);

  const saved = {
    version: 1,
    words: {
      "n5-hon": { know: { shown: 3, correct: 2, incorrect: 1, totalResponseMs: 900, introducedAt: 5, metAt: 6, lastSeenAt: 7, extra: 1 } },
      hon: { read: { stage: 3, dueAt: 100, learnedAt: 1, reviewedAt: 2, knownAt: 0, correct: 2, incorrect: 0 } },
      "kanji-foundation-ten": { know: { correct: 1 }, read: { stage: 9, dueAt: 55, learnedAt: 1 } },
      // A word id from data this version doesn't have is kept as it is.
      "n5-brand-new-word": { know: { metAt: 10 } },
      "bad id!": { know: { correct: 1 } },
      empty: { know: { shown: 0 } },
      "no-stage": { read: { stage: 0 } }
    },
    migratedAt: { vocab: 11, kanji: 12 }
  };
  const record = words.normalise(saved);
  assert.deepEqual(Object.keys(record.words).sort(), ["hon", "kanji-foundation-ten", "n5-brand-new-word", "n5-hon"], "bad ids and empty parts are dropped, unknown ids kept");
  assert.deepEqual(record.words["n5-hon"].know, { shown: 3, correct: 2, incorrect: 1, totalResponseMs: 900, introducedAt: 5, metAt: 6, lastSeenAt: 7 }, "know holds Vocab's stats");
  assert.deepEqual(record.words.hon.read, { stage: 3, dueAt: 100, learnedAt: 1, reviewedAt: 2, knownAt: 0, correct: 2, incorrect: 0, migrated: false }, "read holds Kanji's item");
  assert.equal(record.words["kanji-foundation-ten"].read.dueAt, 0, "a Finished item has no due time, as in Kanji");
  assert.deepEqual(record.migratedAt, { vocab: 11, kanji: 12 });
  assert.deepEqual(words.normalise(record), record, "normalising twice changes nothing");

  // The know part keeps exactly Vocab's fields, and the read part Kanji's.
  assert.deepEqual(words.KNOW_FIELDS, Object.keys(vocabFoundations.normaliseWordStats({})), "know matches Vocab's word stats");
  const kanjiShape = srsApi.normaliseSrs({ items: { "word:x": { stage: 2 } } }).items["word:x"];
  assert.deepEqual(Object.keys(words.normaliseRead({ stage: 2 })), Object.keys(kanjiShape), "read matches Kanji's item");
  assert.deepEqual(words.normaliseRead({ stage: 2, dueAt: 9 }), srsApi.normaliseSrs({ items: { "word:x": { stage: 2, dueAt: 9 } } }).items["word:x"]);
}

// ---- What Vocab and Kanji ask ----------------------------------------------------

{
  const record = words.emptyRecord();
  words.setKnow(record, "n5-taberu", { correct: 5, incorrect: 1, metAt: 1 });
  words.setKnow(record, "n5-nomu", { correct: 4, incorrect: 0, metAt: 1 });
  words.setRead(record, "taberu", { stage: 5, dueAt: now });
  words.setRead(record, "nomu", { stage: 4, dueAt: now });
  assert.equal(words.knowsWord(record, "n5-taberu"), true, "5 correct at 80%+ is known");
  assert.equal(words.knowsWord(record, "n5-nomu"), false);
  assert.equal(words.knowsWord(record, "missing"), false, "an unknown id is simply not known");
  // The same bar as Vocab's own.
  [{ correct: 5 }, { correct: 5, incorrect: 2 }, { correct: 8, incorrect: 2 }, { correct: 4 }, {}].forEach((stats) => {
    const probe = words.emptyRecord();
    words.setKnow(probe, "w", stats);
    assert.equal(words.knowsWord(probe, "w"), vocabFoundations.isStrong(stats), JSON.stringify(stats));
  });
  assert.equal(words.readsKanji(record, "taberu"), true, "stage V reads its kanji");
  assert.equal(words.readsKanji(record, "nomu"), false);
  assert.deepEqual(words.wordStatus(record, "n5-taberu"), { met: true, knows: true, kanjiStage: 0, readsKanji: false, learned: false, markedKnown: false, useCorrect: 0, useWrong: 0 });
  assert.deepEqual(words.wordStatus(record, "taberu"), { met: false, knows: false, kanjiStage: 5, readsKanji: true, learned: false, markedKnown: false, useCorrect: 0, useWrong: 0 });
  assert.deepEqual(words.wordStatus(record, "never-seen"), { met: false, knows: false, kanjiStage: 0, readsKanji: false, learned: false, markedKnown: false, useCorrect: 0, useWrong: 0 });

  // Empty stats are not stored; removing both parts removes the word.
  words.setKnow(record, "n5-hito", {});
  assert.equal(record.words["n5-hito"], undefined);
  words.setRead(record, "nomu", null);
  assert.equal(record.words.nomu, undefined);
  assert.equal(words.setKnow(record, "bad id", { correct: 1 }), false, "an id the record can't hold is refused");
}

// ---- Merging copies ----------------------------------------------------------------

{
  const older = { shown: 3, correct: 2, incorrect: 1, totalResponseMs: 900, introducedAt: 5, metAt: 0, lastSeenAt: 7 };
  const newer = { shown: 5, correct: 3, incorrect: 2, totalResponseMs: 1500, introducedAt: 5, metAt: 8, lastSeenAt: 9 };
  assert.deepEqual(words.mergeKnow(older, newer), words.normaliseKnow(newer), "the newer stats win");
  assert.deepEqual(words.mergeKnow(newer, older), words.normaliseKnow(newer), "in either order");
  assert.deepEqual(words.mergeKnow(newer, newer), words.normaliseKnow(newer), "merging a copy with itself changes nothing");
  assert.deepEqual(words.mergeKnow(null, older), words.normaliseKnow(older));

  // Kanji stages go down too, so the copy last reviewed wins as a whole.
  const lapsed = { stage: 3, dueAt: 50, learnedAt: 1, reviewedAt: 20, knownAt: 10, correct: 4, incorrect: 1 };
  const before = { stage: 5, dueAt: 40, learnedAt: 1, reviewedAt: 10, knownAt: 10, correct: 4, incorrect: 0 };
  assert.deepEqual(words.mergeRead(before, lapsed), words.normaliseRead(lapsed), "the later review wins, even a step down");
  assert.deepEqual(words.mergeRead(lapsed, before), words.normaliseRead(lapsed));
  assert.deepEqual(words.mergeRead(lapsed, lapsed), words.normaliseRead(lapsed));
  const sameTime = { ...lapsed, dueAt: 99 };
  assert.deepEqual(words.mergeRead(lapsed, sameTime), words.normaliseRead(lapsed), "with nothing newer, the first copy is kept");
}

// ---- Migration from an old profile -------------------------------------------------

function oldProfile() {
  const savedVocab = {
    settings: { newWords: 10 },
    sessions: [{ startedAt: 1 }],
    foundation: {
      settings: { newWords: 10, selectedSources: ["category:core-beginner"] },
      words: {
        "n5-hon": { shown: 6, correct: 5, incorrect: 1, totalResponseMs: 4000, introducedAt: 100, metAt: 110, lastSeenAt: 200 },
        "n5-mizu": { shown: 1, correct: 0, incorrect: 1, totalResponseMs: 800, introducedAt: 100, metAt: 0, lastSeenAt: 150 },
        // Picked for a daily set but never studied yet.
        "n5-ame": { shown: 0, correct: 0, incorrect: 0, totalResponseMs: 0, introducedAt: 100, metAt: 0, lastSeenAt: 0 },
        "n5-untouched": { shown: 0, correct: 0, incorrect: 0, totalResponseMs: 0, introducedAt: 0, metAt: 0, lastSeenAt: 0 }
      },
      dailySets: { "2026-10-20": { sig: ["n5-hon"] } },
      customSets: [],
      sessions: [{ startedAt: 2 }],
      active: null
    }
  };
  const savedKanji = {
    version: 3,
    settings: { font: "rounded" },
    progress: {},
    sessions: [],
    srs: {
      version: 1,
      items: {
        "n5-kanji-65e5": { stage: 5, dueAt: now + DAY, learnedAt: 1, reviewedAt: 2, knownAt: 2, correct: 4, incorrect: 0, migrated: false },
        "radical-65e5": { stage: 6, dueAt: now + DAY, learnedAt: 1, reviewedAt: 2, knownAt: 2, correct: 5, incorrect: 0, migrated: false },
        "word:nihon": { stage: 2, dueAt: now - HOUR, learnedAt: 3, reviewedAt: 4, knownAt: 0, correct: 1, incorrect: 0, migrated: false },
        "word:kanji-foundation-ten": { stage: 7, dueAt: now + 30 * DAY, learnedAt: 3, reviewedAt: 5, knownAt: 4, correct: 6, incorrect: 1, migrated: false },
        "word:n5-hon": { stage: 1, dueAt: now + 4 * HOUR, learnedAt: 6, reviewedAt: 0, knownAt: 0, correct: 0, incorrect: 0, migrated: false }
      },
      log: { "2026-10-22": { reviews: 3, correct: 2, lessons: 5 } },
      mistakes: [{ id: "word:nihon", at: now - HOUR }],
      lessonBatch: 5,
      custom: { "word:nihon": { synonyms: ["Japan"], meaningNote: "", readingNote: "" } },
      opened: { "word:n5-mizu": true },
      levelSeen: 1,
      levelReached: 1
    }
  };
  return { savedVocab, savedKanji };
}

{
  const { savedVocab, savedKanji } = oldProfile();
  const legacy = words.legacyParts(savedVocab, savedKanji);
  assert.deepEqual(Object.keys(legacy.vocabWords).sort(), ["n5-ame", "n5-hon", "n5-mizu"], "empty stats carry nothing over");
  assert.deepEqual(Object.keys(legacy.kanjiWords).sort(), ["kanji-foundation-ten", "n5-hon", "nihon"], "only word items move");
  assert.equal(words.hasLegacy(legacy), true);

  const once = words.migrate(words.emptyRecord(), legacy, now);
  assert.deepEqual(once.migratedAt, { vocab: now, kanji: now });
  Object.entries(legacy.vocabWords).forEach(([id, stats]) => {
    assert.deepEqual(once.words[id].know, words.normaliseKnow(stats), `${id}: Vocab stats carry over exactly`);
  });
  Object.entries(legacy.kanjiWords).forEach(([id, item]) => {
    assert.deepEqual(once.words[id].read, srsApi.normaliseSrs({ items: { [`word:${id}`]: item } }).items[`word:${id}`], `${id}: Kanji progress carries over exactly`);
  });
  assert.ok(once.words["n5-hon"].know && once.words["n5-hon"].read, "a word with both kinds of progress keeps both");
  assert.equal(words.holdsLegacy(once, legacy), true, "the record now holds all the old progress");

  // Run twice in a row: nothing is doubled and the first date stays.
  const twice = words.migrate(once, legacy, now + DAY);
  assert.deepEqual(twice, once, "a second migration changes nothing");
  assert.deepEqual(words.migrate(twice, legacy, now + 2 * DAY), once);

  // After more study, an old copy that was never removed can't undo it.
  const studied = clone(once);
  words.setKnow(studied, "n5-mizu", { ...studied.words["n5-mizu"].know, shown: 4, correct: 3, lastSeenAt: 400 });
  words.setRead(studied, "nihon", { ...studied.words.nihon.read, stage: 3, reviewedAt: 500, correct: 2 });
  assert.deepEqual(words.migrate(studied, legacy, now + DAY), studied, "newer progress is never replaced by the old copy");
  assert.equal(words.holdsLegacy(studied, legacy), true);
  assert.equal(words.holdsLegacy(words.emptyRecord(), legacy), false, "an empty record does not hold it");

  // Taking the old copies out keeps everything else exactly as it was.
  const cleared = words.withoutLegacy(savedVocab, savedKanji);
  assert.deepEqual(cleared.vocab.foundation.words, {});
  assert.deepEqual({ ...cleared.vocab, foundation: { ...cleared.vocab.foundation, words: savedVocab.foundation.words } }, savedVocab);
  assert.deepEqual(Object.keys(cleared.kanji.srs.items).sort(), ["n5-kanji-65e5", "radical-65e5"]);
  assert.deepEqual(cleared.kanji.srs.custom, savedKanji.srs.custom, "word notes and synonyms stay with Kanji");
  assert.deepEqual(cleared.kanji.srs.mistakes, savedKanji.srs.mistakes);
  assert.equal(words.hasLegacy(words.legacyParts(cleared.vocab, cleared.kanji)), false, "nothing is left to move");
  assert.deepEqual(savedVocab, oldProfile().savedVocab, "the saved records passed in are not changed");
  assert.deepEqual(savedKanji, oldProfile().savedKanji);

  // Profiles with no Vocab or no Kanji record.
  assert.equal(words.hasLegacy(words.legacyParts(null, null)), false);
  assert.deepEqual(words.withoutLegacy(null, undefined), { vocab: null, kanji: undefined });
}

// ---- Kanji's side: the split and rejoin -------------------------------------------

{
  const { savedKanji } = oldProfile();
  const record = words.migrate(words.emptyRecord(), words.legacyParts(null, savedKanji), now);
  const kanjiSaved = words.withoutLegacy(null, savedKanji).kanji;
  const rejoined = srsApi.normaliseSrs(words.kanjiSrsWithWords(kanjiSaved.srs, record));
  assert.deepEqual(rejoined, srsApi.normaliseSrs(savedKanji.srs), "Kanji loads the same srs it saved before the move");

  // A word item from data this version doesn't know comes back too.
  words.setRead(record, "n5-future-word", { stage: 2, dueAt: now });
  assert.equal(srsApi.normaliseSrs(words.kanjiSrsWithWords(kanjiSaved.srs, record)).items["word:n5-future-word"].stage, 2);

  // Saving takes the word items out and makes the read parts match them.
  const memory = srsApi.normaliseSrs(words.kanjiSrsWithWords(kanjiSaved.srs, record));
  delete memory.items["word:n5-future-word"];
  memory.items["word:nihon"].stage = 4;
  const own = words.takeKanjiWords(record, memory);
  assert.deepEqual(Object.keys(own.items).sort(), ["n5-kanji-65e5", "radical-65e5"]);
  assert.equal(record.words.nihon.read.stage, 4);
  assert.equal(record.words["n5-future-word"], undefined, "a word item Kanji removed is removed here too");
  assert.equal(own.log, memory.log, "the rest of Kanji's srs is kept");

  // Vocab's part of a word is untouched by Kanji's save.
  words.setKnow(record, "nihon", { correct: 2, metAt: 1 });
  words.takeKanjiWords(record, { ...memory, items: {} });
  assert.deepEqual(record.words.nihon, { know: words.normaliseKnow({ correct: 2, metAt: 1 }) }, "Kanji's save only touches the read part");

  // An old copy still in Kanji's record is merged, the newer winning.
  const both = words.emptyRecord();
  words.setRead(both, "nihon", { stage: 4, reviewedAt: 900, learnedAt: 1 });
  const stale = { items: { "word:nihon": { stage: 2, reviewedAt: 100, learnedAt: 1 } } };
  assert.equal(words.kanjiSrsWithWords(stale, both).items["word:nihon"].stage, 4, "the shared record's newer copy wins");
  const fresher = { items: { "word:nihon": { stage: 6, reviewedAt: 1000, learnedAt: 1 } } };
  assert.equal(words.kanjiSrsWithWords(fresher, both).items["word:nihon"].stage, 6, "a newer copy left in Kanji's record wins");

  // An id the shared record can't hold stays in Kanji's own items.
  const longId = `word:${"x".repeat(90)}`;
  assert.ok(words.splitKanjiItems({ [longId]: { stage: 1 } }).own[longId], "an odd id is kept with Kanji, not dropped");
}

// Kanji's SRS behaves exactly as before: the same lessons, reviews, levels and
// stats, whether its record goes straight through or through the shared record.
{
  const course = srsApi.buildCourse(kanjiFoundation.ENTRIES);
  // The old path: Kanji's record saved and loaded as it is.
  const oldSave = (srs) => clone({ srs });
  const oldLoad = (saved) => srsApi.normaliseSrs(saved.srs);
  // The new path: word items go to the shared record and come back.
  const record = words.emptyRecord();
  const newSave = (srs) => clone({ srs: words.takeKanjiWords(record, srs) });
  const newLoad = (saved) => srsApi.normaliseSrs(words.kanjiSrsWithWords(saved.srs, words.normalise(clone(record))));

  let oldSrs = srsApi.emptySrs();
  let newSrs = srsApi.emptySrs();
  const summary = (srs, at) => clone({
    plan: srsApi.todaysPlan(course, srs, at),
    status: srsApi.courseStatus(course, srs),
    levels: srsApi.levelRows(course, srs),
    level: srsApi.currentLevel(course, srs),
    due: srsApi.dueReviews(course, srs, at).map((item) => item.id),
    lessons: srsApi.availableLessons(course, srs).map((item) => item.id),
    forecast: srsApi.forecast(course, srs, at),
    counts: srsApi.kanjiCounts(course, srs),
    stats: srsApi.reviewStats(srs, at),
    streak: srsApi.streak(srs, at),
    days: srsApi.studyDays(srs),
    srs
  });
  let at = now;
  let wordReviews = 0;
  // Three weeks of a learner taking every lesson and review, missing every
  // third answer, saved and reloaded after each step.
  for (let day = 0; day < 21; day += 1) {
    for (let hour = 0; hour < 24; hour += 4) {
      at = now + day * DAY + hour * HOUR;
      const due = srsApi.dueReviews(course, oldSrs, at);
      due.forEach((item, index) => {
        const mistakes = (index + day) % 3 === 0 ? 1 : 0;
        srsApi.reviewItem(oldSrs, item.id, mistakes, at);
        srsApi.reviewItem(newSrs, item.id, mistakes, at);
        if (item.type === "word") wordReviews += 1;
      });
      const lessons = srsApi.todaysLessons(course, oldSrs, at).today.slice(0, 5).map((item) => item.id);
      if (lessons.length) {
        srsApi.learnItems(oldSrs, lessons, at);
        srsApi.learnItems(newSrs, lessons, at);
      }
      oldSrs = oldLoad(oldSave(oldSrs));
      newSrs = newLoad(newSave(newSrs));
      assert.deepEqual(summary(newSrs, at), summary(oldSrs, at), `day ${day}, hour ${hour}: Kanji is the same through the shared record`);
    }
  }
  assert.ok(wordReviews > 20, `the run reviewed words (${wordReviews})`);
  assert.ok(Object.keys(record.words).length > 5, "the words' progress is in the shared record");
  assert.ok(Object.values(record.words).every((entry) => entry.read && !entry.know), "Kanji only writes the read part");
  // Vacation and resurrecting move word items as they move the rest.
  srsApi.startVacation(oldSrs, at);
  srsApi.startVacation(newSrs, at);
  srsApi.endVacation(oldSrs, at + 3 * DAY);
  srsApi.endVacation(newSrs, at + 3 * DAY);
  oldSrs = oldLoad(oldSave(oldSrs));
  newSrs = newLoad(newSave(newSrs));
  assert.deepEqual(newSrs, oldSrs, "vacation moves word reviews the same way");
}

process.stdout.write("Word progress unit tests passed\n");
