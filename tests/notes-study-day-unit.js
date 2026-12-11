"use strict";

// A journal day's study, read in the main process: the local day's answers
// from the answer log and the day's Today figures from the data file. Run
// once in each of several time zones (the test starts itself again with TZ
// set), so midnight, clock changes and far-off zones are all covered.

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const studyDay = require("../src/main/notes-study-day.js");

const ZONES = ["UTC", "Europe/London", "America/New_York", "Asia/Tokyo", "Australia/Lord_Howe", "Pacific/Kiritimati", "America/St_Johns"];

if (!process.env.NOTES_STUDY_DAY_ZONE) {
  for (const zone of ZONES) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, TZ: zone, NOTES_STUDY_DAY_ZONE: zone }, encoding: "utf8" });
    if (run.status !== 0) {
      process.stdout.write(run.stdout || "");
      process.stderr.write(run.stderr || "");
      throw new Error(`Journal study-day tests failed in ${zone}.`);
    }
  }
  console.log(`Journal study-day tests passed (${ZONES.length} time zones).`);
  return;
}

const zone = process.env.NOTES_STUDY_DAY_ZONE;
// The zone really is in force (minutes behind UTC on 8 December).
const OFFSETS = { "UTC": 0, "Europe/London": 0, "America/New_York": 300, "Asia/Tokyo": -540, "Australia/Lord_Howe": -660, "Pacific/Kiritimati": -840, "America/St_Johns": 210 };
assert.equal(new Date(2026, 11, 8, 12).getTimezoneOffset(), OFFSETS[zone], `the clock runs in ${zone}`);
const local = (date, hours = 0, minutes = 0, seconds = 0) => {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day, hours, minutes, seconds).getTime();
};
// A fake answer log: answersBetween as study-log.js answers it.
const logOf = (answers) => (from, to) => answers.filter((answer) => answer.at >= from && answer.at < to);
const answer = (at, section, item, ms = 2000) => ({ at, section, item, ms, ok: 1, level: "N5", mode: "answer" });
const snapshot = (days) => ({ "skoura-daily-snapshot-v1": JSON.stringify({ version: 1, days }) });

// ---- Dates ----------------------------------------------------------------------
assert.equal(studyDay.cleanDate("2026-12-08"), "2026-12-08");
for (const bad of ["2026-02-30", "2026-13-01", "26-12-08", "2026-12-8", "", null, "1999-12-31", "2026-12-08T00:00"]) {
  assert.equal(studyDay.cleanDate(bad), null, `${bad} is not a journal day`);
}
assert.equal(studyDay.studyDay({ date: "2026-02-30" }).ok, false);

// ---- A local day is local midnight to local midnight ------------------------------
for (const date of ["2026-03-08", "2026-03-29", "2026-04-05", "2026-10-04", "2026-10-25", "2026-11-01", "2026-12-08"]) {
  const { from, to } = studyDay.dayBounds(date);
  const start = new Date(from);
  const end = new Date(to);
  assert.equal(start.getHours() + start.getMinutes(), 0, `${zone}: ${date} starts at local midnight`);
  assert.equal(end.getHours() + end.getMinutes(), 0, `${zone}: ${date} ends at the next local midnight`);
  const hours = (to - from) / 3600000;
  assert.ok(hours >= 23 && hours <= 25, `${zone}: ${date} lasts ${hours} hours`);
}

// The last answer before midnight is that day's; the first after it is the next's.
const late = [answer(local("2026-12-08", 23, 59, 30), "kana", "hiragana:あ"), answer(local("2026-12-09", 0, 0, 10), "kana", "hiragana:い")];
const eighth = studyDay.studyDay({ date: "2026-12-08", answersBetween: logOf(late) });
const ninth = studyDay.studyDay({ date: "2026-12-09", answersBetween: logOf(late) });
assert.deepEqual(eighth.sections, [{ section: "kana", items: 1, answers: 1 }], `${zone}: 23:59 belongs to the day before midnight`);
assert.deepEqual(ninth.sections, [{ section: "kana", items: 1, answers: 1 }], `${zone}: 00:00 belongs to the new day`);
// A sitting across midnight is split at midnight: each day counts its own minutes.
assert.ok(eighth.minutes <= 1 && ninth.minutes <= 1);

// ---- Sections and minutes ----------------------------------------------------------
const day = "2026-12-07";
const answers = [
  // A Grammar sitting, 9:00 to 9:20, answer every 2 minutes.
  ...Array.from({ length: 11 }, (_, index) => answer(local(day, 9, index * 2), "grammar", `pattern-${index % 4}`, 60000)),
  // A Vocab sitting at 18:00: 20 cards, 15 seconds apart, two cards twice.
  ...Array.from({ length: 22 }, (_, index) => answer(local(day, 18, 0, index * 15), "vocab", `word-${index % 20}`, 4000)),
  // An answer the log knows nothing about is left out.
  answer(local(day, 20), "reading", "book-1")
];
const read = studyDay.studyDay({ date: day, answersBetween: logOf(answers) });
assert.equal(read.ok, true);
assert.deepEqual(read.sections, [
  { section: "vocab", items: 20, answers: 22 },
  { section: "grammar", items: 4, answers: 11 }
], "sections in Skoura's order, each with how many different items it met");
// Grammar: 20 minutes + the first answer's 1 minute; Vocab: 5 min 15 s + 4 s.
assert.equal(read.minutes, 26, `${zone}: the minutes are the sittings' length (${read.minutes})`);
assert.equal(read.tasks, 0);

// A gap of more than five minutes starts a new sitting: the gap isn't study.
const apart = [answer(local(day, 10), "kanji", "n5-kanji-1", 0), answer(local(day, 10, 30), "kanji", "n5-kanji-2", 0)];
assert.equal(studyDay.studyDay({ date: day, answersBetween: logOf(apart) }).minutes, 0);
const near = [answer(local(day, 10), "kanji", "n5-kanji-1", 0), answer(local(day, 10, 5), "kanji", "n5-kanji-2", 0)];
assert.equal(studyDay.studyDay({ date: day, answersBetween: logOf(near) }).minutes, 5);

// ---- Today's figures from the daily snapshot ------------------------------------------
const data = snapshot({ [day]: { levels: {}, account: { today: { planned: 4, done: 3, plannedMinutes: 40, minutes: 42 } } } });
const withToday = studyDay.studyDay({ date: day, data, answersBetween: logOf(answers) });
assert.equal(withToday.tasks, 3, "Today tasks done that day");
assert.equal(withToday.minutes, 42, "the larger measure, never the two added up");
const fewer = snapshot({ [day]: { account: { today: { done: 1, minutes: 5 } } } });
assert.equal(studyDay.studyDay({ date: day, data: fewer, answersBetween: logOf(answers) }).minutes, 26);
assert.equal(studyDay.studyDay({ date: "2026-12-06", data }).tasks, 0, "another day's figures are not this day's");

// ---- Nothing recorded, and records that can't be read ------------------------------------
assert.deepEqual(studyDay.studyDay({ date: day }), { ok: true, date: day, minutes: 0, sections: [], tasks: 0 });
assert.deepEqual(studyDay.studyDay({ date: day, data: { "skoura-daily-snapshot-v1": "{not json" } }).tasks, 0);
assert.deepEqual(studyDay.studyDay({ date: day, data: { "skoura-daily-snapshot-v1": JSON.stringify({ days: { [day]: { account: { today: { done: -4, minutes: "lots" } } } } }) } }),
  { ok: true, date: day, minutes: 0, sections: [], tasks: 0 });
const broken = studyDay.studyDay({ date: day, answersBetween: () => { throw new Error("locked"); } });
assert.deepEqual(broken.sections, [], "a log that can't be read gives no sections, not an error");
assert.deepEqual(studyDay.studyDay({ date: day, answersBetween: () => "rows" }).sections, []);
// Rows outside the day (a log that answers too much) are left out.
assert.deepEqual(studyDay.studyDay({ date: day, answersBetween: () => [answer(local("2026-12-01", 9), "kana", "x")] }).sections, []);
// A day is never more than 24 hours, even with a broken Today timer.
assert.equal(studyDay.studyDay({ date: day, data: snapshot({ [day]: { account: { today: { minutes: 99999 } } } }) }).minutes, 24 * 60);
