"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const taskEngine = require("../src/shared/task-engine");
const kanaData = require("../src/shared/kana-data");
const studyTimer = require("../src/shared/study-timer");
const accountabilityStore = require("../src/shared/accountability-store");
const activeSessionStore = require("../src/shared/active-session-store");
const ankiStatsStore = require("../src/shared/anki-stats-store");
const vocabDataStore = require("../src/shared/vocab-data-store");
const vocabPresentation = require("../src/shared/vocab-presentation");
const vocabFoundations = require("../src/shared/vocab-foundations");
const vocabEngine = require("../src/shared/vocab-engine");
const startupSettings = require("../src/main/startup-settings");
const ankiRegistry = require("../src/main/anki/registry");
const ankiReviewCount = require("../src/main/anki/review-count");
const routinePresets = require("../src/shared/routine-presets");
const logbook = require("../src/shared/logbook");
const sessionHistory = require("../src/shared/session-history");
const achievements = require("../src/shared/achievements");
const grammarLog = require("../src/shared/grammar-log");
const n5Grammar = require("../src/shared/n5-grammar-data");
const grammarPractice = require("../src/shared/grammar-practice-engine");
const kanaMastery = require("../src/shared/kana-mastery");
const vocabLearning = require("../src/shared/vocab-learning");
const ankiTimeline = require("../src/shared/anki-timeline");
const notificationHealth = require("../src/shared/notification-health");
const kanjiFoundation = require("../src/shared/kanji-foundation-data");
const profileInsights = require("../src/shared/profile-insights");

assert.equal(n5Grammar.POINTS.length, 149, "the versioned N5 grammar foundation keeps all 149 distinct uses");
assert.equal(n5Grammar.CATEGORIES.length, 10, "grammar points are organised into ten learner-facing categories");
assert.equal(new Set(n5Grammar.POINTS.map((point) => point.id)).size, 149, "every grammar point has a unique stable id");
assert.ok(n5Grammar.POINTS.every((point) => point.pattern && point.meaning && point.formation && point.note), "every grammar point has usable teaching content");
assert.ok(n5Grammar.POINTS.every((point) => point.example.japanese && point.example.english), "every grammar point has a Japanese and English example");
assert.ok(n5Grammar.pointsForCategory("requests").some((point) => point.id === "te-kudasai"), "category filters retain their expected points");
assert.ok(n5Grammar.pointsForCategory("all", "permission").some((point) => point.id === "temo-ii-verb"), "library search includes usage notes and aliases");
// Search reads furigana, romaji and "te form", and ranks the pattern first.
const firstHit = (query) => n5Grammar.pointsForCategory("all", query)[0]?.id;
assert.equal(firstHit("だれか"), "indefinite-words", "a kana reading finds a pattern written in kanji");
assert.equal(firstHit("けっこう"), "kekkou", "けっこう finds 結構");
assert.equal(firstHit("dareka"), "indefinite-words", "romaji is read as kana");
assert.ok(n5Grammar.pointsForCategory("all", "te-form").length === n5Grammar.pointsForCategory("all", "て-form").length, "te-form and て-form find the same points");
// Full-width letters, half-width katakana and both wave signs search like their usual forms.
assert.equal(firstHit("ｔａｉ"), firstHit("tai"), "full-width romaji searches like romaji");
assert.equal(firstHit("ﾀｲ"), firstHit("たい"), "half-width katakana searches like hiragana");
assert.equal(firstHit("～たい"), firstHit("〜たい"), "both wave signs are ignored");
assert.ok(["made-noun", "made-verb"].includes(firstHit("まで")), "a pattern match ranks above an example that happens to contain the word");
assert.equal(grammarPractice.normaliseSettings({ mode: "nonsense", setSize: 99 }).mode, "mixed", "old saved settings still load safely");
const firstGrammarPoint = n5Grammar.POINTS[0];
let grammarEvidence = grammarPractice.recordAnswer(null, "form", {
  correct: false, firstPass: true, responseMs: 4200, dateKey: "2026-08-12"
});
assert.equal(grammarPractice.masteryState(grammarEvidence), "learning", "an initial grammar mistake becomes repair evidence");
grammarEvidence = grammarPractice.recordAnswer(grammarEvidence, "form", {
  correct: true, firstPass: false, responseMs: 900, dateKey: "2026-08-12"
});
assert.equal(grammarEvidence.shown, 1, "a delayed repair does not masquerade as another first-pass exposure");
for (let index = 0; index < 6; index += 1) {
  grammarEvidence = grammarPractice.recordAnswer(grammarEvidence, "form", {
    correct: true,
    firstPass: true,
    responseMs: 1500,
    dateKey: index < 3 ? "2026-08-12" : "2026-08-13"
  });
}
assert.equal(grammarPractice.masteryState(grammarEvidence), "secure", `${firstGrammarPoint.id} reaches Secure only with repeated multi-day evidence`);

const daily = { id: "daily", date: "2026-07-27", repeat: "daily" };
assert.equal(taskEngine.taskOccursOn(daily, "2026-07-29"), true);
assert.equal(kanaData.HIRAGANA.length > 100, true);
assert.equal(kanaData.KATAKANA.length > 100, true);
assert.equal(kanaData.kanaFromKey(kanaData.kanaKey(kanaData.HIRAGANA[0])), kanaData.HIRAGANA[0]);
assert.equal(taskEngine.taskOccursOn(daily, "2026-07-26"), false);
assert.equal(taskEngine.isValidDateKey("2026-02-29"), false);
assert.equal(taskEngine.isValidDateKey("2028-02-29"), true);
assert.equal(taskEngine.taskOccursOn(daily, "2026-99-99"), false);

// -- task reordering (drag-and-drop) -----------------------------------------
assert.deepEqual(taskEngine.dropId(["a", "b", "c", "d"], "d", "b"), ["a", "d", "b", "c"], "drop places the item immediately before its target");
assert.deepEqual(taskEngine.dropId(["a", "b", "c"], "a", null), ["b", "c", "a"], "a null target drops at the end");
assert.deepEqual(taskEngine.dropId(["a", "b", "c"], "b", "b"), ["a", "b", "c"], "dropping an item on itself is a no-op");
assert.deepEqual(taskEngine.dropId(["a", "b", "c"], "a", "c"), ["b", "a", "c"], "moving the first item before the last reorders correctly");
assert.deepEqual(taskEngine.dropId(["a", "b", "c"], "z", "a"), ["a", "b", "c"], "an unknown id is a no-op");
{
  const original = ["a", "b", "c"];
  taskEngine.dropId(original, "a", "c");
  assert.deepEqual(original, ["a", "b", "c"], "the input array is never mutated");
}
// Remaining-work time estimate: timed tasks keep their duration, everything
// else falls back to a 10-minute block, and the summary reads as an estimate.
assert.equal(taskEngine.estimatedTaskMinutes({ durationMinutes: 25 }), 25, "an explicit duration is used as-is");
assert.equal(taskEngine.estimatedTaskMinutes({ durationMinutes: null }), 10, "an untimed task falls back to 10 minutes");
assert.equal(taskEngine.estimatedTaskMinutes({ durationMinutes: 0 }), 10, "a non-positive duration falls back to 10 minutes");
assert.equal(taskEngine.estimatedTaskMinutes({ durationMinutes: null, log: { unit: "minutes", target: 30 } }), 30, "a minute-based log target stands in for a missing duration");
assert.equal(taskEngine.estimatedTaskMinutes({ durationMinutes: null, log: { unit: "cards", target: 10 } }), 10, "a non-minute log target does not become minutes");
assert.equal(taskEngine.estimatedTaskMinutes({ durationMinutes: 15, log: { unit: "minutes", target: 45 } }), 15, "an explicit duration wins over the log target");
assert.deepEqual(
  taskEngine.remainingWorkEstimate([{ durationMinutes: 10 }, { durationMinutes: null }, { durationMinutes: 30 }]),
  { taskCount: 3, minutes: 50 },
  "the estimate sums every pending task's minutes"
);
assert.deepEqual(taskEngine.remainingWorkEstimate([]), { taskCount: 0, minutes: 0 }, "an empty list has no remaining work");
assert.equal(taskEngine.describeRemainingWork({ taskCount: 0, minutes: 0 }), null, "no pending tasks yields no estimate line");
assert.equal(taskEngine.describeRemainingWork({ taskCount: 1, minutes: 10 }), "About 10 min of study left", "small totals are reported exactly");
assert.equal(taskEngine.describeRemainingWork({ taskCount: 3, minutes: 52 }), "About 50 min of study left", "totals of a quarter hour or more round to the nearest 5");
assert.equal(taskEngine.describeRemainingWork({ taskCount: 5, minutes: 95 }), "About 1 hr 35 min of study left", "totals over an hour read as hours and minutes");
assert.equal(taskEngine.describeRemainingWork({ taskCount: 4, minutes: 60 }), "About 1 hr of study left", "a whole hour omits the minutes");
assert.equal(taskEngine.taskOccursOn(
  { id: "weekday", date: "2026-07-27", repeat: "weekdays" },
  "2026-08-01"
), false);
assert.equal(taskEngine.taskOccursOn(
  { id: "weekly", date: "2026-07-27", repeat: "weekly" },
  "2026-08-03"
), true);
assert.equal(taskEngine.completionKey("task", "2026-07-29"), "task::2026-07-29");
assert.equal(taskEngine.normaliseTask(null, "2026-07-29"), null);
const repairedTask = taskEngine.normaliseTask({
  id: "",
  title: "",
  type: "mystery",
  date: "2026-02-30",
  repeat: "sometimes",
  durationMinutes: 999,
  notificationEnabled: true,
  notificationTime: "29:72"
}, "2026-07-29", 2);
assert.equal(repairedTask.title, "Untitled study task");
assert.equal(repairedTask.type, "general");
assert.equal(repairedTask.date, "2026-07-29");
assert.equal(repairedTask.repeat, "none");
assert.equal(repairedTask.durationMinutes, null);
assert.equal(repairedTask.notificationTime, "18:00");
assert.equal(taskEngine.taskMeta({
  type: "vocab",
  repeat: "daily",
  durationMinutes: 15,
  notificationEnabled: true,
  notificationTime: "18:30"
}), "Every day · Today's cards · Reminder 18:30", "a Vocab task is the day's deck cards, with no timer");

assert.ok(Array.isArray(taskEngine.TASK_TEMPLATES) && taskEngine.TASK_TEMPLATES.length >= 5);
const validTemplateTypes = ["general", "kana", "vocab", "kanji", "grammar", "anki"];
for (const template of taskEngine.TASK_TEMPLATES) {
  assert.ok(template.id && template.label, "Every template needs an id and a label.");
  assert.ok(template.title && template.title.length <= 60, "Template titles must fit the 60-char name field.");
  assert.ok(template.notes && template.notes.trim().length > 0, "Every template needs notes.");
  assert.ok(validTemplateTypes.includes(template.type), "Template type must be a known task type.");
  assert.ok(!/[—]/.test(`${template.title}${template.notes}`), "Templates must not contain em dashes.");
}
assert.equal(taskEngine.taskTemplate("kana-drill").type, "kana");
assert.equal(taskEngine.taskTemplate("anki-flashcards").ankiMode, "open");
assert.equal(taskEngine.taskTemplate("not-a-template"), null);

const kanaDaily = taskEngine.dailyTaskFromTemplate(taskEngine.taskTemplate("kana-drill"), "2026-07-29", 0);
assert.equal(kanaDaily.repeat, "daily", "Tasks built from a template recur every day.");
assert.equal(kanaDaily.type, "kana");
assert.equal(kanaDaily.date, "2026-07-29");
assert.equal(kanaDaily.durationMinutes, 10);
assert.ok(!("planDefault" in kanaDaily), "A built task carries no Starter Routine marker.");
assert.ok(kanaDaily.notes && kanaDaily.notes.length > 0, "Built tasks carry their template notes.");
const ankiDaily = taskEngine.dailyTaskFromTemplate(taskEngine.taskTemplate("anki-flashcards"), "2026-07-29", 1);
assert.equal(ankiDaily.type, "anki");
assert.equal(ankiDaily.ankiMode, "open");
assert.equal(ankiDaily.recommendedDeck, null);
assert.equal(ankiDaily.repeat, "daily");
const timedAnkiDaily = taskEngine.dailyTaskFromTemplate({ id: "timed", type: "anki", ankiMode: "limit", durationMinutes: 5, title: "Timed" }, "2026-07-29", 2);
assert.equal(timedAnkiDaily.durationMinutes, 5, "A time-limited Anki template keeps its minutes.");
const grammarDaily = taskEngine.dailyTaskFromTemplate(taskEngine.taskTemplate("grammar-lesson"), "2026-07-29", 3);
const kanjiDaily = taskEngine.dailyTaskFromTemplate(taskEngine.taskTemplate("kanji-lesson"), "2026-07-29", 4);
assert.equal(kanjiDaily.type, "kanji");
assert.equal(kanjiDaily.kanjiMode, "daily", "the Kanji template is the day's reviews and lessons");
assert.equal(kanjiDaily.durationMinutes, null, "reviews and lessons have no timer");
assert.equal(taskEngine.normaliseTask({ type: "kanji", date: "2026-07-29", durationMinutes: 15 }).kanjiMode, "daily", "an older Kanji task becomes reviews and lessons");
const timedKanji = taskEngine.normaliseTask({ type: "kanji", kanjiMode: "practice", date: "2026-07-29", durationMinutes: 15 });
assert.equal(timedKanji.durationMinutes, 15, "a timed Kanji Practice task keeps its minutes");
assert.equal(taskEngine.normaliseTask({ type: "vocab", date: "2026-07-29" }).kanjiMode, null);

// -- complete, versioned N5 Kanji Foundation -------------------------------
assert.equal(kanjiFoundation.VERSION, "1.3");
assert.equal(kanjiFoundation.ENTRIES.length, 104, "the published foundation contains the 104 N5 kanji");
assert.equal(new Set(kanjiFoundation.ENTRIES.map((entry) => entry.character)).size, 104, "every foundation character is unique");
assert.ok(kanjiFoundation.ENTRIES.every((entry) => entry.meanings.length), "every kanji has a learner-facing meaning");
assert.ok(kanjiFoundation.ENTRIES.every((entry) => entry.onReadings.length || entry.kunReadings.length), "every kanji has a useful reading");
assert.ok(kanjiFoundation.ENTRIES.every((entry) => entry.words.length), "every kanji is taught through at least one useful word");
assert.ok(kanjiFoundation.ENTRIES.every((entry) => entry.categoryIds.every((id) => kanjiFoundation.categoryById(id))), "every category reference resolves");
assert.ok(kanjiFoundation.ENTRIES.every((entry) => entry.words.every((word) => word.kana && word.romaji?.length && word.meanings?.length)), "linked words have reading and meaning evidence");
const dayKanji = kanjiFoundation.entryByCharacter("日");
assert.equal(kanjiFoundation.meaningMatches(dayKanji, "the day"), true, "meaning normalisation accepts a harmless article");
const japaneseWord = dayKanji.words.find((word) => kanjiFoundation.visibleWord(word) === "日本");
assert.ok(japaneseWord, "the 日 entry includes the priority word 日本");
assert.equal(kanjiFoundation.readingMatches(japaneseWord, "nihon"), true, "word-specific romaji readings are accepted");
assert.equal(kanjiFoundation.readingMatches(japaneseWord, "nichi"), false, "a disconnected kanji reading is not accepted for a word prompt");
assert.deepEqual(
  kanjiFoundation.normaliseSettings({ newKanji: 99, direction: "unknown", selectedSources: [] }),
  { selectedSources: ["category:numbers", "category:time"], newKanji: 5, direction: "mixed", font: "rounded", fontChosen: false, autoAdvance: true, unlimited: true, autoplayAudio: true, hasChosenSet: false },
  "invalid settings return to the safe beginner defaults"
);
assert.equal(kanjiFoundation.masteryState({}), "new");
assert.equal(kanjiFoundation.masteryState({
  correct: 12,
  incorrect: 1,
  correctDays: ["2026-08-01", "2026-08-03", "2026-08-05"],
  modes: {
    meaning: { correct: 3 },
    reading: { correct: 3 },
    orthography: { correct: 3 },
    context: { correct: 3 }
  }
}), "secure", "secure mastery requires multiple days and directions");

// -- kanji facts and readings -----------------------------------------------
const bookKanji = kanjiFoundation.entryByCharacter("書");
assert.deepEqual([bookKanji.strokes, bookKanji.jlpt], [10, "N5"], "a kanji carries its stroke count and JLPT level");
assert.ok([..."赤青黒帰家力"].every((character) => !kanjiFoundation.entryByCharacter(character)), "the N4 kanji are not in the N5 course");
assert.equal(kanjiFoundation.entryByCharacter("曜").words.length, 7, "曜 teaches all seven days of the week");
assert.ok(kanjiFoundation.ENTRIES.every((entry) => entry.words.every((word) => (kanjiFoundation.visibleWord(word).match(/[一-鿿]/gu) || [])
  .every((character) => kanjiFoundation.entryByCharacter(character)))), "a word waits until the course teaches every kanji in it");
assert.ok(!kanjiFoundation.entryByCharacter("友").words.some((word) => word.expression === "友達"), "友達 waits for 達, which N5 doesn't teach");
assert.ok([["火", "火"], ["土", "土"], ["友", "友人"]].every(([character, expression]) => kanjiFoundation.entryByCharacter(character).words.some((word) => word.expression === expression)),
  "火, 土 and 友 each have a word written only in course kanji");
assert.ok(["安", "花", "魚", "空", "古", "少", "新", "多", "立"].every((character) => kanjiFoundation.entryByCharacter(character)), "version 1.1 adds the N5 kanji the first version left out");
assert.deepEqual(kanjiFoundation.entryByCharacter("新").kunReadings, ["あたら", "あら"]);
assert.ok(kanjiFoundation.entryByCharacter("十").onReadings.includes("じゅっ"), "十 accepts じゅっ, as in 十分 (じゅっぷん)");
assert.ok(!kanjiFoundation.entryByCharacter("上").words.some((word) => kanjiFoundation.visibleWord(word) === "上着"), "上着 waits for 着, which N5 doesn't teach");
assert.ok(!kanjiFoundation.entryByCharacter("父").words.some((word) => kanjiFoundation.visibleWord(word) === "伯父"), "伯父 is written 伯父さん, matching its reading おじさん");

// -- kanji and grammar links --------------------------------------------------
// Built from furigana markup alone: the first unit to write a kanji owns it,
// later units only add to its lessons and points.
const kanjiGrammarLinks = require("../src/shared/kanji-grammar-links");
assert.deepEqual(kanjiGrammarLinks.kanjiIn({ ja: "[日本|にほん]の[本|ほん]と[私|わたし]", plain: "日本" }), ["日", "本", "私"], "only kanji under furigana count, once each, in order");
const linkFixture = kanjiGrammarLinks.build({
  UNITS: [{ id: "u1", title: "One" }, { id: "u2", title: "Two" }],
  LESSONS: [
    { id: "a", unit: "u1", pointIds: ["topic-wa"], sections: [{ text: "[学生|がくせい]です。" }] },
    { id: "b", unit: "u2", pointIds: ["ni-core"], sections: [{ text: "[学校|がっこう]に[行|い]きます。" }] }
  ],
  UNIT_TESTS: [
    { unit: "u1", questions: [{ text: "[学|がく]と[行|い]く" }] },
    { unit: "u2", questions: [{ text: "[学校|がっこう]" }] }
  ]
});
assert.deepEqual(linkFixture.units.map((unit) => unit.kanji.join("")), ["学生", "校行"], "each unit lists the kanji it writes first");
assert.deepEqual(linkFixture.order, ["学", "生", "校", "行"]);
assert.equal(linkFixture.firstUnit("学"), 1);
assert.equal(linkFixture.firstUnit("校"), 2);
assert.equal(linkFixture.firstUnit("私"), 0, "a kanji no lesson writes has no unit");
assert.deepEqual(linkFixture.forKanji("学").units, [1, 2], "a kanji lists every unit that writes it");
assert.deepEqual(linkFixture.forKanji("学").pointIds, ["topic-wa", "ni-core"], "and every point taught where it is written");
assert.deepEqual(linkFixture.kanjiForPoint("ni-core"), ["校", "行"], "a point points back to the kanji its lesson brings in");
assert.deepEqual(linkFixture.kanjiForPoint("topic-wa"), ["学", "生"]);
assert.deepEqual(linkFixture.kanjiAhead({ questions: [{ text: "[学|がく]と[行|い]く" }] }, 1), ["行"], "a Unit 1 test may not use a kanji Unit 2 brings in");
assert.deepEqual(linkFixture.kanjiAhead({ text: "[学|がく]と[行|い]く" }, 2), [], "by Unit 2 both are taught");
assert.equal(kanjiGrammarLinks.build(null).units.length, 0, "missing data builds empty links");

assert.equal(grammarDaily.type, "grammar");
assert.equal(grammarDaily.durationMinutes, null, "Grammar tasks remain untimed until practice exists.");
assert.equal(grammarDaily.recommendedDeck, null, "Only Anki tasks carry a recommended deck.");
assert.ok(ankiDaily.createdAt > kanaDaily.createdAt, "Batch order is preserved via createdAt.");

// Profile keeps attendance evidence separate from recent recall improvement.
{
  const today = "2026-08-12";
  const evidence = profileInsights.collectEvidence({
    practices: [{
      name: "Kana Practice",
      sessions: [
        { at: Date.parse("2026-08-10T12:00:00Z"), answers: 10, correct: 7, totalResponseMs: 30000 },
        { at: Date.parse("2026-08-11T12:00:00Z"), answers: 10, correct: 9, totalResponseMs: 20000 }
      ]
    }],
    completions: { "grammar::2026-08-12": true },
    completionDetails: { "grammar::2026-08-12": { method: "manual", evidence: "Checked off manually." } }
  });
  const consistency = profileInsights.consistencySummary(evidence, today, 2);
  assert.equal(consistency.totalSessions, 2, "task checkmarks do not inflate session totals");
  assert.equal(consistency.studyDays, 3, "sessions and task evidence both establish study days");
  assert.equal(consistency.streakDays, 3, "consecutive evidence dates form a streak");
  assert.equal(consistency.last7Days, 3);

  const trend = profileInsights.recentComparison([
    { at: 1, answers: 10, correct: 6, totalResponseMs: 40000 },
    { at: 2, answers: 10, correct: 7, totalResponseMs: 35000 },
    { at: 3, answers: 10, correct: 9, totalResponseMs: 25000 },
    { at: 4, answers: 10, correct: 9, totalResponseMs: 20000 }
  ], 2);
  assert.equal(Math.round(trend.previous.accuracy * 100), 65);
  assert.equal(Math.round(trend.recent.accuracy * 100), 90);
  assert.equal(Math.round(trend.accuracyDelta * 100), 25);
  assert.equal(trend.speedDeltaMs, -1500, "negative response delta means recent answers are faster");
}

// Profile overview, heatmap, and trend helpers read only real records.
{
  assert.equal(profileInsights.longestStreak([]), 0, "no study means no streak");
  assert.equal(profileInsights.longestStreak([
    "2026-08-01", "2026-08-02", "2026-08-02", "2026-08-03", "2026-08-05", "2026-08-31", "2026-09-01", "bad"
  ]), 3, "the longest run counts distinct consecutive days and crosses month ends");

  const month = profileInsights.monthSummary(["2026-07-31", "2026-08-01", "2026-08-01", "2026-08-09", "2026-08-20"], "2026-08-12");
  assert.deepEqual(month, { studyDays: 2, daysSoFar: 12 }, "only this month up to today counts");

  const timed = profileInsights.collectEvidence({ practices: [{ name: "Mixed", sessions: [
    { startedAt: Date.parse("2026-08-10T09:00:00"), correct: 5, incorrect: 1, elapsedSeconds: 300 },
    { startedAt: Date.parse("2026-08-10T10:00:00"), correct: 5, incorrect: 0, stopwatchMs: 120000 },
    { startedAt: Date.parse("2026-08-10T11:00:00"), durationSeconds: 600, attempts: 40 },
    { at: Date.parse("2026-08-10T12:00:00"), answers: 20, correct: 18, totalResponseMs: 30000 }
  ] }] });
  assert.equal(profileInsights.recordedStudySeconds(timed), 1020, "recorded time sums saved durations, and an untimed kana session adds nothing");
  assert.equal(profileInsights.recordedStudySeconds([{ kind: "task", durationSeconds: 900 }]), 0, "task checkmarks are not study time");

  assert.deepEqual([0, 1, 2, 3, 4, 5, 9].map(profileInsights.activityLevel), [0, 1, 2, 3, 3, 4, 4]);

  // 2026-08-12 is a Wednesday, so the grid ends on Sunday 2026-08-16.
  const calendar = profileInsights.activityCalendar([
    { dateKey: "2026-08-12" }, { dateKey: "2026-08-12" }, { dateKey: "2026-08-10" }, { dateKey: "2026-01-01" }
  ], "2026-08-12", 4);
  assert.equal(calendar.columns.length, 4);
  assert.ok(calendar.columns.every((column) => column.length === 7));
  assert.equal(calendar.startKey, "2026-07-20", "the grid starts on a Monday");
  assert.equal(calendar.columns[0][0].dateKey, "2026-07-20");
  assert.equal(calendar.columns[3][2].dateKey, "2026-08-12");
  assert.equal(calendar.columns[3][2].count, 2);
  assert.equal(calendar.columns[3][2].level, 2);
  assert.equal(calendar.columns[3][3].future, true, "days after today are future cells");
  assert.equal(calendar.columns[3][3].count, 0);
  assert.equal(calendar.totalDays, 24);
  assert.equal(calendar.activeDays, 2, "records outside the grid are not counted");
  assert.deepEqual(calendar.monthStarts, [{ column: 2, year: 2026, month: 8 }],
    "a month label sits above its first full week, and a crowded first label is dropped");

  const series = profileInsights.accuracySeries([
    { at: 3000, answers: 10, correct: 9, totalResponseMs: 15000 },
    { at: 1000, answers: 10, correct: 5, totalResponseMs: 0 },
    { at: 2000, answers: 0, correct: 0 },
    { startedAt: 4000, durationSeconds: 60, attempts: 30 },
    { startedAt: 5000, correct: 8, incorrect: 2 }
  ], 2);
  assert.deepEqual(series.map((point) => point.accuracy), [0.9, 0.8],
    "the trend keeps the newest scored sessions in time order and skips empty or unscored ones");
  assert.equal(series[0].avgMs, 1500);
  assert.equal(series[1].avgMs, null, "a session without response time has no speed");
  assert.equal(profileInsights.accuracySeries([], 12).length, 0);

  assert.deepEqual(profileInsights.trendDomain([]), [0, 1]);
  assert.deepEqual(profileInsights.trendDomain([0.78, 0.95]), [0.7, 1], "the floor sits at least five points under the lowest value");
  assert.deepEqual(profileInsights.trendDomain([0.75]), [0.7, 1]);
  assert.deepEqual(profileInsights.trendDomain([0.02, 1]), [0, 1]);
}

const timedSession = studyTimer.createTaskSession({
  id: "vocab-task",
  durationMinutes: 10
}, "2026-07-29", 1000);
assert.equal(timedSession.durationSeconds, 600);
assert.equal(studyTimer.advance(timedSession, true, 2500), 1);
assert.equal(studyTimer.advance(timedSession, false, 5500), 1);
assert.equal(studyTimer.remaining(timedSession, 1), 599);

// ============================================================================
// accountability-store.js: the single writer for the accountability record
// ============================================================================
{
  const record = {
    tasks: [
      { id: "a", title: "A", createdAt: 30, date: "2026-10-01" },
      { id: "b", title: "B", createdAt: 10 },
      { id: "c", title: "C", createdAt: 20 }
    ],
    completions: {},
    completionDetails: {},
    logs: {},
    notified: {},
    taskDispositions: {}
  };
  const store = accountabilityStore.createAccountabilityStore(record, { isLogMet: logbook.isLogMet });

  assert.equal(store.ensureTaskOrder(), true, "missing orders are filled in");
  assert.deepEqual(record.tasks.map((task) => task.order), [2, 0, 1], "tasks are numbered by creation time");
  assert.equal(store.ensureTaskOrder(), false, "a fully ordered list is left alone");
  store.reorderTasks(["a", "c"]);
  assert.deepEqual(record.tasks.map((task) => task.order), [1, 0, 2], "a group reorder reuses that group's own slots");

  store.markComplete("a::2026-10-01", { method: "automatic", source: "kana-timer", evidence: "x".repeat(300) }, 5);
  assert.deepEqual(record.completionDetails["a::2026-10-01"], {
    method: "automatic", source: "kana-timer", evidence: "x".repeat(240), completedAt: 5
  });
  store.markComplete("c::2026-10-01", {}, 7);
  assert.deepEqual(record.completionDetails["c::2026-10-01"], {
    method: "manual", source: "checkbox", evidence: "Checked off manually.", completedAt: 7
  }, "a bare checkbox tick records manual evidence");
  store.markComplete("c::2026-10-01", { method: "automatic", source: "kana-timer", minutes: 12.4 }, 8);
  assert.equal(record.completionDetails["c::2026-10-01"].minutes, 12, "a timer's measured minutes are kept");
  store.markComplete("c::2026-10-01", { minutes: 0 }, 9);
  assert.equal("minutes" in record.completionDetails["c::2026-10-01"], false, "no measured time, no minutes");
  store.clearCompletion("c::2026-10-01");
  assert.equal(record.completions["c::2026-10-01"], undefined);

  store.setLog("a::2026-10-01", logbook.makeLogEntry(10, "minutes", 10, 1));
  store.undoCompletion("a::2026-10-01");
  assert.equal(record.completions["a::2026-10-01"], undefined);
  assert.equal(record.logs["a::2026-10-01"], undefined, "undo drops a log that met its target");
  store.setLog("a::2026-10-02", logbook.makeLogEntry(3, "minutes", 10, 1));
  store.markComplete("a::2026-10-02", {}, 1);
  store.undoCompletion("a::2026-10-02");
  assert.ok(record.logs["a::2026-10-02"], "undo keeps a partial log");

  store.setDisposition("a::2026-10-01", "rescheduled", "2026-10-03", 9);
  assert.deepEqual(record.taskDispositions["a::2026-10-01"], { status: "rescheduled", movedTo: "2026-10-03", at: 9 });
  store.setDisposition("c::2026-10-01", "skipped", undefined, 9);
  assert.deepEqual(record.taskDispositions["c::2026-10-01"], { status: "skipped", at: 9 });
  store.clearDisposition("c::2026-10-01");
  assert.equal(record.taskDispositions["c::2026-10-01"], undefined);
  store.setTaskDate("a", "2026-10-03");
  assert.equal(record.tasks[0].date, "2026-10-03");

  store.markNotified("a::2026-09-01::09:00");
  store.markNotified("a::2026-10-01::09:00");
  assert.equal(store.pruneNotifiedBefore("2026-09-15"), true);
  assert.deepEqual(Object.keys(record.notified), ["a::2026-10-01::09:00"], "only reminder keys before the cutoff go");
  assert.equal(store.pruneNotifiedBefore("2026-09-15"), false);

  store.markComplete("a::2026-10-04", {}, 1);
  store.setDisposition("a::2026-10-05", "skipped", undefined, 9);
  store.setDisposition("c::2026-10-05", "skipped", undefined, 9);
  assert.ok(record.taskDispositions["a::2026-10-01"], "the earlier reschedule is still recorded before the delete");
  store.deleteTask("a");
  assert.deepEqual(record.tasks.map((task) => task.id), ["b", "c"]);
  assert.ok(
    ["completions", "completionDetails", "logs", "notified", "taskDispositions"].every((name) => (
      !Object.keys(record[name]).some((key) => key.startsWith("a::"))
    )),
    "deleting a task removes every per-day record keyed to it"
  );
  assert.deepEqual(
    Object.keys(record.taskDispositions),
    ["c::2026-10-05"],
    "deleting a task drops its skip and reschedule records and keeps other tasks' ones"
  );

  store.addTasks([{ id: "d" }]);
  store.replaceTask({ id: "d", title: "Edited" });
  assert.deepEqual(record.tasks.at(-1), { id: "d", title: "Edited" });
  store.markOnboarded();
  assert.equal(record.onboarded, true);
}

// ============================================================================
// active-session-store.js: the single writer for running task sessions
// ============================================================================
{
  const bindings = { kana: null, vocab: null, kanji: null, anki: null };
  const sessions = activeSessionStore.createActiveSessionStore({
    read: (kind) => bindings[kind],
    assign: (kind, session) => { bindings[kind] = session; }
  });
  assert.throws(() => sessions.get("reading"), /Unknown active session kind/);

  sessions.start("kana", studyTimer.createTaskSession({ id: "k", durationMinutes: 5 }, "2026-10-01", 100));
  assert.equal(bindings.kana.taskId, "k", "start writes through the supplied binding");
  sessions.noteActivity(200);
  assert.equal(bindings.kana.lastActivityAt, 100, "activity is ignored before the countdown starts");
  assert.equal(sessions.beginTimer("kana", 300), true);
  assert.equal(sessions.beginTimer("kana", 400), false, "a started countdown never restarts");
  assert.deepEqual(
    [bindings.kana.startedAt, bindings.kana.activeElapsedMs, bindings.kana.lastTickAt, bindings.kana.lastActivityAt],
    [300, 0, 300, 300]
  );
  sessions.noteActivity(500);
  assert.equal(bindings.kana.lastActivityAt, 500);
  sessions.markPaused("kana", 600);
  sessions.markPaused("vocab", 600);
  assert.equal(bindings.kana.lastTickAt, 600);
  bindings.kana.activeElapsedMs = "junk";
  sessions.prepareResume("kana", 700);
  assert.deepEqual([bindings.kana.activeElapsedMs, bindings.kana.lastTickAt, bindings.kana.lastActivityAt], [0, 700, 700]);

  sessions.start("anki", { taskId: "a", startedAt: 1, activeElapsedMs: 5000, lastTickAt: 1, completed: false });
  sessions.markSuspended(800);
  assert.deepEqual([bindings.kana.lastTickAt, bindings.anki.lastTickAt], [800, 800]);
  sessions.markResumed(900);
  assert.deepEqual([bindings.kana.lastTickAt, bindings.kana.lastActivityAt], [900, 0], "practice waits for the learner after a wake");
  assert.equal(bindings.anki.lastTickAt, 900);

  assert.equal(sessions.recordAnkiCardReading({ available: true, uniqueCards: 4, attempts: 6 }), true);
  assert.deepEqual([bindings.anki.reviewedCards, bindings.anki.reviewAttempts], [4, 6]);
  assert.equal(sessions.recordAnkiCardReading({ available: true, uniqueCards: 5, attempts: 7 }), false);
  assert.equal(sessions.recordAnkiCardReading(null), false);
  assert.equal(bindings.anki.connectAvailable, false, "an unusable reading marks AnkiConnect unavailable");
  bindings.anki.reviewedCards = -3;
  sessions.prepareAnkiMount(1000);
  assert.deepEqual([bindings.anki.reviewedCards, bindings.anki.lastTickAt], [0, 1000]);

  bindings.vocab = { taskId: "v", activeElapsedMs: 40, lastTickAt: 1, lastActivityAt: 1, completed: true };
  bindings.kanji = { activeElapsedMs: 40 };
  assert.equal(sessions.restore("vocab", 1100), null, "a finished session is dropped on relaunch");
  assert.equal(sessions.restore("kanji", 1100), null, "a session without a task is dropped on relaunch");
  assert.deepEqual([bindings.vocab, bindings.kanji], [null, null]);
  assert.equal(sessions.restore("anki", 1100), bindings.anki);
  assert.equal(bindings.anki.lastTickAt, 1100, "the relaunch gap never counts as study time");
  assert.equal(sessions.restore("kana", 1100).lastActivityAt, 0);

  assert.equal(sessions.markCompleted("kana").completed, true);
  sessions.clear("kana");
  assert.equal(bindings.kana, null);
}

// ============================================================================
// anki-stats-store.js: the single writer for the loaded Anki history
// ============================================================================
{
  let binding = { sessions: [{ id: "old", startedAt: 10 }], totalSessions: 1, dataVersion: 3 };
  const history = ankiStatsStore.createAnkiStatsStore({
    read: () => binding,
    assign: (record) => { binding = record; }
  });

  history.addSession({ id: "a", startedAt: 30 });
  history.upsertSession({ id: "b", startedAt: 20 });
  assert.deepEqual(binding.sessions.map((session) => session.id), ["b", "a", "old"], "new sessions go first");
  history.upsertSession({ id: "a", startedAt: 30, title: "Updated" });
  assert.deepEqual(binding.sessions.map((session) => session.id), ["b", "a", "old"], "an upsert keeps the session's place");
  assert.equal(binding.sessions[1].title, "Updated");
  const sessionsBeforeSave = binding.sessions;
  history.prepareForSave();
  assert.deepEqual(binding.sessions.map((session) => session.id), ["a", "b", "old"], "saves sort newest first");
  assert.equal(binding.sessions, sessionsBeforeSave, "the save sorts the loaded array in place");
  assert.equal(binding.totalSessions, 3, "the lifetime count never falls below what is loaded");

  assert.equal(history.renameSession("b", "Morning").title, "Morning");
  assert.equal(history.renameSession("missing", "Nope"), null);
  assert.equal(history.deleteSession("missing"), -1);
  assert.equal(history.deleteSession("b"), 1, "delete reports the index so a neighbour can be selected");
  assert.deepEqual([binding.sessions.map((session) => session.id), binding.totalSessions], [["a", "old"], 2]);

  assert.equal(history.confirmDataVersion(undefined), 3, "a reply without a version keeps the known one");
  assert.equal(history.confirmDataVersion(7), 7);
  assert.equal(history.confirmSessionSaved({ ok: true, sessions: 0, dataVersion: 8 }), 8);
  assert.equal(binding.totalSessions, 2, "a saved reply without a count keeps the known total");
  history.confirmSessionDeleted({ ok: true, dataVersion: 9 });
  assert.deepEqual([binding.totalSessions, binding.dataVersion], [0, 9], "a delete reply without a count means none are left");
  history.setDataVersion(0);
  assert.equal(binding.dataVersion, 0, "the analysis version is taken as given");

  const summary = binding.sessions[0];
  history.markDetailLoading(summary, true);
  assert.equal(summary.loadingCards, true);
  history.mergeSessionDetail(summary, null);
  history.mergeSessionDetail(summary, { cards: [{ cardId: 1 }] });
  history.markDetailLoading(summary, false);
  assert.ok(!("loadingCards" in summary), "the loading flag is removed, not left false");
  assert.deepEqual(summary.cards, [{ cardId: 1 }]);

  const previous = binding;
  history.replaceFromHistory({ sessions: [{ id: "db-1", startedAt: 50 }], total: "4", dataVersion: -2, hasMore: 1 });
  assert.notEqual(binding, previous, "hydration replaces the record through the supplied binding");
  assert.deepEqual(binding, { sessions: [{ id: "db-1", startedAt: 50 }], totalSessions: 4, dataVersion: 0, hasMore: true });
  history.replaceFromHistory(null);
  assert.deepEqual(binding, { sessions: [], totalSessions: 0, dataVersion: 0, hasMore: false });

  history.replaceFromHistory({ sessions: [{ id: "p1", startedAt: 5 }], total: 3, dataVersion: 4, hasMore: true });
  history.addSession({ id: "after-replace", startedAt: 6 });
  assert.equal(binding.sessions[0].id, "after-replace", "methods act on the current record after a replace");
  history.appendHistoryPage({ sessions: [{ id: "p1" }, { id: "p2" }], total: 2, dataVersion: 2, hasMore: true });
  assert.deepEqual(binding.sessions.map((session) => session.id), ["after-replace", "p1", "p2"], "a page skips sessions already shown");
  assert.deepEqual([binding.totalSessions, binding.dataVersion, binding.hasMore], [3, 4, true]);
  history.appendHistoryPage({ sessions: [{ id: "p2" }], total: 9, dataVersion: 6, hasMore: true });
  assert.deepEqual([binding.totalSessions, binding.dataVersion, binding.hasMore], [9, 6, false], "a page that adds nothing ends paging");
}

// ============================================================================
// vocab-data-store.js: the single writer for the saved Vocab record
// ============================================================================
{
  let binding = null;
  const foundationInputs = [];
  const vocab = vocabDataStore.createVocabDataStore({
    read: () => binding,
    assign: (record) => { binding = record; },
    normaliseSettings: vocabEngine.normaliseSettings,
    normaliseFoundation: (saved) => {
      foundationInputs.push(saved);
      return { settings: { selectedSources: [] }, words: {}, dailySets: {}, customSets: [], sessions: [], active: null };
    }
  });

  vocab.load(["not", "a", "record"]);
  assert.deepEqual(Object.keys(binding), ["settings", "foundation", "sessions", "memoryAids", "active"]);
  assert.deepEqual(binding.settings, vocabEngine.normaliseSettings(undefined));
  assert.deepEqual([binding.sessions, binding.memoryAids, binding.active], [[], {}, null]);

  const saved = Array.from({ length: 205 }, (_, index) => ({ id: `s${index}`, startedAt: index }));
  vocab.load({ sessions: [null, { id: "bad", startedAt: "soon" }, ...saved], memoryAids: [], active: "junk", foundation: { kept: true } });
  assert.equal(binding.sessions.length, 200, "loading keeps at most 200 repair sessions");
  assert.equal(binding.sessions[0].id, "s0", "loading keeps the saved order");
  assert.deepEqual([binding.memoryAids, binding.active], [{}, null]);
  assert.deepEqual(foundationInputs[1], { kept: true }, "the saved foundation data goes to its normaliser");

  assert.equal(vocab.recordRepairProgress({ queue: [], index: 0, results: [], revealed: false }, 5), false, "progress needs a running round");
  vocab.startRepairRound({ id: "r1", startedAt: 300, queue: [], index: 0, results: [], revealed: false });
  assert.equal(vocab.recordRepairProgress({ queue: [{ key: "k" }], index: 1, results: ["x"], revealed: true }, 20), true);
  assert.deepEqual(binding.active, { id: "r1", startedAt: 300, queue: [{ key: "k" }], index: 1, results: ["x"], revealed: true, updatedAt: 20 });
  vocab.addRepairSession({ id: "r1", startedAt: 300 });
  vocab.clearRepairRound();
  assert.deepEqual([binding.active, binding.sessions[0].id], [null, "r1"]);
  vocab.setRepairSettings({ queueSize: 10 });
  assert.deepEqual(binding.settings, { queueSize: 10 });

  vocab.setMemoryAid("word", { mnemonic: "m", confusionKeys: [] });
  const aid = binding.memoryAids.word;
  vocab.updateMemoryAid("word", aid, { confusionKeys: ["other"], updatedAt: 30 });
  assert.equal(binding.memoryAids.word, aid, "an update changes the saved aid in place");
  assert.deepEqual(aid, { mnemonic: "m", confusionKeys: ["other"], updatedAt: 30 });
  const firstAid = {};
  vocab.updateMemoryAid("new-word", firstAid, { confusionKeys: ["x"], updatedAt: 31 });
  assert.equal(binding.memoryAids["new-word"], firstAid);

  binding.sessions.push({ id: "broken" });
  binding.memoryAids = null;
  vocab.prepareForSave();
  assert.deepEqual(binding.sessions.slice(0, 2).map((session) => session.id), ["r1", "s199"], "a save sorts repair sessions newest first");
  assert.equal(binding.sessions.length, 200);
  assert.ok(!binding.sessions.some((session) => session.id === "broken"));
  assert.deepEqual(binding.memoryAids, {});
  assert.deepEqual(binding.settings, vocabEngine.normaliseSettings({ queueSize: 10 }));
  assert.equal(foundationInputs.length, 3, "every save rebuilds the foundation data");

  vocab.setFoundationSettings({ newWords: 5, selectedSources: ["topic:a", "custom:gone"] });
  vocab.setFoundationSelectedSources(["topic:a"]);
  assert.deepEqual(binding.foundation.settings, { newWords: 5, selectedSources: ["topic:a"] });
  vocab.setFoundationWord("w1", { shown: 1 });
  assert.deepEqual(binding.foundation.words, { w1: { shown: 1 } });
  binding.foundation.dailySets["2026-10-13"] = ["legacy"];
  vocab.ensureFoundationDay("2026-10-13");
  vocab.ensureFoundationDay("2026-10-14");
  vocab.setFoundationDailySet("2026-10-14", "topic:a", ["w1"]);
  vocab.ensureFoundationDay("2026-10-14");
  assert.deepEqual(
    binding.foundation.dailySets,
    { "2026-10-13": {}, "2026-10-14": { "topic:a": ["w1"] } },
    "a legacy day list starts again and an existing day is kept"
  );

  const drill = { id: "f1" };
  vocab.setFoundationActive(drill);
  assert.equal(binding.foundation.active, drill, "the running drill object itself is saved");
  vocab.addFoundationSession({ id: "f0" });
  vocab.addFoundationSession({ id: "f1" });
  vocab.clearFoundationActive();
  assert.deepEqual([binding.foundation.active, binding.foundation.sessions.map((session) => session.id)], [null, ["f1", "f0"]]);

  vocab.addCustomSet({ id: "set-a", name: "A", wordIds: ["w1"], createdAt: 1, updatedAt: 1 });
  assert.equal(vocab.updateCustomSet("missing", { name: "X", wordIds: [] }, 2), null);
  const edited = vocab.updateCustomSet("set-a", { name: "B", wordIds: ["w1", "w2"] }, 3);
  assert.deepEqual(edited, { id: "set-a", name: "B", wordIds: ["w1", "w2"], createdAt: 1, updatedAt: 3 });
  assert.equal(binding.foundation.customSets[0], edited, "an edit changes the saved set in place");
  vocab.deleteCustomSet("set-a");
  assert.deepEqual(binding.foundation.customSets, []);
}

const kanjiWord = vocabFoundations.ALL_WORDS.find((word) =>
  word.segments.some((segment) => typeof segment === "object")
);
assert.ok(kanjiWord, "Expected at least one kanji vocabulary entry.");
assert.ok(vocabPresentation.visibleText(kanjiWord));
assert.equal(vocabPresentation.directionCopy("reading").mode, "Reading practice");
assert.equal(
  vocabPresentation.canonicalAnswer(kanjiWord, "reading"),
  kanjiWord.romaji[0]
);
assert.equal(vocabFoundations.answerVerdict(kanjiWord, "meaning", kanjiWord.meanings[0]), "correct");

// -- typed reading answers: kana, katakana, and long-vowel marks ------------
const bigWord = vocabFoundations.wordById("ookii");
const coffeeWord = vocabFoundations.wordById("n5-koohii");
const fatherWord = vocabFoundations.wordById("n5-otousan");
const grandmotherWord = vocabFoundations.wordById("n5-obaasan");
const auntWord = vocabFoundations.wordById("n5-obasan");
const uncleWord = vocabFoundations.wordById("n5-ojisan");
const movieWord = vocabFoundations.wordById("n5-eiga");
const whatWord = vocabFoundations.wordById("nani");
assert.ok(bigWord && coffeeWord && fatherWord && grandmotherWord && auntWord && uncleWord && movieWord && whatWord);
for (const answer of ["おおきい", "オオキイ", "ｵｵｷｲ", "おーきい", "ōkii", "Ōkii", "ôkii", "ohkii", "ookii"]) {
  assert.equal(vocabFoundations.answerVerdict(bigWord, "reading", answer), "correct", `${answer} is a correct reading of 大きい`);
  assert.equal(vocabFoundations.answerMatches(bigWord, "reading", answer), true, `${answer} is accepted on submit for 大きい`);
  assert.equal(vocabFoundations.answerMatches(bigWord, "flexible", answer), true, `${answer} is accepted in either direction`);
}
assert.equal(vocabFoundations.answerMatches(bigWord, "meaning", "おおきい"), false, "a reading does not answer a meaning prompt");
assert.equal(vocabFoundations.answerMatches(fatherWord, "reading", "otōsan"), true, "ō matches a reading stored with ou");
assert.equal(vocabFoundations.answerMatches(fatherWord, "reading", "オトウサン"), true, "katakana matches a hiragana reading");
assert.equal(vocabFoundations.answerMatches(fatherWord, "reading", "おとーさん"), true, "ー after an o-row kana may stand for う");
assert.equal(vocabFoundations.answerMatches(movieWord, "reading", "ēga"), true, "ē matches a reading stored with ei");
assert.equal(vocabFoundations.answerMatches(coffeeWord, "reading", "kōhī"), true, "macrons match a reading stored with doubled vowels");
assert.equal(vocabFoundations.answerMatches(coffeeWord, "reading", "こーひー"), true, "hiragana with ー matches a katakana reading");
assert.equal(vocabFoundations.answerMatches(coffeeWord, "reading", "こおひい"), true, "spelled-out long vowels match ー in a katakana reading");
assert.equal(vocabFoundations.answerMatches(whatWord, "reading", "なに"), true, "alternate kana readings are accepted");
assert.equal(vocabFoundations.answerVerdict(bigWord, "reading", "おお"), "partial", "a kana prefix is still being typed");
assert.equal(vocabFoundations.answerVerdict(bigWord, "reading", "おおｋ"), "partial", "unconverted IME letters after kana are still being typed");
assert.equal(vocabFoundations.answerMatches(bigWord, "reading", "おおk"), false, "unconverted IME letters are never a complete answer");
assert.equal(vocabFoundations.answerVerdict(bigWord, "reading", "ō"), "partial", "a macron prefix is still being typed");
assert.equal(vocabFoundations.answerVerdict(bigWord, "reading", "oh"), "partial", "a trailing oh may still become a long o");
assert.equal(vocabFoundations.answerVerdict(bigWord, "reading", ""), "empty");
// Different words and misspellings must still fail.
assert.equal(vocabFoundations.answerVerdict(bigWord, "reading", "おき"), "wrong", "a dropped kana vowel is a different word");
assert.equal(vocabFoundations.answerVerdict(bigWord, "reading", "おおきいk"), "wrong", "letters after a complete kana answer are wrong");
assert.equal(vocabFoundations.answerVerdict(bigWord, "reading", "大きい"), "wrong", "the kanji spelling is not a typed reading");
assert.equal(vocabFoundations.answerVerdict(bigWord, "reading", "oukii"), "wrong", "a long vowel does not license other spellings");
assert.equal(vocabFoundations.answerMatches(fatherWord, "reading", "おとおさん"), false, "an おお spelling does not match おう");
assert.equal(vocabFoundations.answerMatches(grandmotherWord, "reading", "おばさん"), false, "おばさん (aunt) is not おばあさん (grandmother)");
assert.equal(vocabFoundations.answerMatches(auntWord, "reading", "obāsan"), false, "obāsan (grandmother) is not obasan (aunt)");
assert.equal(vocabFoundations.answerMatches(uncleWord, "reading", "ojīsan"), false, "ojīsan (grandfather) is not ojisan (uncle)");
assert.equal(vocabFoundations.answerMatches(movieWord, "reading", "eega"), false, "macron leniency does not extend to unmarked spellings");
const toKatakana = (text) => text.replace(/[ぁ-ゖ]/g, (kana) => String.fromCharCode(kana.charCodeAt(0) + 0x60));
const withMacrons = (romaji) => romaji
  .replace(/ou|oo/g, "ō").replace(/ee|ei/g, "ē").replace(/aa/g, "ā").replace(/ii/g, "ī").replace(/uu/g, "ū");
for (const word of vocabFoundations.ALL_WORDS) {
  for (const kana of [word.kana, ...word.alternateReadings]) {
    assert.ok(vocabFoundations.answerMatches(word, "reading", kana), `${word.id} accepts its kana ${kana}`);
    assert.ok(vocabFoundations.answerMatches(word, "reading", toKatakana(kana)), `${word.id} accepts katakana for ${kana}`);
  }
  for (const romaji of word.romaji) {
    assert.ok(vocabFoundations.answerMatches(word, "reading", romaji), `${word.id} accepts ${romaji}`);
    assert.ok(vocabFoundations.answerMatches(word, "reading", withMacrons(romaji)), `${word.id} accepts ${withMacrons(romaji)}`);
  }
}
const nihonWord = kanjiFoundation.entryByCharacter("日").words.find((word) => kanjiFoundation.visibleWord(word) === "日本");
assert.equal(kanjiFoundation.readingMatches(nihonWord, "にほん"), true, "kanji reading prompts accept hiragana");
assert.equal(kanjiFoundation.readingMatches(nihonWord, "ニホン"), true, "kanji reading prompts accept katakana");
assert.equal(kanjiFoundation.readingMatches(nihonWord, "にち"), false, "kanji reading prompts still reject a disconnected reading in kana");
const schoolWord = kanjiFoundation.entryByCharacter("学").words.find((word) => word.romaji.includes("gakkou"));
assert.ok(schoolWord, "the 学 entry includes 学校");
assert.equal(kanjiFoundation.readingMatches(schoolWord, "gakkō"), true, "kanji reading prompts accept macrons");
assert.equal(kanjiFoundation.readingMatches(schoolWord, "gakō"), false, "a dropped small tsu still fails with a macron");
assert.equal(vocabPresentation.directionCopy("reading").label, "Type the reading in kana or romaji");
assert.match(vocabPresentation.directionCopy("flexible").label, /kana, or romaji/);
assert.ok(vocabEngine.DEFAULT_SETTINGS);
assert.equal(startupSettings.STARTUP_ITEM_NAME, "Skoura");
assert.equal(
  startupSettings.startupShortcutPath("C:\\Users\\Learner\\AppData\\Roaming"),
  path.join("C:\\Users\\Learner\\AppData\\Roaming", "Microsoft", "Windows", "Start Menu", "Programs", "Startup", "Skoura.lnk")
);
assert.equal(startupSettings.quoteWindowsArgument("--hidden"), "--hidden");
assert.equal(
  startupSettings.shortcutArgumentString(["C:\\Study Apps\\Skoura", "--hidden"]),
  '"C:\\Study Apps\\Skoura" --hidden'
);

assert.equal(taskEngine.isValidDateKey("2026-13-01"), false);
assert.equal(taskEngine.isValidDateKey("2026-12-01"), true);
assert.equal(taskEngine.isValidDateKey("2026-02-30"), false, "Impossible calendar dates are not date keys.");

const appDir = path.resolve(__dirname, "..");
const packageJson = JSON.parse(fs.readFileSync(path.join(appDir, "package.json"), "utf8"));
assert.equal(packageJson.productName, "Skoura");
assert.ok(fs.existsSync(path.join(appDir, "src", "styles", "shell.css")));
assert.ok(fs.existsSync(path.join(appDir, "src", "styles", "dashboard.css")));
for (const stylesheet of [
  "primitives.css", "today.css", "kana.css", "vocab-drill.css", "anki-repair.css",
  "anki-stats.css", "grammar.css", "profile.css", "settings.css"
]) {
  assert.ok(fs.existsSync(path.join(appDir, "src", "styles", stylesheet)), `${stylesheet} must exist.`);
}
assert.ok(fs.existsSync(path.join(appDir, "src", "styles", "responsive.css")));
for (const controller of [
  "today-controller.js", "kana-controller.js", "vocab-drill-controller.js",
  "anki-repair-controller.js", "anki-stats-controller.js", "grammar-controller.js",
  "profile-controller.js", "settings-controller.js"
]) {
  assert.ok(fs.existsSync(path.join(appDir, "src", "renderer", controller)), `${controller} must exist.`);
}

// ============================================================================
// anki-review-count.js — counting unique cards/attempts in a review window
// ============================================================================
{
  const reviewsByCard = {
    "101": [{ id: 1000 }, { id: 2000 }, { id: 50 }], // 50 is before the window
    "102": [{ id: 1500 }, { id: 1500 }], // same card reviewed twice inside the window
    "103": "not-an-array" // malformed input for one card must not break the rest
  };
  const counted = ankiReviewCount.countUniqueReviewsInRange(reviewsByCard, 1000, 2000);
  assert.equal(counted.uniqueCards, 2, "cards 101 and 102 each have at least one review in range");
  assert.equal(counted.attempts, 4, "two from card 101 plus two from card 102");
  assert.deepEqual(counted.cardIds.sort((a, b) => a - b), [101, 102]);
}
{
  // The +2000ms grace period exists so a review completed right as the
  // session boundary passes is not silently dropped.
  const justInside = ankiReviewCount.countUniqueReviewsInRange({ "1": [{ id: 3500 }] }, 1000, 1500);
  assert.equal(justInside.attempts, 1, "a review exactly at endedAt + 2000ms still counts");
  const justOutside = ankiReviewCount.countUniqueReviewsInRange({ "1": [{ id: 3501 }] }, 1000, 1500);
  assert.equal(justOutside.attempts, 0, "one millisecond past the grace period is excluded");
}
assert.deepEqual(ankiReviewCount.countUniqueReviewsInRange(null, 0, 100), { uniqueCards: 0, attempts: 0, cardIds: [] });
assert.deepEqual(ankiReviewCount.countUniqueReviewsInRange({}, 0, 100), { uniqueCards: 0, attempts: 0, cardIds: [] });

// ============================================================================
// anki-registry.js — locating Anki via the Windows registry
// ============================================================================
assert.equal(
  ankiRegistry.expandEnvironment("%ProgramFiles%\\Anki\\anki.exe", { ProgramFiles: "C:\\Program Files" }),
  "C:\\Program Files\\Anki\\anki.exe"
);
assert.equal(
  ankiRegistry.expandEnvironment("%programfiles%\\Anki", { ProgramFiles: "C:\\Program Files" }),
  "C:\\Program Files\\Anki",
  "environment variable lookup is case-insensitive"
);
assert.equal(
  ankiRegistry.expandEnvironment("%NOPE%\\Anki", {}),
  "%NOPE%\\Anki",
  "an unresolvable variable is left untouched rather than collapsing to an empty string"
);

assert.deepEqual(
  ankiRegistry.parseRegistryValue("\nHKEY_CURRENT_USER\\...\n    (Default)    REG_SZ    C:\\Anki\\anki.exe\n"),
  { type: "REG_SZ", value: "C:\\Anki\\anki.exe" }
);
assert.deepEqual(
  ankiRegistry.parseRegistryValue("    (Default)    REG_EXPAND_SZ    %ProgramFiles%\\Anki\\anki.exe\n"),
  { type: "REG_EXPAND_SZ", value: "%ProgramFiles%\\Anki\\anki.exe" }
);
assert.equal(ankiRegistry.parseRegistryValue(""), null);
assert.equal(ankiRegistry.parseRegistryValue("no matching line here"), null);

assert.equal(
  ankiRegistry.executableFromCommand('"C:\\Program Files\\Anki\\anki.exe" "%1"'),
  "C:\\Program Files\\Anki\\anki.exe"
);
assert.equal(ankiRegistry.executableFromCommand("C:\\Anki\\anki.exe %1"), "C:\\Anki\\anki.exe");
assert.equal(ankiRegistry.executableFromCommand("C:\\Anki\\anki.exe"), "C:\\Anki\\anki.exe");
assert.equal(ankiRegistry.executableFromCommand(""), null);
assert.equal(
  ankiRegistry.executableFromCommand('"unterminated'),
  null,
  "an unterminated quote must not silently succeed with a truncated path"
);

// pathFromRegistryOutput is the actual security boundary: a hijacked file
// association pointing anywhere other than anki.exe must be rejected.
assert.equal(
  ankiRegistry.pathFromRegistryOutput('    (Default)    REG_SZ    "C:\\Anki\\anki.exe"\n', "path"),
  "C:\\Anki\\anki.exe"
);
assert.equal(
  ankiRegistry.pathFromRegistryOutput('    (Default)    REG_SZ    "C:\\Anki\\notepad.exe" "%1"\n', "command"),
  null,
  "a command line resolving to anything other than anki.exe must be rejected"
);
assert.equal(
  ankiRegistry.pathFromRegistryOutput(
    '    (Default)    REG_EXPAND_SZ    "%ProgramFiles%\\Anki\\anki.exe" "%1"\n',
    "command",
    { ProgramFiles: "C:\\Program Files" }
  ),
  "C:\\Program Files\\Anki\\anki.exe"
);
assert.equal(ankiRegistry.pathFromRegistryOutput("", "path"), null);

// ============================================================================
// vocab-engine.js — the repair-queue eligibility/recovery/prescription logic
// ============================================================================
const vocabCard = (overrides = {}) => ({
  cardId: 1,
  deckName: "Kaishi 1.5k",
  modelName: "Basic",
  tags: [],
  display: "難しい",
  answer: "difficult",
  fields: {},
  media: [],
  classification: "first-pass-miss",
  score: 5,
  lapses: 0,
  misses: 1,
  hard: 0,
  slow: 0,
  matureLapses: 0,
  lifetimeLapses: 0,
  troubleDates: new Set(["2026-01-05"]),
  verifiedRecovered: false,
  ...overrides
});

// -- eligibilityForCard --------------------------------------------------------
assert.equal(vocabEngine.eligibilityForCard(vocabCard(), {}).eligible, true, "a plain vocabulary-deck card is eligible by default");
assert.equal(
  vocabEngine.eligibilityForCard(vocabCard(), { includedDecks: ["Some Other Deck"] }).eligible,
  false,
  "a deck filter that does not match must exclude the card"
);
assert.equal(
  vocabEngine.eligibilityForCard(vocabCard(), { includedDecks: ["kaishi 1.5k"] }).eligible,
  true,
  "deck matching is case-insensitive"
);
assert.equal(
  vocabEngine.eligibilityForCard(vocabCard({ modelName: "Cloze" }), { includedModels: ["Basic"] }).eligible,
  false
);
assert.equal(
  vocabEngine.eligibilityForCard(vocabCard({ display: "" }), {}).reason,
  "No term field",
  "a card with no usable term is never eligible, regardless of filters"
);
assert.equal(
  vocabEngine.eligibilityForCard(vocabCard({ answer: "" }), {}).reason,
  "No answer field"
);
assert.equal(
  vocabEngine.eligibilityForCard(vocabCard({ display: "a".repeat(101) }), {}).reason,
  "Cue looks like a sentence",
  "an overlong cue is treated as a sentence card, not vocabulary"
);
{
  // A grammar-flavoured note type is excluded even sitting in a vocab deck...
  const grammarModel = vocabCard({ modelName: "Grammar Pattern" });
  assert.equal(vocabEngine.eligibilityForCard(grammarModel, {}).reason, "Likely non-vocabulary card");
  // ...unless the learner explicitly opted that note type in on purpose.
  assert.equal(
    vocabEngine.eligibilityForCard(grammarModel, { includedModels: ["Grammar Pattern"] }).eligible,
    true,
    "explicitly including a note type overrides the automatic non-vocab guess"
  );
}
{
  // A deck-level non-vocab hint alone must not exclude a card that has an
  // explicit vocabulary field shape (term + meaning fields present).
  const explicitShape = vocabCard({
    deckName: "Grammar Deck",
    modelName: "Basic",
    fields: { Expression: "難しい", Meaning: "difficult" }
  });
  assert.equal(
    vocabEngine.eligibilityForCard(explicitShape, {}).eligible,
    true,
    "explicit term/meaning fields override a merely deck-level non-vocab hint"
  );
}
assert.equal(
  vocabEngine.eligibilityForCard(vocabCard({ tags: ["suspend"] }), { excludeTags: ["suspend"] }).reason,
  "Tag filter"
);
assert.equal(
  vocabEngine.eligibilityForCard(vocabCard({ tags: ["misc"] }), { includeTags: ["vocab"] }).eligible,
  false,
  "an include-tag filter with no matching tag must exclude the card"
);
assert.equal(
  vocabEngine.eligibilityForCard(vocabCard({ tags: ["vocab"] }), { includeTags: ["vocab"] }).eligible,
  true
);

// -- recoveryStateForCard: the confirmation state machine --------------------
const NOW = new Date(2026, 0, 10, 12, 0, 0).getTime();
const DAY_MS = 86400000;
{
  const recovered = vocabEngine.recoveryStateForCard(
    vocabCard({ verifiedRecovered: true, lastReviewedAt: NOW }),
    null,
    NOW
  );
  assert.equal(recovered.state, vocabEngine.RECOVERY_STATES.CONFIRMED_RECOVERED, "Anki-verified recovery with no local practice is confirmed outright");
}
{
  const untouched = vocabEngine.recoveryStateForCard(vocabCard({ verifiedRecovered: false }), null, NOW);
  assert.equal(untouched.state, vocabEngine.RECOVERY_STATES.NEEDS_REPAIR, "a weak card with no practice history needs repair");
}
{
  // Local practice happened today, nothing has contradicted it yet, and it is
  // not yet confident/confirmed: reads as practised today, not repaired.
  const local = { lastPractisedAt: NOW - 3600000, lastPractisedDate: vocabEngine.cleanText(""), lastOutcome: "shaky" };
  local.lastPractisedDate = new Date(NOW).toISOString().slice(0, 10);
  const practisedToday = vocabEngine.recoveryStateForCard(vocabCard(), local, NOW);
  assert.equal(practisedToday.state, vocabEngine.RECOVERY_STATES.PRACTISED_TODAY);
}
{
  // The same local practice, viewed a week later with nothing since: local
  // practice alone does not stay valid forever without an Anki review.
  const staleLocal = { lastPractisedAt: NOW - 3600000, lastPractisedDate: new Date(NOW).toISOString().slice(0, 10), lastOutcome: "shaky" };
  const laterNow = NOW + 7 * DAY_MS;
  const wentStale = vocabEngine.recoveryStateForCard(vocabCard(), staleLocal, laterNow);
  assert.equal(wentStale.state, vocabEngine.RECOVERY_STATES.NEEDS_REPAIR, "stale local practice with no Anki confirmation reverts to needs-repair");
}
{
  // A later Anki review that was itself troubled must undo local practice,
  // even if the local rep looked successful.
  const local = { lastPractisedAt: NOW - 3600000, lastPractisedDate: new Date(NOW).toISOString().slice(0, 10), lastOutcome: "confident" };
  const cardWithLaterTrouble = vocabCard({
    reviewHistory: [{ reviewedAt: NOW + 1000, troubled: true }]
  });
  const undone = vocabEngine.recoveryStateForCard(cardWithLaterTrouble, local, NOW + 2000);
  assert.equal(undone.state, vocabEngine.RECOVERY_STATES.NEEDS_REPAIR, "a later troubled Anki review overrides a confident local practice");
}
{
  // A confident local rep with no later trouble reads as awaiting Anki's
  // own confirmation, not as fully recovered on the strength of self-report.
  const local = { lastPractisedAt: NOW - 3600000, lastPractisedDate: new Date(NOW - DAY_MS).toISOString().slice(0, 10), lastOutcome: "confident" };
  const awaiting = vocabEngine.recoveryStateForCard(vocabCard(), local, NOW);
  assert.equal(awaiting.state, vocabEngine.RECOVERY_STATES.AWAITING_CONFIRMATION);
}
{
  // verifiedRecovered from a stale Anki analysis must not override a NEWER,
  // still-unconfirmed local repair attempt.
  const local = { lastPractisedAt: NOW, lastPractisedDate: new Date(NOW).toISOString().slice(0, 10), lastOutcome: "confident" };
  const staleVerified = vocabCard({ verifiedRecovered: true, lastReviewedAt: NOW - DAY_MS });
  const result = vocabEngine.recoveryStateForCard(staleVerified, local, NOW);
  assert.notEqual(
    result.state,
    vocabEngine.RECOVERY_STATES.CONFIRMED_RECOVERED,
    "a verifiedRecovered flag from before the latest local practice is not current proof"
  );
}

// -- prescriptionForCard -------------------------------------------------------
assert.equal(
  vocabEngine.prescriptionForCard(vocabCard({ troubleDates: new Set(["2026-01-01", "2026-01-02"]) }), "mixed", {}).id,
  "deep-repair"
);
assert.equal(
  vocabEngine.prescriptionForCard(vocabCard({ troubleDates: new Set(), matureLapses: 1 }), "mixed", {}).id,
  "memory-rebuild"
);
assert.equal(
  vocabEngine.prescriptionForCard(vocabCard({ troubleDates: new Set(), misses: 0, lapses: 0, slow: 1 }), "mixed", {}).id,
  "fluency-pass"
);
assert.equal(
  vocabEngine.prescriptionForCard(vocabCard({ troubleDates: new Set(), misses: 0 }), "reading", {}).id,
  "reading-repair"
);
assert.equal(
  vocabEngine.prescriptionForCard(vocabCard({ troubleDates: new Set(), misses: 0 }), "production", {}).id,
  "context-repair"
);
assert.match(
  vocabEngine.prescriptionForCard(
    vocabCard({ troubleDates: new Set(), misses: 0 }),
    "mixed",
    { state: vocabEngine.RECOVERY_STATES.AWAITING_CONFIRMATION }
  ).summary,
  /repaired this once/i,
  "the meaning-repair summary acknowledges an already-completed local repair"
);

// -- summarisePracticeResults: worst outcome must survive a lucky retry ------
{
  const stayedForgot = vocabEngine.summarisePracticeResults([
    { key: "k1", outcome: "confident" },
    { key: "k1", outcome: "forgot" }
  ])[0];
  assert.equal(stayedForgot.outcome, "forgot", "the worse of the two attempts is what is recorded");
  assert.equal(stayedForgot.recoveredOnRetry, false);
}
{
  const recoveredOnRetry = vocabEngine.summarisePracticeResults([
    { key: "k2", outcome: "forgot" },
    { key: "k2", outcome: "confident" }
  ])[0];
  assert.equal(recoveredOnRetry.outcome, "forgot", "a confident retry does not erase an earlier miss");
  assert.equal(recoveredOnRetry.improvedOnRetry, true);
  assert.equal(recoveredOnRetry.recoveredOnRetry, true, "but the retry is still visible as a recovery signal");
}

// -- buildPracticeQueue: ordering, capping, and excluding non-needs-repair ---
{
  const weakCard = (id, score, extra = {}) => vocabCard({ cardId: id, deckName: "Kaishi 1.5k", display: `word${id}`, score, ...extra });
  const lifetimeAnalysis = {
    rankedCards: [
      weakCard(1, 5),
      weakCard(2, 20),
      weakCard(3, 10),
      weakCard(4, 1, { verifiedRecovered: true, lastReviewedAt: NOW }), // must be excluded
      weakCard(5, 15),
      weakCard(6, 8),
      weakCard(7, 12)
    ],
    recurringCards: []
  };
  const queue = vocabEngine.buildPracticeQueue(lifetimeAnalysis, { queueSize: 10 }, [], {}, NOW);
  assert.ok(queue.every((item) => item.cardId !== 4), "a confirmed-recovered card must never appear in the practice queue");
  assert.equal(queue.length, 6, "all 6 eligible needs-repair candidates are queued when under the cap");
  const scores = queue.map((item) => item.score);
  assert.ok(scores.every((value, index) => index === 0 || scores[index - 1] >= value), "the queue is sorted by score, highest first");
  // queueSize only accepts the whitelisted values (5, 10, 20); anything else
  // falls back to the default of 10.
  const capped = vocabEngine.buildPracticeQueue(lifetimeAnalysis, { queueSize: 5 }, [], {}, NOW);
  assert.equal(capped.length, 5, "the queue respects queueSize even when more candidates are eligible");
}

// ============================================================================
// routine-presets.js: the daily routine presets that replaced the challenge
// ============================================================================
{
  const choice = (tier, extra = {}) => ({ level: "N5", tier, knowsKana: false, usesAnki: true, ...extra });
  const summary = (value) => routinePresets.previewRoutine(value).map((line) => `${line.slot}:${line.amount}`);

  assert.deepEqual(routinePresets.TIERS.map((tier) => `${tier.id}:${tier.minutes}`), ["light:15", "steady:30", "intensive:60"]);
  // The Vocab deck is the day's cards on every tier.
  assert.deepEqual(summary(choice("light")), ["kana:5 min", "vocab:today’s cards", "anki:10 new words"], "Light is kana, the Vocab deck and Anki");
  assert.deepEqual(summary(choice("steady")), ["kana:10 min", "vocab:today’s cards", "grammar:1 lesson", "anki:15 new words"], "Steady adds a grammar lesson");
  assert.deepEqual(summary(choice("intensive")), [
    "kana:15 min", "vocab:today’s cards", "grammar:2 lessons", "kanji:reviews + lessons", "anki:20 new words"
  ], "Intensive adds kanji and a second grammar lesson");
  const deckTask = routinePresets.buildRoutineTasks(choice("steady"), "2026-10-16").find((task) => task.type === "vocab");
  assert.equal(deckTask.title, "Study Today's N5 Vocab Cards");
  assert.equal(deckTask.durationMinutes, null, "the deck task has no timer");
  assert.match(deckTask.notes, /ticks itself off/);
  const intensiveGrammar = routinePresets.buildRoutineTasks(choice("intensive"), "2026-10-16")
    .find((task) => task.type === "grammar");
  assert.equal(intensiveGrammar.title, "Complete Two Grammar Lessons");
  assert.match(intensiveGrammar.notes, /open Grammar Lessons/);
  assert.match(intensiveGrammar.notes, /when the lessons are done/);
  assert.ok(
    ["light", "steady", "intensive"].every((tier) => (
      routinePresets.buildRoutineTasks(choice(tier), "2026-10-16").every((task) => task.type !== "reading")
    )),
    "no routine tier adds a reading task"
  );

  // Knowing kana leaves the kana drills out; the Vocab deck stays one task.
  for (const tier of ["light", "steady", "intensive"]) {
    const withKana = routinePresets.buildRoutineTasks(choice(tier), "2026-10-16");
    const knowsKana = routinePresets.buildRoutineTasks(choice(tier, { knowsKana: true }), "2026-10-16");
    assert.ok(!knowsKana.some((task) => task.type === "kana"), `${tier}: knowing kana drops the kana task`);
    assert.equal(knowsKana.filter((task) => task.type === "vocab").length, 1, `${tier}: one Vocab deck task`);
    assert.equal(knowsKana.length, withKana.length - 1, `${tier}: only the kana task goes`);
  }

  // A saved task from the old timed Vocab practice becomes a deck task.
  const oldVocab = taskEngine.normaliseTask({ id: "v", type: "vocab", title: "Practice N5 Vocab for 10 Minutes", durationMinutes: 10, date: "2026-10-16" }, "2026-10-16");
  assert.deepEqual([oldVocab.title, oldVocab.durationMinutes], ["Study Today's N5 Vocab Cards", null]);
  assert.equal(taskEngine.normaliseTask({ id: "v2", type: "vocab", title: "Learn Today's Vocab", date: "2026-10-16" }, "2026-10-16").title, "Study Today's Vocab Cards");
  assert.equal(taskEngine.normaliseTask({ id: "v3", type: "vocab", title: "My word list", date: "2026-10-16" }, "2026-10-16").title, "My word list", "a learner's own title stays");

  // Anki is optional, and its goal is a number of new words.
  for (const tier of ["light", "steady", "intensive"]) {
    assert.ok(
      !routinePresets.buildRoutineTasks(choice(tier, { usesAnki: false }), "2026-10-16").some((task) => task.type === "anki"),
      `${tier}: no Anki task for a learner who does not use Anki`
    );
  }
  assert.deepEqual(["light", "steady", "intensive"].map((tier) => {
    const anki = routinePresets.buildRoutineTasks(choice(tier), "2026-10-16").find((task) => task.type === "anki");
    assert.equal(anki.ankiMode, "new-words");
    assert.equal(anki.durationMinutes, null);
    const stored = taskEngine.normaliseTask(JSON.parse(JSON.stringify(anki)));
    assert.equal(stored.ankiMode, "new-words");
    assert.match(taskEngine.taskMeta(stored), new RegExp(`${anki.cardGoal} new words`));
    return stored.cardGoal;
  }), [10, 15, 20]);

  // Routine tasks are ordinary daily tasks, marked so they can be told apart.
  const steady = routinePresets.buildRoutineTasks(choice("steady"), "2026-10-16", 7);
  assert.deepEqual(steady.map((task) => task.order), [7, 8, 9, 10], "routine tasks follow the learner's own tasks");
  steady.forEach((task) => {
    assert.equal(task.routinePreset, "steady", "a routine task carries its tier");
    assert.equal(task.repeat, "daily");
    assert.equal(task.date, "2026-10-16");
    assert.ok(task.title.length <= 60 && task.notes, "a routine task has a title that fits and plain notes");
    assert.ok(!`${task.title}${task.notes}`.includes(String.fromCharCode(0x2014)), "routine tasks contain no em dashes");
    assert.ok(!task.planDefault, "a routine task is not an old Starter Routine task");
    const stored = taskEngine.normaliseTask(JSON.parse(JSON.stringify(task)), "2026-10-16", 0);
    assert.equal(stored.routinePreset, "steady", "the routine marker survives a save and reload");
    assert.equal(routinePresets.isRoutineTask(stored), true);
  });
  assert.equal(new Set(steady.map((task) => task.id)).size, steady.length, "routine task ids are unique");
  assert.equal(
    taskEngine.normaliseTask({ id: "own", title: "Own", date: "2026-10-16" }, "2026-10-16").routinePreset,
    null,
    "the learner's own tasks carry no routine marker"
  );
  assert.equal(routinePresets.isRoutineTask({ id: "own" }), false);

  // Levels are data: N5 is offered, and N4 to N1 show as coming soon but cannot be chosen.
  assert.deepEqual(
    routinePresets.LEVELS.map((level) => `${level.id}:${routinePresets.levelAvailable(level.id)}`),
    ["N5:true", "N4:false", "N3:false", "N2:false", "N1:false"]
  );
  assert.equal(routinePresets.normaliseChoice({ level: "N4", tier: "light" }), null, "an unavailable level is not a routine");
  assert.equal(routinePresets.normaliseChoice({ level: "N5", tier: "extreme" }), null, "an unknown tier is not a routine");
  assert.deepEqual(routinePresets.buildRoutineTasks({ level: "N4", tier: "light" }, "2026-10-16"), []);
  assert.deepEqual(
    routinePresets.normaliseChoice({ level: "N5", tier: "light", knowsKana: "yes", usesAnki: true, extra: 1 }),
    { level: "N5", tier: "light", knowsKana: false, usesAnki: true }
  );
  assert.equal(routinePresets.describeRoutine(null).title, "Off");
  assert.equal(routinePresets.describeRoutine(choice("steady")).title, "SJP-5 · Steady, about 30 min a day");
}

// "Use Anki with Skoura": a saved answer wins; otherwise any sign of Anki use
// turns it on, and with none the answer is left undecided (null).
{
  const today = "2026-12-04";
  const resolve = (extra = {}) => routinePresets.resolveUsesAnki({ todayKey: today, ...extra });
  assert.equal(resolve({ saved: false, sessionCount: 40 }), false, "a saved off wins over history");
  assert.equal(resolve({ saved: true }), true, "a saved on stays on");
  assert.equal(resolve(), null, "nothing to go by is undecided");
  assert.equal(resolve({ saved: "yes" }), null, "only a real boolean counts as saved");
  assert.equal(resolve({ routine: { usesAnki: true } }), true, "the routine's Anki box");
  assert.equal(resolve({ routine: { usesAnki: false } }), null);
  assert.equal(resolve({ tasks: [{ type: "anki", date: "2026-11-01" }] }), true, "an Anki task on Today");
  assert.equal(resolve({ tasks: [{ type: "anki", date: "2026-11-01", retiredOn: "2026-11-20" }] }), null, "a retired Anki task is not use");
  assert.equal(resolve({ tasks: [{ type: "anki", date: "2026-11-01", retiredOn: "2026-12-10" }] }), true, "retiring later still counts today");
  assert.equal(resolve({ tasks: [{ type: "kana", date: "2026-11-01" }] }), null);
  assert.equal(resolve({ sessionCount: 1 }), true, "saved Anki sessions");
  assert.equal(resolve({ captureSeen: true }), true, "AnkiConnect once answered");
  assert.equal(resolve({ activeSession: { taskId: "a" } }), true, "an Anki session running");
}

// Reading Practice was removed. Saved reading tasks become general study tasks
// with the same title and notes, and a routine one leaves the routine.
{
  const today = "2026-10-16";
  assert.equal(
    taskEngine.normaliseTask({ id: "r", title: "Read", type: "reading", date: today }, today).type,
    "general",
    "a reading task is no longer a known task type"
  );
  assert.ok(!taskEngine.TASK_TEMPLATES.some((template) => template.type === "reading" || /reading round/i.test(template.label)));

  const notes = ["1. Read the passage.", "2. Check the answers."].join("\n");
  const own = { id: "own-reading", title: "Read a Graded Reader", notes, type: "reading", date: "2026-10-01", repeat: "daily" };
  const routineWithHistory = {
    id: "routine-reading", title: "Read One N5 Passage", notes, type: "reading",
    date: "2026-10-10", repeat: "daily", routinePreset: "intensive"
  };
  const routineStartingLater = {
    id: "routine-reading-new", title: "Read One N5 Passage", notes, type: "reading",
    date: "2026-10-20", repeat: "daily", routinePreset: "intensive"
  };
  const routineAlreadyRetired = {
    id: "routine-reading-old", title: "Read One N5 Passage", type: "reading",
    date: "2026-09-01", repeat: "daily", routinePreset: "steady", retiredOn: "2026-09-20"
  };
  const kana = { id: "routine-kana", title: "Do Kana Drills for 15 Minutes", type: "kana", date: "2026-10-10", repeat: "daily", routinePreset: "intensive" };
  const record = {
    tasks: [own, routineWithHistory, routineStartingLater, routineAlreadyRetired, kana],
    completions: {
      [taskEngine.completionKey("own-reading", "2026-10-05")]: true,
      [taskEngine.completionKey("routine-reading", "2026-10-12")]: true
    },
    completionDetails: {},
    logs: {},
    taskDispositions: {}
  };
  const completionsBefore = JSON.stringify(record.completions);

  assert.equal(routinePresets.retireReadingTasks(record, today), true);
  const byId = Object.fromEntries(record.tasks.map((task) => [task.id, task]));
  assert.deepEqual(Object.keys(byId), ["own-reading", "routine-reading", "routine-reading-old", "routine-kana"],
    "a routine reading task with no history that has not started yet is removed");
  assert.equal(byId["own-reading"].type, "general", "the learner's own reading task becomes a general task");
  assert.equal(byId["own-reading"].title, "Read a Graded Reader");
  assert.equal(byId["own-reading"].notes, notes);
  assert.equal(byId["own-reading"].retiredOn, undefined, "the learner's own task keeps running");
  assert.equal(byId["routine-reading"].type, "general", "a routine reading task becomes a general task");
  assert.equal(byId["routine-reading"].title, "Read One N5 Passage");
  assert.equal(byId["routine-reading"].notes, notes);
  assert.equal(byId["routine-reading"].retiredOn, today, "a routine reading task with history is retired from today");
  assert.equal(taskEngine.taskOccursOn(byId["routine-reading"], "2026-10-12"), true, "earlier days still show it");
  assert.equal(taskEngine.taskOccursOn(byId["routine-reading"], today), false);
  assert.equal(byId["routine-reading-old"].type, "general");
  assert.equal(byId["routine-reading-old"].retiredOn, "2026-09-20", "an already retired task keeps its retirement date");
  assert.deepEqual(byId["routine-kana"], kana, "other routine tasks are untouched");
  assert.equal(JSON.stringify(record.completions), completionsBefore, "completions are kept");

  const normalised = record.tasks.map((task, index) => taskEngine.normaliseTask(task, today, index));
  assert.equal(normalised[0].type, "general");
  assert.equal(normalised[1].retiredOn, today, "the retirement survives normalisation");
  assert.equal(routinePresets.retireReadingTasks(record, today), false, "running it again changes nothing");
  assert.equal(routinePresets.retireReadingTasks({ tasks: [own] }, today), true, "an old backup without per-day records still upgrades");
  assert.equal(routinePresets.retireReadingTasks({}, today), false);

  // A routine reading task that started earlier but has no history is retired, not removed.
  const started = { tasks: [{ ...routineStartingLater, date: "2026-10-12" }] };
  routinePresets.retireReadingTasks(started, today);
  assert.equal(started.tasks.length, 1);
  assert.equal(started.tasks[0].retiredOn, today);
}

// A retired routine task keeps showing on the days it ran, and not after.
{
  const retired = { id: "r", date: "2026-10-01", repeat: "daily", retiredOn: "2026-10-16" };
  assert.equal(taskEngine.taskOccursOn(retired, "2026-10-15"), true);
  assert.equal(taskEngine.taskOccursOn(retired, "2026-10-16"), false);
  assert.equal(taskEngine.normaliseTask({ ...retired, title: "R" }, "2026-10-16").retiredOn, "2026-10-16");
  assert.equal(taskEngine.normaliseTask({ ...retired, title: "R", retiredOn: "soon" }, "2026-10-16").retiredOn, null);
}

// Changing or turning off the routine in Settings never touches the
// learner's own tasks and keeps every past completion.
{
  const today = "2026-10-16";
  const own = { id: "own", title: "My Genki homework", type: "general", date: "2026-10-01", repeat: "daily", order: 0 };
  const ownOnce = { id: "own-once", title: "Book a lesson", type: "general", date: today, repeat: "none", order: 1 };
  const light = routinePresets.buildRoutineTasks({ level: "N5", tier: "light", knowsKana: false, usesAnki: false }, "2026-10-10", 2);
  const record = {
    tasks: [own, ownOnce, ...light],
    completions: {
      [taskEngine.completionKey("own", today)]: true,
      [taskEngine.completionKey(light[0].id, "2026-10-12")]: true,
      [taskEngine.completionKey(light[0].id, today)]: true
    },
    completionDetails: { [taskEngine.completionKey(light[0].id, "2026-10-12")]: { method: "manual" } },
    logs: {},
    notified: {},
    taskDispositions: {},
    routine: { level: "N5", tier: "light", knowsKana: false, usesAnki: false }
  };
  const ownBefore = JSON.stringify([own, ownOnce]);
  const historyBefore = JSON.stringify({ completions: record.completions, completionDetails: record.completionDetails });
  const ownTasksNow = () => JSON.stringify(record.tasks.filter((task) => !task.routinePreset));
  const occurs = (dateKey) => record.tasks.filter((task) => taskEngine.taskOccursOn(task, dateKey)).map((task) => task.title);
  const store = accountabilityStore.createAccountabilityStore(record, { isLogMet: logbook.isLogMet });

  const steadyChoice = { level: "N5", tier: "steady", knowsKana: false, usesAnki: true };
  const change = routinePresets.planRoutineChange(record, routinePresets.buildRoutineTasks(steadyChoice, today, 9), today);
  assert.deepEqual(change.completedToday.map((task) => task.id), [light[0].id], "a routine task done today needs confirmation before it leaves");
  // The Vocab deck task is the same on every tier, so it stays; the others,
  // with past days, are retired, not deleted.
  const lightDeck = light.find((task) => task.type === "vocab");
  assert.deepEqual([...change.retire].sort(), light.filter((task) => task !== lightDeck).map((task) => task.id).sort(), "routine tasks with past days are retired, not deleted");
  store.applyRoutineChange(routinePresets.normaliseChoice(steadyChoice), change, today);
  assert.equal(ownTasksNow(), ownBefore, "the learner's own tasks are untouched by a tier change");
  assert.equal(
    JSON.stringify({ completions: record.completions, completionDetails: record.completionDetails }),
    historyBefore,
    "past and today's completions stay"
  );
  assert.deepEqual(record.routine, steadyChoice, "the new routine choice is saved");
  assert.ok(occurs("2026-10-12").includes(light[0].title), "earlier days still show the old routine task");
  assert.ok(!occurs(today).includes(light[0].title), "the old routine task leaves today's list");
  assert.deepEqual(
    occurs(today).filter((title) => title !== own.title && title !== ownOnce.title).sort(),
    routinePresets.buildRoutineTasks(steadyChoice, today).map((task) => task.title).sort(),
    "today shows exactly the new routine next to the learner's tasks"
  );

  // Unticking "I use Anki" keeps the tasks that did not change, so their
  // completion today still counts, and removes the Anki task that never ran.
  const steadyKana = record.tasks.find((task) => task.routinePreset && task.type === "kana" && !task.retiredOn);
  record.completions[taskEngine.completionKey(steadyKana.id, today)] = true;
  const noAnki = { ...steadyChoice, usesAnki: false };
  const toggle = routinePresets.planRoutineChange(record, routinePresets.buildRoutineTasks(noAnki, today, 20), today);
  assert.equal(toggle.add.length, 0, "nothing new is added when only Anki is turned off");
  assert.ok(toggle.keep.some((entry) => entry.id === steadyKana.id), "the unchanged kana task is kept");
  assert.equal(toggle.completedToday.length, 0, "no finished task leaves, so nothing needs confirming");
  // A routine Vocab task saved from the old timed practice (once spelled
  // "Practise") loads as the deck task, and still matches the routine.
  const oldSpelling = record.tasks.filter((task) => task.routinePreset && !task.retiredOn).map((task) => (task.type === "vocab"
    ? taskEngine.normaliseTask({ ...task, title: "Practise N5 Vocab for 10 Minutes", durationMinutes: 10 }, today)
    : task));
  assert.ok(oldSpelling.some((task) => task.type === "vocab" && task.title === "Study Today's N5 Vocab Cards"), "the old Vocab title loads as the deck task");
  const respelled = routinePresets.planRoutineChange({ ...record, tasks: oldSpelling }, routinePresets.buildRoutineTasks(steadyChoice, today, 30), today);
  assert.equal(respelled.add.length, 0, "an old Vocab routine task still matches the routine");
  assert.equal(toggle.remove.length, 1, "the Anki task added today with no history is removed outright");
  store.applyRoutineChange(routinePresets.normaliseChoice(noAnki), toggle, today);
  assert.ok(!record.tasks.some((task) => task.type === "anki"));
  assert.equal(record.completions[taskEngine.completionKey(steadyKana.id, today)], true);
  assert.equal(ownTasksNow(), ownBefore);

  // Turning the routine off retires its tasks and leaves everything else.
  const off = routinePresets.planRoutineChange(record, [], today);
  assert.deepEqual(off.completedToday.map((task) => task.id), [steadyKana.id], "turning off asks first when a routine task is done today");
  store.applyRoutineChange(null, off, today);
  assert.equal(record.routine, null);
  assert.ok(!record.tasks.some((task) => routinePresets.isCurrentRoutineTask(task, today)), "no routine task stays current");
  assert.deepEqual(occurs(today), [own.title, ownOnce.title], "only the learner's own tasks remain today");
  assert.equal(ownTasksNow(), ownBefore, "turning the routine off leaves the learner's own tasks alone");
  assert.equal(record.completions[taskEngine.completionKey(steadyKana.id, today)], true, "today's completion stays in history");
}

// Saved data from before the routine: anyone part way through the retired
// challenge is asked once, and nothing they did is lost.
{
  const challengeRecord = () => ({
    onboarded: true,
    tasks: [{ id: "own", title: "My task", type: "general", date: "2026-09-01", repeat: "daily" }],
    completions: { "plan::skoura-foundation-30-v2::day1::kana::1::2026-09-01": true, "own::2026-09-02": true },
    completionDetails: {
      "plan::skoura-foundation-30-v2::day1::kana::1::2026-09-01": { method: "automatic", evidence: "Logged 8 of 8 minutes." }
    },
    logs: { "plan::skoura-foundation-30-v2::day1::immersion::3::2026-09-01": { amount: 10, unit: "minutes", target: 10, loggedAt: 1 } },
    notified: {},
    taskDispositions: {},
    dailyPlan: { seeded: true },
    studyPlan: {
      id: "skoura-foundation-30-v2", startedAt: "2026-09-01", level: "knows-kana",
      addons: { genki1: true, genki1Windows: [{ fromDay: 1, toDay: null }], anki: false, ankiWindows: [] },
      dayIndex: 1, completedDays: ["2026-09-01"], paused: false
    }
  });
  const kept = (record) => JSON.stringify({
    tasks: record.tasks, completions: record.completions, completionDetails: record.completionDetails, logs: record.logs
  });
  const record = challengeRecord();
  const history = kept(record);
  assert.equal(routinePresets.upgradeAccountability(record), true);
  assert.equal(record.onboarded, false, "a learner part way through the challenge sees the routine prompt");
  assert.equal(record.challengeRetired, true, "the prompt explains where the challenge went");
  assert.ok(!("studyPlan" in record) && !("dailyPlan" in record), "the challenge and seeding fields are dropped");
  assert.equal(record.routine, null);
  assert.equal(kept(record), history, "tasks, completions, completion details and logs are kept");
  assert.equal(routinePresets.upgradeAccountability(record), false, "the upgrade only changes a record once");
  assert.equal(record.onboarded, false, "the prompt stays pending until it is answered");
  accountabilityStore.createAccountabilityStore(record).markOnboarded();
  assert.equal(record.onboarded, true);
  assert.ok(!("challengeRetired" in record), "answering the prompt clears the notice");
  assert.equal(routinePresets.upgradeAccountability(record), false, "a later startup does not ask again");

  const paused = challengeRecord();
  paused.studyPlan.paused = true;
  routinePresets.upgradeAccountability(paused);
  assert.equal(paused.onboarded, false, "a paused challenge still counts as in progress");

  const finished = challengeRecord();
  finished.studyPlan.completedDays = Array.from({ length: 30 }, (_, index) => `2026-09-${String(index + 1).padStart(2, "0")}`);
  routinePresets.upgradeAccountability(finished);
  assert.equal(finished.onboarded, true, "a finished challenge is not asked about again");
  assert.ok(!("studyPlan" in finished) && !("challengeRetired" in finished));

  const fresh = { tasks: [], completions: {} };
  routinePresets.upgradeAccountability(fresh);
  assert.equal(fresh.onboarded, false, "a fresh install sees the routine prompt");
  const earlyUser = { tasks: [{ id: "a" }], completions: {} };
  routinePresets.upgradeAccountability(earlyUser);
  assert.equal(earlyUser.onboarded, true, "a learner from before the first-run prompt is not asked");
  const seededUser = { tasks: [], completions: {}, dailyPlan: { seeded: true } };
  routinePresets.upgradeAccountability(seededUser);
  assert.equal(seededUser.onboarded, true, "a learner who deleted every seeded task is not asked");
  const withRoutine = { onboarded: true, tasks: [], routine: { level: "N5", tier: "intensive", knowsKana: true, usesAnki: false } };
  assert.equal(routinePresets.upgradeAccountability(withRoutine), false);
  assert.deepEqual(withRoutine.routine, { level: "N5", tier: "intensive", knowsKana: true, usesAnki: false }, "a saved routine survives a restart");

  // Grammar Practice rounds became grammar lessons: a routine task asking for
  // rounds keeps its id and history and now asks for the same number of lessons.
  const roundsRecord = {
    onboarded: true,
    tasks: [
      { id: "g2", type: "grammar", title: "Complete Two Grammar Rounds", notes: "1. Start this task to open Grammar Practice.", routinePreset: "intensive" },
      { id: "own", type: "grammar", title: "Complete Two Grammar Rounds", notes: "my own task" }
    ],
    completions: { "g2::2026-10-01": true }
  };
  assert.equal(routinePresets.upgradeAccountability(roundsRecord), true);
  assert.equal(roundsRecord.tasks[0].id, "g2");
  assert.equal(roundsRecord.tasks[0].title, "Complete Two Grammar Lessons", "a routine round task now asks for lessons");
  assert.match(roundsRecord.tasks[0].notes, /open Grammar Lessons/);
  assert.equal(roundsRecord.tasks[1].title, "Complete Two Grammar Rounds", "the learner's own tasks are never changed");
  assert.equal(roundsRecord.completions["g2::2026-10-01"], true, "its history is kept");
  assert.equal(routinePresets.upgradeAccountability(roundsRecord), false, "the rename happens once");
}

// An old backup with challenge data still restores: its accountability record
// goes through the same startup normalisation, and the retired fields are ignored.
{
  const oldBackup = JSON.parse(JSON.stringify({
    format: "japanese-study-desk-backup",
    version: 2,
    data: {
      "japanese-accountability-v1": {
        onboarded: true,
        tasks: [{ id: "task-1", title: "Kana drills", type: "kana", date: "2026-08-01", repeat: "daily", durationMinutes: 10, planDefault: true }],
        completions: { "task-1::2026-08-02": true, "plan::skoura-foundation-30-v2::day2::vocab::2::2026-08-02": true },
        completionDetails: {},
        logs: {},
        notified: {},
        dailyPlan: { seeded: true },
        studyPlan: {
          id: "skoura-foundation-30-v2", startedAt: "2026-08-01", dayIndex: 2,
          completedDays: ["2026-08-01", "2026-08-02"], paused: false, addons: { genki1: true }
        }
      }
    }
  }));
  const restored = oldBackup.data["japanese-accountability-v1"];
  restored.tasks = restored.tasks.map((task, index) => taskEngine.normaliseTask(task, "2026-10-16", index));
  routinePresets.upgradeAccountability(restored);
  assert.ok(!("studyPlan" in restored) && !("dailyPlan" in restored), "challenge fields in an old backup are ignored");
  assert.equal(restored.tasks.length, 1, "the backup's own tasks are restored");
  assert.equal(restored.tasks[0].routinePreset, null, "an old Starter Routine task stays the learner's own");
  assert.equal(Object.keys(restored.completions).length, 2, "every completion in the backup is kept");
}

// ============================================================================
// logbook.js — quantitative logging with partial credit
// ============================================================================
assert.equal(logbook.normaliseAmount(-5), 0, "a negative amount is clamped to zero");
assert.equal(logbook.normaliseAmount("40"), 40, "a numeric string is accepted");
assert.equal(logbook.normaliseAmount(NaN), 0);
assert.equal(logbook.normaliseLogEntry(null), null);

{
  // Partial credit: 40 of 60 minutes is 2/3 done and not yet met — never a zero.
  const partial = logbook.makeLogEntry(40, "minutes", 60, 1000);
  assert.equal(Math.round(logbook.logRatio(partial) * 100), 67);
  assert.equal(logbook.isLogMet(partial), false, "40 of 60 has not met the target");
  const met = logbook.makeLogEntry(60, "minutes", 60, 1000);
  assert.equal(logbook.logRatio(met), 1);
  assert.equal(logbook.isLogMet(met), true);
  const over = logbook.makeLogEntry(75, "minutes", 60, 1000);
  assert.equal(logbook.logRatio(over), 1, "the ratio never exceeds 1 even when the target is beaten");
  assert.equal(logbook.isLogMet(over), true);
}
{
  // A targetless log is met by any positive amount.
  const targetless = logbook.makeLogEntry(3, "count", 0, 1000);
  assert.equal(logbook.isLogMet(targetless), true);
  assert.equal(logbook.isLogMet(logbook.makeLogEntry(0, "count", 0, 1000)), false);
}

// ============================================================================
// session-history.js — per-session drill history and its summary
// ============================================================================
{
  // A kana record captures the live session counters plus which script.
  const record = sessionHistory.makeKanaSessionRecord(
    { correct: 18, incorrect: 2, totalResponseMs: 40000 },
    { script: "hiragana" },
    1000
  );
  assert.equal(record.at, 1000);
  assert.equal(record.answers, 20);
  assert.equal(record.correct, 18);
  assert.equal(record.totalResponseMs, 40000);
  assert.equal(record.script, "hiragana");
  assert.equal(record.level, "N5", "a kana record is always N5");
  assert.equal(record.startedAt, 1000, "with no start time the round is dated at its end");
  const timed = sessionHistory.makeKanaSessionRecord({ correct: 1 }, { startedAt: 400, elapsedSeconds: 42 }, 1000);
  assert.equal(timed.startedAt, 400);
  assert.equal(timed.elapsedSeconds, 42, "the on-screen time is kept for study time");
  assert.equal(sessionHistory.makeKanaSessionRecord({ correct: 1 }, { startedAt: 5000 }, 1000).startedAt, 1000, "a start after the end is ignored");
}
{
  // normaliseSession derives accuracy and average response time, and reads the
  // timestamp from `at`, `endedAt`, or `startedAt` (so an existing vocab
  // foundation session normalises through the same path).
  const kana = sessionHistory.normaliseSession({ at: 1000, correct: 9, incorrect: 1, totalResponseMs: 20000 });
  assert.equal(kana.answers, 10);
  assert.equal(kana.accuracy, 0.9);
  assert.equal(kana.avgMs, 2000);
  assert.equal(kana.date.length, 10, "a yyyy-mm-dd date key is derived from the timestamp");

  const vocab = sessionHistory.normaliseSession({ startedAt: 500, endedAt: 2000, answers: 12, correct: 6, incorrect: 6, totalResponseMs: 24000 });
  assert.equal(vocab.at, 2000, "endedAt is preferred over startedAt for the session time");
  assert.equal(vocab.accuracy, 0.5);
  assert.equal(vocab.avgMs, 2000);

  assert.equal(sessionHistory.normaliseSession({ correct: 0, incorrect: 0 }), null, "an empty session is dropped");
  assert.equal(sessionHistory.normaliseSession(null), null);
}
{
  // appendSession is newest-first and capped so history cannot grow unbounded.
  let list = [];
  list = sessionHistory.appendSession(list, { at: 1 }, 3);
  list = sessionHistory.appendSession(list, { at: 2 }, 3);
  list = sessionHistory.appendSession(list, { at: 3 }, 3);
  list = sessionHistory.appendSession(list, { at: 4 }, 3);
  assert.deepEqual(list.map((row) => row.at), [4, 3, 2], "newest first, oldest dropped past the cap");
}
{
  // The summary aggregates lifetime totals and a chronological, chartable
  // series regardless of the order records were stored in.
  const stored = [
    { at: 3000, correct: 10, incorrect: 0, totalResponseMs: 10000 }, // fast, perfect
    { at: 1000, correct: 6, incorrect: 4, totalResponseMs: 30000 }, // slow, 60%
    { at: 2000, correct: 8, incorrect: 2, totalResponseMs: 20000 } // 80%
  ];
  const summary = sessionHistory.summariseSessions(stored);
  assert.equal(summary.sessions, 3);
  assert.equal(summary.answers, 30);
  assert.equal(summary.correct, 24);
  assert.equal(summary.accuracy, 0.8, "overall accuracy is correct/answers across every session");
  assert.equal(summary.best.accuracy, 1, "the best single-session accuracy is surfaced");
  assert.equal(summary.best.avgMs, 1000, "the fastest average response time is the best (lowest)");
  assert.deepEqual(
    summary.series.map((row) => row.at),
    [1000, 2000, 3000],
    "the series is sorted oldest to newest, ready to chart left to right"
  );
}
{
  const empty = sessionHistory.summariseSessions([]);
  assert.equal(empty.sessions, 0);
  assert.deepEqual(empty.series, []);
  assert.equal(empty.accuracy, 0);
}
{
  // seriesLimit keeps only the most recent sessions for the chart while the
  // lifetime totals still count everything.
  const many = [];
  for (let i = 0; i < 40; i += 1) many.push({ at: i * 1000 + 1, correct: 5, incorrect: 5, totalResponseMs: 10000 });
  const summary = sessionHistory.summariseSessions(many, 10);
  assert.equal(summary.sessions, 40, "lifetime session count includes everything");
  assert.equal(summary.series.length, 10, "the chart series is capped to the most recent sessions");
  assert.equal(summary.series[summary.series.length - 1].at, 39001, "the newest session is the last point");
}

// ============================================================================
// achievements.js — earned N5 milestones from real capability facts
// ============================================================================
{
  // A fully empty learner has zero milestones unlocked, and every entry still
  // resolves to a valid { current, target, ratio } rather than throwing.
  const none = achievements.evaluateAchievements({});
  assert.equal(none.length, achievements.CATALOG.length, "every catalog entry is evaluated");
  assert.equal(achievements.summariseAchievements(none).unlocked, 0, "nothing is unlocked on an empty profile");
  none.forEach((item) => {
    assert.ok(item.target >= 0 && item.current >= 0);
    assert.ok(item.ratio >= 0 && item.ratio <= 1, "ratio is always clamped to 0..1");
  });
}
{
  const facts = {
    consistency: { studyDays: 12, streakDays: 7, totalSessions: 110 },
    kanaProgress: Object.fromEntries(kanaData.HIRAGANA.filter((kana) => kana.category === "basic").map((kana) => [
      kanaData.kanaKey(kana),
      { attempts: 20, correct: 18, recent: "0111111111", totalResponseMs: 24000,
        correctDays: ["2026-10-01", "2026-10-03", "2026-10-06", "2026-10-08"] }
    ])),
    vocab: { studied: 400, mature: 200, known: 20, total: 1261, bestRun: 9 },
    kanji: { known: 25, total: 120, finished: 400, items: 402 },
    grammar: { secure: 10, total: 148 },
    anki: { hasData: true, weakCards: 0, verifiedRecovered: 3, streakDays: 12 }
  };
  const byId = Object.fromEntries(achievements.evaluateAchievements(facts).map((item) => [item.id, item]));

  assert.equal(byId["consistency-first-five"].unlocked, true, "five recorded study days unlocks the first consistency milestone");
  assert.equal(byId["consistency-seven-day-rhythm"].unlocked, true, "a seven-day active run unlocks the rhythm milestone");
  assert.equal(byId["consistency-thirty-days"].unlocked, false, "twelve lifetime study days is not thirty");
  assert.equal(byId["consistency-hundred-sessions"].unlocked, true, "one hundred recorded sessions is a real activity milestone");

  assert.equal(byId["vowel-foundation"].unlocked, true, "5 of 5 vowels unlocks the foundation");
  assert.equal(byId["hiragana-core"].unlocked, true, "all 46 base hiragana unlocks the core");
  assert.equal(byId["hiragana-complete"].unlocked, false, "46 of 104 has not completed hiragana");
  assert.equal(Math.round(byId["hiragana-complete"].ratio * 100), 44, "partial progress is shown as a fraction of the full set");

  assert.equal(byId["vocab-mature-100"].unlocked, true, "200 Mature words clears 100 words Mature");
  assert.equal(byId["vocab-mature-250"].unlocked, false, "200 Mature words is not 250");
  assert.equal(byId["vocab-deck-known-all"].target, 1261, "every word Known counts the whole Skoura N5 deck");

  assert.equal(byId["kanji-first-five"].unlocked, true, "twenty-five Known kanji clears the first milestone");
  assert.equal(byId["kanji-first-twenty-five"].unlocked, true, "twenty-five Known kanji reaches the exact threshold");
  assert.equal(byId["kanji-first-fifty"].unlocked, false, "twenty-five Known kanji is not fifty");
  assert.equal(byId["kanji-foundation-complete"].target, 120, "the every-kanji-Known target follows the course's kanji count");
  assert.equal(byId["kanji-course-finished"].target, 402, "the finish milestone counts every item in the course");
  assert.equal(byId["kanji-course-finished"].unlocked, false, "400 of 402 items Finished is not the finish line");

  assert.equal(byId["grammar-ten-secure"].unlocked, true, "ten Secure grammar points unlocks the milestone");
  assert.equal(byId["grammar-foundation-secure"].unlocked, false, "ten is not the entire course");

  assert.equal(byId["anki-clean-slate"].unlocked, true, "having data with zero weak cards is a clean slate");
  assert.equal(byId["anki-confirmed-recovery"].unlocked, true, "a verified recovery unlocks the milestone");
  assert.equal(byId["anki-streak-30"].unlocked, false, "a 12-day streak has not reached 30");
  assert.equal(Math.round(byId["anki-streak-30"].ratio * 100), 40);
  assert.ok(!achievements.GROUPS.some((group) => group.id === "challenge"), "the retired 30-day challenge has no milestones");
}
{
  // Clean Slate must not trivially unlock for someone who has never used Anki:
  // zero weak cards with zero data is not an achievement.
  const noAnki = Object.fromEntries(
    achievements.evaluateAchievements({ anki: { hasData: false, weakCards: 0 } }).map((item) => [item.id, item])
  );
  assert.equal(noAnki["anki-clean-slate"].unlocked, false, "no Anki data means no clean-slate milestone");
}

// currentStreak: consecutive days ending today, with a one-day grace before it breaks.
assert.equal(achievements.currentStreak(["2026-07-28", "2026-07-29", "2026-07-30"], "2026-07-30"), 3, "three consecutive days ending today");
assert.equal(achievements.currentStreak(["2026-07-28", "2026-07-30"], "2026-07-30"), 1, "a gap breaks the streak before the gap");
assert.equal(achievements.currentStreak(["2026-07-28", "2026-07-29"], "2026-07-30"), 2, "yesterday still counts (one grace day) even with nothing logged today");
assert.equal(achievements.currentStreak(["2026-07-27", "2026-07-28"], "2026-07-30"), 0, "two days ago with nothing since is a broken streak");
assert.equal(achievements.currentStreak([], "2026-07-30"), 0);

// ============================================================================
// grammar-log.js — the learner's own captured grammar points
// ============================================================================
{
  // An entry needs a pattern name; without one it is dropped entirely.
  assert.equal(grammarLog.normaliseEntry({ example: "no pattern here" }), null, "no pattern means no entry");
  const entry = grammarLog.normaliseEntry({
    pattern: "  〜ている  ",
    example: "食べている",
    note: "ongoing action",
    source: "cure-dolly",
    confidence: "solid",
    createdAt: 1000,
    updatedAt: 2000
  });
  assert.equal(entry.pattern, "〜ている", "the pattern is trimmed");
  assert.equal(entry.source, "cure-dolly");
  assert.equal(entry.confidence, "solid");
  assert.ok(entry.id, "an id is always present");

  // Unknown source/confidence fall back to safe defaults rather than being trusted.
  const loose = grammarLog.normaliseEntry({ pattern: "x", source: "wikipedia", confidence: "expert" });
  assert.equal(loose.source, "other");
  assert.equal(loose.confidence, "fuzzy");
}
{
  // normaliseLog accepts either a bare array or a { entries } wrapper and sorts
  // newest-updated first.
  const log = grammarLog.normaliseLog({
    entries: [
      { pattern: "old", updatedAt: 100 },
      { pattern: "new", updatedAt: 300 },
      { pattern: "mid", updatedAt: 200 },
      { note: "junk with no pattern" }
    ]
  });
  assert.deepEqual(log.map((entry) => entry.pattern), ["new", "mid", "old"], "sorted newest first, junk dropped");
}
{
  const first = grammarLog.makeEntry({ pattern: "は", note: "topic" }, 1000);
  let list = grammarLog.upsertEntry([], first, 1000);
  assert.equal(list.length, 1);

  // Editing keeps createdAt but bumps updatedAt and replaces (does not duplicate).
  const edited = { ...first, note: "the topic marker" };
  list = grammarLog.upsertEntry(list, edited, 5000);
  assert.equal(list.length, 1, "editing an existing entry does not add a second row");
  assert.equal(list[0].note, "the topic marker");
  assert.equal(list[0].createdAt, 1000, "createdAt is preserved across an edit");
  assert.equal(list[0].updatedAt, 5000, "updatedAt is bumped on edit");

  // A second, newer entry sorts above the older one.
  const second = grammarLog.makeEntry({ pattern: "が", note: "subject" }, 6000);
  list = grammarLog.upsertEntry(list, second, 6000);
  assert.deepEqual(list.map((entry) => entry.pattern), ["が", "は"]);

  list = grammarLog.removeEntry(list, second.id);
  assert.deepEqual(list.map((entry) => entry.pattern), ["は"], "removeEntry drops only the targeted id");
}
{
  const list = grammarLog.normaliseLog([
    { pattern: "〜たい", example: "食べたい", note: "want to", updatedAt: 3 },
    { pattern: "〜ている", example: "見ている", note: "ongoing", updatedAt: 2 },
    { pattern: "から", example: "high because", note: "reason", updatedAt: 1 }
  ]);
  assert.equal(grammarLog.searchEntries(list, "").length, 3, "an empty query filters nothing");
  assert.deepEqual(grammarLog.searchEntries(list, "ている").map((e) => e.pattern), ["〜ている"], "matches the pattern text");
  assert.deepEqual(grammarLog.searchEntries(list, "reason").map((e) => e.pattern), ["から"], "matches the note text");
  assert.deepEqual(grammarLog.searchEntries(list, "食べ").map((e) => e.pattern), ["〜たい"], "matches the example text");
  assert.equal(grammarLog.searchEntries(list, "zzz").length, 0);
}
assert.equal(grammarLog.sourceLabel("tokini-andy"), "ToKini Andy");
assert.equal(grammarLog.sourceLabel("nonsense"), "Somewhere else");

// ============================================================================
// kana-mastery.js - evidence states and focused-round selection
// ============================================================================
{
  // Steady evidence: the last ten answers right, on days spread over a week.
  const steady = { recent: "1111111111", correctDays: ["2026-10-01", "2026-10-03", "2026-10-06", "2026-10-09"] };
  const stats = (attempts, correct, averageMs, confusions = {}, extra = steady) => ({
    attempts,
    correct,
    totalResponseMs: attempts * averageMs,
    confusions,
    ...extra
  });
  assert.equal(kanaMastery.classify(null).id, "unseen");
  assert.equal(kanaMastery.classify(stats(4, 4, 900)).id, "building", "fewer than five answers cannot prove mastery");
  assert.equal(kanaMastery.classify(stats(10, 6, 1500)).id, "focus", "sustained low accuracy is a focus signal");
  assert.equal(kanaMastery.classify(stats(5, 5, 4500)).id, "focus", "sustained slow recall is a focus signal");
  assert.equal(kanaMastery.classify(stats(10, 9, 1500)).id, "developing", "solid but not fluent evidence remains developing");
  assert.equal(kanaMastery.classify(stats(20, 19, 1999)).id, "mastered", "steady, quick, accurate evidence is mastery");
  assert.equal(kanaMastery.classify(stats(20, 19, 2000)).id, "developing", "mastery still requires an average under two seconds");
  assert.equal(kanaMastery.classify(stats(19, 19, 900)).id, "developing", "mastery needs at least twenty answers");
  assert.equal(kanaMastery.classify(stats(40, 40, 900, {}, { recent: steady.recent, correctDays: ["2026-10-01", "2026-10-02", "2026-10-03"] })).id, "developing",
    "three practice days are not enough");
  assert.equal(kanaMastery.classify(stats(40, 40, 900, {}, { recent: steady.recent, correctDays: ["2026-10-01", "2026-10-02", "2026-10-03", "2026-10-05"] })).id, "developing",
    "the practice days must span at least a week");
  assert.equal(kanaMastery.classify(stats(40, 37, 900, {}, { recent: "1101101111", correctDays: steady.correctDays })).id, "developing",
    "eight of the last ten is not enough");
  assert.equal(kanaMastery.classify(stats(40, 40, 900, {}, {})).id, "developing", "older saved stats without days must earn mastery again");
  {
    let item;
    for (let index = 0; index < 30; index += 1) item = kanaMastery.recordResult(item, true, "2026-10-01", 800);
    assert.equal(kanaMastery.classify(item).id, "developing", "thirty right answers in one sitting do not master a kana");
    ["2026-10-04", "2026-10-06", "2026-10-08"].forEach((day) => { item = kanaMastery.recordResult(item, true, day, 800); });
    assert.deepEqual([item.attempts, item.correct, item.recent.length, item.correctDays.length], [33, 33, 10, 4]);
    assert.equal(kanaMastery.classify(item).id, "mastered", "practice spread over a week does");
    item = kanaMastery.recordResult(item, false, "2026-10-09", 800);
    item = kanaMastery.recordResult(item, false, "2026-10-09", 800);
    assert.equal(kanaMastery.classify(item).id, "developing", "two recent misses take mastery away until it is earned back");
  }

  const kana = ["mastered", "unseen", "developing", "focus", "building"].map((id) => ({ id }));
  const progressById = {
    mastered: stats(20, 20, 800),
    developing: stats(10, 9, 1800),
    focus: stats(10, 5, 2200),
    building: stats(2, 1, 3000)
  };
  const keyForKana = (item) => item.id;
  const summary = kanaMastery.summarise(kana, progressById, keyForKana);
  assert.deepEqual(
    [summary.mastered, summary.unseen, summary.developing, summary.focus, summary.building],
    [1, 1, 1, 1, 1],
    "the map summary keeps evidence states separate"
  );
  assert.deepEqual(
    kanaMastery.focusedKana(kana, progressById, keyForKana, 4).map((item) => item.id),
    ["focus", "developing", "building", "unseen"],
    "focused rounds prioritise confirmed difficulty before incomplete evidence"
  );
}

// ============================================================================
// vocab-learning.js — the N5 collection as a stateful path
// ============================================================================
{
  const S = vocabLearning.STATES;
  // A never-met word is new; a met-or-answered but not-strong word is learning;
  // a word past the mastery bar is known (same bar as isStrong). Mere selection
  // (introducedAt) does not make a word non-new: only meeting or answering it.
  assert.equal(vocabLearning.wordState(null), S.NEW, "no stats at all is a new word");
  assert.equal(vocabLearning.wordState({ introducedAt: 1000, metAt: 0, correct: 0, incorrect: 0 }), S.NEW, "selected but not yet met is still new");
  assert.equal(vocabLearning.wordState({ metAt: 1000, correct: 0, incorrect: 0 }), S.LEARNING, "met but unanswered is learning");
  assert.equal(vocabLearning.wordState({ metAt: 0, correct: 1, incorrect: 0 }), S.LEARNING, "answered at least once is learning even without metAt (existing users)");
  assert.equal(vocabLearning.wordState({ metAt: 1000, correct: 5, incorrect: 0 }), S.KNOWN, "clearing the mastery bar is known");
  assert.equal(vocabLearning.wordState({ correct: 6, incorrect: 1 }), S.KNOWN, "known is derived from mastery, not from any timestamp");
}
{
  const words = [
    { id: "a", sourceIndex: 2 },
    { id: "b", sourceIndex: 0 },
    { id: "c", sourceIndex: 1 },
    { id: "d", sourceIndex: 3 }
  ];
  const statsById = {
    a: { introducedAt: 0, correct: 0, incorrect: 0 }, // new
    b: { introducedAt: 10, correct: 2, incorrect: 3 }, // learning
    c: { introducedAt: 10, correct: 6, incorrect: 0 }, // known
    d: { introducedAt: 0, correct: 0, incorrect: 0 } // new
  };
  const statsFor = (id) => statsById[id];

  const progress = vocabLearning.collectionProgress(words, statsFor);
  assert.equal(progress.total, 4);
  assert.deepEqual(progress.counts, { new: 2, learning: 1, known: 1 });
  assert.equal(progress.knownRatio, 0.25);
  assert.equal(progress.startedRatio, 0.5, "started counts learning and known together");

  // Introductions are the still-new words, in collection (sourceIndex) order.
  assert.deepEqual(
    vocabLearning.nextIntroductions(words, statsFor, 5).map((word) => word.id),
    ["a", "d"],
    "new words are offered in collection order, capped by count"
  );
  assert.deepEqual(vocabLearning.nextIntroductions(words, statsFor, 1).map((word) => word.id), ["a"]);
  assert.deepEqual(vocabLearning.nextIntroductions(words, statsFor, 0), []);

  // planSession splits chosen ids into meet-first vs drill-directly, keeping
  // the introduce group in collection order.
  const plan = vocabLearning.planSession(["a", "b", "c", "d"], (id) => words.find((word) => word.id === id), statsFor);
  assert.deepEqual(plan.introduce, ["a", "d"], "new words are introduced first, in order");
  assert.deepEqual(plan.review.sort(), ["b", "c"], "already-introduced words go straight to review");
}

// ============================================================================
// anki-timeline.js — daily evidence timeline and rolling comparisons
// ============================================================================
{
  // One bucket per day, oldest first, counting the first answer to each card.
  // Two encounters on the same day collapse into that day's totals.
  const entries = [
    { date: "2026-07-03", passed: true, troubled: false },
    { date: "2026-07-01", passed: false, troubled: true, miss: true },
    { date: "2026-07-01", passed: true, troubled: false },
    { date: "2026-07-02", passed: true, troubled: true, slow: true },
    { date: "not-a-date", passed: true }
  ];
  const timeline = ankiTimeline.buildEvidenceTimeline(entries);
  assert.deepEqual(timeline.map((day) => day.date), ["2026-07-01", "2026-07-02", "2026-07-03"], "sorted oldest first, junk dropped");
  assert.deepEqual(
    timeline[0],
    { date: "2026-07-01", reviewed: 2, passed: 1, troubled: 1, misses: 1, hard: 0, slow: 0, firstPassRate: 50 },
    "same-day encounters aggregate into one honest bucket"
  );
  assert.equal(timeline[1].slow, 1);
  assert.equal(timeline[2].firstPassRate, 100);
  assert.deepEqual(ankiTimeline.buildEvidenceTimeline([]), []);
}
{
  // Rolling comparison: the last 7 days against the 7 before, anchored on a
  // reference date so a quiet "today" cannot hide a real trend.
  const timeline = ankiTimeline.buildEvidenceTimeline([
    // previous window (Jul 1-7): 4 reviewed, 2 passed -> 50%
    { date: "2026-07-02", passed: true }, { date: "2026-07-02", passed: false, troubled: true },
    { date: "2026-07-05", passed: true }, { date: "2026-07-05", passed: false, troubled: true },
    // current window (Jul 8-14): 4 reviewed, 3 passed -> 75%
    { date: "2026-07-09", passed: true }, { date: "2026-07-09", passed: true },
    { date: "2026-07-13", passed: true }, { date: "2026-07-13", passed: false, troubled: true }
  ]);
  const comparison = ankiTimeline.rollingComparison(timeline, 7, "2026-07-14");
  assert.equal(comparison.hasComparison, true);
  assert.equal(comparison.current.reviewed, 4);
  assert.equal(comparison.current.firstPassRate, 75, "current window pass rate");
  assert.equal(comparison.previous.firstPassRate, 50, "previous window pass rate");
  assert.equal(comparison.deltas.firstPassRate, 25, "first-pass improved by 25 points");
  assert.equal(comparison.deltas.reviewed, 0, "same review volume across the two windows");
  assert.equal(comparison.current.troubleRate, 25);
  assert.equal(comparison.previous.troubleRate, 50);
  assert.equal(comparison.deltas.troubleRate, -25, "trouble rate fell, shown as a negative delta");
}
{
  // No previous-window data means no comparison is claimed, even if the current
  // window has reviews.
  const timeline = ankiTimeline.buildEvidenceTimeline([
    { date: "2026-07-13", passed: true }, { date: "2026-07-14", passed: false, troubled: true }
  ]);
  const comparison = ankiTimeline.rollingComparison(timeline, 7, "2026-07-14");
  assert.equal(comparison.hasData, true, "the current window has reviews");
  assert.equal(comparison.hasComparison, false, "but there is nothing before it to compare against");
  assert.equal(comparison.deltas.firstPassRate, null, "no delta is invented against an empty window");
}
{
  // With no reference date it anchors on the timeline's last day; an empty
  // timeline yields a safe, comparison-free result.
  const anchored = ankiTimeline.rollingComparison(
    ankiTimeline.buildEvidenceTimeline([{ date: "2026-06-01", passed: true }]),
    7
  );
  assert.equal(anchored.current.endDate, "2026-06-01", "anchors on the latest day when no reference is given");
  const empty = ankiTimeline.rollingComparison([], 7);
  assert.equal(empty.hasData, false);
  assert.equal(empty.current, null);
}
assert.equal(ankiTimeline.shiftDateKey("2026-03-01", -1), "2026-02-28", "date arithmetic is calendar-correct across month ends");

// ============================================================================
// notification-health.js — reminder confidence status
// ============================================================================
{
  const health = notificationHealth.notificationHealth;
  // Desktop shell: OS support is the deciding signal.
  assert.equal(health({ hasDesktop: true, supported: true }).ok, true, "supported desktop notifications are healthy");
  assert.match(health({ hasDesktop: true, supported: true }).label, /on/i);
  const off = health({ hasDesktop: true, supported: false });
  assert.equal(off.ok, false, "an unsupported desktop reports unhealthy");
  assert.match(off.detail, /Windows/, "and points the learner at the Windows setting to fix it");

  // Browser fallback: driven by the Notification permission.
  assert.equal(health({ hasDesktop: false, hasWebNotification: true, permission: "granted" }).ok, true);
  assert.equal(health({ hasDesktop: false, hasWebNotification: true, permission: "denied" }).ok, false);
  assert.match(health({ hasDesktop: false, hasWebNotification: true, permission: "denied" }).label, /blocked/i);
  const notYet = health({ hasDesktop: false, hasWebNotification: true, permission: "default" });
  assert.equal(notYet.ok, false, "an undecided permission is not yet healthy");
  assert.match(notYet.detail, /test/i, "and nudges the learner to send a test to allow it");
  assert.equal(health({ hasDesktop: false, hasWebNotification: false }).ok, false, "no Notification API at all is unavailable");

  // Junk input never throws and reads as unhealthy rather than a false positive.
  assert.equal(health(null).ok, false);
}

// ============================================================================
// anki-registry.js — the async registry-scan orchestration
// ============================================================================
(async () => {
  const queried = [];
  const runQuery = async (key) => {
    queried.push(key);
    if (key.includes("App Paths")) return '    (Default)    REG_SZ    "C:\\Anki\\anki.exe"\n';
    if (key.includes("colpkg")) throw new Error("registry key not found");
    if (key.includes("apkg")) return '    (Default)    REG_SZ    "C:\\Anki\\anki.exe" "%1"\n'; // resolves to the same path
    return null;
  };
  const found = await ankiRegistry.readAnkiPathsFromRegistry(runQuery);
  assert.deepEqual(found, ["C:\\Anki\\anki.exe"], "the same resolved path found via multiple sources collapses to one entry");
  assert.equal(queried.length, ankiRegistry.ANKI_REGISTRY_SOURCES.length, "every fixed source is queried exactly once");
  assert.ok(
    queried.every((key) => ankiRegistry.ANKI_REGISTRY_SOURCES.some((source) => source.key === key)),
    "only the fixed, hardcoded registry key names are ever queried"
  );

  process.stdout.write("Unit tests passed\n");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
