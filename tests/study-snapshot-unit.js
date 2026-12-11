"use strict";

// The JLPT level of each record (src/shared/jlpt-level.js) and the daily
// progress snapshot (src/shared/study-snapshot.js) that Profile's growth views
// will read.
const assert = require("assert");
const levels = require("../src/shared/jlpt-level");
const snapshot = require("../src/shared/study-snapshot");
const kanaMastery = require("../src/shared/kana-mastery");
const srsApi = require("../src/shared/kanji-srs");

const clone = (value) => JSON.parse(JSON.stringify(value));
const at = (day, hour = 12) => new Date(2026, 10, day, hour).getTime();

// ---- Levels -------------------------------------------------------------------

{
  assert.deepEqual(levels.LEVELS, ["N5", "N4", "N3", "N2", "N1"]);
  assert.equal(levels.normaliseLevel("N4"), "N4");
  assert.equal(levels.normaliseLevel(undefined), "N5", "records saved before levels existed are N5");
  assert.equal(levels.normaliseLevel("n5"), "N5");
  assert.equal(levels.normaliseLevel("N6", null), null);
  assert.equal(levels.levelOfRecord({ answers: 4 }), "N5");
  assert.equal(levels.levelOfRecord({ level: "N4" }), "N4");
  ["kana", "vocab", "kanji", "grammar"].forEach((section) => {
    assert.equal(levels.sectionLevel(section), "N5", `${section} teaches N5 today`);
  });
  assert.equal(levels.sectionLevel("anki"), null, "Anki decks are the learner's own, with no level");
  assert.equal(levels.sectionLevel("today"), null);
  assert.deepEqual(levels.sectionsAt("N5"), ["kana", "vocab", "kanji", "grammar"]);
  assert.ok(!levels.sectionsAt("N4").includes("kana"), "Kana is N5 only");
  assert.ok(levels.sectionAllowsLevel("kana", "N5"));
  assert.ok(!levels.sectionAllowsLevel("kana", "N4"), "Kana never holds N4 records");
  assert.ok(levels.sectionAllowsLevel("grammar", "N4"), "other sections can, once a version teaches N4");
  assert.ok(!levels.sectionAllowsLevel("grammar", "N9"));
  assert.deepEqual(levels.taughtLevels(), ["N5"]);
}

// ---- The record ---------------------------------------------------------------

{
  assert.deepEqual(snapshot.emptyRecord(), { version: 1, days: {} });
  assert.deepEqual(snapshot.normalise(null), snapshot.emptyRecord());
  assert.deepEqual(snapshot.normalise("junk"), snapshot.emptyRecord());
  assert.deepEqual(snapshot.normalise({ days: [] }), snapshot.emptyRecord());
  assert.ok(snapshot.isDateKey("2026-11-18"));
  assert.ok(!snapshot.isDateKey("2026-02-30"));
  assert.ok(!snapshot.isDateKey("18/11/2026"));

  const messy = {
    days: {
      "2026-11-17": {
        levels: {
          N5: { kana: { mastered: "12", total: 208, junk: 3, at: 5 }, kanji: { known: 2, stages: [100, 1, 1] } },
          N4: { kana: { mastered: 1 }, grammar: { secure: 2 } },
          N9: { kana: { mastered: 1 } }
        },
        account: { today: { planned: 3, done: -2 }, weather: { sunny: 1 } }
      },
      "not-a-date": { levels: { N5: { kana: { mastered: 1 } } } },
      "2026-11-16": { levels: {}, account: {} }
    }
  };
  const clean = snapshot.normalise(messy);
  assert.deepEqual(Object.keys(clean.days), ["2026-11-17"], "bad dates and empty days are dropped");
  const day = clean.days["2026-11-17"];
  assert.equal(day.levels.N5.kana.mastered, 12);
  assert.equal(day.levels.N5.kana.junk, undefined, "unknown fields are dropped");
  assert.equal(day.levels.N5.kanji.stages.length, 10, "the stage histogram is always ten long");
  assert.equal(day.levels.N4.kana, undefined, "a kana row saved under N4 is dropped: Kana is N5 only");
  assert.equal(day.levels.N4.grammar.secure, 2);
  assert.equal(day.levels.N9, undefined);
  assert.equal(day.account.today.done, 0, "negative counts read as zero");
  assert.equal(day.account.weather, undefined);
  assert.deepEqual(snapshot.normalise(clean), clean, "normalising twice changes nothing");
}

// ---- Writing a day ------------------------------------------------------------

{
  const saved = snapshot.emptyRecord();
  const before = clone(saved);
  const first = snapshot.record(saved, {
    dateKey: "2026-11-18",
    now: at(18, 9),
    measured: {
      levels: { N5: { kana: { total: 208, mastered: 10 }, grammar: { total: 148, secure: 1 } } },
      account: { today: { planned: 3, done: 1 } }
    }
  });
  assert.deepEqual(saved, before, "the record passed in is not changed");
  assert.equal(first.days["2026-11-18"].levels.N5.kana.mastered, 10);
  assert.equal(first.days["2026-11-18"].levels.N5.kana.at, at(18, 9), "each section notes when it was measured");

  // Later the same day Vocab has loaded; Kana is measured again, Grammar is not.
  const second = snapshot.record(first, {
    dateKey: "2026-11-18",
    now: at(18, 20),
    measured: { levels: { N5: { kana: { total: 208, mastered: 12 }, vocab: { total: 1261, strong: 4 } } } }
  });
  const row = second.days["2026-11-18"];
  assert.equal(row.levels.N5.kana.mastered, 12, "a section measured again replaces the morning's figures");
  assert.equal(row.levels.N5.vocab.strong, 4, "a newly measured section joins the row");
  assert.equal(row.levels.N5.grammar.secure, 1, "a section not measured keeps its value");
  assert.equal(row.levels.N5.grammar.at, at(18, 9));
  assert.equal(row.account.today.done, 1, "account sections are kept too");

  assert.deepEqual(snapshot.record(second, { dateKey: "bad", measured: { levels: { N5: { kana: { mastered: 1 } } } } }), second,
    "a bad date writes nothing");
  assert.deepEqual(snapshot.record(second, { dateKey: "2026-11-19", measured: {} }), second,
    "nothing measured writes no row");
  const kanaAtN4 = snapshot.record(second, { dateKey: "2026-11-19", measured: { levels: { N4: { kana: { mastered: 3 } } } } });
  assert.equal(kanaAtN4.days["2026-11-19"], undefined, "Kana figures for N4 are never saved");
}

// ---- Reading a day ------------------------------------------------------------

{
  let saved = snapshot.emptyRecord();
  saved = snapshot.record(saved, { dateKey: "2026-11-10", now: at(10), measured: {
    levels: { N5: { kana: { mastered: 5 }, grammar: { secure: 1 } } }, account: { today: { planned: 2, done: 2 } } } });
  saved = snapshot.record(saved, { dateKey: "2026-11-14", now: at(14), measured: {
    levels: { N5: { kana: { mastered: 9 } } } } });

  assert.equal(snapshot.rowOn(saved, "2026-11-09"), null, "nothing saved by then");
  const gapDay = snapshot.rowOn(saved, "2026-11-12");
  assert.equal(gapDay.levels.N5.kana.mastered, 5, "a day without a row reads the latest earlier value");
  assert.equal(gapDay.levels.N5.kana.from, "2026-11-10");
  const later = snapshot.rowOn(saved, "2026-11-20");
  assert.equal(later.levels.N5.kana.mastered, 9);
  assert.equal(later.levels.N5.kana.from, "2026-11-14");
  assert.equal(later.levels.N5.grammar.secure, 1, "each section reads its own latest value");
  assert.equal(later.levels.N5.grammar.from, "2026-11-10");
  assert.equal(later.account.today.done, 2);
  assert.deepEqual(snapshot.dates(saved), ["2026-11-10", "2026-11-14"], "no rows are invented for the gap");
  assert.equal(snapshot.rowOn(saved, "junk"), null);
  assert.deepEqual(snapshot.rows(snapshot.emptyRecord()), [], "no rows, nothing to list");
}

// ---- Every row in one pass ------------------------------------------------------
// rows gives exactly what rowOn gives for each saved date, however the
// sections were measured: some days only some sections, some at N4, some
// only the account.

{
  let saved = snapshot.emptyRecord();
  let seed = 3;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let day = 0; day < 400; day += 1) {
    if (random() < 0.3) continue;
    const dateKey = new Date(Date.UTC(2026, 0, 1) + day * 86400000).toISOString().slice(0, 10);
    const levels = {};
    if (random() < 0.7) levels.N5 = { kana: { mastered: day % 50, seen: day }, ...(random() < 0.5 ? { grammar: { secure: day % 9 } } : {}) };
    if (random() < 0.2) levels.N4 = { vocab: { met: day, strong: day % 7 } };
    if (random() < 0.3) levels.N5 = { ...(levels.N5 || {}), kanji: { known: day % 30, levelReached: 2, stages: [1, 2, 3] } };
    const account = random() < 0.5 ? { today: { planned: 3, done: day % 4 } } : {};
    saved = snapshot.record(saved, { dateKey, now: Date.UTC(2026, 0, 1) + day * 86400000 + 3600000, measured: { levels, account } });
  }
  const listed = snapshot.rows(saved);
  const dates = snapshot.dates(saved);
  assert.ok(dates.length > 200, "the test saved many days");
  assert.deepEqual(listed.map((entry) => entry.dateKey), dates, "one row for each saved date, oldest first");
  listed.forEach((entry) => assert.deepEqual(entry.row, snapshot.rowOn(saved, entry.dateKey), `${entry.dateKey} reads as rowOn reads it`));
  listed[0].row.levels.N5 && (listed[0].row.levels.N5.kana = null);
  assert.deepEqual(listed[1].row, snapshot.rowOn(saved, listed[1].dateKey), "rows don't share their objects");
}

// ---- A record read again ---------------------------------------------------------
// A record this file made isn't checked again field by field, so reading it
// again must give the same record, and writing a day must leave the record
// passed in exactly as it was.
{
  const raw = { version: 1, days: {
    "2026-11-10": { levels: { N5: { kana: { mastered: 5, junk: 1 } } }, account: { today: { planned: 2, done: 1 } } },
    "not-a-date": { levels: { N5: { kana: { mastered: 1 } } } }
  } };
  const once = snapshot.normalise(raw);
  assert.deepEqual(snapshot.normalise(once), once, "normalising a normalised record changes nothing");
  assert.notEqual(snapshot.normalise(once), once, "it is still a new record");
  const before = JSON.stringify(once);
  const next = snapshot.record(once, { dateKey: "2026-11-10", now: at(10, 18), measured: { levels: { N5: { vocab: { met: 3 } } }, account: { today: { done: 2 } } } });
  assert.equal(JSON.stringify(once), before, "writing a day leaves the record passed in as it was");
  assert.equal(next.days["2026-11-10"].levels.N5.vocab.met, 3);
  assert.equal(next.days["2026-11-10"].levels.N5.kana.mastered, 5, "the rest of the day is kept");
  assert.equal(next.days["2026-11-10"].account.today.done, 2);
  const later = snapshot.record(next, { dateKey: "2026-11-11", now: at(11), measured: { levels: { N5: { kana: { mastered: 6 } } } } });
  assert.deepEqual(Object.keys(next.days), ["2026-11-10"], "a new day is added to a new record only");
  assert.deepEqual(Object.keys(later.days), ["2026-11-10", "2026-11-11"]);
}

// ---- Old rows are trimmed -----------------------------------------------------

{
  const days = {};
  const start = Date.UTC(2010, 0, 1);
  for (let index = 0; index < snapshot.MAX_DAYS + 5; index += 1) {
    const key = new Date(start + index * 86400000).toISOString().slice(0, 10);
    days[key] = { account: { today: { planned: 1 } } };
  }
  const trimmed = snapshot.normalise({ days });
  const keys = Object.keys(trimmed.days);
  assert.equal(keys.length, snapshot.MAX_DAYS);
  assert.equal(keys[0], new Date(start + 5 * 86400000).toISOString().slice(0, 10), "the oldest rows go first");
}

// ---- Section figures ----------------------------------------------------------

{
  const progress = {
    a: { attempts: 20, correct: 20, totalResponseMs: 20000 },
    b: { attempts: 2, correct: 1, totalResponseMs: 6000 }
  };
  const list = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const summary = kanaMastery.summarise(list, progress, (kana) => kana.id);
  const kana = snapshot.kanaFigures(summary, Object.values(progress));
  assert.equal(kana.total, 3);
  assert.equal(kana.seen, 2, "seen counts every practised kana");
  assert.equal(kana.mastered + kana.developing + kana.learning, 2);
  assert.equal(kana.avgMs, Math.round(26000 / 22), "average time is weighted by answers");
  assert.equal(snapshot.kanaFigures(null).avgMs, 0);

  const ids = srsApi.LEVELS.flat().map(srsApi.kanjiItemId);
  assert.equal(ids.length, 104);
  const stages = { [ids[0]]: 5, [ids[1]]: 9, [ids[2]]: 2, [ids[3]]: 1 };
  const kanji = snapshot.kanjiFigures(stages, ids, { knownStage: srsApi.KNOWN_STAGE, levelReached: 2 });
  assert.equal(kanji.total, 104);
  assert.equal(kanji.known, 2, "stage V and above, Finished included, is known");
  assert.equal(kanji.learning, 2);
  assert.equal(kanji.notStarted, 100);
  assert.equal(kanji.levelReached, 2);
  assert.deepEqual(kanji.stages, [100, 1, 1, 0, 0, 1, 0, 0, 0, 1]);

  assert.deepEqual(snapshot.quizFigures({
    lessons: { a: { passedAt: 5 }, b: { passedAt: 0, attempts: 2 } },
    units: { u: { passedAt: 9 } }
  }), { lessonsPassed: 1, unitsPassed: 1 });
  assert.deepEqual(snapshot.quizFigures(null), { lessonsPassed: 0, unitsPassed: 0 });
}

console.log("Study snapshot tests passed.");
