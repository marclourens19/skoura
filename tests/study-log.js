"use strict";

// The answer log (src/main/study-log.js): every answer in Kana, Vocab, Kanji
// and Grammar, in a SQLite file. Runs on a temporary folder, never the
// learner's own data.
const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { StudyLog, cleanAnswer, RAW_DAYS, MAX_BATCH, ROLL_UP_STEP } = require("../src/main/study-log");
const rollup = require("../src/shared/study-rollup");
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
  exposed.desktop.answerLogTimes("5", undefined);
  assert.deepEqual(invoked[0], ["study-log-add", { answers: [{ item: "a" }] }]);
  assert.deepEqual(invoked[1], ["study-log-add", { answers: [] }]);
  assert.equal(invoked[2][1].answers.length, 500, "the bridge caps a batch");
  assert.deepEqual(invoked[3], ["study-log-answer-times", { from: 5, to: 0 }]);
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

// ---- Ten years of answers roll up a step at a time -----------------------------
// The first roll-up of a long history: every step is short (the main process
// is never held up for long), the app keeps answering in between, and the
// weeks come out exactly as rolling every row at once would make them.
async function longHistory() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "skoura-study-log-long-"));
  const log = new StudyLog(path.join(folder, "study-history.sqlite3"), { now: () => clock });
  try {
    const sections = ["kana", "vocab", "kanji", "grammar"];
    const ROWS = 200000;
    const start = clock - 10 * 365 * DAY;
    const span = (10 * 365 - RAW_DAYS - 1) * DAY;
    const insert = log.db.prepare("INSERT INTO answers (at, section, level, item, ok, ms, mode) VALUES (?, ?, 'N5', ?, ?, ?, 'answer')");
    const expected = new Map();
    log.db.exec("BEGIN");
    for (let index = 0; index < ROWS; index += 1) {
      const at = start + Math.floor(index / ROWS * span);
      const section = sections[index % 4];
      const item = `item-${index % 700}`;
      const ok = index % 3 ? 1 : 0;
      const ms = 500 + (index % 2000);
      insert.run(at, section, item, ok, ms);
      const key = [rollup.isoWeek(new Date(at).toLocaleDateString("sv-SE")), section, item].join("|");
      const week = expected.get(key) || { answers: 0, correct: 0, ms: 0 };
      week.answers += 1;
      week.correct += ok;
      week.ms += ms;
      expected.set(key, week);
    }
    log.db.exec("COMMIT");

    const steps = [];
    const stepOf = log.rollUpStep.bind(log);
    log.rollUpStep = (...args) => {
      const began = process.hrtime.bigint();
      const rolled = stepOf(...args);
      steps.push({ rolled, ms: Number(process.hrtime.bigint() - began) / 1e6 });
      return rolled;
    };
    // An answer arrives (the roll-up starts with it), and more while it runs.
    assert.equal(log.addAnswers([answer({ item: "hiragana:か" })]).added, 1);
    assert.equal(steps.length, 1, "one step runs with the answers that started it");
    assert.equal(steps[0].rolled, ROLL_UP_STEP);
    assert.equal(log.meta("rolledOn"), null, "the day isn't rolled until every step has run");
    assert.equal(log.rollUpOldAnswers(clock, { force: true }), 0, "a second roll-up doesn't start while one is going");
    await new Promise((done) => setImmediate(done));
    assert.equal(log.addAnswers([answer({ item: "hiragana:き" })]).added, 1, "answers are stored between steps");
    while (log.nextRollUpStep) await new Promise((done) => setImmediate(done));

    assert.equal(steps.reduce((sum, step) => sum + step.rolled, 0), ROWS, "every old row was rolled up");
    assert.equal(steps.length, Math.ceil(ROWS / ROLL_UP_STEP) + (ROWS % ROLL_UP_STEP ? 0 : 1));
    // Rolling all 200,000 at once held the main process for over 8 s. A step
    // takes a few ms; every few steps SQLite also copies its journal into the
    // file (as after any writes), which takes longer.
    const times = steps.map((step) => step.ms).sort((a, b) => a - b);
    const median = times[Math.floor(times.length / 2)];
    const nearlyAll = times[Math.floor(times.length * 0.99)];
    const slowest = times[times.length - 1];
    // The steps that copy the journal wait on the disk, so how long they take
    // depends on the computer (and on files being scanned): they're shown,
    // not tested.
    assert.ok(median < 25, `a step takes a few ms (median ${median.toFixed(1)} ms)`);
    assert.ok(steps.every((step) => step.rolled <= ROLL_UP_STEP), "no step takes more than its share of rows");
    assert.equal(log.meta("rolledOn"), new Date(clock).toLocaleDateString("sv-SE"), "the day counts as rolled once done");
    assert.deepEqual(log.counts().answers, 2, "only the new answers are left raw");
    const weeks = new Map(log.db.prepare("SELECT week, section, item, answers, correct, ms_sum FROM item_weeks").all()
      .map((row) => [[row.week, row.section, row.item].join("|"), { answers: row.answers, correct: row.correct, ms: row.ms_sum }]));
    assert.deepEqual(weeks, expected, "the weeks are what rolling every row at once makes");
    console.log(`  ${ROWS.toLocaleString("en-GB")} old answers rolled up in ${steps.length} steps: median ${median.toFixed(1)} ms, 99% under ${nearlyAll.toFixed(1)} ms, slowest ${slowest.toFixed(1)} ms`);
  } finally {
    log.close();
    try { fs.rmSync(folder, { recursive: true, force: true }); } catch { /* the temp folder is cleared later */ }
  }
}

longHistory().then(() => {
  console.log("Answer log tests passed (checks, gaps, batches, reopening, weekly roll-up in steps, clearing)");
}, (error) => {
  console.error(error);
  process.exitCode = 1;
});
