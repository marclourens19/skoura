"use strict";

// A learner who has studied most days for ten years, written through
// Skoura's own stores: the Vocab deck with every due review, Today's
// Intensive routine ticked off each day, the daily snapshot, and Kanji's
// log. The storage-growth test sizes these records; the speed audit opens
// Skoura on a profile holding them (seedTenYearLearner), so every save and
// every answer is measured at the size a long-time learner's data reaches.

const fs = require("fs");
const path = require("path");
const VocabSrs = require("../../src/shared/vocab-srs.js");
const VocabCourse = require("../../src/shared/vocab-course.js");
const VocabDeckCards = require("../../src/shared/vocab-deck-cards.js");
const { createAccountabilityStore } = require("../../src/shared/accountability-store.js");
const RoutinePresets = require("../../src/shared/routine-presets.js");
const TaskEngine = require("../../src/shared/task-engine.js");
const StudySnapshot = require("../../src/shared/study-snapshot.js");
const KanjiSrs = require("../../src/shared/kanji-srs.js");
const KanjiFoundation = require("../../src/shared/kanji-foundation-data.js");

const DAY = 24 * 60 * 60 * 1000;
const YEARS = 10;
const DAYS = 365 * YEARS;
const dateKeyOf = (time) => {
  const date = new Date(time);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

// The deck's cards in course order, as Vocab's home lists them.
function deckCardIds() {
  const ids = new Set();
  VocabCourse.LESSONS.forEach((lesson) => lesson.words.forEach((id) => { if (VocabCourse.wordById(id)) ids.add(id); }));
  return [...ids].filter((id) => VocabDeckCards.cardFor(id));
}

// Studies `days` days from `start` (a morning, in ms). The same seed always
// studies the same way. Returns the records as Skoura keeps them.
function studyYears({ start, days = DAYS, seed = 7 } = {}) {
  let state = seed;
  const random = () => ((state = (state * 16807) % 2147483647) / 2147483647);
  const deck = deckCardIds();
  const vocab = VocabSrs.normalise(null);
  let nextNew = 0;

  const routine = { level: "N5", tier: "intensive", knowsKana: true, usesAnki: false };
  const tasks = RoutinePresets.buildRoutineTasks(routine, dateKeyOf(start), 0);
  const accountability = {
    tasks, completions: {}, completionDetails: {}, logs: {}, notified: {}, taskDispositions: {},
    onboarded: true, routine
  };
  const today = createAccountabilityStore(accountability);

  let snapshot = StudySnapshot.emptyRecord();
  const kanji = KanjiSrs.emptySrs();
  // The course's first radicals and kanji, learned in the first days and
  // never reviewed since, so they are due today.
  const kanjiItems = KanjiSrs.courseFor(KanjiFoundation.ENTRIES).items.map((item) => item.id);

  for (let day = 0; day < days; day += 1) {
    const morning = start + day * DAY;
    let now = morning;
    const dateKey = dateKeyOf(morning);
    if (random() >= 0.12) {
      const due = Object.entries(vocab.cards).filter(([, card]) => card.due <= morning + 6 * 60 * 60 * 1000).map(([id]) => id).slice(0, 200);
      const fresh = [];
      for (let count = 0; count < 10 && nextNew < deck.length; count += 1) fresh.push(deck[nextNew++]);
      const queue = [...due, ...fresh];
      for (let guard = 0; queue.length && guard < 2000; guard += 1) {
        const id = queue.shift();
        const roll = random();
        const rating = roll < 0.1 ? "again" : roll < 0.18 ? "hard" : roll < 0.23 ? "easy" : "good";
        now += 8000;
        VocabSrs.record(vocab, id, rating, now, {}, 3000 + Math.round(random() * 9000));
        const card = vocab.cards[id];
        if (card.state !== "review" && card.due < morning + 20 * 60 * 60 * 1000) queue.push(id);
      }
      tasks.forEach((task, index) => {
        today.markComplete(TaskEngine.completionKey(task.id, dateKey), {
          method: "automatic",
          source: "session",
          evidence: `${20 + index} active minutes completed. Inactive and sleeping time was excluded.`,
          completedAt: now,
          minutes: 20 + index
        }, now);
      });
      if (day < 4) KanjiSrs.learnItems(kanji, kanjiItems.slice(day * 10, day * 10 + 10), now);
      KanjiSrs.addStudyTime(kanji, 15 * 60 * 1000, now, 15 * 60 * 1000);
    }

    // The snapshot is written through the store once; every other day gets
    // a copy of that row, which is quicker than saving it 3,650 times.
    if (day === 0) snapshot = StudySnapshot.record(snapshot, {
      dateKey,
      now: morning + 20 * 60 * 60 * 1000,
      measured: {
        levels: {
          N5: {
            kana: { total: 208, mastered: 188, developing: 12, learning: 6, seen: 208, avgMs: 1432 },
            vocab: { total: 1261, met: 1261, strong: 1104, lessonsPassed: 0, unitsPassed: 0, new: 0, learning: 21, young: 136, mature: 412, known: 692 },
            kanji: { total: 103, known: 96, learning: 7, notStarted: 0, levelReached: 3, stages: [0, 1, 2, 2, 2, 5, 31, 60, 0] },
            grammar: { total: 125, new: 0, learning: 4, developing: 19, secure: 102 }
          }
        },
        account: {
          anki: { totalSessions: 1460, reviewedCards: 104332, firstPassRate: 91, weakCards: 37, recovered: 412 },
          today: { planned: 3, done: 3, plannedMinutes: 60, minutes: 63 }
        }
      }
    });
    else snapshot.days[dateKey] = snapshot.days[dateKeyOf(start)];
  }
  // One more save through the store trims the record to its cap, as every save does.
  const end = start + days * DAY;
  snapshot = StudySnapshot.record(JSON.parse(JSON.stringify(snapshot)), {
    dateKey: dateKeyOf(end),
    now: end,
    measured: { account: { today: { planned: 3, done: 3, plannedMinutes: 60, minutes: 63 } } }
  });
  return { vocab, accountability, snapshot, kanji };
}

// Writes Skoura's data file into `profile` before the app starts: ten
// years of study ending yesterday, so today's reviews are due. The page
// copies the file into its storage as it loads (preload.js).
function seedTenYearLearner(profile, { now = Date.now() } = {}) {
  const today = new Date(now);
  today.setHours(8, 0, 0, 0);
  const records = studyYears({ start: today.getTime() - DAYS * DAY });
  const data = {
    "japanese-vocab-practice-v1": JSON.stringify({}),
    "skoura-vocab-srs-v1": JSON.stringify(records.vocab),
    "skoura-vocab-deck-settings-v1": JSON.stringify({ newPerDay: 10, maxReviews: 200, retention: 0.9, autoplay: false, cardFont: "rounded" }),
    "japanese-accountability-v1": JSON.stringify(records.accountability),
    "skoura-daily-snapshot-v1": JSON.stringify(records.snapshot),
    "japanese-kanji-practice-v1": JSON.stringify({ srs: records.kanji })
  };
  fs.mkdirSync(profile, { recursive: true });
  fs.writeFileSync(path.join(profile, "study-desk-data.json"), JSON.stringify({ schema: 1, savedAt: new Date(now).toISOString(), data }));
  const characters = Object.values(data).reduce((sum, text) => sum + text.length, 0);
  return { characters, sizes: Object.fromEntries(Object.entries(data).map(([key, text]) => [key, text.length])) };
}

module.exports = { DAY, DAYS, YEARS, dateKeyOf, deckCardIds, studyYears, seedTenYearLearner };
