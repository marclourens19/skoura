"use strict";

// A deterministic Anki history for the Anki Stats audits: sessions over the
// last two weeks with a gap day, a run of weak cards sharing the Anki tag
// "time", and ordinary vocabulary that mostly passes. Shaped like the sessions
// anki-capture.js saves, so the real analysis code reads it unchanged.

const DAY = 86400000;

const CARDS = [
  { display: "よじ", answer: "4 o'clock", tags: ["time"] },
  { display: "くじ", answer: "9 o'clock", tags: ["time"] },
  { display: "しちじ", answer: "7 o'clock", tags: ["time"] },
  { display: "ごぜん", answer: "a.m.", tags: ["time"] },
  { display: "いぬ", answer: "dog", tags: ["animals"] },
  { display: "ねこ", answer: "cat", tags: ["animals"] },
  { display: "みず", answer: "water", tags: ["food"] },
  { display: "ほん", answer: "book", tags: ["things"] },
  { display: "がっこう", answer: "school", tags: ["places"] },
  { display: "せんせい", answer: "teacher", tags: ["people"] },
  { display: "ともだち", answer: "friend", tags: ["people"] },
  { display: "でんしゃ", answer: "train", tags: ["things"] }
];

// Small linear congruential generator so every run builds the same history.
function generator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function statusFor(ratings, lapseCount) {
  if (lapseCount || ratings[0] === 1) return "needs-attention";
  if (ratings[0] === 2) return "improving";
  return ratings[0] === 4 ? "comfortable" : "developing";
}

function buildCard(card, index, random, weakness) {
  const roll = random();
  const weak = card.tags.includes("time");
  const first = weak
    ? (roll < weakness ? 1 : roll < weakness + 0.2 ? 2 : 3)
    : (roll < 0.06 ? 1 : roll < 0.14 ? 2 : roll < 0.8 ? 3 : 4);
  const ratings = first === 1 ? [1, 3] : [first];
  const slow = !weak && first > 1 && random() < 0.1;
  const responseTimes = ratings.map((rating, step) => (step === 0 && slow ? 14000 : 3000 + Math.round(random() * 5000)));
  const lapseCount = weak && first === 1 && index % 2 === 0 ? 1 : 0;
  return {
    cardId: 5000 + index,
    noteId: 7000 + index,
    display: card.display,
    answer: card.answer,
    deckName: "Core Vocab",
    modelName: "Basic",
    tags: card.tags,
    ratings,
    responseTimes,
    reviewTypes: ratings.map(() => (lapseCount ? 1 : 2)),
    intervals: ratings.map(() => 3),
    previousIntervals: ratings.map(() => 2),
    factors: ratings.map(() => 2500),
    attempts: ratings.length,
    averageResponseMs: Math.round(responseTimes.reduce((sum, value) => sum + value, 0) / responseTimes.length),
    firstRating: first,
    firstResponseMs: responseTimes[0],
    lapseCount,
    interval: 3,
    previousInterval: 2,
    status: statusFor(ratings, lapseCount)
  };
}

// Days ago, hour, title, how weak the "time" cards are that day.
const PLAN = [
  [12, 19, "Core Vocab review", 0.55],
  [10, 18, "Core Vocab review", 0.5],
  [8, 20, "Core Vocab review", 0.55],
  [6, 19, "Core Vocab review", 0.6],
  [5, 18, "Evening review", 0.5],
  [2, 19, "Core Vocab review", 0.45],
  [1, 18, "Core Vocab review", 0.4],
  [0, 8, "Morning kana and vocab", 0.35],
  [0, 14, "Core Vocab review", 0.4]
];

function ankiStatsFixture(now = Date.now()) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const sessions = PLAN.map(([daysAgo, hour, title, weakness], sessionIndex) => {
    const random = generator(sessionIndex * 97 + 13);
    const startedAt = Math.min(now - 60000, today.getTime() - daysAgo * DAY + hour * 3600000 + 3 * 60000);
    const cards = CARDS.map((card, index) => buildCard(card, index, random, weakness));
    const firstPasses = cards.filter((card) => card.firstRating > 1).length;
    const attempts = cards.reduce((sum, card) => sum + card.attempts, 0);
    const totalResponse = cards.reduce((sum, card) => sum + card.averageResponseMs * card.attempts, 0);
    return {
      id: `fixture-session-${sessionIndex}`,
      title,
      startedAt,
      endedAt: startedAt + 9 * 60000,
      durationSeconds: 540,
      tracked: true,
      completionReason: "automatic",
      attempts,
      uniqueCards: cards.length,
      firstPassCount: firstPasses,
      firstPassRate: Math.round(firstPasses / cards.length * 100),
      averageResponseMs: Math.round(totalResponse / attempts),
      cards
    };
  }).sort((left, right) => right.startedAt - left.startedAt);
  return { sessions, totalSessions: sessions.length, dataVersion: 0 };
}

function ankiEmptyHistoryFixture() {
  return { sessions: [], totalSessions: 0, dataVersion: 0 };
}

// Mirrors a paged history: only the selected session has loaded card details.
function ankiLargeHistoryFixture(now = Date.now()) {
  const cards = Array.from({ length: 300 }, (_, index) => ({
    cardId: 10000 + index,
    display: `Virtual card ${index}`,
    deckName: "Virtual deck",
    ratings: [index % 8 ? 3 : 1],
    responseTimes: [1000 + index],
    reviewTypes: [2],
    intervals: [10],
    previousIntervals: [5],
    factors: [2500],
    attempts: 1,
    averageResponseMs: 1000 + index,
    status: index % 8 ? "comfortable" : "needs-attention"
  }));
  const sessions = Array.from({ length: 250 }, (_, index) => ({
    id: `virtual-session-${index}`,
    title: `Virtual session ${index}`,
    startedAt: now - index * 60000,
    endedAt: now - index * 60000 + 30000,
    durationSeconds: 30,
    tracked: true,
    attempts: index ? 1 : cards.length,
    uniqueCards: index ? 1 : cards.length,
    cards: index ? undefined : cards
  }));
  return { sessions, totalSessions: sessions.length, dataVersion: 0 };
}

// Use local calendar days for the recovery checkpoints so the fixture behaves
// the same across time zones and daylight-saving changes.
function ankiRecoveryHistoryFixture(now = Date.now()) {
  function startTime(daysAgo, hour) {
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    date.setHours(hour, 0, 0, 0);
    return date.getTime();
  }

  const [sample] = ankiStatsFixture(now).sessions[0].cards;
  function review(id, startedAt, rating) {
    const missed = rating === 1;
    const attempts = missed ? 2 : 1;
    const card = {
      ...sample,
      ratings: missed ? [1, 3] : [rating],
      responseTimes: Array(attempts).fill(4000),
      reviewTypes: Array(attempts).fill(1),
      reviewIds: Array.from({ length: attempts }, (_, index) => startedAt + index * 10000),
      intervals: Array(attempts).fill(3),
      previousIntervals: Array(attempts).fill(2),
      factors: Array(attempts).fill(2500),
      attempts,
      averageResponseMs: 4000,
      firstRating: rating,
      firstResponseMs: 4000,
      lapseCount: missed ? 1 : 0,
      status: statusFor([rating], missed ? 1 : 0)
    };
    return {
      id,
      title: "Time expressions",
      startedAt,
      endedAt: startedAt + 30000,
      durationSeconds: 30,
      tracked: true,
      completionReason: "automatic",
      attempts,
      uniqueCards: 1,
      firstPassCount: missed ? 0 : 1,
      firstPassRate: missed ? 0 : 100,
      averageResponseMs: 4000,
      cards: [card]
    };
  }

  const missed = review("recovery-miss", startTime(4, 8), 1);
  const retried = review("recovery-same-day", startTime(4, 10), 3);
  const first = review("recovery-first-day", startTime(3, 8), 3);
  const second = review("recovery-second-day", startTime(2, 8), 4);
  const slipped = review("recovery-later-miss", startTime(1, 8), 1);
  const practiceStarted = startTime(4, 9);
  const recordedPractice = {
    id: "recovery-vocab-practice",
    startedAt: practiceStarted,
    endedAt: practiceStarted + 30000,
    completed: true,
    direction: "meaning",
    cards: [{ key: `card:${sample.cardId}`, cardId: sample.cardId, display: sample.display, direction: "meaning", outcome: "confident", attempts: 1 }]
  };
  return {
    cardId: sample.cardId,
    recordedPractice,
    sameDay: [retried, missed],
    firstLaterDay: [first, retried, missed],
    twoLaterDays: [second, first, retried, missed],
    laterMiss: [slipped, second, first, retried, missed]
  };
}

module.exports = { ankiStatsFixture, ankiEmptyHistoryFixture, ankiLargeHistoryFixture, ankiRecoveryHistoryFixture };
