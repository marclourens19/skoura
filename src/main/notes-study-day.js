"use strict";

// A journal page's "Studied" line: what the learner did on one day, read
// from Skoura's own records and never changed here.
//
//   The answer log (study-log.js): each answer's time, section and item. The
//   day's sections, how many different items each one met, and the time
//   spent: answers less than SITTING_GAP_MS apart belong to one sitting, and
//   a sitting lasts from its first answer (plus that answer's own response
//   time) to its last.
//   The daily snapshot (skoura-daily-snapshot-v1, in the data file): the
//   Today tasks done that day and the minutes their timers measured.
//
// Minutes are the larger of the two measures, never their sum: a timed
// Today task and the answers given during it are the same minutes. A day
// with nothing recorded says so; nothing is estimated.
//
// The day is the learner's local day: from local midnight to the next one,
// so a day is 23 or 25 hours long when the clocks change.

const SNAPSHOT_KEY = "skoura-daily-snapshot-v1";
const SECTIONS = Object.freeze(["kana", "vocab", "kanji", "grammar"]);
const SITTING_GAP_MS = 5 * 60 * 1000;
const MAX_ANSWER_MS = 10 * 60 * 1000;
const MAX_DAY_MINUTES = 24 * 60;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

// "yyyy-mm-dd" for a real day, or null.
function cleanDate(value) {
  const match = DATE.exec(String(value == null ? "" : value));
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  if (year < 2000 || year > 2200) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

// The day's first and last moment, in local time.
function dayBounds(date) {
  const [year, month, day] = date.split("-").map(Number);
  return { from: new Date(year, month - 1, day).getTime(), to: new Date(year, month - 1, day + 1).getTime() };
}

const whole = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : 0;
};

// The Today figures saved for that day, or zeros.
function todayFigures(data, date) {
  try {
    const raw = data && typeof data === "object" ? data[SNAPSHOT_KEY] : null;
    const saved = typeof raw === "string" ? JSON.parse(raw) : raw;
    const today = saved?.days?.[date]?.account?.today;
    return { tasks: whole(today?.done), minutes: Math.min(MAX_DAY_MINUTES, whole(today?.minutes)) };
  } catch {
    return { tasks: 0, minutes: 0 };
  }
}

// The minutes the answers span, sitting by sitting.
function answerMinutes(answers) {
  const times = answers.map((answer) => ({ at: whole(answer.at), ms: Math.min(MAX_ANSWER_MS, whole(answer.ms)) }))
    .filter((answer) => answer.at > 0)
    .sort((a, b) => a.at - b.at);
  let total = 0;
  let start = null;
  let last = null;
  for (const answer of times) {
    if (start && answer.at - last <= SITTING_GAP_MS) {
      last = answer.at;
      continue;
    }
    if (start) total += last - start.at + start.ms;
    start = answer;
    last = answer.at;
  }
  if (start) total += last - start.at + start.ms;
  return Math.min(MAX_DAY_MINUTES, Math.round(total / 60000));
}

// { ok, date, minutes, sections: [{ section, items, answers }], tasks }.
// `answersBetween(from, to)` is the answer log's own call; `data` is the
// data file's saved keys.
function studyDay({ date, data = null, answersBetween = null } = {}) {
  const day = cleanDate(date);
  if (!day) return { ok: false, error: "A journal day must be a real date." };
  let answers = [];
  if (typeof answersBetween === "function") {
    const { from, to } = dayBounds(day);
    try {
      const found = answersBetween(from, to);
      answers = Array.isArray(found) ? found.filter((answer) => whole(answer?.at) >= from && whole(answer?.at) < to) : [];
    } catch {
      answers = [];
    }
  }
  const sections = [];
  for (const section of SECTIONS) {
    const own = answers.filter((answer) => answer?.section === section);
    if (!own.length) continue;
    sections.push({ section, items: new Set(own.map((answer) => String(answer.item))).size, answers: own.length });
  }
  const today = todayFigures(data, day);
  const minutes = Math.max(answerMinutes(answers.filter((answer) => SECTIONS.includes(answer?.section))), today.minutes);
  return { ok: true, date: day, minutes, sections, tasks: today.tasks };
}

module.exports = { SNAPSHOT_KEY, SITTING_GAP_MS, cleanDate, dayBounds, answerMinutes, studyDay };
