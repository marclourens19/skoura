"use strict";

// Profile's study calendar (src/shared/profile-calendar.js): each day's
// minutes, answers and accuracy for every section or one, at every level or
// one; a week strip; and a month against the month before.
const assert = require("assert");
const calendarApi = require("../src/shared/profile-calendar");

const at = (month, day, hour = 12) => new Date(2026, month - 1, day, hour).getTime();
const todayKey = "2026-11-18";

const practices = [
  { section: "kana", sessions: [
    { at: at(11, 16), answers: 40, correct: 36, elapsedSeconds: 600, level: "N5" },
    { at: at(11, 9), answers: 20, correct: 10, elapsedSeconds: 300 },
    // A timer left running counts as three hours at most.
    { at: at(10, 20), answers: 10, correct: 10, elapsedSeconds: 50000 }
  ] },
  { section: "vocab", sessions: [{ dateKey: "2026-11-16", startedAt: at(11, 16), answers: 60, correct: 45, elapsedSeconds: 900, level: "N5" }] },
  { section: "grammar", sessions: [{ startedAt: at(11, 17), correct: 8, incorrect: 2, stopwatchMs: 240000, level: "N4" }] },
  { section: "anki", sessions: [{ startedAt: at(11, 17), attempts: 0, durationSeconds: 1200 }] },
  { section: "reading", sessions: [{ at: at(11, 16), answers: 999, correct: 999 }] }
];
const tasks = [{ dateKey: "2026-11-18", minutes: 20 }, { dateKey: "2026-11-17", minutes: 0 }, { dateKey: "bad" }];

// ---- Day totals --------------------------------------------------------------

{
  const all = calendarApi.dayTotals({ practices, tasks });
  const monday = all.get("2026-11-16");
  assert.deepEqual([monday.minutes, monday.answers, monday.correct, monday.records], [25, 100, 81, 2]);
  assert.deepEqual(monday.sections, ["kana", "vocab"], "an unknown section is left out");
  const tuesday = all.get("2026-11-17");
  assert.deepEqual([tuesday.minutes, tuesday.answers, tuesday.records], [24, 10, 3], "Grammar's stopwatch, Anki's time and a ticked task");
  assert.equal(all.get("2026-11-18").minutes, 20, "a task's measured minutes count");
  assert.equal(all.get("2026-10-20").minutes, calendarApi.dayTotals({ practices: [practices[0]] }).get("2026-10-20").minutes);
  assert.equal(all.get("2026-10-20").minutes, 180, "a session counts three hours at most");

  const kana = calendarApi.dayTotals({ practices, tasks, section: "kana" });
  assert.equal(kana.get("2026-11-16").answers, 40);
  assert.equal(kana.has("2026-11-18"), false, "Today's tasks belong to Today");

  const n5 = calendarApi.dayTotals({ practices, tasks, level: "N5" });
  assert.equal(n5.has("2026-11-17"), false, "at N5 the N4 grammar session, Anki and Today are left out");
  assert.equal(n5.get("2026-11-09").answers, 20, "a session saved before levels counts as N5");
  const n4 = calendarApi.dayTotals({ practices, tasks, level: "N4" });
  assert.deepEqual([...n4.keys()], ["2026-11-17"]);
  assert.equal(calendarApi.dayTotals({ practices, tasks, section: "today", level: "N5" }).size, 0, "Today has no level");
}

// ---- Values and colour steps --------------------------------------------------------

{
  const day = { minutes: 25, answers: 100, correct: 81, records: 2 };
  assert.equal(calendarApi.valueOf(day, "minutes"), 25);
  assert.equal(calendarApi.valueOf(day, "answers"), 100);
  assert.equal(calendarApi.valueOf(day, "accuracy"), 0.81);
  assert.equal(calendarApi.valueOf(null, "accuracy"), null);
  assert.equal(calendarApi.stepOf(day, "minutes"), 2);
  assert.equal(calendarApi.stepOf(day, "answers"), 3);
  assert.equal(calendarApi.stepOf(day, "accuracy"), 3);
  assert.equal(calendarApi.stepOf({ minutes: 0, answers: 0, correct: 0, records: 1 }, "minutes"), 1, "a study day with no time is still a study day");
  assert.equal(calendarApi.stepOf({ minutes: 5, answers: 0, correct: 0, records: 1 }, "accuracy"), 0, "no answers, no accuracy colour");
  assert.equal(calendarApi.stepOf(null, "answers"), 0);
  assert.equal(calendarApi.stepOf({ minutes: 90, answers: 0, correct: 0, records: 1 }, "minutes"), 4);
}

// ---- The year grid --------------------------------------------------------------

{
  const days = calendarApi.dayTotals({ practices, tasks });
  const grid = calendarApi.calendar(days, todayKey, { weeks: 52, metric: "answers" });
  assert.equal(grid.columns.length, 52);
  const cells = grid.columns.flat();
  const monday = cells.find((cell) => cell.dateKey === "2026-11-16");
  assert.deepEqual([monday.value, monday.level, monday.count], [100, 3, 2]);
  const thursday = cells.find((cell) => cell.dateKey === "2026-11-19");
  assert.ok(thursday.future && thursday.level === 0, "days after today are empty");
  assert.equal(grid.activeDays, 5, "9, 16, 17 and 18 November and 20 October");
  assert.equal(grid.metric, "answers");
  const accuracy = calendarApi.calendar(days, todayKey, { weeks: 4, metric: "accuracy" });
  assert.equal(accuracy.columns.flat().find((cell) => cell.dateKey === "2026-11-18").value, null, "a day of tasks only has no accuracy");
}

// ---- Week strip and month summary ------------------------------------------------------

{
  const days = calendarApi.dayTotals({ practices, tasks });
  const week = calendarApi.weekStrip(days, "2026-11-17", todayKey);
  assert.equal(week.start, "2026-11-16");
  assert.equal(week.days.length, 7);
  assert.deepEqual(week.days.map((day) => day.future), [false, false, false, true, true, true, true]);
  assert.equal(week.total.minutes, 69);
  assert.equal(week.total.studyDays, 3);
  assert.equal(week.previous.answers, 20, "the week before");
  assert.equal(week.previous.accuracy, 0.5);

  const month = calendarApi.monthSummary(days, "2026-11-10", todayKey);
  assert.equal(month.month, "2026-11");
  assert.equal(month.previousMonth, "2026-10");
  assert.ok(month.partial, "this month counts up to today");
  assert.equal(month.daysCounted, 18);
  assert.equal(month.total.answers, 130);
  assert.equal(month.previous.answers, 0, "1 to 18 October has no answers; 20 October is after that span");
  const october = calendarApi.monthSummary(days, "2026-10-05", todayKey);
  assert.ok(!october.partial);
  assert.equal(october.daysCounted, 31);
  assert.equal(october.total.answers, 10);
  assert.equal(calendarApi.monthSummary(days, "2026-01-05", todayKey).previousMonth, "2025-12");
  assert.equal(calendarApi.monthSummary(new Map(), "2026-03-31", "2026-03-31").previous.studyDays, 0, "a short month before never runs past its end");
}

assert.equal(calendarApi.dayTotals({ practices: "junk", tasks: null }).size, 0, "nothing saved, nothing shown");

console.log("Profile calendar tests passed.");
