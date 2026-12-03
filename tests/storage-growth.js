"use strict";

// Ten years of daily study, written through Skoura's own stores, must stay
// well inside what the app can save. The page's storage holds about 50
// million characters (measured in Electron 45.5 on a file:// page, as Skoura
// runs). This test fails if the records that grow with every study day come
// to more than a quarter of that, so a change that makes one of them balloon
// is caught here instead of years later on a learner's computer.

const assert = require("node:assert/strict");
const VocabSrs = require("../src/shared/vocab-srs.js");
const { createAccountabilityStore } = require("../src/shared/accountability-store.js");
const StudySnapshot = require("../src/shared/study-snapshot.js");
const KanjiSrs = require("../src/shared/kanji-srs.js");

const STORAGE_CHARS = 50 * 1000 * 1000;
const BUDGET = STORAGE_CHARS / 4;
const YEARS = 10;
const DAYS = 365 * YEARS;
const DAY = 24 * 60 * 60 * 1000;
const START = Date.parse("2027-01-04T08:00:00Z");
const size = (value) => JSON.stringify(value).length;
const dateKeyOf = (time) => new Date(time).toISOString().slice(0, 10);

// A fixed sequence, so every run measures the same ten years.
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---- Vocab: the whole N5 deck, ten new words a day, every due review -----------
const deck = Array.from({ length: 1261 }, (_, index) => `n5-w${String(index).padStart(4, "0")}`);
const vocab = VocabSrs.normalise(null);
let nextNew = 0;
// ---- Today: the Intensive routine, five tasks finished every day ----------------
const accountability = { tasks: [], completions: {}, completionDetails: {}, logs: {}, notified: {}, taskDispositions: {} };
const today = createAccountabilityStore(accountability);
const sections = ["Kana drills", "the Vocab deck", "Kanji", "Grammar", "Reading"];
// ---- The daily snapshot, every figure filled in ---------------------------------
let snapshot = StudySnapshot.emptyRecord();
// ---- Kanji's daily log, and every course item learned -----------------------------
const kanji = KanjiSrs.emptySrs();

for (let day = 0; day < DAYS + 30; day += 1) {
  const morning = START + day * DAY;
  let now = morning;
  const dateKey = dateKeyOf(morning);
  const studied = random() >= 0.12;

  if (studied && day < DAYS) {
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

    sections.forEach((section, index) => {
      today.markComplete(`routine-task-${index}-1767600000000::${dateKey}`, {
        method: "automatic",
        source: "session",
        evidence: `${20 + index} active minutes completed in ${section}. Inactive and sleeping time was excluded.`,
        completedAt: now,
        minutes: 20 + index
      }, now);
    });

    if (day < 40) KanjiSrs.learnItems(kanji, Array.from({ length: 10 }, (_, index) => `n5-k${day * 10 + index}`), now);
    KanjiSrs.addStudyTime(kanji, 15 * 60 * 1000, now, 15 * 60 * 1000);
  }

  // The snapshot is written through the store once (below); every other
  // day gets a copy of that row, which is quicker than re-saving 3,680 times.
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
        today: { planned: 5, done: 5, plannedMinutes: 110, minutes: 112 }
      }
    }
  });
  else snapshot.days[dateKey] = snapshot.days[dateKeyOf(START)];
}
// One more save through the store trims the record to its cap, as every save does.
snapshot = StudySnapshot.record(JSON.parse(JSON.stringify(snapshot)), {
  dateKey: dateKeyOf(START + (DAYS + 30) * DAY),
  now: START + (DAYS + 30) * DAY,
  measured: { account: { today: { planned: 5, done: 5, plannedMinutes: 110, minutes: 112 } } }
});

const sizes = {
  vocab: size(vocab),
  today: size(accountability),
  snapshot: size(snapshot),
  kanji: size(kanji)
};
const total = Object.values(sizes).reduce((sum, value) => sum + value, 0);
const millions = (value) => `${(value / 1e6).toFixed(2)}M`;

assert.ok(Object.keys(snapshot.days).length <= StudySnapshot.MAX_DAYS, "the daily snapshot stops at its cap");
assert.ok(vocab.log.length > 20000, "the simulation really studied for ten years");
assert.ok(sizes.vocab < 4e6, `Vocab's record after ${YEARS} years is ${millions(sizes.vocab)} characters (limit 4M)`);
assert.ok(sizes.today < 6e6, `Today's task record after ${YEARS} years is ${millions(sizes.today)} characters (limit 6M)`);
assert.ok(sizes.snapshot < 3.5e6, `the daily snapshot is ${millions(sizes.snapshot)} characters (limit 3.5M)`);
assert.ok(sizes.kanji < 1e6, `Kanji's record is ${millions(sizes.kanji)} characters (limit 1M)`);
assert.ok(total < BUDGET,
  `${YEARS} years of study come to ${millions(total)} characters, over a quarter of Skoura's storage (${millions(BUDGET)})`);

console.log(`Storage growth test passed (${YEARS} years: ${millions(total)} of ${millions(STORAGE_CHARS)} characters; `
  + `Vocab ${millions(sizes.vocab)}, Today ${millions(sizes.today)}, snapshot ${millions(sizes.snapshot)}, Kanji ${millions(sizes.kanji)})`);
