"use strict";

// Safety net for the two renderer-controller features that make the most
// confident-sounding claims to the user: the Anki insight/diagnosis engine
// (what's wrong with your studying, and what to do about it) and the kana
// adaptive-weighting engine (which kana you get asked next). Neither is a
// UMD module like task-engine.js, so it can't be require()'d directly — this
// file extracts the real function source out of the controller files and runs
// it in a sandbox, driving the actual production code rather than a
// reimplementation of it.
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const kanaData = require("../src/shared/kana-data");
const ankiAnalysis = require("../src/shared/anki-analysis");

const RENDERER_DIR = path.resolve(__dirname, "../src/renderer");
const source = fs.readdirSync(RENDERER_DIR)
  .filter((name) => name.endsWith(".js"))
  .sort()
  .map((name) => fs.readFileSync(path.join(RENDERER_DIR, name), "utf8"))
  .join("\n");

// Every top-level controller function closes with an unindented `}` on
// its own line. Matching that (rather than counting braces) is immune to the
// regex literals and template strings this file is full of.
function grab(name) {
  for (const prefix of [`async function ${name}(`, `function ${name}(`]) {
    // Top level only: a nested helper of the same name elsewhere (Grammar
    // lessons has its own shuffled) is not the one being tested.
    const top = source.indexOf(`\n${prefix}`);
    const start = top === -1 ? -1 : top + 1;
    if (start === -1) continue;
    const closer = /\n\}\r?\n/.exec(source.slice(start));
    assert.ok(closer, `no column-0 closing brace for ${name}`);
    return source.slice(start, start + closer.index + closer[0].length - 1);
  }
  throw new Error(`The renderer controllers no longer define ${name}. Update tests/renderer-logic.js.`);
}
// A one-line top-level `let` or `const`, such as a tuning constant.
function grabLine(name) {
  const match = new RegExp(`^(?:let|const) ${name} = [^\\n]*;$`, "m").exec(source);
  assert.ok(match, `The renderer controllers no longer declare ${name} on one line`);
  return match[0];
}

// ============================================================================
// Anki review capture and evidence
// ============================================================================
const insight = new Function("analyzeAnkiPerformance", `
${grab("localDateKey")}
${grab("classifyAnkiRatings")}
${grab("buildAnkiCardSummaries")}
return {
  classifyAnkiRatings, buildAnkiCardSummaries, analyzeAnkiPerformance, localDateKey
};
`)(ankiAnalysis.analyzeAnkiPerformance);

const DAY = 86400000;
const D1 = new Date(2026, 0, 5, 10, 0, 0).getTime(); // a Monday morning
const D2 = D1 + DAY;
const D3 = D1 + 2 * DAY;
const D4 = D1 + 3 * DAY;

// A single recorded review, shaped like ankiSessionReviews output (src/main/anki/connect.js).
// reviewType 1 = a real review (a lapse here counts); 0 = a learning step.
function review(cardId, at, ease, opts = {}) {
  const { type = 1, prevIvl = 10, ivl = 15, timeMs = 3000 } = opts;
  return {
    reviewId: at,
    cardId,
    ease,
    interval: ivl,
    previousInterval: prevIvl,
    factor: 2500,
    answerTimeMs: timeMs,
    reviewType: type
  };
}
const cardMeta = (cardId, display, deckName = "Core", tags = []) =>
  ({ cardId, noteId: cardId * 10, display, answer: `${display} meaning`, deckName, modelName: "Basic", tags, lapses: 0, reps: 5 });

function session(id, startedAt, reviews, cards) {
  return {
    id,
    title: `Session ${id}`,
    startedAt,
    dateKey: insight.localDateKey(new Date(startedAt)),
    tracked: true,
    cards: insight.buildAnkiCardSummaries({ reviews, cards })
  };
}

// -- classifyAnkiRatings ------------------------------------------------------
assert.strictEqual(insight.classifyAnkiRatings([1, 1, 3]), "needs-attention", "Again->Again->Good is still a problem card");
assert.strictEqual(insight.classifyAnkiRatings([3, 3, 3]), "comfortable", "Good->Good->Good is comfortable");
assert.strictEqual(insight.classifyAnkiRatings([1, 3]), "improving", "a single Again that recovers is improving");
assert.strictEqual(insight.classifyAnkiRatings([3, 1]), "needs-attention", "ending on Again is always needs-attention");
assert.strictEqual(insight.classifyAnkiRatings([2, 2, 3]), "needs-attention", "two Hards is needs-attention");
assert.strictEqual(insight.classifyAnkiRatings([]), "developing", "no ratings yields developing");

// -- buildAnkiCardSummaries ---------------------------------------------------
{
  const reviews = [review(1, D1 + 2000, 3), review(1, D1 + 1000, 1)]; // out of order on purpose
  const [card] = insight.buildAnkiCardSummaries({ reviews, cards: [cardMeta(1, "犬")] });
  assert.deepStrictEqual(card.ratings, [1, 3], "reviews are sorted chronologically before scoring, not by input order");
  assert.strictEqual(card.firstRating, 1);
}
{
  const lapse = insight.buildAnkiCardSummaries({
    reviews: [review(1, D1, 1, { type: 1, prevIvl: 10 })], cards: [cardMeta(1, "猫")]
  })[0];
  const learningStep = insight.buildAnkiCardSummaries({
    reviews: [review(2, D1, 1, { type: 0, prevIvl: 0 })], cards: [cardMeta(2, "犬")]
  })[0];
  assert.strictEqual(lapse.lapseCount, 1, "a failed REVIEW counts as a lapse");
  assert.strictEqual(learningStep.lapseCount, 0, "a failed LEARNING STEP does not count as a lapse");
}

// -- analyzeAnkiPerformance: classification ----------------------------------
{
  const midnight = new Date(2026, 10, 21).getTime();
  const before = review(42, midnight - 1000, 1);
  const after = review(42, midnight + 1000, 3);
  const spanning = session("spanning", midnight - 2000, [before, after], [cardMeta(42, "みず")]);
  const duplicate = session("overlap", midnight + 500, [after], [cardMeta(42, "みず")]);
  const legacy = {
    ...session("legacy", midnight + 2000, [], []),
    attempts: 2,
    cards: [{ cardId: 43, ratings: [1, 3], attempts: 2 }]
  };
  const untracked = { ...legacy, id: "untracked", tracked: false, attempts: 20 };
  const analysis = insight.analyzeAnkiPerformance([duplicate, legacy, spanning, untracked]);
  assert.strictEqual(analysis.dailyReviewCounts[spanning.dateKey], 1);
  assert.strictEqual(analysis.dailyReviewCounts[duplicate.dateKey], 3,
    "Dated repeats, overlapping captures, and legacy attempts all contribute correctly.");
}
{
  const good = [session("g", D1, [review(1, D1, 3), review(2, D1 + 1, 4)], [cardMeta(1, "A"), cardMeta(2, "B")])];
  const analysis = insight.analyzeAnkiPerformance(good);
  assert.strictEqual(analysis.firstPassRate, 100);
  assert.strictEqual(analysis.rankedCards.length, 0, "a clean card scores 0 and is filtered out entirely");
}
{
  // Trouble on two DISTINCT days with no clean day after is a recurring
  // weakness, not a "recovered" card.
  const recurring = [
    session("r1", D1, [review(7, D1, 1, { type: 1 })], [cardMeta(7, "難しい")]),
    session("r2", D2, [review(7, D2, 1, { type: 1 })], [cardMeta(7, "難しい")])
  ];
  const card = insight.analyzeAnkiPerformance(recurring).rankedCards[0];
  assert.strictEqual(card.troubleDates.size, 2);
  assert.strictEqual(card.classification, "recurring-weakness");
  assert.strictEqual(card.verifiedRecovered, false);
}
{
  // Trouble on ONE day, then two clean days after it: the two most recent
  // tracked days are both clean, so this reads as verified-recovered even
  // though there was only ever one bad day. (Confirmed by tracing the actual
  // recentDays/troubleDates.size>=1 logic in the Anki Stats controller, not assumed.)
  const oneBadDayThenTwoGood = [
    session("b1", D1, [review(3, D1, 1, { type: 1 })], [cardMeta(3, "回復")]),
    session("b2", D2, [review(3, D2, 3)], [cardMeta(3, "回復")]),
    session("b3", D3, [review(3, D3, 3)], [cardMeta(3, "回復")])
  ];
  const card = insight.analyzeAnkiPerformance(oneBadDayThenTwoGood).rankedCards[0];
  assert.strictEqual(card.verifiedRecovered, true, "the two most recent days are both clean");
  assert.strictEqual(card.classification, "recovered");
}
{
  // The same shape, but only ONE clean day follows the trouble: not enough
  // recent clean days yet, so it must not be marked recovered.
  const oneBadDayThenOneGood = [
    session("c1", D1, [review(4, D1, 1, { type: 1 })], [cardMeta(4, "途中")]),
    session("c2", D2, [review(4, D2, 3)], [cardMeta(4, "途中")])
  ];
  const card = insight.analyzeAnkiPerformance(oneBadDayThenOneGood).rankedCards[0];
  assert.strictEqual(card.verifiedRecovered, false, "one clean day is not two recent clean days");
}
{
  // Two bad days, then two clean days: a repeat offender that genuinely
  // recovers must flip from recurring to recovered.
  const twoBadThenTwoGood = [
    session("d1", D1, [review(5, D1, 1, { type: 1 })], [cardMeta(5, "忘れやすい")]),
    session("d2", D2, [review(5, D2, 1, { type: 1 })], [cardMeta(5, "忘れやすい")]),
    session("d3", D3, [review(5, D3, 3)], [cardMeta(5, "忘れやすい")]),
    session("d4", D4, [review(5, D4, 3)], [cardMeta(5, "忘れやすい")])
  ];
  const card = insight.analyzeAnkiPerformance(twoBadThenTwoGood).rankedCards[0];
  assert.strictEqual(card.verifiedRecovered, true);
  assert.strictEqual(card.recurring, false, "a verified recovery is no longer flagged as recurring");
  assert.strictEqual(card.classification, "recovered");
}
{
  // The distinction that earns "long-term memory gap": failing a card that
  // had already survived a mature (>=21 day) interval, vs a young one.
  const matureFail = [session("mg", D1, [review(11, D1, 1, { type: 1, prevIvl: 30 })], [cardMeta(11, "熟成")])];
  const youngFail = [session("yg", D1, [review(12, D1, 1, { type: 1, prevIvl: 5 })], [cardMeta(12, "若い")])];
  assert.strictEqual(insight.analyzeAnkiPerformance(matureFail).rankedCards[0].classification, "long-term-memory-gap");
  assert.strictEqual(insight.analyzeAnkiPerformance(youngFail).rankedCards[0].classification, "first-pass-miss");
}
{
  // A slow-but-correct answer is a fluency signal, distinct from a miss.
  const slow = [session("s", D1, [review(6, D1, 3, { timeMs: 11000 })], [cardMeta(6, "遅い")])];
  const analysis = insight.analyzeAnkiPerformance(slow);
  assert.strictEqual(analysis.slowPasses, 1, "over 10s counts as a slow pass");
  assert.strictEqual(analysis.rankedCards[0].classification, "fragile-recall");
  const quick = [session("q", D1, [review(8, D1, 3, { timeMs: 9000 })], [cardMeta(8, "速い")])];
  assert.strictEqual(insight.analyzeAnkiPerformance(quick).slowPasses, 0, "under 10s is not slow");
}

// -- Score ordering: the ranking that decides which cards get shown ----------
{
  const build = (cardId, display, rev) => session(`sess-${cardId}`, D1, [rev], [cardMeta(cardId, display)]);
  const analysis = insight.analyzeAnkiPerformance([
    build(1, "slow", review(1, D1, 3, { timeMs: 12000 })),
    build(2, "hard", review(2, D1, 2)),
    build(3, "miss", review(3, D1, 1, { type: 0, prevIvl: 0 })),
    build(4, "lapse", review(4, D1, 1, { type: 1, prevIvl: 30 }))
  ]);
  const order = analysis.rankedCards.map((card) => card.display);
  assert.deepStrictEqual(order, ["lapse", "miss", "hard", "slow"], "severity order: lapse > first-answer miss > hard > slow");
  const scores = analysis.rankedCards.map((card) => card.score);
  assert.ok(scores[0] > scores[1] && scores[1] > scores[2] && scores[2] > scores[3], "scores must be strictly decreasing");
}
{
  const twoDayHard = insight.analyzeAnkiPerformance([
    session("h1", D1, [review(1, D1, 2)], [cardMeta(1, "repeat")]),
    session("h2", D2, [review(1, D2, 2)], [cardMeta(1, "repeat")])
  ]).rankedCards[0];
  const oneDayMiss = insight.analyzeAnkiPerformance([
    session("m1", D1, [review(2, D1, 1, { type: 0, prevIvl: 0 })], [cardMeta(2, "single")])
  ]).rankedCards[0];
  assert.ok(twoDayHard.score > oneDayMiss.score, "recurring difficulty must outrank a single first-pass miss");
}

// ============================================================================
// Anki capture recovery
// ============================================================================
// A failed or partial AnkiConnect reply must never leave a session stuck, stop
// the background capture, or move its cursor past reviews it did not read.
const capture = new Function("ActiveSessionStore", `
const AUTOMATIC_ANKI_POLL_MS = 30000;
const AUTOMATIC_ANKI_RETRY_MS = 60000;
const AUTOMATIC_ANKI_IDLE_MS = 60000;
const AUTOMATIC_ANKI_VISIBLE_MS = 15000;
const window = { desktop: {} };
const elements = { ankiStatsView: { hidden: true }, ankiSessionStatus: {} };
const ankiCaptureState = { lastCheckedAt: 0, current: null };
const processed = [];
let failProcessing = false;
let automaticAnkiPollRunning = false;
let nextAutomaticAnkiPollAt = 0;
let activeAnkiSession = null;
let ankiCardPollRunning = false;
let ankiInUse = true;
const ankiEnabled = () => ankiInUse !== false;
const activeSessionStore = ActiveSessionStore.createActiveSessionStore({
  read: () => activeAnkiSession,
  assign: (_kind, session) => { activeAnkiSession = session; }
});
function processAutomaticAnkiReviews(_detail, reviews) {
  if (failProcessing) throw new Error("saving the capture failed");
  processed.push(reviews.map((review) => review.reviewId));
}
function saveAnkiCaptureState() {}
function saveActiveSessions() {}
function renderAnkiSessionCards() {}
function completeAnkiSession(reason) { activeAnkiSession.completed = reason; }
${grab("classifyAnkiRatings")}
${grab("buildAnkiCardSummaries")}
${grab("captureAnkiSession")}
${grab("pollAutomaticAnkiReviews")}
${grab("ankiSessionCount")}
${grab("ankiSessionCountUnit")}
${grab("pollAnkiCards")}
return {
  window, ankiCaptureState, processed, captureAnkiSession, pollAutomaticAnkiReviews, pollAnkiCards,
  setFailProcessing(value) { failProcessing = value; },
  setActiveSession(value) { activeAnkiSession = value; },
  setAnkiInUse(value) { ankiInUse = value; },
  flags: () => ({ automaticAnkiPollRunning, nextAutomaticAnkiPollAt, ankiCardPollRunning }),
  resetPoll(lastCheckedAt) {
    ankiCaptureState.lastCheckedAt = lastCheckedAt;
    nextAutomaticAnkiPollAt = 0;
    processed.length = 0;
  }
};
`)(require("../src/shared/active-session-store"));

// A promise that never settles lets Node exit cleanly, so a poll that hangs
// would otherwise pass unnoticed.
let captureTestsFinished = false;
process.on("exit", () => {
  if (captureTestsFinished) return;
  process.stderr.write("Anki capture recovery tests never finished: a poll is still waiting.\n");
  process.exitCode = 1;
});
(async () => {
  const now = Date.now();
  const at = (offset) => ({ reviewId: now + offset, cardId: 1, ease: 3 });
  let asked = null;

  // With Anki turned off (Settings › Connections), the capture never asks
  // AnkiConnect and the cursor stays where it was.
  capture.resetPoll(now - 100000);
  let askedWhileOff = false;
  capture.window.desktop.ankiConnectSessionReviews = async () => { askedWhileOff = true; return { available: true, reviews: [at(-50)] }; };
  capture.setAnkiInUse(false);
  await capture.pollAutomaticAnkiReviews();
  assert.strictEqual(askedWhileOff, false, "no capture while Anki is off");
  assert.strictEqual(capture.ankiCaptureState.lastCheckedAt, now - 100000);
  assert.deepStrictEqual(capture.processed, []);
  capture.setAnkiInUse(null);
  await capture.pollAutomaticAnkiReviews();
  assert.strictEqual(askedWhileOff, true, "an undecided learner is still captured");
  capture.setAnkiInUse(true);

  // A rejected or unavailable reply resets the poll flag and keeps the cursor.
  for (const reply of [
    async () => { throw new Error("AnkiConnect went away"); },
    async () => ({ available: false, reason: "AnkiConnect sent a reply too large to read." })
  ]) {
    capture.resetPoll(now - 100000);
    capture.window.desktop.ankiConnectSessionReviews = reply;
    await capture.pollAutomaticAnkiReviews();
    assert.strictEqual(capture.flags().automaticAnkiPollRunning, false, "the background capture keeps running after a failed poll");
    assert.strictEqual(capture.ankiCaptureState.lastCheckedAt, now - 100000);
    assert.ok(capture.flags().nextAutomaticAnkiPollAt > now, "a failed poll is retried later");
  }

  // A truncated reply moves the cursor only to completeThrough, and the next
  // poll starts there.
  capture.resetPoll(now - 100000);
  capture.window.desktop.ankiConnectSessionReviews = async (startedAt, endedAt) => {
    asked = [startedAt, endedAt];
    return {
      available: true, truncated: true, completeThrough: now - 50000,
      reviews: [at(-90000), at(-50000), at(-10000)], cards: []
    };
  };
  await capture.pollAutomaticAnkiReviews();
  assert.deepStrictEqual(capture.processed, [[now - 90000, now - 50000]], "reviews past completeThrough wait for the next poll");
  assert.strictEqual(capture.ankiCaptureState.lastCheckedAt, now - 50000);
  assert.strictEqual(capture.flags().nextAutomaticAnkiPollAt, asked[1] + 30000, "a backlog is read on the regular poll interval");

  capture.resetPoll(capture.ankiCaptureState.lastCheckedAt);
  capture.window.desktop.ankiConnectSessionReviews = async (startedAt, endedAt) => {
    asked = [startedAt, endedAt];
    return { available: true, truncated: false, reviews: [at(-50000), at(-10000)], cards: [] };
  };
  await capture.pollAutomaticAnkiReviews();
  assert.strictEqual(asked[0], now - 50000);
  assert.deepStrictEqual(capture.processed, [[now - 10000]], "nothing is captured twice or skipped");
  assert.strictEqual(capture.ankiCaptureState.lastCheckedAt, asked[1]);

  // If saving the captured reviews fails, the cursor stays so they are read again.
  capture.resetPoll(now - 100000);
  capture.setFailProcessing(true);
  capture.window.desktop.ankiConnectSessionReviews = async () => ({ available: true, reviews: [at(-20000)], cards: [] });
  await capture.pollAutomaticAnkiReviews();
  capture.setFailProcessing(false);
  assert.strictEqual(capture.ankiCaptureState.lastCheckedAt, now - 100000);
  assert.strictEqual(capture.flags().automaticAnkiPollRunning, false);

  // Ending a task with an unusable reply still saves the session, honestly
  // marked as not tracked.
  const running = { taskId: "t", title: "Anki", dateKey: "2026-10-13", startedAt: now - 600000, activeElapsedMs: 600000, reviewedCards: 12 };
  capture.window.desktop.ankiConnectSessionReviews = async () => ({ available: false, reason: "AnkiConnect sent a reply too large to read." });
  const untracked = await capture.captureAnkiSession(running, "manual");
  assert.strictEqual(untracked.tracked, false);
  assert.strictEqual(untracked.trackingReason, "AnkiConnect sent a reply too large to read.");
  assert.strictEqual(untracked.attempts, 12, "the live card count is kept as the session total");
  assert.deepStrictEqual(untracked.cards, []);
  capture.window.desktop.ankiConnectSessionReviews = async () => ({ available: true, reviews: [at(-1000)], cards: "not a list" });
  const unreadable = await capture.captureAnkiSession(running, "manual");
  assert.strictEqual(unreadable.tracked, false);
  assert.match(unreadable.trackingReason, /could not read/);

  // Card-count polls never overlap, and a rejected one reads as AnkiConnect
  // being unavailable rather than an unhandled error.
  const live = { startedAt: now - 60000, connectAvailable: true, reviewedCards: 3, cardGoal: null, completed: false };
  capture.setActiveSession(live);
  let requests = 0;
  let fail = null;
  capture.window.desktop.ankiConnectSessionUniqueCards = () => {
    requests += 1;
    return new Promise((_resolve, reject) => { fail = reject; });
  };
  const waiting = capture.pollAnkiCards();
  await capture.pollAnkiCards();
  assert.strictEqual(requests, 1, "a poll is skipped while the previous one still waits on Anki");
  fail(new Error("AnkiConnect went away"));
  await waiting;
  assert.strictEqual(capture.flags().ankiCardPollRunning, false);
  assert.strictEqual(live.connectAvailable, false);

  const newWords = { startedAt: now - 60000, cardGoal: 10, countsNewWords: true, completed: false };
  capture.setActiveSession(newWords);
  capture.window.desktop.ankiConnectSessionUniqueCards = async (_start, _end, countNewWords) => {
    assert.equal(countNewWords, true);
    return { available: true, uniqueCards: 24, newWords: 9 };
  };
  await capture.pollAnkiCards();
  assert.equal(newWords.reviewedNewWords, 9);
  assert.equal(newWords.completed, false, "Regular Anki reviews do not fill a new-word goal");
  capture.window.desktop.ankiConnectSessionUniqueCards = async () => ({ available: true, uniqueCards: 25, newWords: 10 });
  await capture.pollAnkiCards();
  assert.equal(newWords.completed, "cards", "Skoura completes the task on reaching the new-word goal");
  capture.setActiveSession(null);

  captureTestsFinished = true;
  process.stdout.write("Anki capture recovery tests passed\n");
})().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});

// ============================================================================
// The kana adaptive-weighting engine
// ============================================================================
const kanaEngine = new Function("kanaKey", "kanaFromKey", `
let progress = {};
let selectedKeys = new Set();
let retryQueue = [];
let questionNumber = 0;
let currentKana = null;
${grab("adaptiveWeight")}
${grab("weightedKana")}
${grab("queueRetry")}
${grab("takeDueRetry")}
return {
  adaptiveWeight, weightedKana, queueRetry, takeDueRetry,
  setProgress(p) { progress = p; },
  setSelectedKeys(keys) { selectedKeys = keys; },
  setRetryQueue(q) { retryQueue = q; },
  getRetryQueue() { return retryQueue; },
  setQuestionNumber(n) { questionNumber = n; },
  setCurrentKana(k) { currentKana = k; }
};
`)(kanaData.kanaKey, kanaData.kanaFromKey);

// Real kana from the app's own data, not synthetic fixtures — kanaFromKey is
// not used here, so this stays independent of ALL_KANA's exact contents.
const [A, B, C] = kanaData.ALL_KANA;
const entry = (attempts, correct, totalResponseMs, confusions = {}) => ({ attempts, correct, totalResponseMs, confusions });
const close = (actual, expected, eps, label) => assert.ok(Math.abs(actual - expected) < eps, `${label}: expected ${actual} ~= ${expected}`);

// -- adaptiveWeight ------------------------------------------------------------
kanaEngine.setProgress({});
assert.strictEqual(kanaEngine.adaptiveWeight(A), 2, "a never-seen kana gets the flat baseline weight");

kanaEngine.setProgress({ [kanaData.kanaKey(A)]: entry(5, 5, 5000) });
close(kanaEngine.adaptiveWeight(A), 0.6 + 0.25, 1e-9, "all-correct, fast answers score just above baseline");

kanaEngine.setProgress({ [kanaData.kanaKey(A)]: entry(5, 0, 5000) });
close(kanaEngine.adaptiveWeight(A), 0.6 + 4 + 0.25, 1e-9, "all-wrong answers push the error-rate term to its full weight");

kanaEngine.setProgress({ [kanaData.kanaKey(A)]: entry(1, 1, 50000) });
close(kanaEngine.adaptiveWeight(A), 0.6 + 2, 1e-9, "the slow-response bonus is capped at 2 even for a pathologically slow answer");

kanaEngine.setProgress({ [kanaData.kanaKey(A)]: entry(3, 3, 3000, { [kanaData.kanaKey(B)]: 10 }) });
close(kanaEngine.adaptiveWeight(A), 0.6 + 0.25 + 2, 1e-9, "the confusion bonus is capped at 2 even with many recorded confusions");

kanaEngine.setProgress({
  [kanaData.kanaKey(A)]: entry(6, 1, 9000),
  [kanaData.kanaKey(B)]: entry(6, 6, 6000)
});
assert.ok(kanaEngine.adaptiveWeight(A) > kanaEngine.adaptiveWeight(B), "a frequently-missed kana must always outweigh a consistently-correct one");

// -- weightedKana --------------------------------------------------------------
{
  kanaEngine.setProgress({});
  const originalRandom = Math.random;
  try {
    Math.random = () => 0;
    assert.strictEqual(kanaEngine.weightedKana([A, B, C]), A, "random() = 0 must select the first candidate");
    Math.random = () => 0.999999999;
    assert.strictEqual(kanaEngine.weightedKana([A, B, C]), C, "random() near 1 must select the last candidate");
    Math.random = () => 0.5;
    assert.strictEqual(kanaEngine.weightedKana([B]), B, "a pool of one candidate always returns it");
  } finally {
    Math.random = originalRandom;
  }
}
{
  // Statistical check with REAL randomness: a kana weighted ~7.7x another
  // must actually get drawn proportionally more often, not just structurally
  // "work" without crashing.
  kanaEngine.setProgress({
    [kanaData.kanaKey(A)]: entry(10, 0, 0), // all wrong -> weight 4.6
    [kanaData.kanaKey(B)]: entry(10, 10, 0) // all correct -> weight 0.6
  });
  const weightA = kanaEngine.adaptiveWeight(A);
  const weightB = kanaEngine.adaptiveWeight(B);
  const expectedShare = weightA / (weightA + weightB);
  const trials = 4000;
  let countA = 0;
  for (let i = 0; i < trials; i += 1) {
    if (kanaEngine.weightedKana([A, B]) === A) countA += 1;
  }
  const actualShare = countA / trials;
  assert.ok(Math.abs(actualShare - expectedShare) < 0.05, `expected ~${expectedShare.toFixed(3)}, got ${actualShare.toFixed(3)} over ${trials} trials`);
}

// -- queueRetry / takeDueRetry --------------------------------------------------
{
  kanaEngine.setSelectedKeys(new Set()); // A is not selected
  kanaEngine.setQuestionNumber(10);
  kanaEngine.setRetryQueue([]);
  kanaEngine.queueRetry(kanaData.kanaKey(A), 3);
  assert.deepStrictEqual(kanaEngine.getRetryQueue(), [], "queueRetry is a no-op for a kana outside the current selection");
}
{
  kanaEngine.setSelectedKeys(new Set([kanaData.kanaKey(A)]));
  kanaEngine.setQuestionNumber(10);
  kanaEngine.setRetryQueue([]);
  kanaEngine.queueRetry(kanaData.kanaKey(A), 3);
  assert.deepStrictEqual(kanaEngine.getRetryQueue(), [{ key: kanaData.kanaKey(A), dueAt: 13 }]);
}
{
  // Re-queuing the same key keeps the EARLIER due time and does not duplicate.
  kanaEngine.setSelectedKeys(new Set([kanaData.kanaKey(A)]));
  kanaEngine.setQuestionNumber(10);
  kanaEngine.setRetryQueue([]);
  kanaEngine.queueRetry(kanaData.kanaKey(A), 2); // due 12
  kanaEngine.setQuestionNumber(15);
  kanaEngine.queueRetry(kanaData.kanaKey(A), 20); // due 35, later than 12
  const queue = kanaEngine.getRetryQueue();
  assert.strictEqual(queue.length, 1, "the same key must not appear twice in the queue");
  assert.strictEqual(queue[0].dueAt, 12, "a later re-queue must not push the due time back");
}
{
  kanaEngine.setSelectedKeys(new Set([kanaData.kanaKey(A), kanaData.kanaKey(B), kanaData.kanaKey(C)]));
  kanaEngine.setQuestionNumber(0);
  kanaEngine.setRetryQueue([]);
  kanaEngine.queueRetry(kanaData.kanaKey(A), 30);
  kanaEngine.queueRetry(kanaData.kanaKey(B), 5);
  kanaEngine.queueRetry(kanaData.kanaKey(C), 15);
  const order = kanaEngine.getRetryQueue().map((item) => item.key);
  assert.deepStrictEqual(order, [kanaData.kanaKey(B), kanaData.kanaKey(C), kanaData.kanaKey(A)], "the queue must stay sorted ascending by due time");
}
{
  kanaEngine.setQuestionNumber(5);
  kanaEngine.setRetryQueue([{ key: kanaData.kanaKey(A), dueAt: 10 }]);
  kanaEngine.setCurrentKana(B);
  assert.strictEqual(kanaEngine.takeDueRetry([A, B, C]), null, "a retry due in the future must not be returned early");
  assert.strictEqual(kanaEngine.getRetryQueue().length, 1, "an undue retry is left in the queue");
}
{
  kanaEngine.setQuestionNumber(10);
  kanaEngine.setRetryQueue([{ key: kanaData.kanaKey(A), dueAt: 5 }]);
  kanaEngine.setCurrentKana(B);
  const result = kanaEngine.takeDueRetry([B, C]); // A is no longer in the pool
  assert.strictEqual(result, null, "a due retry outside the current pool must not be returned");
  assert.strictEqual(kanaEngine.getRetryQueue().length, 1, "the orphaned retry stays queued in case its kana returns");
}
{
  // With more than one kana available, a retry must never repeat the
  // currently-displayed kana back to back.
  kanaEngine.setQuestionNumber(10);
  kanaEngine.setRetryQueue([{ key: kanaData.kanaKey(B), dueAt: 5 }]);
  kanaEngine.setCurrentKana(B);
  assert.strictEqual(kanaEngine.takeDueRetry([A, B, C]), null, "a due retry matching the on-screen kana is withheld while other kana remain");
}
{
  // With exactly one kana in the pool, repeating it is the only option.
  kanaEngine.setQuestionNumber(10);
  kanaEngine.setRetryQueue([{ key: kanaData.kanaKey(B), dueAt: 5 }]);
  kanaEngine.setCurrentKana(B);
  assert.strictEqual(kanaEngine.takeDueRetry([B]), B, "a single-kana pool must still return the only kana");
  assert.strictEqual(kanaEngine.getRetryQueue().length, 0, "the returned retry is removed from the queue");
}
{
  // takeDueRetry does not sort — it takes the first array-order match among
  // due, eligible entries. Building the queue through queueRetry (which does
  // sort) is what makes "earliest due wins" true in practice.
  kanaEngine.setSelectedKeys(new Set([kanaData.kanaKey(B), kanaData.kanaKey(C)]));
  kanaEngine.setQuestionNumber(0);
  kanaEngine.setRetryQueue([]);
  kanaEngine.queueRetry(kanaData.kanaKey(B), 5); // due 5
  kanaEngine.queueRetry(kanaData.kanaKey(C), 2); // due 2, sorts ahead of B
  kanaEngine.setQuestionNumber(10);
  kanaEngine.setCurrentKana(A);
  const result = kanaEngine.takeDueRetry([A, B, C]);
  assert.strictEqual(result, C, "the earliest-due eligible retry must be taken first");
  assert.deepStrictEqual(kanaEngine.getRetryQueue().map((item) => item.key), [kanaData.kanaKey(B)], "only the taken retry is removed");
}

// -- the round: answers, choices and the question count ----------------------
const kanaRoundLogic = new Function("ALL_KANA", "kanaKey", "confusionKeysFor", `
let selectedKeys = new Set();
let selectedScript = "hiragana";
let kanaRound = null;
let retryQueue = [];
let currentKana = null;
let answered = false;
${grabLine("KANA_TYPED_READING")}
${grab("normalise")}
${grab("instantVerdict")}
${grab("getPool")}
${grab("roundPool")}
${grab("shuffled")}
${grab("buildChoiceSet")}
${grab("kanaRoundTotal")}
return {
  normalise, instantVerdict, buildChoiceSet, kanaRoundTotal,
  set(state) {
    ({ selectedKeys = selectedKeys, selectedScript = selectedScript, kanaRound = kanaRound,
      retryQueue = retryQueue, currentKana = currentKana, answered = answered } = state);
  }
};
`)(kanaData.ALL_KANA, kanaData.kanaKey, kanaData.confusionKeysFor);
{
  const kana = (character) => kanaData.ALL_KANA.find((item) => item.character === character);
  const keys = (...characters) => new Set(characters.map((character) => kanaData.kanaKey(kana(character))));

  // Typed answers: full-width letters and kana from a Japanese keyboard (IME)
  // are the romaji typed to make them.
  assert.strictEqual(kanaRoundLogic.instantVerdict("ｋａ", kana("か")), "correct", "full-width romaji counts");
  assert.strictEqual(kanaRoundLogic.instantVerdict("か", kana("か")), "correct", "か typed through an IME counts for か");
  assert.strictEqual(kanaRoundLogic.instantVerdict("カ", kana("か")), "correct", "katakana mode in the IME still gives the same sound");
  assert.strictEqual(kanaRoundLogic.instantVerdict("じ", kana("ぢ")), "correct", "じ reads ji, an accepted answer for ぢ");
  assert.strictEqual(kanaRoundLogic.instantVerdict("き", kana("か")), "wrong", "a different kana is wrong");
  assert.strictEqual(kanaRoundLogic.instantVerdict("ｋ", kana("か")), "partial", "a full-width k is on the way to ka");
  assert.strictEqual(kanaRoundLogic.normalise("ＳＨＩ"), "shi");

  // Choices: always four when the script has them, one of them right, none
  // that also reads the right answer, all in the asked kana's script.
  for (const selection of [["あ"], ["あ", "い"], ["ぢ"], ["シャ"]]) {
    const current = kana(selection[0]);
    kanaRoundLogic.set({
      selectedKeys: keys(...selection),
      selectedScript: current.script,
      kanaRound: { keys: keys(...selection) },
      currentKana: current
    });
    for (let run = 0; run < 20; run += 1) {
      const choices = kanaRoundLogic.buildChoiceSet();
      assert.strictEqual(choices.length, 4, `a selection of ${selection.join("")} still gives four answers`);
      assert.strictEqual(new Set(choices.map(kanaData.kanaKey)).size, 4, "no answer appears twice");
      assert.strictEqual(choices.filter((item) => item === current).length, 1, "the right answer is there once");
      assert.ok(choices.every((item) => item.script === current.script), "every answer is in the asked kana's script");
      assert.ok(choices.filter((item) => item !== current).every((item) => !item.answers.some((answer) => current.answers.includes(answer))),
        "no wrong answer reads like the right one (じ for ぢ)");
    }
  }
  {
    // A selection of four or more fills the answers from the selection.
    const selection = ["か", "き", "く", "け", "こ"];
    kanaRoundLogic.set({ selectedKeys: keys(...selection), kanaRound: { keys: keys(...selection) }, currentKana: kana("か") });
    for (let run = 0; run < 20; run += 1) {
      assert.ok(kanaRoundLogic.buildChoiceSet().every((item) => selection.includes(item.character)), "a big enough selection supplies every answer");
    }
  }

  // "Every selected kana once": a confusion partner queued for a retry
  // before it was first asked is still one question, not two.
  kanaRoundLogic.set({
    kanaRound: { length: "all", asked: 1, remaining: keys("れ", "わ", "あ") },
    retryQueue: [{ key: kanaData.kanaKey(kana("れ")), dueAt: 2 }, { key: kanaData.kanaKey(kana("ね")), dueAt: 4 }],
    currentKana: kana("ね"),
    answered: true
  });
  assert.strictEqual(kanaRoundLogic.kanaRoundTotal(), 5, "1 asked + 3 left + the missed ね again; れ's early retry is not counted twice");
}

// ============================================================================
// Durable saves and the legacy Anki history migration
// ============================================================================
const flushPromises = () => new Promise((resolve) => setImmediate(resolve));

function fakeLocalStorage() {
  const values = new Map();
  // Keys that throw as Chromium does when local storage is full.
  const refused = new Set();
  return {
    values,
    refused,
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => {
      if (refused.has(key)) {
        const error = new Error("Setting the value exceeded the quota.");
        error.name = "QuotaExceededError";
        throw error;
      }
      values.set(key, String(value));
    },
    removeItem: (key) => values.delete(key)
  };
}

// The notice element, counting how often it comes into view, so a test can
// tell "shown once" from "shown on every answer".
function fakeNotice() {
  let hidden = true;
  const notice = {
    shows: 0,
    get hidden() { return hidden; },
    set hidden(value) {
      if (hidden && !value) notice.shows += 1;
      hidden = Boolean(value);
    }
  };
  return notice;
}

function persistenceSandbox(desktop) {
  const localStorage = fakeLocalStorage();
  const timers = new Map();
  let timerId = 0;
  const window = {
    desktop,
    setTimeout: (callback, delay) => {
      timerId += 1;
      timers.set(timerId, { callback, delay });
      return timerId;
    }
  };
  const elements = { saveFailureNotice: fakeNotice() };
  const api = new Function("window", "localStorage", "clearTimeout", "elements", `
const PERSIST_KEYS = ["progress", "settings"];
const STUDY_SNAPSHOT_SOURCE_KEYS = new Set();
const scheduleStudySnapshot = () => {};
${grabLine("persistTimer")}
${grabLine("persistenceSuspended")}
${grabLine("persistFailures")}
${grabLine("PERSIST_DELAY_MS")}
${grabLine("PERSIST_RETRY_MS")}
${grabLine("PERSIST_FAILURES_BEFORE_NOTICE")}
${grabLine("localSaveFailedKeys")}
${grabLine("saveFailureNoticeDismissed")}
${grabLine("keptRecords")}
${grabLine("changedKeys")}
${grabLine("persistWhole")}
${grabLine("persistFirst")}
const writeKeptRecords = () => {};
${grab("forgetKeptRecords")}
${grab("persistedDataSnapshot")}
${grab("persistPayload")}
${grab("updateSaveFailureNotice")}
${grab("dismissSaveFailureNotice")}
${grab("recordPersistResult")}
${grab("writePersistedSnapshot")}
${grab("schedulePersist")}
${grab("persistToDisk")}
${grab("flushPersistToDisk")}
${grab("suspendPersistence")}
${grab("resumePersistence")}
${grab("saveJson")}
return { saveJson, persistToDisk, forgetKeptRecords, flushPersistToDisk, suspendPersistence, resumePersistence, dismissSaveFailureNotice };
`)(window, localStorage, (id) => timers.delete(id), elements);
  return {
    api,
    localStorage,
    timers,
    notice: elements.saveFailureNotice,
    pendingDelay: () => [...timers.values()].map((timer) => timer.delay),
    async fireTimer() {
      assert.strictEqual(timers.size, 1, "exactly one save is scheduled");
      const [[id, timer]] = timers;
      timers.delete(id);
      timer.callback();
      await flushPromises();
    }
  };
}

function hydrationSandbox({ legacySessions, saveAnkiHistory, storedAfterSave }) {
  const localStorage = fakeLocalStorage();
  localStorage.setItem("legacy-anki", JSON.stringify({ sessions: legacySessions }));
  let persistCalls = 0;
  let loads = 0;
  const window = {
    desktop: {
      loadAnkiHistory: async () => {
        loads += 1;
        return loads === 1 ? { sessions: [], total: 0, dataVersion: 0, hasMore: false } : storedAfterSave;
      },
      saveAnkiHistory,
      upsertAnkiSession: () => new Promise(() => {})
    }
  };
  const elements = {
    ankiStatsConnectionBody: { textContent: "" },
    ankiStatsConnection: { hidden: true, classList: { remove() {} } }
  };
  const state = new Function("window", "localStorage", "elements", "persistToDisk", "AnkiStatsStore", `
const ANKI_STATS_KEY = "legacy-anki";
${grabLine("ANKI_HISTORY_PAGE_SIZE")}
let ankiHistoryHydrated = false;
let migratedAnkiStats = JSON.parse(localStorage.getItem(ANKI_STATS_KEY));
let ankiStats = { sessions: [...migratedAnkiStats.sessions], totalSessions: 0, dataVersion: 0 };
const ankiStatsStore = AnkiStatsStore.createAnkiStatsStore({
  read: () => ankiStats,
  assign: (record) => { ankiStats = record; }
});
let ankiStatsVersion = 0;
let selectedAnkiStatsSessionId = null;
const loadAnkiSessionDetail = async () => null;
const refreshLifetimeAnkiPerformance = async () => {};
${grab("showAnkiPersistenceError")}
${grab("saveAnkiStats")}
${grab("hydrateAnkiHistory")}
return {
  hydrateAnkiHistory,
  saveAnkiStats,
  get migrationPending() { return migratedAnkiStats !== null; },
  get ankiStats() { return ankiStats; }
};
`)(window, localStorage, elements, () => { persistCalls += 1; }, require("../src/shared/anki-stats-store"));
  return { state, localStorage, elements, persistCalls: () => persistCalls };
}

async function durableSaveTests() {
  // A single failed save stays quiet and is retried; a second failure in a row
  // shows the calm note; the next good save clears it and stops retrying.
  {
    const sent = [];
    const replies = [
      async () => ({ ok: false, error: "EPERM: operation not permitted" }),
      async () => { throw new Error("IPC channel closed"); },
      async () => ({ ok: true })
    ];
    const sandbox = persistenceSandbox({ persistStore: (payload) => { sent.push(payload); return replies.shift()(); } });
    sandbox.api.saveJson("progress", { kana: 3 });
    assert.deepStrictEqual(sandbox.pendingDelay(), [400], "saves are debounced");
    await sandbox.fireTimer();
    assert.strictEqual(sent.length, 1);
    assert.deepStrictEqual(sent[0].data, { progress: "{\"kana\":3}" });
    assert.strictEqual(sandbox.notice.hidden, true, "one failed save does not alarm the learner");
    assert.deepStrictEqual(sandbox.pendingDelay(), [5000], "a failed save is retried");
    await sandbox.fireTimer();
    assert.strictEqual(sandbox.notice.hidden, false, "a save that keeps failing is surfaced");
    assert.deepStrictEqual(sandbox.pendingDelay(), [10000], "retries back off");
    await sandbox.fireTimer();
    assert.strictEqual(sandbox.notice.hidden, true, "the note clears once a save works");
    assert.strictEqual(sandbox.timers.size, 0, "no retry is left after a good save");
    assert.strictEqual(sandbox.notice.shows, 1, "the disk note was shown once");
  }

  // A data file that keeps failing: the note comes up once, not once per
  // failed retry or per answer.
  {
    const sandbox = persistenceSandbox({ persistStore: async () => ({ ok: false, error: "ENOSPC: no space left on device" }) });
    sandbox.api.saveJson("progress", { kana: 1 });
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await sandbox.fireTimer();
      sandbox.api.saveJson("progress", { kana: attempt + 2 });
    }
    assert.strictEqual(sandbox.notice.hidden, false, "a disk that keeps failing is surfaced");
    assert.strictEqual(sandbox.notice.shows, 1, "the disk note is shown once, not on every failure");
    assert.deepStrictEqual(sandbox.pendingDelay(), [400], "saving keeps trying");
  }

  // Full local storage: saveJson says false instead of throwing, the note
  // comes up once however many answers fail, nothing stale goes to disk, and
  // the note clears when the change that failed is saved.
  {
    const sent = [];
    const sandbox = persistenceSandbox({ persistStore: async (payload) => { sent.push(payload); return { ok: true }; } });
    sandbox.localStorage.refused.add("progress");
    for (let answer = 1; answer <= 5; answer += 1) {
      assert.strictEqual(sandbox.api.saveJson("progress", { kana: answer }), false, "a refused save reports false");
    }
    assert.strictEqual(sandbox.notice.hidden, false, "a change that couldn't be saved is surfaced");
    assert.strictEqual(sandbox.notice.shows, 1, "the note is shown once, not on every answer");
    assert.strictEqual(sandbox.timers.size, 0, "a refused save sends nothing to the data file");
    assert.strictEqual(sandbox.api.saveJson("settings", { theme: "dark" }), true);
    assert.strictEqual(sandbox.notice.hidden, false, "another key saving doesn't hide a change that is still unsaved");
    await sandbox.fireTimer();
    assert.strictEqual(sandbox.notice.hidden, false, "a good disk save doesn't hide it either");
    assert.strictEqual((sent.at(-1).changes || sent.at(-1).data).progress, undefined);
    sandbox.localStorage.refused.clear();
    assert.strictEqual(sandbox.api.saveJson("progress", { kana: 6 }), true);
    assert.strictEqual(sandbox.notice.hidden, true, "the next successful save clears the note");
    assert.strictEqual(sandbox.localStorage.getItem("progress"), "{\"kana\":6}");
    await sandbox.fireTimer();
    assert.deepStrictEqual(sent.at(-1), { changes: { progress: "{\"kana\":6}" } }, "the saved change reaches the disk, alone");
    assert.strictEqual(sandbox.notice.shows, 1);
  }

  // Only what changed is sent. The first save of a run sends the records that
  // differ from what the disk held at start-up (and removes one the page no
  // longer keeps); later saves send only the records changed since. After a
  // failed save, a restore, or a save that names no record, every record goes.
  {
    const sent = [];
    let fail = false;
    const sandbox = persistenceSandbox({
      hydration: { available: true, onDisk: ["progress", "settings", "dropped"], matching: ["progress"] },
      persistStore: async (payload) => { sent.push(payload); return fail ? { ok: false, error: "EBUSY" } : { ok: true }; }
    });
    sandbox.localStorage.setItem("progress", "{\"kana\":1}");
    sandbox.localStorage.setItem("settings", "{\"theme\":\"dark\"}");
    sandbox.api.saveJson("progress", { kana: 2 });
    await sandbox.fireTimer();
    assert.deepStrictEqual(sent[0], { changes: { progress: "{\"kana\":2}", settings: "{\"theme\":\"dark\"}", dropped: null } }, "the first save sends what differs from the disk");
    sandbox.api.saveJson("settings", { theme: "light" });
    await sandbox.fireTimer();
    assert.deepStrictEqual(sent[1], { changes: { settings: "{\"theme\":\"light\"}" } }, "a later save sends only what changed");
    assert.strictEqual((await sandbox.api.flushPersistToDisk()).ok, true);
    assert.strictEqual(sent.length, 2, "nothing changed: nothing is sent");
    fail = true;
    sandbox.api.saveJson("progress", { kana: 3 });
    await sandbox.fireTimer();
    fail = false;
    await sandbox.fireTimer();
    assert.deepStrictEqual(sent[3], { data: { progress: "{\"kana\":3}", settings: "{\"theme\":\"light\"}" } }, "after a failed save every record goes");
    sandbox.api.saveJson("progress", { kana: 4 });
    await sandbox.fireTimer();
    assert.deepStrictEqual(sent[4], { changes: { progress: "{\"kana\":4}" } });
    sandbox.api.forgetKeptRecords();
    assert.ok((await sandbox.api.flushPersistToDisk()).ok);
    assert.ok(sent[5].data, "after a restore every record goes");
    sandbox.api.persistToDisk();
    await sandbox.fireTimer();
    assert.ok(sent[6].data, "a save that names no record sends every record");
  }

  // Without word from the disk (a new profile), the first save sends every record.
  {
    const sent = [];
    const sandbox = persistenceSandbox({ hydration: { available: false, onDisk: [], matching: [] }, persistStore: async (payload) => { sent.push(payload); return { ok: true }; } });
    sandbox.api.saveJson("progress", { kana: 1 });
    await sandbox.fireTimer();
    assert.deepStrictEqual(sent[0], { data: { progress: "{\"kana\":1}" } });
    sandbox.api.saveJson("progress", { kana: 2 });
    await sandbox.fireTimer();
    assert.deepStrictEqual(sent[1], { changes: { progress: "{\"kana\":2}" } });
  }

  // A value that can't be written at all (JSON.stringify throws) is reported
  // the same calm way and doesn't crash the caller.
  {
    const sandbox = persistenceSandbox({ persistStore: async () => ({ ok: true }) });
    const looped = {};
    looped.self = looped;
    assert.strictEqual(sandbox.api.saveJson("progress", looped), false);
    assert.strictEqual(sandbox.notice.hidden, false);
  }

  // Hide keeps the note away for the rest of the run, through more failed
  // answers and failed disk saves alike.
  {
    const sandbox = persistenceSandbox({ persistStore: async () => ({ ok: false, error: "EPERM" }) });
    sandbox.localStorage.refused.add("progress");
    sandbox.api.saveJson("progress", { kana: 1 });
    assert.strictEqual(sandbox.notice.hidden, false);
    sandbox.api.dismissSaveFailureNotice();
    assert.strictEqual(sandbox.notice.hidden, true, "Hide hides the note");
    sandbox.api.saveJson("progress", { kana: 2 });
    sandbox.api.saveJson("settings", { theme: "dark" });
    await sandbox.fireTimer();
    await sandbox.fireTimer();
    assert.strictEqual(sandbox.notice.hidden, true, "a hidden note stays hidden this run");
    assert.strictEqual(sandbox.notice.shows, 1);
  }

  // The words the learner sees are the ones the plan agreed.
  {
    const html = fs.readFileSync(path.resolve(__dirname, "../src/index.html"), "utf8");
    const notice = /<div id="saveFailureNotice"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] || "";
    assert.ok(notice.includes("Skoura couldn't save your last change."), "the note says the change wasn't saved");
    assert.ok(notice.includes("Export a backup from Settings, then restart Skoura."), "the note says what to do");
    assert.ok(notice.includes('id="saveFailureNoticeHide"'), "the note can be hidden");
  }

  // "Delete all data": the waiting save is cancelled, nothing reaches local
  // storage or the data file, and a reply that lands mid-deletion is ignored.
  // If deletion fails, saving resumes and the cancelled save happens.
  {
    const sent = [];
    let finishInFlight;
    const sandbox = persistenceSandbox({
      persistStore: (payload) => {
        sent.push(payload);
        if (sent.length === 1) return new Promise((resolve) => { finishInFlight = resolve; });
        return Promise.resolve({ ok: true });
      }
    });
    sandbox.api.saveJson("progress", { kana: 1 });
    await sandbox.fireTimer();
    sandbox.api.saveJson("settings", { theme: "dark" });
    sandbox.api.suspendPersistence();
    assert.strictEqual(sandbox.timers.size, 0, "the waiting save is cancelled before deletion");
    assert.strictEqual(sandbox.api.saveJson("progress", { kana: 99 }), false);
    assert.strictEqual(sandbox.localStorage.getItem("progress"), "{\"kana\":1}", "nothing is written to local storage during deletion");
    assert.strictEqual((await sandbox.api.flushPersistToDisk()).ok, false);
    finishInFlight({ ok: false, error: "Saving was cancelled because local data is being deleted." });
    await flushPromises();
    assert.strictEqual(sandbox.notice.hidden, true, "a save cancelled by deletion is not reported as a failure");
    assert.strictEqual(sandbox.timers.size, 0, "a save cancelled by deletion is not retried");
    assert.strictEqual(sent.length, 1);
    sandbox.api.resumePersistence();
    await sandbox.fireTimer();
    assert.strictEqual(sent.length, 2, "a failed deletion saves again");
    assert.deepStrictEqual(Object.keys(sent[1].data).sort(), ["progress", "settings"]);
  }

  // Legacy Anki migration: the local-storage copy is removed only after the
  // database confirms the save.
  const legacySessions = [{ id: "old-1", startedAt: 1700000000000 }];
  for (const [label, saveAnkiHistory] of [
    ["an error reply", async () => ({ ok: false, error: "The Anki history database is unavailable." })],
    ["a rejected request", async () => { throw new Error("worker stopped"); }],
    ["no reply", async () => undefined]
  ]) {
    const sandbox = hydrationSandbox({ legacySessions, saveAnkiHistory });
    await sandbox.state.hydrateAnkiHistory();
    assert.ok(sandbox.localStorage.getItem("legacy-anki"), `legacy history survives ${label}`);
    assert.strictEqual(sandbox.state.migrationPending, true, `migration is retried after ${label}`);
    assert.strictEqual(sandbox.persistCalls(), 0);
    assert.ok(sandbox.elements.ankiStatsConnectionBody.textContent.includes("still saved"), `the learner is told calmly after ${label}`);
    assert.deepStrictEqual(sandbox.state.ankiStats.sessions.map((session) => session.id), ["old-1"], "the older history stays visible");
    sandbox.state.saveAnkiStats({ id: "new-1", startedAt: 1800000000000 });
    assert.ok(sandbox.localStorage.getItem("legacy-anki"), "a new capture does not discard history still waiting to migrate");
  }
  {
    let savedHistory = null;
    const sandbox = hydrationSandbox({
      legacySessions,
      saveAnkiHistory: async (history) => { savedHistory = history; return { ok: true, sessions: 1 }; },
      storedAfterSave: { sessions: [{ id: "old-1", startedAt: 1700000000000 }], total: 1, dataVersion: 2, hasMore: false }
    });
    await sandbox.state.hydrateAnkiHistory();
    assert.deepStrictEqual(savedHistory.sessions.map((session) => session.id), ["old-1"]);
    assert.strictEqual(sandbox.localStorage.getItem("legacy-anki"), null, "legacy history is removed after a confirmed save");
    assert.strictEqual(sandbox.state.migrationPending, false);
    assert.strictEqual(sandbox.persistCalls(), 1);
    assert.strictEqual(sandbox.state.ankiStats.totalSessions, 1);
  }
}

// ============================================================================
// Removed Reading Practice: stored data is dropped, old backups still restore
// ============================================================================
{
  const REMOVED_KEY = "japanese-reading-practice-v1";
  const domSource = fs.readFileSync(path.join(RENDERER_DIR, "dom.js"), "utf8");
  const keyLines = domSource.match(/^const \w+_KEY = "[^"]*";$/gm).join("\n");
  const keyList = (name) => {
    const start = domSource.indexOf(`const ${name} = [`);
    assert.notStrictEqual(start, -1, `dom.js no longer declares ${name}`);
    return domSource.slice(start, domSource.indexOf("];", start) + 2);
  };
  const storage = new Function(`
${keyLines}
${keyList("BACKUP_KEYS")}
${keyList("PERSIST_KEYS")}
return { BACKUP_KEYS, PERSIST_KEYS, ACCOUNTABILITY_KEY };
`)();
  assert.ok(!storage.BACKUP_KEYS.includes(REMOVED_KEY), "reading practice is no longer backed up");
  assert.ok(!storage.PERSIST_KEYS.includes(REMOVED_KEY), "reading practice is no longer saved to the data file");

  // Saved reading data is removed from local storage on load, and a save is
  // scheduled so the data file is rewritten without it.
  const localStorage = fakeLocalStorage();
  localStorage.setItem(REMOVED_KEY, JSON.stringify({ sessions: [{ startedAt: 1 }] }));
  localStorage.setItem("kept", "1");
  let persists = 0;
  const drop = new Function("localStorage", "persistToDisk", `
${grabLine("REMOVED_READING_PRACTICE_KEY")}
${grab("dropRemovedReadingPractice")}
return dropRemovedReadingPractice;
`)(localStorage, () => { persists += 1; });
  assert.strictEqual(drop(), true);
  assert.strictEqual(localStorage.getItem(REMOVED_KEY), null, "stored reading data is dropped");
  assert.strictEqual(localStorage.getItem("kept"), "1", "other data is untouched");
  assert.strictEqual(persists, 1, "the data file is rewritten without it");
  assert.strictEqual(drop(), false, "nothing happens once it is gone");
  assert.strictEqual(persists, 1);

  // An old backup that still holds reading data restores, ignoring that part.
  const readBackup = new Function(`
${keyLines}
${grabLine("BACKUP_FORMAT")}
${grabLine("BACKUP_VERSION")}
${keyList("BACKUP_KEYS")}
${grab("readBackup")}
return readBackup;
`)();
  const tasks = [{ id: "r", title: "Read One N5 Passage", type: "reading", date: "2026-10-01", repeat: "daily" }];
  const oldBackup = JSON.stringify({
    format: "japanese-study-desk-backup",
    version: 2,
    data: {
      [storage.ACCOUNTABILITY_KEY]: { tasks, completions: {} },
      [REMOVED_KEY]: { sessions: [{ startedAt: 1 }], progress: {} }
    }
  });
  const parsed = readBackup(oldBackup);
  assert.ok(!parsed.error, "an old backup with reading data still restores");
  assert.deepStrictEqual(Object.keys(parsed.restore), [storage.ACCOUNTABILITY_KEY], "the reading part is ignored");
  assert.deepStrictEqual(parsed.restore[storage.ACCOUNTABILITY_KEY].tasks, tasks, "its tasks restore and are upgraded on reload");
  const readingOnly = readBackup(JSON.stringify({
    format: "japanese-study-desk-backup",
    version: 2,
    data: { [REMOVED_KEY]: { sessions: [] } }
  }));
  assert.ok(readingOnly.error, "a backup holding only reading data has nothing left to restore");

  // Grammar lesson progress is saved to the data file, backed up, and restored.
  const lessonsKey = new Function(`${keyLines}\nreturn GRAMMAR_LESSONS_KEY;`)();
  assert.strictEqual(lessonsKey, "japanese-grammar-lessons-v1", "lesson progress uses a versioned key");
  assert.ok(storage.BACKUP_KEYS.includes(lessonsKey), "lesson progress is part of a backup");
  assert.ok(storage.PERSIST_KEYS.includes(lessonsKey), "lesson progress is saved to the data file");
  const lessonProgress = { version: 1, settings: { furigana: false }, lessons: { "kore-kono": { completed: true, attempts: 2, bestCorrect: 4, bestTotal: 5 } } };
  const lessonBackup = readBackup(JSON.stringify({ format: "japanese-study-desk-backup", version: 2, data: { [lessonsKey]: lessonProgress } }));
  assert.ok(!lessonBackup.error, "a backup holding lesson progress restores");
  assert.deepStrictEqual(lessonBackup.restore[lessonsKey], lessonProgress, "lesson progress restores unchanged");
}

// ============================================================================
// The shared word record: moving old profiles in, and Vocab and Kanji saves
// ============================================================================
{
  const WordProgress = require("../src/shared/word-progress");
  const KanjiSrs = require("../src/shared/kanji-srs");
  const vocabFoundations = require("../src/shared/vocab-foundations");
  const { createVocabDataStore } = require("../src/shared/vocab-data-store");
  const domSource = fs.readFileSync(path.join(RENDERER_DIR, "dom.js"), "utf8");
  const keyLines = domSource.match(/^const \w+_KEY = "[^"]*";$/gm).join("\n");
  const keyList = (name) => {
    const start = domSource.indexOf(`const ${name} = [`);
    return domSource.slice(start, domSource.indexOf("];", start) + 2);
  };
  const keys = new Function(`${keyLines}\n${keyList("BACKUP_KEYS")}\n${keyList("PERSIST_KEYS")}
return { BACKUP_KEYS, PERSIST_KEYS, VOCAB_PRACTICE_KEY, KANJI_PRACTICE_KEY, WORD_PROGRESS_KEY, WORD_PROGRESS_BACKUP_KEY, VOCAB_DECKS_KEY, VOCAB_QUIZZES_KEY, STUDY_SNAPSHOT_KEY, STUDY_ROLLUP_KEY, N5_JOURNEY_KEY, MILESTONES_EARNED_KEY, MILESTONE_EVIDENCE_KEY };`)();
  assert.strictEqual(keys.STUDY_SNAPSHOT_KEY, "skoura-daily-snapshot-v1", "the daily snapshot uses a versioned key");
  assert.ok(keys.BACKUP_KEYS.includes(keys.STUDY_SNAPSHOT_KEY) && keys.PERSIST_KEYS.includes(keys.STUDY_SNAPSHOT_KEY),
    "the daily snapshot is backed up and saved to the data file");
  assert.strictEqual(keys.STUDY_ROLLUP_KEY, "skoura-weekly-rollup-v1", "the weekly roll-up uses a versioned key");
  assert.ok(keys.BACKUP_KEYS.includes(keys.STUDY_ROLLUP_KEY) && keys.PERSIST_KEYS.includes(keys.STUDY_ROLLUP_KEY),
    "the weekly roll-up is backed up and saved to the data file");
  assert.strictEqual(keys.MILESTONES_EARNED_KEY, "skoura-milestones-earned-v1", "milestone dates use a versioned key");
  assert.ok(keys.BACKUP_KEYS.includes(keys.N5_JOURNEY_KEY) && keys.PERSIST_KEYS.includes(keys.N5_JOURNEY_KEY),
    "N5 study days are backed up and saved to the data file");
  assert.ok(keys.BACKUP_KEYS.includes(keys.MILESTONE_EVIDENCE_KEY) && keys.PERSIST_KEYS.includes(keys.MILESTONE_EVIDENCE_KEY),
    "Milestone evidence is backed up and saved to the data file");
  assert.ok(keys.BACKUP_KEYS.includes(keys.MILESTONES_EARNED_KEY) && keys.PERSIST_KEYS.includes(keys.MILESTONES_EARNED_KEY),
    "milestone dates are backed up and saved to the data file");
  assert.ok(keys.BACKUP_KEYS.includes(keys.VOCAB_QUIZZES_KEY) && keys.PERSIST_KEYS.includes(keys.VOCAB_QUIZZES_KEY), "quiz passes are backed up and saved to disk");
  assert.strictEqual(keys.VOCAB_DECKS_KEY, "japanese-vocab-decks-v1", "the Vocab decks use a versioned key");
  assert.ok(keys.BACKUP_KEYS.includes(keys.VOCAB_DECKS_KEY) && keys.PERSIST_KEYS.includes(keys.VOCAB_DECKS_KEY), "the Vocab decks are backed up and saved to the data file");
  assert.strictEqual(keys.WORD_PROGRESS_KEY, "japanese-word-progress-v1", "the shared word record uses a versioned key");
  assert.ok(keys.BACKUP_KEYS.includes(keys.WORD_PROGRESS_KEY), "word progress is part of a backup");
  assert.ok(keys.PERSIST_KEYS.includes(keys.WORD_PROGRESS_KEY), "word progress is saved to the data file");
  assert.ok(keys.PERSIST_KEYS.includes(keys.WORD_PROGRESS_BACKUP_KEY), "the copy made before the move is saved to the data file");
  assert.ok(!keys.BACKUP_KEYS.includes(keys.WORD_PROGRESS_BACKUP_KEY), "the copy is not part of a user backup");

  const now = new Date(2026, 9, 23, 9, 30).getTime();
  const HOUR = KanjiSrs.HOUR;
  // A profile saved before the shared record existed.
  const oldVocab = () => ({
    settings: {},
    sessions: [],
    memoryAids: {},
    foundation: {
      settings: { newWords: 5, selectedSources: ["category:core-beginner"] },
      words: {
        "n5-hon": { shown: 6, correct: 5, incorrect: 1, totalResponseMs: 4000, introducedAt: 100, metAt: 110, lastSeenAt: 200 },
        "n5-kamera": { shown: 1, correct: 0, incorrect: 1, totalResponseMs: 800, introducedAt: 100, metAt: 0, lastSeenAt: 150 },
        "n5-ame": { shown: 0, correct: 0, incorrect: 0, totalResponseMs: 0, introducedAt: 100, metAt: 0, lastSeenAt: 0 },
        "n5-sora": { shown: 0, correct: 0, incorrect: 0, totalResponseMs: 0, introducedAt: 0, metAt: 0, lastSeenAt: 0 },
        // Stats under ids the word data doesn't have (yet) are kept, not dropped.
        "n5-not-in-data-yet": { shown: 2, correct: 2, incorrect: 0, totalResponseMs: 900, introducedAt: 1, metAt: 1, lastSeenAt: 1 }
      },
      dailySets: {},
      customSets: [],
      sessions: [{ id: "s1", startedAt: 5 }],
      active: null
    }
  });
  const oldKanji = () => ({
    version: 3,
    settings: { font: "rounded" },
    progress: {},
    sessions: [],
    practice: {},
    srs: {
      version: 1,
      items: {
        "n5-kanji-65e5": { stage: 5, dueAt: now + HOUR, learnedAt: 1, reviewedAt: 2, knownAt: 2, correct: 4, incorrect: 0, migrated: false },
        "word:nihon": { stage: 2, dueAt: now - HOUR, learnedAt: 3, reviewedAt: 4, knownAt: 0, correct: 1, incorrect: 0, migrated: false },
        "word:n5-hon": { stage: 5, dueAt: now + 7 * KanjiSrs.DAY, learnedAt: 3, reviewedAt: 9, knownAt: 9, correct: 4, incorrect: 0, migrated: false },
        "word:kanji-foundation-ten": { stage: 1, dueAt: now + HOUR, learnedAt: 6, reviewedAt: 0, knownAt: 0, correct: 0, incorrect: 0, migrated: false }
      },
      log: { "2026-10-22": { reviews: 3, correct: 2, lessons: 5 } },
      mistakes: [],
      custom: {},
      opened: {}
    }
  });

  function wordRecordSandbox() {
    const localStorage = fakeLocalStorage();
    const writes = [];
    const failKeys = new Set();
    const saveJson = (key, value) => {
      writes.push(key);
      if (failKeys.has(key)) return false;
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    };
    const sandbox = new Function("localStorage", "saveJson", "WordProgress", "KanjiSrs", "vocabFoundations", "createVocabDataStore", `
${keyLines}
${grabLine("keptRecords")}
const writeKeptRecords = () => {};
${grab("loadJson")}
${grab("readRecord")}
${grab("localDateKey")}
${grab("foundationSourceSignature")}
${grab("customSetSourceId")}
${grab("normaliseFoundationCustomSets")}
${grab("normaliseFoundationData")}
let vocabData = null;
const vocabDataStore = createVocabDataStore({
  read: () => vocabData,
  assign(record) { vocabData = record; },
  normaliseSettings: (settings) => settings || {},
  normaliseFoundation: normaliseFoundationData
});
let wordProgress = null;
${grab("saveWordProgress")}
${grab("moveLegacyWordProgress")}
${grab("vocabRecordWithWordProgress")}
${grab("kanjiRecordForSave")}
${grab("savedKanjiSrs")}
${grab("saveVocabData")}
return {
  start(at) {
    wordProgress = WordProgress.normalise(loadJson(WORD_PROGRESS_KEY, null));
    return moveLegacyWordProgress(at);
  },
  vocab: () => vocabData,
  loadVocab() { vocabDataStore.load(vocabRecordWithWordProgress(loadJson(VOCAB_PRACTICE_KEY, null))); },
  saveVocabData,
  loadKanjiSrs: (saved) => KanjiSrs.normaliseSrs(WordProgress.kanjiSrsWithWords(saved.srs, wordProgress)),
  kanjiRecordForSave,
  savedKanjiSrs,
  normaliseFoundationData
};
`)(localStorage, saveJson, WordProgress, KanjiSrs, vocabFoundations, createVocabDataStore);
    return { localStorage, writes, failKeys, sandbox, vocab: sandbox.vocab };
  }
  const stored = (box, key) => JSON.parse(box.localStorage.getItem(key));
  const seed = (box) => {
    box.localStorage.setItem(keys.VOCAB_PRACTICE_KEY, JSON.stringify(oldVocab()));
    box.localStorage.setItem(keys.KANJI_PRACTICE_KEY, JSON.stringify(oldKanji()));
  };

  // An old profile opens: everything moves in, a copy is kept, the old places
  // are emptied, and both sections load exactly what they had.
  {
    const box = wordRecordSandbox();
    seed(box);
    const before = { vocab: oldVocab(), kanji: oldKanji() };
    assert.strictEqual(box.sandbox.start(now), "moved");
    const backup = stored(box, keys.WORD_PROGRESS_BACKUP_KEY);
    assert.deepStrictEqual(Object.keys(backup.vocabWords).sort(), ["n5-ame", "n5-hon", "n5-kamera", "n5-not-in-data-yet"], "the copy holds the old Vocab stats");
    assert.deepStrictEqual(backup.vocabWords["n5-hon"], before.vocab.foundation.words["n5-hon"]);
    assert.deepStrictEqual(Object.keys(backup.kanjiWords).sort(), ["kanji-foundation-ten", "n5-hon", "nihon"], "the copy holds the old Kanji word items");
    assert.ok(box.writes.indexOf(keys.WORD_PROGRESS_BACKUP_KEY) < box.writes.indexOf(keys.WORD_PROGRESS_KEY), "the copy is saved before the move");
    assert.ok(box.writes.indexOf(keys.WORD_PROGRESS_KEY) < box.writes.indexOf(keys.VOCAB_PRACTICE_KEY), "the old place is emptied only after the shared record is saved");
    assert.deepStrictEqual(stored(box, keys.VOCAB_PRACTICE_KEY).foundation.words, {});
    assert.deepStrictEqual(Object.keys(stored(box, keys.KANJI_PRACTICE_KEY).srs.items), ["n5-kanji-65e5"]);
    const shared = stored(box, keys.WORD_PROGRESS_KEY);
    assert.deepStrictEqual(shared.words["n5-hon"].know, before.vocab.foundation.words["n5-hon"], "Vocab stats carry over");
    assert.strictEqual(shared.words["n5-hon"].read.stage, 5, "Kanji word progress carries over to the same word");
    assert.deepStrictEqual(shared.words["n5-not-in-data-yet"].know, before.vocab.foundation.words["n5-not-in-data-yet"], "an id outside the word data is carried over");

    // Vocab loads the same stats it had, word for word.
    box.sandbox.loadVocab();
    const oldStats = box.sandbox.normaliseFoundationData(before.vocab.foundation).words;
    vocabFoundations.ALL_WORDS.forEach((word) => {
      assert.deepStrictEqual(
        vocabFoundations.normaliseWordStats(box.vocab().foundation.words[word.id]),
        vocabFoundations.normaliseWordStats(oldStats[word.id]),
        `${word.id}: Vocab reads the same stats`
      );
    });
    assert.deepStrictEqual(box.vocab().foundation.sessions, before.vocab.foundation.sessions, "the rest of Vocab's record is untouched");

    // Kanji loads the same srs it had.
    const kanjiSrs = box.sandbox.loadKanjiSrs(stored(box, keys.KANJI_PRACTICE_KEY));
    assert.deepStrictEqual(kanjiSrs, KanjiSrs.normaliseSrs(before.kanji.srs), "Kanji reads the same srs");
    assert.deepStrictEqual(box.sandbox.savedKanjiSrs(), kanjiSrs, "Today and Profile read the same srs too");

    // Run again (the next start): nothing changes.
    const snapshot = new Map(box.localStorage.values);
    box.writes.length = 0;
    assert.strictEqual(box.sandbox.start(now + HOUR), "nothing to move");
    assert.deepStrictEqual(box.writes, [], "a second start writes nothing");
    assert.deepStrictEqual(new Map(box.localStorage.values), snapshot);

    // Vocab practice saves into the shared record, and the word unknown to
    // Vocab keeps its stats.
    box.vocab().foundation.words["n5-kamera"].correct += 1;
    box.vocab().foundation.words["n5-kamera"].shown += 1;
    box.sandbox.saveVocabData();
    const afterVocab = stored(box, keys.WORD_PROGRESS_KEY);
    assert.strictEqual(afterVocab.words["n5-kamera"].know.correct, 1, "a Vocab answer is saved in the shared record");
    assert.deepStrictEqual(stored(box, keys.VOCAB_PRACTICE_KEY).foundation.words, {}, "and not in Vocab's own record");
    assert.ok(afterVocab.words["n5-not-in-data-yet"], "an id Vocab doesn't hold survives Vocab's save");
    assert.strictEqual(afterVocab.words["n5-hon"].read.stage, 5, "Vocab's save leaves Kanji's part alone");

    // A Kanji review saves into the shared record and leaves Vocab's part.
    const kanjiData = { ...stored(box, keys.KANJI_PRACTICE_KEY), srs: kanjiSrs };
    KanjiSrs.reviewItem(kanjiData.srs, "word:nihon", 0, now);
    box.localStorage.setItem(keys.KANJI_PRACTICE_KEY, JSON.stringify(box.sandbox.kanjiRecordForSave(kanjiData)));
    const afterKanji = stored(box, keys.WORD_PROGRESS_KEY);
    assert.strictEqual(afterKanji.words.nihon.read.stage, 3);
    assert.deepStrictEqual(afterKanji.words["n5-kamera"], afterVocab.words["n5-kamera"]);
    assert.deepStrictEqual(Object.keys(stored(box, keys.KANJI_PRACTICE_KEY).srs.items), ["n5-kanji-65e5"]);
    assert.strictEqual(box.sandbox.loadKanjiSrs(stored(box, keys.KANJI_PRACTICE_KEY)).items["word:nihon"].stage, 3, "Kanji reads its review back");
    assert.strictEqual(box.sandbox.start(now + 2 * HOUR), "nothing to move");
  }

  // A failed step keeps the old data where it was, and nothing is lost or
  // doubled when the next start tries again.
  for (const failing of [keys.WORD_PROGRESS_BACKUP_KEY, keys.WORD_PROGRESS_KEY, keys.VOCAB_PRACTICE_KEY]) {
    const box = wordRecordSandbox();
    box.failKeys.add(failing);
    seed(box);
    box.sandbox.start(now);
    if (failing !== keys.VOCAB_PRACTICE_KEY) {
      assert.deepStrictEqual(stored(box, keys.VOCAB_PRACTICE_KEY), oldVocab(), `${failing} failed: Vocab's record is untouched`);
      assert.deepStrictEqual(stored(box, keys.KANJI_PRACTICE_KEY), oldKanji(), `${failing} failed: Kanji's record is untouched`);
    } else {
      assert.ok(stored(box, keys.VOCAB_PRACTICE_KEY).foundation.words["n5-hon"], "Vocab's old stats stay when they can't be cleared");
    }
    // Loading still shows all of it, from wherever it is.
    box.sandbox.loadVocab();
    assert.deepStrictEqual(vocabFoundations.normaliseWordStats(box.vocab().foundation.words["n5-hon"]), oldVocab().foundation.words["n5-hon"], `${failing} failed: Vocab still has its stats`);
    assert.deepStrictEqual(box.sandbox.loadKanjiSrs(stored(box, keys.KANJI_PRACTICE_KEY)), KanjiSrs.normaliseSrs(oldKanji().srs), `${failing} failed: Kanji still has its srs`);
    // The next start succeeds and nothing is doubled.
    box.failKeys.clear();
    assert.strictEqual(box.sandbox.start(now + HOUR), "moved");
    assert.strictEqual(box.sandbox.start(now + 2 * HOUR), "nothing to move");
    const shared = stored(box, keys.WORD_PROGRESS_KEY);
    assert.deepStrictEqual(shared.words["n5-hon"].know, oldVocab().foundation.words["n5-hon"], `${failing} failed, then retried: stats are not doubled`);
    assert.deepStrictEqual(shared.words.nihon.read, KanjiSrs.normaliseSrs(oldKanji().srs).items["word:nihon"]);
  }

  // If the shared record can't be saved, Vocab and Kanji keep their word
  // progress in their own records, for the next start to move.
  {
    const box = wordRecordSandbox();
    seed(box);
    box.sandbox.start(now);
    box.sandbox.loadVocab();
    box.failKeys.add(keys.WORD_PROGRESS_KEY);
    box.vocab().foundation.words["n5-hon"].correct += 1;
    box.sandbox.saveVocabData();
    assert.strictEqual(stored(box, keys.VOCAB_PRACTICE_KEY).foundation.words["n5-hon"].correct, 6, "Vocab's stats stay in its own record");
    const kanjiData = { ...stored(box, keys.KANJI_PRACTICE_KEY), srs: box.sandbox.loadKanjiSrs(stored(box, keys.KANJI_PRACTICE_KEY)) };
    KanjiSrs.reviewItem(kanjiData.srs, "word:nihon", 0, now);
    box.localStorage.setItem(keys.KANJI_PRACTICE_KEY, JSON.stringify(box.sandbox.kanjiRecordForSave(kanjiData)));
    assert.strictEqual(stored(box, keys.KANJI_PRACTICE_KEY).srs.items["word:nihon"].stage, 3, "Kanji's word items stay in its own record");
    box.failKeys.clear();
    assert.strictEqual(box.sandbox.start(now + HOUR), "moved");
    const shared = stored(box, keys.WORD_PROGRESS_KEY);
    assert.strictEqual(shared.words["n5-hon"].know.correct, 6);
    assert.strictEqual(shared.words.nihon.read.stage, 3);
  }

  // Restoring a backup made before the shared record: restore clears every
  // backup key, the shared record among them, so the old progress moves in.
  {
    const box = wordRecordSandbox();
    seed(box);
    box.sandbox.start(now);
    keys.BACKUP_KEYS.forEach((key) => box.localStorage.removeItem(key));
    const restoredVocab = oldVocab();
    restoredVocab.foundation.words["n5-hon"].correct = 2;
    box.localStorage.setItem(keys.VOCAB_PRACTICE_KEY, JSON.stringify(restoredVocab));
    box.localStorage.setItem(keys.KANJI_PRACTICE_KEY, JSON.stringify(oldKanji()));
    assert.strictEqual(box.sandbox.start(now + HOUR), "moved");
    assert.strictEqual(stored(box, keys.WORD_PROGRESS_KEY).words["n5-hon"].know.correct, 2, "the backup's progress is what you get");
  }

  // A new learner: nothing to move, nothing written.
  {
    const box = wordRecordSandbox();
    assert.strictEqual(box.sandbox.start(now), "nothing to move");
    assert.deepStrictEqual(box.writes, []);
    box.sandbox.loadVocab();
    assert.deepStrictEqual(box.vocab().foundation.words, {});
    assert.deepStrictEqual(box.sandbox.savedKanjiSrs(), KanjiSrs.emptySrs());
  }
}

durableSaveTests().then(() => {
  process.stdout.write("Renderer-logic tests passed\n");
}).catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});
