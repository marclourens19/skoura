"use strict";

// The answer log (src/main/study-log.js): every answer in Kana, Vocab, Kanji
// and Grammar, in a SQLite file. Runs on a temporary folder, never the
// learner's own data.
const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { StudyLog, cleanAnswer, RAW_DAYS, MAX_BATCH } = require("../src/main/study-log");
const evidence = require("../src/shared/milestone-evidence");

const DAY = 86400000;
const root = fs.mkdtempSync(path.join(os.tmpdir(), "skoura-study-log-"));
const file = path.join(root, "study-history.sqlite3");
let clock = new Date(2026, 10, 18, 12).getTime();
const answer = (overrides = {}) => ({
  at: clock, section: "kana", level: "N5", item: "hiragana:あ", ok: true, ms: 900, mode: "kana-romaji", ...overrides
});

try {
  // ---- Checking answers ---------------------------------------------------------
  assert.equal(cleanAnswer(answer(), clock).item, "hiragana:あ");
  assert.equal(cleanAnswer(answer({ section: "reading" }), clock), null, "unknown sections are refused");
  assert.equal(cleanAnswer(answer({ level: "N4" }), clock), null, "Kana is N5 only");
  assert.equal(cleanAnswer(answer({ section: "grammar", level: "N4", item: "te-form" }), clock).level, "N4");
  assert.equal(cleanAnswer(answer({ level: undefined }), clock), null, "an answer must say its level");
  assert.equal(cleanAnswer(answer({ item: "" }), clock), null);
  assert.equal(cleanAnswer(answer({ item: "bad\nid" }), clock), null, "control characters are refused");
  assert.equal(cleanAnswer(answer({ at: clock + 2 * DAY }), clock), null, "a time far in the future is refused");
  assert.equal(cleanAnswer(answer({ mode: "Not A Mode!" }), clock).mode, "answer");
  assert.equal(cleanAnswer(answer({ ms: -5 }), clock).ms, 0);
  assert.equal(cleanAnswer(answer({ ms: 99999999 }), clock).ms, 0, "an impossible time is dropped");
  assert.equal(cleanAnswer(answer({ ok: true, given: "ka" }), clock).given, null, "what was typed is kept only for a wrong answer");
  assert.equal(cleanAnswer(answer({ ok: false, given: "  ka  " }), clock).given, "ka");
  assert.equal(cleanAnswer(answer({ ok: "yes" }), clock).ok, 0, "only true counts as right");
  assert.equal(cleanAnswer(answer({ section: "kanji", item: "n5-kanji-65e5", stageFrom: 3, stageTo: 12 }), clock).stageTo, null);

  // ---- Storing and the gap since last seen ----------------------------------------
  const log = new StudyLog(file, { now: () => clock });
  assert.deepEqual(log.counts(), { answers: 0, items: 0, itemWeeks: 0 });
  const first = log.addAnswers([
    answer({ at: clock - 2 * DAY, ok: false, given: "o" }),
    answer({ at: clock }),
    answer({ section: "kanji", item: "n5-kanji-65e5", mode: "review", stageFrom: 3, stageTo: 4, ms: 0 }),
    { nonsense: true }
  ]);
  assert.deepEqual(first, { ok: true, added: 3, skipped: 1 });
  const rows = log.answersBetween(0, clock + 1);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].gapDays, null, "an item's first answer has no gap");
  assert.equal(rows[1].gapDays, 2, "later answers know the days since the last one");
  assert.equal(rows[0].given, "o");
  const kanji = rows.find((row) => row.section === "kanji");
  assert.deepEqual([kanji.stageFrom, kanji.stageTo], [3, 4]);
  assert.deepEqual(log.counts(), { answers: 3, items: 2, itemWeeks: 0 });
  const times = log.answerTimesBetween(0, clock + 1);
  assert.equal(times.length, 2, "answer times leave out answers with no time");
  assert.deepEqual(Object.keys(times[0]).sort(), ["at", "level", "ms", "section"], "and carry nothing but what speed needs");
  assert.equal(log.addAnswers(Array.from({ length: MAX_BATCH + 20 }, () => answer())).added, MAX_BATCH, "a batch is capped");
  log.close();

  // The file reopens with everything in it.
  const reopened = new StudyLog(file, { now: () => clock });
  assert.equal(reopened.counts().answers, 3 + MAX_BATCH);

  // ---- Rolling old rows into weeks --------------------------------------------------
  reopened.clear();
  assert.deepEqual(reopened.counts(), { answers: 0, items: 0, itemWeeks: 0 }, "clearing removes every row");
  const old = clock - (RAW_DAYS + 10) * DAY;
  const recovery = evidence.normalise(null);
  evidence.observeRecovery(recovery, "kana", "hiragana:い", { flagged: true, at: old });
  reopened.addAnswers([
    answer({ at: old, item: "hiragana:い", ok: true, ms: 1000 }),
    answer({ at: old + 60000, item: "hiragana:い", ok: false, ms: 3000 }),
    answer({ at: clock, item: "hiragana:い" })
  ]);
  // Clearing forgot today's roll-up, so storing these ran it straight away.
  assert.equal(reopened.rollUpOldAnswers(clock, { force: true }), 0, "nothing old is left once the day's roll-up has run");
  const counts = reopened.counts();
  assert.equal(counts.answers, 1, "rows older than the raw window are rolled up and removed");
  assert.equal(counts.itemWeeks, 1);
  const week = reopened.db.prepare("SELECT * FROM item_weeks").get();
  assert.deepEqual([week.answers, week.correct, week.ms_sum, week.item], [2, 1, 4000, "hiragana:い"]);
  const kept = reopened.answersBetween(0, clock + 1)[0];
  assert.ok(kept.gapDays > RAW_DAYS, "the gap still counts from the rolled-up answer");
  assert.equal(reopened.rollUpOldAnswers(clock), 0, "the roll-up runs once a day");

  // Per-item counts for a report: raw rows in the range plus the named
  // rolled-up weeks, each counted once.
  const both = reopened.itemCounts({ from: 0, to: clock + 1, weeks: [week.week, "not a week"] });
  assert.deepEqual(both, { kana: { "hiragana:い": { answers: 3, correct: 2 } } });
  assert.deepEqual(reopened.itemCounts({ from: clock - DAY, to: clock + 1 }), { kana: { "hiragana:い": { answers: 1, correct: 1 } } },
    "without weeks, only raw rows in the range count");
  assert.deepEqual(reopened.itemCounts({ from: 0, to: 1 }), {});
  const restored = evidence.normalise(JSON.parse(JSON.stringify(recovery)));
  assert.ok(evidence.observeRecovery(restored, "kana", "hiragana:い", { recovered: true, at: clock }));
  assert.deepEqual(evidence.measure(restored).kana.recovered, [{ at: clock, estimated: false }],
    "recovery still verifies after the answer establishing the baseline has rolled up");
  reopened.close();
} finally {
  // An open database keeps its files locked on Windows; a failed check above
  // must still be the error that is reported.
  try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* the temp folder is cleared later */ }
}

// ---- The preload bridge: fixed channels, batches capped -----------------------
{
  const preload = fs.readFileSync(path.resolve(__dirname, "../src/main/preload.js"), "utf8");
  const exposed = {};
  const invoked = [];
  const sent = [];
  vm.runInNewContext(preload, {
    require: () => ({
      contextBridge: { exposeInMainWorld: (key, api) => { exposed[key] = api; } },
      ipcRenderer: {
        sendSync: () => null,
        invoke: (channel, payload) => { invoked.push([channel, payload]); return Promise.resolve(null); },
        on() {},
        send: (channel, payload) => { sent.push([channel, payload]); }
      }
    }),
    window: { localStorage: { getItem: () => null, setItem() {} } },
    process: { platform: "win32" }
  });
  exposed.desktop.logAnswers([{ item: "a" }]);
  exposed.desktop.logAnswers("not a list");
  exposed.desktop.logAnswers(Array.from({ length: 600 }, () => ({})));
  exposed.desktop.logAnswersOnClose([{ item: "b" }]);
  exposed.desktop.answerLogCounts();
  exposed.desktop.answerLogTimes("5", undefined);
  exposed.desktop.answerLogItemCounts(1, 2, ["2026-W47", 5, "a", "b", "c", "d", "e"]);
  assert.deepEqual(invoked[0], ["study-log-add", { answers: [{ item: "a" }] }]);
  assert.deepEqual(invoked[1], ["study-log-add", { answers: [] }]);
  assert.equal(invoked[2][1].answers.length, 500, "the bridge caps a batch");
  assert.deepEqual(invoked[3], ["study-log-counts", undefined]);
  assert.deepEqual(invoked[4], ["study-log-answer-times", { from: 5, to: 0 }]);
  assert.deepEqual(invoked[5], ["study-log-item-counts", { from: 1, to: 2, weeks: ["2026-W47", "5", "a", "b", "c", "d"] }],
    "at most six weeks are asked for");
  assert.deepEqual(sent, [["study-log-add-now", { answers: [{ item: "b" }] }]], "the closing batch uses the one-way channel");
}

// ---- The main process opens the log, takes answers and clears it ---------------
{
  const main = fs.readFileSync(path.resolve(__dirname, "../src/main/main.js"), "utf8");
  assert.ok(main.includes('handleTrusted("study-log-add"'), "answers arrive on a sender-checked channel");
  assert.ok(main.includes('onTrusted("study-log-add-now"'), "the closing batch is sender-checked too");
  assert.ok(/clearAllLocalData[\s\S]*studyLog\.clear\(\)/.test(main), "deleting local data clears the answer log");
  assert.ok(/closeResources[\s\S]*log\?\.close\(\)/.test(main), "quitting closes the answer log");
}

console.log("Answer log tests passed (checks, gaps, batches, reopening, weekly roll-up, clearing)");
