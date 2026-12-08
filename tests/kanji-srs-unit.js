"use strict";

// Kanji levels, lessons and spaced reviews (src/shared/kanji-srs.js).
const assert = require("assert");
const srsApi = require("../src/shared/kanji-srs");
const kanjiFoundation = require("../src/shared/kanji-foundation-data");
const radicalsData = require("../src/shared/kanji-radicals-data");

const HOUR = srsApi.HOUR;
const DAY = srsApi.DAY;
const now = new Date(2026, 9, 20, 9, 30).getTime();

// Levels cover the course exactly once.
const levelCharacters = srsApi.LEVELS.flat();
assert.equal(levelCharacters.length, kanjiFoundation.ENTRIES.length, "every course kanji sits in a level");
assert.equal(new Set(levelCharacters).size, levelCharacters.length, "no kanji sits in two levels");
assert.ok(kanjiFoundation.ENTRIES.every((entry) => srsApi.levelOf(entry.character) > 0), "every entry has a level");
assert.equal(srsApi.LEVELS.length, 5, "the N5 kanji sit in five levels");
assert.ok(srsApi.LEVELS.every((level) => level.length >= 20), "each level teaches about twenty kanji");
assert.equal(srsApi.kanjiItemId("日"), kanjiFoundation.entryByCharacter("日").id, "kanji item ids match the entry ids practice already saves under");

// Levels are ordered as WaniKani orders them: a kanji comes after the course
// kanji it is built from, and difficulty (average strokes) climbs level by
// level, so level 1 is the gentlest.
const teachingIndex = new Map(levelCharacters.map((character, index) => [character, index]));
levelCharacters.forEach((character) => radicalsData.partsOf(character)
  .filter((part) => part !== character && teachingIndex.has(part))
  .forEach((part) => assert.ok(teachingIndex.get(part) < teachingIndex.get(character), `${part} is taught before ${character}, which is built from it`)));
const averageStrokes = srsApi.LEVELS.map((level) => level.reduce((sum, character) => sum + kanjiFoundation.entryByCharacter(character).strokes, 0) / level.length);
averageStrokes.forEach((strokes, index) => {
  if (index) assert.ok(strokes >= averageStrokes[index - 1] - 0.01, `level ${index + 1} is no easier than level ${index}`);
});
assert.ok(averageStrokes[0] <= 3.5, "level 1 teaches the simplest kanji");

// Every course kanji has radicals, and every radical has a name.
levelCharacters.forEach((character) => assert.ok(radicalsData.partsOf(character).length > 0, `${character} has radicals`));
Object.values(radicalsData.PARTS).flatMap((parts) => parts.split(" ")).forEach((radical) => assert.ok(radicalsData.nameOf(radical), `radical ${radical} has a name`));
assert.equal(new Set(Object.values(radicalsData.NAMES)).size, Object.keys(radicalsData.NAMES).length, "no two radicals share a name");

const course = srsApi.buildCourse(kanjiFoundation.ENTRIES);
const radicalItems = course.items.filter((item) => item.type === "radical");
const kanjiItems = course.items.filter((item) => item.type === "kanji");
const wordItems = course.items.filter((item) => item.type === "word");
assert.equal(kanjiItems.length, kanjiFoundation.ENTRIES.length);
assert.ok(wordItems.length > 100, "the course words come from the existing vocabulary data");
assert.ok(wordItems.every((item) => item.word.kana && item.word.meanings.length), "every word item has real kana and meanings");
const nihon = course.byId.get("word:nihon");
assert.equal(nihon.level, 1, "日本 belongs to level 1, where both its kanji are taught");
assert.equal(radicalItems.length, new Set(Object.values(radicalsData.PARTS).flatMap((parts) => parts.split(" "))).size, "each radical is one item");
assert.ok(kanjiItems.every((item) => item.radicalIds.every((id) => course.byId.get(id).level <= item.level)), "a kanji's radicals are taught in its level or earlier");
assert.equal(course.byId.get(srsApi.radicalItemId("口")).level, 1, "a radical joins the level of the first kanji that uses it");
assert.deepEqual(nihon.kanjiIds, [srsApi.kanjiItemId("日"), srsApi.kanjiItemId("本")]);

// A new learner starts at level 1 with its radicals only.
let srs = srsApi.emptySrs();
assert.equal(srsApi.currentLevel(course, srs), 1);
const first = srsApi.availableLessons(course, srs);
assert.ok(first.length > 0 && first.every((item) => item.type === "radical" && item.level === 1), "level 1 opens its radicals and nothing else yet");
const today = srsApi.todaysLessons(course, srs, now);
assert.equal(today.today.length, 15, "today's lessons are capped at the daily amount");

// A kanji opens once all its radicals are known.
// 学 sits in level 2, so it is checked at level 2.
const gaku = course.byId.get(srsApi.kanjiItemId("学"));
const radicalSrs = srsApi.emptySrs();
gaku.radicalIds.slice(1).forEach((id) => { radicalSrs.items[id] = { stage: 5 }; });
assert.equal(srsApi.isUnlocked(gaku, radicalSrs, 2), false, "one radical not yet known keeps the kanji locked");
radicalSrs.items[gaku.radicalIds[0]] = { stage: 5 };
assert.equal(srsApi.isUnlocked(gaku, radicalSrs, 2), true);
assert.equal(srsApi.isUnlocked(gaku, radicalSrs, 1), false, "a kanji waits for its level");
// Everyday answers count, as WaniKani's hidden allowed meanings do, without
// showing in the lesson.
const wordItem = (text) => course.items.find((item) => item.type === "word" && item.text === text);
[["下さい", "please"], ["何～", "how many"], ["十日", "the 10th"], ["二十日", "20th"], ["午前", "a.m."], ["見る", "watch"], ["電話", "phone"], ["大人", "grown-up"],
  // Meanings are shown in British spelling; the American spelling still counts.
  ["上手", "skilful"], ["上手", "skillful"], ["下手", "unskilful"], ["下手", "unskillful"]]
  .forEach(([text, typed]) => assert.equal(srsApi.checkAnswer(course, wordItem(text), "meaning", typed).verdict, "correct", `${text} accepts "${typed}"`));
assert.equal(srsApi.checkAnswer(course, wordItem("休む"), "meaning", "tor est").verdict, "close", "a typo in the leading \"to\" still counts");
assert.equal(srsApi.checkAnswer(course, course.byId.get(srsApi.kanjiItemId("一")), "meaning", "1").verdict, "correct", "a number kanji accepts its digits");
assert.ok(!srsApi.answersFor(wordItem("見る")).meanings.includes("watch"), "allowed meanings stay hidden");
// Readings a lesson teaches are accepted (audit K01, K15): 日本 にっぽん,
// ～分 ぷん, 九 く, ～本 ぼん.
[["日本", "にっぽん"], ["日本", "nippon"], ["～分", "ぷん"], ["九", "く"], ["～本", "ぼん"]]
  .forEach(([text, typed]) => assert.equal(srsApi.checkAnswer(course, wordItem(text), "reading", typed).verdict, "correct", `${text} accepts ${typed}`));
assert.equal(srsApi.checkAnswer(course, wordItem("日本"), "reading", "にほ").verdict, "wrong", "a wrong reading is still wrong");

// 一日 is two words (audit K02): いちにち, one day, and ついたち, the 1st.
const ichinichi = course.items.find((item) => item.id === "word:n5-ichinichi");
const tsuitachi = course.items.find((item) => item.id === "word:n5-tsuitachi");
assert.ok(tsuitachi && tsuitachi.level === 1, "ついたち is a level 1 word");
assert.deepEqual(srsApi.twinsOf(course, tsuitachi), [ichinichi], "the two 一日 are twins");
assert.equal(srsApi.checkAnswer(course, tsuitachi, "reading", "ついたち").verdict, "correct");
assert.deepEqual(srsApi.checkAnswer(course, tsuitachi, "reading", "いちにち"), { verdict: "nudge", reason: "twin" }, "the twin's reading only nudges");
assert.equal(srsApi.checkAnswer(course, ichinichi, "meaning", "first day of the month").verdict, "correct", "a meaning question can't tell twins apart, so either counts");
// 一月 is ひとつき (one month) here; いちがつ (January) isn't a course word, but
// it is how most learners know 一月, so it is treated as a twin.
const hitotsuki = course.byId.get("word:n5-hitotsuki");
assert.equal(srsApi.checkAnswer(course, hitotsuki, "meaning", "January").verdict, "correct", "January counts for 一月's meaning");
assert.equal(srsApi.checkAnswer(course, hitotsuki, "reading", "ichigatsu").reason, "other-word", "いちがつ only nudges");
assert.equal(srsApi.checkAnswer(course, hitotsuki, "reading", "hitotsuki").verdict, "correct");
assert.equal(srsApi.checkAnswer(course, course.byId.get("word:n5-jin"), "meaning", "person from a country (日本人)").verdict, "correct", "a meaning typed with its bracketed example counts");
assert.equal(srsApi.checkAnswer(course, course.byId.get("word:n5-jin"), "meaning", "日本人").reason, "kind", "Japanese alone in a meaning box still nudges");
assert.ok(kanjiFoundation.ENTRIES.find((entry) => entry.character === "一").words.some((word) => word.expression === "一生"), "ついたち doesn't push 一生 off 一's words");

// Counter and date forms are words of their own (audit K15): the sound
// changes count, the regular-looking forms are mistakes.
[["四人", "よにん", "correct"], ["四人", "よんにん", "wrong"], ["七月", "しちがつ", "correct"], ["七月", "なながつ", "wrong"],
  ["九時", "くじ", "correct"], ["九時", "きゅうじ", "wrong"], ["一本", "いっぽん", "correct"], ["一本", "いちほん", "wrong"],
  ["三分", "さんぷん", "correct"], ["十四日", "じゅうよっか", "correct"], ["一週間", "いっしゅうかん", "correct"]]
  .forEach(([text, typed, verdict]) => assert.equal(srsApi.checkAnswer(course, wordItem(text), "reading", typed).verdict, verdict, `${text} ${typed}`));
const counterNin = course.items.find((item) => item.id === "word:n5-nin");
assert.equal(srsApi.checkAnswer(course, counterNin, "reading", "じん").reason, "twin", "～人 にん and ～人 じん are taught apart");

// Once its lesson has opened, a kanji stays open when a radical lapses,
// also after saving, and is forgotten as "open" once it is learned.
const sticky = srsApi.normaliseSrs({ items: Object.fromEntries(gaku.radicalIds.map((id) => [id, { stage: 5, dueAt: 1 }])), levelReached: 2 });
assert.ok(srsApi.availableLessons(course, sticky).includes(gaku), "学 opens with its radicals known");
sticky.items[gaku.radicalIds[0]].stage = 4;
const stickySaved = srsApi.normaliseSrs(JSON.parse(JSON.stringify(sticky)));
assert.ok(srsApi.availableLessons(course, stickySaved).includes(gaku), "an opened lesson stays open when a radical lapses");
srsApi.learnItems(stickySaved, [gaku.id], Date.now());
assert.equal(stickySaved.opened[gaku.id], undefined, "a learned item is no longer kept as open");
assert.deepEqual(srsApi.answersFor(course.byId.get(srsApi.radicalItemId("口"))), { meanings: ["mouth"], readings: [] }, "a radical asks only its name");

// Learning a batch puts items at stage I, due four hours later on the hour.
const batch = first.slice(0, 5).map((item) => item.id);
srsApi.learnItems(srs, batch, now);
assert.equal(srs.items[batch[0]].stage, 1);
assert.equal(srs.items[batch[0]].dueAt, new Date(2026, 9, 20, 13, 0).getTime(), "the first review opens four hours later at the top of the hour");
assert.equal(srsApi.todaysLessons(course, srs, now).left, 10, "lessons done today count against the daily amount");
assert.equal(srsApi.dueReviews(course, srs, now).length, 0, "nothing is due straight after a lesson");
assert.equal(srsApi.dueReviews(course, srs, now + 4 * HOUR).length, 5, "the batch is due four hours on");
const forecast = srsApi.forecast(course, srs, now);
assert.equal(forecast.days[0].count, 5, "the forecast places them later today");
assert.equal(forecast.hours.reduce((total, hour) => total + hour.count, 0), 5);

// Answers move stages up and down.
const record = { stage: 6, dueAt: 0, learnedAt: 0, reviewedAt: 0, knownAt: 1, correct: 0, incorrect: 0 };
assert.equal(srsApi.applyReview(record, 0, now).stage, 7, "a clean review moves up one stage");
assert.equal(srsApi.applyReview(record, 1, now).stage, 4, "one mistake from stage V or above drops two stages");
assert.equal(srsApi.applyReview({ ...record, stage: 3 }, 1, now).stage, 2, "one mistake below stage V drops one stage");
assert.equal(srsApi.applyReview({ ...record, stage: 2 }, 4, now).stage, 1, "a stage never drops below I");
const finished = srsApi.applyReview({ ...record, stage: 8 }, 0, now);
assert.equal(finished.stage, srsApi.FINISHED);
assert.equal(finished.dueAt, 0, "a finished item is never due again");

const result = srsApi.reviewItem(srs, batch[0], 1, now + 5 * HOUR);
assert.deepEqual(result, { from: 1, to: 1 });
assert.deepEqual(srsApi.recentMistakes(srs, now + 6 * HOUR), [batch[0]], "a missed item shows in recent mistakes");
assert.deepEqual(srsApi.recentMistakes(srs, now + 30 * HOUR), [], "mistakes older than a day drop off");
srsApi.reviewItem(srs, batch[1], 0, now + 5 * HOUR);
const stats = srsApi.reviewStats(srs, now + 5 * HOUR);
assert.equal(stats.today, 2);
assert.equal(stats.week.share, 0.5);

// Levelling up: eighteen of twenty level 1 kanji known opens level 2, and
// words open once all their course kanji are known.
srs = srsApi.emptySrs();
const known = { stage: 5, dueAt: now + DAY, learnedAt: 0, reviewedAt: 0, knownAt: now, correct: 0, incorrect: 0 };
radicalItems.filter((item) => item.level === 1).forEach((item) => { srs.items[item.id] = { ...known }; });
srsApi.LEVELS[0].slice(0, 18).forEach((character) => { srs.items[srsApi.kanjiItemId(character)] = { ...known }; });
assert.equal(srsApi.currentLevel(course, srs), 2, "ninety percent of a level's kanji known levels up");
const lapsed = srsApi.normaliseSrs(JSON.parse(JSON.stringify(srs)));
srsApi.LEVELS[0].slice(0, 3).forEach((character) => { lapsed.items[srsApi.kanjiItemId(character)].stage = 4; });
assert.equal(srsApi.currentLevel(course, lapsed), 2, "a level once reached is kept when a few of its kanji lapse, also after saving");
// A kanji that reached Known once counts toward levelling up after it lapses.
const passedSrs = srsApi.emptySrs();
radicalItems.filter((item) => item.level === 1).forEach((item) => { passedSrs.items[item.id] = { ...known }; });
srsApi.LEVELS[0].slice(0, 18).forEach((character, index) => {
  passedSrs.items[srsApi.kanjiItemId(character)] = { ...known, stage: index < 4 ? 3 : 5 };
});
assert.equal(srsApi.currentLevel(course, passedSrs), 2, "kanji that reached Known and slipped still count toward the level-up");
assert.equal(srsApi.levelRows(course, passedSrs)[0].kanjiKnown, 14, "the Known count shows where kanji are now");
passedSrs.items[srsApi.kanjiItemId(srsApi.LEVELS[0][0])].knownAt = 0;
passedSrs.levelReached = 0;
assert.equal(srsApi.currentLevel(course, passedSrs), 1, "a kanji that never reached Known does not count");
const opened = srsApi.availableLessons(course, srs);
assert.ok(opened.some((item) => item.id === "word:nihon"), "日本 opens once 日 and 本 are known");
assert.ok(opened.some((item) => item.character === srsApi.LEVELS[0][18]), "the level 1 kanji not yet learned stays available");
assert.ok(opened.some((item) => item.type === "radical" && item.level === 2), "level 2 radicals open");
assert.ok(!opened.some((item) => item.character === "学"), "a level 2 kanji waits for its new radicals (⺍ 冖)");
assert.ok(opened.some((item) => item.character === "天"), "a level 2 kanji made of known radicals (一 大) opens at once");
const rows = srsApi.levelRows(course, srs);
assert.equal(rows[0].kanjiKnown, 18);
assert.equal(rows[0].needed, 18);

// Spread counts items at each stage.
const spread = srsApi.spread(course, srs);
const levelOneRadicals = radicalItems.filter((item) => item.level === 1).length;
assert.equal(spread.stages[4].count, 18 + levelOneRadicals, "the known radicals and kanji sit at stage V");
assert.equal(spread.groups.find((group) => group.id === "known").count, 18 + levelOneRadicals);

// Saved practice evidence migrates to stages without being changed.
const progress = {
  [srsApi.kanjiItemId("日")]: { correct: 20 },
  [srsApi.kanjiItemId("本")]: { correct: 2 },
  [srsApi.kanjiItemId("人")]: {}
};
const stateFor = (stats) => (stats.correct >= 20 ? "secure" : stats.correct ? "learning" : "new");
const migrated = srsApi.migrateFromPractice(progress, stateFor, now);
assert.equal(migrated.items[srsApi.kanjiItemId("日")].stage, 5, "secure practice starts at stage V");
assert.equal(migrated.items[srsApi.kanjiItemId("本")].stage, 2, "learning practice starts at stage II");
assert.equal(migrated.items[srsApi.kanjiItemId("人")], undefined, "unpractised kanji wait for their lesson");
assert.equal(migrated.items[srsApi.radicalItemId("日")].stage, 5, "a practised kanji's radicals start at its stage");
assert.equal(migrated.items[srsApi.radicalItemId("木")].stage, 2);
assert.ok(Object.values(migrated.items).every((item) => item.dueAt > now && item.dueAt <= now + 3 * DAY), "migrated reviews spread over three days");
assert.deepEqual(progress[srsApi.kanjiItemId("日")], { correct: 20 }, "migration leaves practice stats alone");
assert.deepEqual(srsApi.normaliseSrs(JSON.parse(JSON.stringify(migrated))).items, migrated.items, "the saved record survives a round trip");
assert.deepEqual(srsApi.normaliseSrs({ items: { bogus: { stage: 3 }, [srsApi.kanjiItemId("日")]: { stage: 42 } } }).items, {}, "invalid records are dropped");

// Streaks count days with a lesson or review; an unfinished today is fine.
const streakSrs = srsApi.emptySrs();
[-3, -2, -1].forEach((offset) => { streakSrs.log[srsApi.dateKey(now + offset * DAY)] = { reviews: 1, correct: 1, lessons: 0 }; });
streakSrs.log[srsApi.dateKey(now - 10 * DAY)] = { reviews: 2, correct: 2, lessons: 0 };
const streak = srsApi.streak(streakSrs, now);
assert.equal(streak.current, 3);
assert.equal(streak.best, 3);
assert.equal(streak.week.length, 7);
assert.equal(streak.week[6].today, true);

// Typed answers.
assert.equal(srsApi.romajiToHiragana("nihon", { final: true }), "にほん");
assert.equal(srsApi.romajiToHiragana("gakkou"), "がっこう");
assert.equal(srsApi.romajiToHiragana("kyou"), "きょう");
assert.equal(srsApi.romajiToHiragana("shinbun", { final: true }), "しんぶん");
assert.equal(srsApi.romajiToHiragana("nihon"), "にほn", "a final n waits for the next key while typing");
assert.equal(srsApi.romajiToHiragana("ky"), "ky", "an unfinished syllable stays as letters");
assert.equal(srsApi.romajiToHiragana("konnichiha"), "こんにちは", "nn before a vowel keeps the next n syllable");
assert.equal(srsApi.romajiToHiragana("anna"), "あんな");
assert.equal(srsApi.romajiToHiragana("nn", { final: true }), "ん", "a checked double n is one nasal");
let liveGreeting = "";
for (const key of "konnichiha") liveGreeting = srsApi.romajiToHiragana(liveGreeting + key);
assert.equal(liveGreeting,"こんにちは","the greeting also converts one key at a time");
const day = srsApi.answersFor(course.byId.get(srsApi.kanjiItemId("日")));
assert.deepEqual(day.readings, ["にち", "じつ"], "a kanji's quiz wants the kind of reading its lesson taught (日: on'yomi), taught first");
assert.equal(srsApi.readingMatches(day.readings, "nichi"), true);
assert.equal(srsApi.readingMatches(day.readings, "ひ"), false, "its kun'yomi isn't what the quiz wants");
assert.equal(srsApi.readingMatches(day.readings, "ニチ"), true, "katakana answers count");
assert.equal(srsApi.readingMatches(day.readings, "hon"), false);
assert.equal(srsApi.meaningMatches(day.meanings, "The Sun"), true);
assert.equal(srsApi.meaningMatches(day.meanings, "moon"), false);
// 一番 waits for 番, which N5 doesn't teach, so its answers are written out.
const ichiban = { meanings: ["best (most)", "first", "number one"], readings: ["いちばん"] };
assert.equal(srsApi.meaningMatches(ichiban.meanings, "best"), true, "a meaning without its note in brackets is accepted");
assert.equal(srsApi.meaningMatches(ichiban.meanings, "number one"), true, "each meaning after a semicolon is accepted");
assert.equal(srsApi.readingMatches(ichiban.readings, "ichiban"), true);

// Checking answers, as WaniKani does.
const kanjiItem = (character) => course.byId.get(srsApi.kanjiItemId(character));
const verdict = (item, ask, value) => srsApi.checkAnswer(course, item, ask, value);
assert.deepEqual(verdict(kanjiItem("山"), "reading", "yama"), { verdict: "correct" });
assert.deepEqual(verdict(kanjiItem("山"), "reading", "san"), { verdict: "nudge", reason: "other-reading", wanted: "kun" },
  "a kanji's other kind of reading is a nudge, not a mistake");
assert.deepEqual(verdict(kanjiItem("日"), "reading", "hi"), { verdict: "nudge", reason: "other-reading", wanted: "on" });
assert.deepEqual(verdict(kanjiItem("山"), "reading", "kawa"), { verdict: "wrong" }, "a reading that isn't the kanji's is a mistake");
assert.deepEqual(verdict(wordItem("人"), "reading", "jin"), { verdict: "nudge", reason: "kanji-reading" }, "a word answered with its kanji's reading is a nudge");
assert.deepEqual(verdict(wordItem("人"), "reading", "hito"), { verdict: "correct" });
assert.deepEqual(verdict(kanjiItem("山"), "meaning", "やま"), { verdict: "nudge", reason: "kind" }, "a reading in a meaning question is a nudge");
assert.deepEqual(verdict(kanjiItem("山"), "reading", "hill"), { verdict: "nudge", reason: "kind" }, "English that can't become kana, in a reading question, is a nudge");
assert.deepEqual(verdict(kanjiItem("山"), "meaning", "moutain"), { verdict: "close", match: "mountain" }, "a small typo counts, with the spelling shown");
assert.deepEqual(verdict(wordItem("先生"), "meaning", "techer"), { verdict: "close", match: "teacher" });
assert.deepEqual(verdict(kanjiItem("大"), "meaning", "bog"), { verdict: "wrong" }, "three letters or fewer must be exact");
assert.deepEqual(verdict(kanjiItem("右"), "meaning", "left"), { verdict: "wrong" }, "another item's meaning is never a typo");
assert.deepEqual(verdict(kanjiItem("山"), "meaning", "   "), { verdict: "empty" });
assert.deepEqual(verdict(wordItem("～分"), "meaning", "minute"), { verdict: "correct" }, "a singular or plural of the answer counts, even when it's another item's meaning");
assert.deepEqual(verdict(wordItem("～前"), "meaning", "ago"), { verdict: "correct" }, "a meaning's ～ and its example in brackets aren't needed");
assert.deepEqual([3, 4, 5, 6, 7, 8, 14].map(srsApi.typoAllowance), [0, 1, 1, 2, 2, 3, 4]);
assert.equal(srsApi.editDistance("teh", "the"), 1, "a swapped pair of letters is one slip");

// The learner's own synonyms and notes.
const notesSrs = srsApi.emptySrs();
srsApi.setCustom(notesSrs, kanjiItem("山").id, { synonyms: ["hill", " Hill ", "peak"], meaningNote: "  three peaks  " });
assert.deepEqual(srsApi.customFor(notesSrs, kanjiItem("山").id), { synonyms: ["hill", "peak"], meaningNote: "three peaks", readingNote: "" },
  "synonyms are trimmed and kept once, notes trimmed");
srsApi.setCustom(notesSrs, kanjiItem("山").id, { synonyms: Array.from({ length: 12 }, (_, index) => `word ${index}`) });
assert.equal(srsApi.customFor(notesSrs, kanjiItem("山").id).synonyms.length, srsApi.MAX_SYNONYMS, "at most eight synonyms, as in WaniKani");
srsApi.setCustom(notesSrs, kanjiItem("山").id, { synonyms: ["f".repeat(60)] });
assert.equal(srsApi.customFor(notesSrs, kanjiItem("山").id).synonyms[0].length, srsApi.MAX_SYNONYM_LENGTH, "a synonym is cut to 32 letters, so it fits on its chip");
srsApi.setCustom(notesSrs, kanjiItem("山").id, { synonyms: ["hill"] });
assert.deepEqual(srsApi.checkAnswer(course, kanjiItem("山"), "meaning", "hill", { synonyms: ["hill"] }), { verdict: "correct" }, "a synonym is accepted");
assert.deepEqual(srsApi.checkAnswer(course, kanjiItem("右"), "meaning", "left", { synonyms: ["left"] }), { verdict: "correct" }, "a synonym counts even when it's another item's meaning");
srsApi.setCustom(notesSrs, kanjiItem("山").id, { synonyms: [], meaningNote: "" });
assert.equal(notesSrs.custom[kanjiItem("山").id], undefined, "an item left with nothing is dropped");
assert.deepEqual(srsApi.normaliseSrs({ custom: { [kanjiItem("日").id]: { readingNote: "nichi like niche" }, bogus: { meaningNote: "x" } } }).custom,
  { [kanjiItem("日").id]: { synonyms: [], meaningNote: "", readingNote: "nichi like niche" } }, "saved notes load; unknown ids are dropped");

// Vacation mode pauses every timer and picks up where it stopped.
const vacationSrs = srsApi.emptySrs();
const vacationStart = new Date(2026, 9, 20, 9, 0).getTime();
srsApi.learnItems(vacationSrs, [radicalItems[0].id], vacationStart);
const dueBefore = vacationSrs.items[radicalItems[0].id].dueAt;
srsApi.startVacation(vacationSrs, vacationStart + HOUR);
assert.deepEqual(srsApi.dueReviews(course, vacationSrs, vacationStart + 10 * DAY), [], "nothing is due on vacation");
assert.deepEqual(srsApi.availableLessons(course, vacationSrs), [], "no lessons open on vacation");
assert.equal(srsApi.forecast(course, vacationSrs, vacationStart).next, 0, "the forecast is empty on vacation");
srsApi.endVacation(vacationSrs, vacationStart + HOUR + 5 * DAY);
assert.equal(vacationSrs.items[radicalItems[0].id].dueAt, dueBefore + 5 * DAY, "after vacation each review waits as long as it had left");
assert.equal(vacationSrs.vacationSince, 0);

// Resurrect brings a Finished item back at stage I.
const burnedSrs = srsApi.emptySrs();
burnedSrs.items[kanjiItem("山").id] = { stage: srsApi.FINISHED, dueAt: 0, learnedAt: 1, reviewedAt: 1, knownAt: 1, correct: 8, incorrect: 0 };
assert.equal(srsApi.resurrect(burnedSrs, kanjiItem("山").id, now), true);
assert.equal(burnedSrs.items[kanjiItem("山").id].stage, 1);
assert.ok(burnedSrs.items[kanjiItem("山").id].dueAt > now, "a resurrected item is due again");
assert.equal(srsApi.resurrect(burnedSrs, kanjiItem("山").id, now), false, "only a Finished item can be resurrected");

// Furigana in Grammar hide only above mastered kanji.
const saved = { srs: { items: { [srsApi.kanjiItemId("日")]: { stage: 5 }, [srsApi.kanjiItemId("本")]: { stage: 6 }, [srsApi.kanjiItemId("人")]: { stage: 4 } } } };
const mastered = srsApi.masteredCharacters(saved);
assert.deepEqual([...mastered].sort(), ["日", "本"].sort());
assert.equal(srsApi.furiganaHidden("日本", mastered), true);
assert.equal(srsApi.furiganaHidden("日本人", mastered), false, "one unmastered kanji keeps the word's furigana");
assert.equal(srsApi.furiganaHidden("私", mastered), false, "kanji outside the course keep their furigana");
assert.equal(srsApi.masteredCharacters(null).size, 0);

// Mnemonics: every radical and kanji in the levels written so far has one,
// its highlights are well formed, and each kanji's reading mnemonic is for
// one of its readings.
const mnemonics = require("../src/shared/kanji-mnemonics-data");
const MNEMONIC_LEVELS = [1, 2, 3, 4, 5];
const levelOne = course.items.filter((item) => MNEMONIC_LEVELS.includes(item.level) && item.type !== "word");
levelOne.filter((item) => item.type === "radical").forEach((item) => {
  const text = mnemonics.radicalMnemonic(item.character);
  assert.ok(text, `radical ${item.character} has a mnemonic`);
  assert.ok(mnemonics.parse(text).some((part) => part.kind === "r"), `radical ${item.character}'s mnemonic highlights a radical`);
});
levelOne.filter((item) => item.type === "kanji").forEach((item) => {
  const story = mnemonics.kanjiMnemonic(item.character);
  assert.ok(story && story.meaning && story.readingMnemonic, `kanji ${item.character} has meaning and reading mnemonics`);
  assert.ok([...item.entry.onReadings, ...item.entry.kunReadings].includes(story.reading), `kanji ${item.character}'s mnemonic reading ${story.reading} is one of its readings`);
  assert.ok(mnemonics.parse(story.readingMnemonic).some((part) => part.kind === "rd"), `kanji ${item.character}'s reading mnemonic highlights the reading`);
});
// Pictures: every lesson picture is a listed illustration. The files are
// git-ignored, so tests/pictures-unit.js checks them against the manifest.
const illustrations = require("../src/shared/illustrations-data");
[mnemonics.KANJI_PICTURES, mnemonics.WORD_PICTURES].forEach((pictures) => Object.entries(pictures).forEach(([text, id]) => assert.ok(illustrations.byId(id), `${text}'s picture ${id} is a listed illustration`)));
Object.keys(mnemonics.WORD_PICTURES).forEach((key) => {
  const [text, kana] = key.split(":");
  assert.ok(course.items.some((item) => item.type === "word" && item.text === text && (!kana || item.word.kana === kana)), `${key} is a course word`);
});
// Every kanji and word has a picture except those いらすとや has nothing
// fitting for: no match at all, or only a stand-in (a calendar for a date,
// a ticket gate for a station exit), which was left out.
const NO_PICTURE_KANJI = new Set([..."大小今先年午前"]);
const NO_PICTURE_WORDS = new Set([
  "一生", "下さい", "～中", "何～", "少し", "時々", "～前", "後", "足りる",
  "一日:いちにち", "一月", "二日", "二十日", "三日", "十日", "八日", "～月", "十四日", "四人", "五日", "今月", "先月", "四日",
  "六日", "七日", "九日", "今", "先", "今年", "右手", "左手", "年", "～年", "北口", "来年", "さ来年", "駅前", "午後", "前",
  "来月", "東口", "今週", "先週", "多分", "国立", "～週間", "来週", "西口", "南口"
]);
course.items.filter((item) => item.type !== "radical").forEach((item) => {
  const text = item.type === "kanji" ? item.character : item.text;
  const has = Boolean(mnemonics.pictureFor(text, item.type, item.word?.kana));
  const none = item.type === "kanji" ? NO_PICTURE_KANJI.has(text) : NO_PICTURE_WORDS.has(text) || NO_PICTURE_WORDS.has(`${text}:${item.word.kana}`);
  assert.equal(has, !none, `${text} ${has ? "has" : "lacks"} a picture`);
});
assert.equal(mnemonics.pictureFor("学校", "word"), "school", "a word gets the picture of what it means");
assert.equal(mnemonics.pictureFor("本", "word"), "reading", "本 the word (book) keeps its picture");
assert.ok(!mnemonics.pictureFor("一日", "word", "いちにち") && mnemonics.pictureFor("一日", "word", "ついたち"), "words with one spelling are told apart by reading");
assert.equal(mnemonics.pictureFor("四", "kanji"), "kanji-number-kanji04", "a number kanji shows its own numeral");
illustrations.ENTRIES.forEach((entry) => assert.ok(entry.alt, `illustration ${entry.id} has a description`));
assert.equal(new Set(illustrations.ENTRIES.map((entry) => entry.id)).size, illustrations.ENTRIES.length, "illustration ids are unique");

Object.values(mnemonics.RADICALS).concat(Object.values(mnemonics.KANJI).flatMap((story) => [story.meaning, story.readingMnemonic])).forEach((text) => {
  assert.ok(!/[{}]/.test(mnemonics.parse(text).filter((part) => !part.kind).map((part) => part.text).join("")), `no stray braces in: ${text}`);
});

// The whole learner journey: a learner who answers everything right, doing
// reviews four times a day and today's lessons each morning, from day 1 to
// every item Finished. Every lesson is open when it's offered, never more
// than 15 a day, each level-up shows once and in order, and the finish line
// is reached: everything learned, Known, then Finished.
{
  const journey = srsApi.emptySrs();
  const startDay = new Date(2026, 9, 1).getTime();
  const levelUps = [];
  const milestones = {};
  srsApi.levelUpWaiting(course, journey);
  for (let day = 0; day < 400 && !milestones.finished; day += 1) {
    [8, 12, 17, 21].forEach((hour, session) => {
      const time = startDay + day * DAY + hour * srsApi.HOUR;
      srsApi.dueReviews(course, journey, time).forEach((item) => srsApi.reviewItem(journey, item.id, 0, time));
      const up = srsApi.levelUpWaiting(course, journey);
      if (up) {
        levelUps.push(up);
        srsApi.markLevelSeen(course, journey);
      }
      if (session) return;
      const lessons = srsApi.todaysLessons(course, journey, time).today;
      assert.ok(lessons.length <= srsApi.DAILY_LESSON_CAP, `day ${day + 1}: at most ${srsApi.DAILY_LESSON_CAP} lessons`);
      lessons.forEach((item) => {
        const parts = item.type === "kanji" ? item.radicalIds : item.type === "word" ? item.kanjiIds : [];
        assert.ok(parts.every((id) => srsApi.stageOf(journey, id) >= srsApi.KNOWN_STAGE), `day ${day + 1}: ${item.id} offered before its parts are Known`);
        assert.ok(item.level <= srsApi.currentLevel(course, journey), `day ${day + 1}: ${item.id} offered before its level`);
      });
      srsApi.learnItems(journey, lessons.map((item) => item.id), time);
    });
    const status = srsApi.courseStatus(course, journey);
    if (status.allLearned && !milestones.learned) milestones.learned = day + 1;
    if (status.allKnown && !milestones.known) milestones.known = day + 1;
    if (status.allFinished && !milestones.finished) milestones.finished = day + 1;
  }
  assert.deepEqual(levelUps, [2, 3, 4, 5], "each level opens once, in order");
  assert.ok(milestones.learned && milestones.known && milestones.finished, `the learner reaches the finish line ${JSON.stringify(milestones)}`);
  assert.ok(milestones.learned <= 60, `a perfect learner has every lesson within two months (day ${milestones.learned})`);
  assert.ok(milestones.known <= 70 && milestones.finished <= 240, `and knows everything soon after, finishing within eight months ${JSON.stringify(milestones)}`);
}

// A kanji's lesson teaches a reading one of its own words uses first, so the
// lesson and the words agree (何 teaches なに, and its word 何 reads なに).
course.items.filter((item) => item.type === "kanji").forEach((item) => {
  const words = course.items.filter((other) => other.type === "word" && other.kanjiIds.includes(item.id));
  const taught = item.taughtReading.replace(/[.\-]/g, "");
  assert.ok(words.some((word) => word.word.kana.replace(/[～~]/g, "").includes(taught)),
    `${item.character} teaches ${taught}, but none of its words read it first: ${words.map((word) => `${word.text} ${word.word.kana}`).join(", ")}`);
});

// Every item can be answered the way a learner types: its first meaning
// without the example in brackets or a ～, and its first reading without a
// suffix's ～ (じん for ～人).
course.items.forEach((item) => {
  const answers = srsApi.answersFor(item);
  const meaning = answers.meanings[0].replace(/\([^)]*\)/g, "").replace(/[～~]/g, "").split(";")[0].trim();
  assert.equal(srsApi.checkAnswer(course, item, "meaning", meaning).verdict, "correct", `${item.id}: "${meaning}" answers its meaning`);
  if (item.type === "radical") return;
  const reading = answers.readings[0].replace(/[～~]/g, "");
  assert.equal(srsApi.checkAnswer(course, item, "reading", reading).verdict, "correct", `${item.id}: "${reading}" answers its reading`);
});
assert.equal(srsApi.checkAnswer(course, course.byId.get("word:kanji-foundation-me-ordinal"), "meaning", "-th").verdict, "correct", "～目 takes -th");

// Home as the daily base: where the learner is, today's plan, level-ups and
// the finish line.
{
  const record = (stage, dueAt = now + DAY) => ({ stage, dueAt, learnedAt: now - DAY, reviewedAt: 0, knownAt: 0, correct: 0, incorrect: 0, migrated: false });
  const fresh = srsApi.emptySrs();
  const status = srsApi.courseStatus(course, fresh);
  assert.ok(status.isNew && !status.allLearned && !status.allKnown && !status.allFinished, "a new learner has started nothing");
  assert.equal(status.total, course.items.length);
  assert.equal(status.kanjiTotal, 104);
  // Lessons per day and per batch come from the gear, within their choices.
  assert.equal(srsApi.normaliseSrs({}).dailyLessons, 15, "15 lessons a day to start");
  assert.equal(srsApi.normaliseSrs({ dailyLessons: 30 }).dailyLessons, 30);
  assert.equal(srsApi.normaliseSrs({ dailyLessons: 7 }).dailyLessons, 15, "only the offered choices are kept");
  assert.equal(srsApi.normaliseSrs({ lessonBatch: 10 }).lessonBatch, 10);
  assert.equal(srsApi.todaysLessons(course, srsApi.normaliseSrs({ dailyLessons: 5 }), now).today.length, 5, "a smaller daily amount means fewer of today's lessons");
  const plan = srsApi.todaysPlan(course, fresh, now);
  assert.deepEqual([plan.reviews, plan.lessons, plan.next], [0, srsApi.DAILY_LESSON_CAP, "lessons"], "a new learner's day is lessons");

  const mid = srsApi.emptySrs();
  const firstRadicals = course.items.filter((item) => item.type === "radical" && item.level === 1).slice(0, 3);
  firstRadicals.forEach((item, index) => { mid.items[item.id] = record(1, index ? now + DAY : now - 1000); });
  const midPlan = srsApi.todaysPlan(course, mid, now);
  assert.equal(midPlan.reviews, 1);
  assert.equal(midPlan.next, "reviews", "reviews come before lessons");

  // The first look notes the level without a level-up; passing a level shows one.
  assert.equal(srsApi.levelUpWaiting(course, mid), 0);
  assert.equal(mid.levelSeen, 1, "the first look notes level 1");
  course.items.filter((item) => item.level === 1 && item.type !== "word").forEach((item) => { mid.items[item.id] = record(5); });
  assert.equal(srsApi.levelUpWaiting(course, mid), 2, "passing level 1 waits to be shown");
  srsApi.markLevelSeen(course, mid);
  assert.equal(srsApi.levelUpWaiting(course, mid), 0, "once seen, it is not shown again");
  assert.equal(srsApi.normaliseSrs(mid).levelSeen, 2, "the seen level is saved");
  assert.equal(srsApi.normaliseSrs({ levelSeen: 99 }).levelSeen, srsApi.LEVELS.length, "the seen level stays inside the course");

  const known = srsApi.emptySrs();
  course.items.forEach((item) => { known.items[item.id] = record(6); });
  const knownStatus = srsApi.courseStatus(course, known);
  assert.ok(knownStatus.allLearned && knownStatus.allKnown && !knownStatus.allFinished, "every item Known is the first finish line");
  // N5 learned: every lesson taken and 90% of items Known, kept once reached.
  const ninety = srsApi.emptySrs();
  const needed = Math.ceil(course.items.length * srsApi.LEVEL_UP_SHARE);
  course.items.forEach((item, index) => { ninety.items[item.id] = record(index < needed - 1 ? 5 : 4); });
  assert.ok(!srsApi.courseStatus(course, ninety).learned, "one item short of 90% Known is not learned yet");
  ninety.items[course.items[needed - 1].id] = record(5);
  assert.ok(srsApi.courseStatus(course, ninety).learned, "90% of items Known is N5 learned");
  course.items.slice(0, 20).forEach((item) => { ninety.items[item.id] = record(3); });
  assert.ok(srsApi.courseStatus(course, ninety).learned, "a few lapses later, it stays learned");
  assert.equal(srsApi.normaliseSrs(ninety).courseLearned, true, "N5 learned is saved");
  const notStarted = srsApi.emptySrs();
  course.items.slice(0, needed).forEach((item) => { notStarted.items[item.id] = record(5); });
  assert.ok(!srsApi.courseStatus(course, notStarted).learned, "lessons still to take: not learned, however much is Known");
  const finished = srsApi.emptySrs();
  course.items.forEach((item) => { finished.items[item.id] = record(srsApi.FINISHED, 0); });
  assert.ok(srsApi.courseStatus(course, finished).allFinished, "every item Finished is the last");
  assert.equal(srsApi.todaysPlan(course, finished, now).next, "done");

  // Study days for Today's and Profile's streaks and the accuracy trend.
  const logged = srsApi.normaliseSrs({ log: { "2026-10-18": { reviews: 4, correct: 3, lessons: 0 }, "2026-10-19": { reviews: 0, correct: 0, lessons: 5 }, "2026-10-17": { reviews: 0, correct: 0, lessons: 0 } } });
  const days = srsApi.studyDays(logged);
  assert.deepEqual(days.map((day) => day.dateKey), ["2026-10-18", "2026-10-19"], "only days with a lesson or a review count");
  assert.deepEqual([days[0].answers, days[0].correct, days[0].incorrect], [4, 3, 1]);
  assert.ok(!("correct" in days[1]), "a lessons-only day has no score");

  const counts = srsApi.kanjiCounts(course, mid);
  assert.equal(counts.total, 104);
  assert.equal(counts.known, course.items.filter((item) => item.level === 1 && item.type === "kanji").length);
  assert.equal(counts.known + counts.learning + counts.notStarted, 104);
  assert.equal(srsApi.courseFor(kanjiFoundation.ENTRIES), srsApi.courseFor(kanjiFoundation.ENTRIES), "the course is built once");
}

// Lessons tag the reading each kanji has in a word ("Readings in your
// words"). A word where a kanji gets no reading is either read as a whole
// (一人 ひとり, in WHOLE_WORD_READINGS, so no kanji is tagged: 人 isn't ひと
// there) or has a sound change someone has checked, listed here. A new word
// in neither list fails until a person decides which it is.
{
  const wordNotes = require("../src/shared/kanji-word-notes-data");
  const entryFor = (character) => kanjiFoundation.entryByCharacter(character);
  const kanjiCourse = srsApi.buildCourse(kanjiFoundation.ENTRIES);
  const wordIds = new Set(kanjiCourse.items.filter((item) => item.type === "word").map((item) => item.word.id));
  wordNotes.WHOLE_WORD_READINGS.forEach((id) => assert.ok(wordIds.has(id), `${id} in WHOLE_WORD_READINGS is a course word`));
  const tags = (id) => wordNotes.readingsIn(kanjiCourse.items.find((item) => item.word?.id === id).word, entryFor)
    .map((row) => row?.reading || "-").join(" ");
  assert.equal(tags("n5-kuchi"), "くち", "口 is くち, not its shorter on'yomi く");
  assert.equal(tags("n5-kudasai"), "くだ", "下さい is くだ, not さ");
  assert.equal(tags("n5-hitotsuki"), "ひと つき", "一月 ひとつき is ひと and つき, not ひとつ");
  assert.equal(tags("n5-hitori"), "- -", "a word read as a whole tags no kanji");
  const CHECKED_SOUND_CHANGES = new Set([
    "kanji-foundation-isshou", "kanji-foundation-ippon", "n5-futsuka", "kanji-foundation-sanbon", "n5-youka",
    "nihon", "kanji-foundation-ogawa", "n5-iriguchi", "kanji-foundation-kazan", "n5-nanoka", "kanji-foundation-ippun",
    "n5-deguchi", "n5-otousan", "n5-okaasan", "kanji-foundation-kitaguchi", "nihongo", "gakkou",
    "kanji-foundation-isshuukan", "kanji-foundation-higashiguchi", "kanji-foundation-nishiguchi", "kanji-foundation-minamiguchi",
    // The days of the week: the last 日 is び.
    "n5-getsuyoubi", "n5-kayoubi", "n5-suiyoubi", "n5-mokuyoubi", "n5-kinyoubi", "n5-doyoubi", "n5-nichiyoubi"
  ]);
  CHECKED_SOUND_CHANGES.forEach((id) => assert.ok(wordIds.has(id), `${id} in CHECKED_SOUND_CHANGES is a course word`));
  kanjiCourse.items.filter((item) => item.type === "word" && !wordNotes.WHOLE_WORD_READINGS.has(item.word.id)).forEach((item) => {
    const rows = wordNotes.readingsIn(item.word, entryFor);
    if (rows.every(Boolean)) return;
    assert.ok(CHECKED_SOUND_CHANGES.has(item.word.id), `${item.text} (${item.word.kana}) reads ${rows.map((row) => row?.reading || "?").join(" ")}: add ${item.word.id} to WHOLE_WORD_READINGS if it is read as a whole, or to CHECKED_SOUND_CHANGES once its tags are checked`);
  });
}

// Stroke order (shared/kanji-strokes-data.js, from KanjiVG): every course
// kanji has it, with as many strokes as the course says, each a drawable
// path starting with a move, and a number placed on the grid for each.
{
  const strokes = require("../src/shared/kanji-strokes-data");
  const characters = srsApi.LEVELS.flat().join("").split("");
  assert.equal(strokes.characters().length, characters.length, "stroke order for exactly the course kanji");
  characters.forEach((character) => {
    const data = strokes.forCharacter(character);
    assert.ok(data, `${character} has stroke order`);
    assert.equal(data.strokes.length, kanjiFoundation.entryByCharacter(character).strokes, `${character}'s stroke count matches the course`);
    assert.equal(data.numbers.length, data.strokes.length, `${character} has a number for each stroke`);
    data.strokes.forEach((d, index) => assert.ok(/^M\s*[\d.-]+[ ,]+[\d.-]+[a-zA-Z]/.test(d), `${character} stroke ${index + 1} is a path`));
    data.numbers.forEach(([x, y]) => assert.ok(x >= 0 && x <= strokes.SIZE && y >= 0 && y <= strokes.SIZE, `${character}'s numbers are on the grid`));
  });
  assert.equal(strokes.forCharacter("曜").strokes.length, 18);
  assert.equal(strokes.forCharacter("not a kanji"), null);
  assert.equal(strokes.LICENCE, "CC BY-SA 3.0");
}

// Study time for Profile: added to the day, capped, and on each study day.
{
  const srs = srsApi.normaliseSrs({});
  const at = new Date(2026, 10, 27, 10).getTime();
  assert.equal(srsApi.addStudyTime(srs, 30000, at), 30000);
  assert.equal(srsApi.addStudyTime(srs, 10 * 60 * 1000, at), 2 * 60 * 1000, "a long stretch counts as the cap");
  assert.equal(srsApi.addStudyTime(srs, -5, at), 0);
  assert.equal(srsApi.studyDays(srs).length, 0, "time alone is not a study day");
  srs.log["2026-11-27"].reviews = 3;
  srs.log["2026-11-27"].correct = 2;
  assert.equal(srsApi.studyDays(srs)[0].elapsedSeconds, 150);
  assert.equal(srsApi.normaliseSrs(JSON.parse(JSON.stringify(srs))).log["2026-11-27"].ms, 150000, "the time is kept when saved");
}

process.stdout.write("Kanji SRS unit tests passed\n");
