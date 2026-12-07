// The Skoura N5 practice test: its engine (scoring as the JLPT describes)
// and its questions (shape, official instructions, and coverage: only what
// Skoura teaches).
"use strict";
const assert = require("assert/strict");
const engine = require("../src/shared/n5-exam-engine.js");
const data = require("../src/shared/n5-exam-data.js");
const lessons = require("../src/shared/grammar-lessons-engine.js");
const deck = require("../src/shared/vocab-deck-cards.js");
const kanjiCourse = require("../src/shared/kanji-foundation-data.js");

// ---- Structure: the official counts and times ---------------------------------
assert.deepEqual(engine.SECTIONS.map((section) => [section.id, section.seconds / 60]),
  [["vocabulary", 20], ["grammar-reading", 40], ["listening", 30]]);
assert.deepEqual(engine.MONDAI.map((mondai) => mondai.count), [7, 5, 6, 3, 9, 4, 4, 2, 2, 1, 7, 6, 5, 6]);
assert.deepEqual(engine.SECTIONS.map((section) => engine.questionCount(section.id)), [21, 22, 24]);
assert.deepEqual(engine.MONDAI.filter((mondai) => mondai.choices === 3).map((mondai) => mondai.id), ["expression", "response"]);
engine.MONDAI.filter((mondai) => mondai.instruction).forEach((mondai) => {
  assert.ok(lessons.parseMarkup(mondai.instruction).ok, `${mondai.id} instruction must parse`);
});
// The instructions, word for word from the official N5 sample paper.
const said = (id) => lessons.plainText(engine.mondaiById(id).instruction);
assert.equal(said("kanji-reading"), "＿＿＿の ことばは どう よみますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。");
assert.equal(said("orthography"), "＿＿＿の ことばは どう かきますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。");
assert.equal(said("context"), "（　　）に なにを いれますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。");
assert.equal(said("paraphrase"), "＿＿＿の ぶんと だいたい おなじ いみの ぶんが あります。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。");
assert.equal(said("grammar-form"), "（　　）に 何を 入れますか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。");
assert.equal(said("response"), "もんだい４には、えなどが ありません。ぶんを きいて、１から３の なかから ただしい こたえを ひとつ えらんで ください。");

// ---- Scoring -------------------------------------------------------------------
const sitting = (knowledge, listening) => [
  ...Array.from({ length: 43 }, (_, index) => ({ mondai: index < 21 ? "kanji-reading" : "grammar-form", correct: index < knowledge })),
  ...Array.from({ length: 24 }, (_, index) => ({ mondai: "task", correct: index < listening }))
];
const scored = (knowledge, listening) => engine.scoreSitting(sitting(knowledge, listening));
assert.deepEqual([scored(14, 8).scores.knowledge, scored(13, 8).scores.knowledge], [39, 36], "section 1 minimum is 14 of 43");
assert.deepEqual([scored(14, 8).scores.listening, scored(14, 7).scores.listening], [20, 18], "listening minimum is 8 of 24");
assert.equal(scored(15, 15).total, 80);
assert.equal(scored(15, 15).passed, true, "15 + 15 passes with exactly 80");
assert.equal(scored(14, 15).passed, false, "79 fails");
assert.equal(scored(43, 7).total, 138);
assert.equal(scored(43, 7).passed, false, "a listening score under 19 fails whatever the total");
assert.equal(scored(39, 21).distinction, true, "162 is a distinction");
assert.equal(scored(38, 21).distinction, false, "159 is not");
assert.equal(scored(15, 15).cefr, "A1");
assert.equal(scored(14, 15).cefr, null);
assert.deepEqual([15, 14, 8, 7].map((correct) => engine.grade(correct, 21)), ["A", "B", "B", "C"]);
assert.deepEqual([12, 11, 6, 5].map((correct) => engine.grade(correct, 17)), ["A", "B", "B", "C"]);
assert.deepEqual([4, 3, 2, 1].map((correct) => engine.grade(correct, 5)), ["A", "B", "B", "C"]);
const unfinished = engine.scoreSitting(sitting(43, 0).slice(0, 43), { sat: ["vocabulary", "grammar-reading"] });
assert.equal(unfinished.complete, false);
assert.equal(unfinished.passed, false, "missing a section fails, as on the JLPT");
assert.equal(unfinished.scores, null, "and shows no scores");

// ---- Progress ------------------------------------------------------------------
assert.deepEqual(engine.normaliseProgress(null), { version: 1, attempts: [] });
assert.deepEqual(engine.normaliseProgress({ attempts: [{ paperId: "x", kind: "nope", at: 1, rows: [] }] }).attempts, []);
const saved = engine.recordAttempt(null, { paperId: "practice-1", kind: "vocabulary", rows: [{ item: { mondai: "context" }, correct: true }], now: 5 });
assert.deepEqual(saved.attempts, [{ paperId: "practice-1", kind: "vocabulary", at: 5, rows: [["context", true]] }]);

// ---- The papers -----------------------------------------------------------------
const toHiragana = (text) => text.replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
const KANJI = /[㐀-䶿一-鿿豈-﫿々]/u;
const taughtKanji = new Set(kanjiCourse.ENTRIES.map((entry) => entry.character));

// What Skoura teaches: every Vocab card and Kanji course word, by spelling,
// with its reading when the card shows the word unconjugated.
const syllabus = new Map();
const teach = (written, kana) => {
  if (!syllabus.has(written)) syllabus.set(written, new Set());
  if (kana) syllabus.get(written).add(toHiragana(kana));
};
deck.CARDS.forEach((card) => {
  const written = deck.wordText(card);
  const target = card.sentence.find((part) => part && part.target);
  const shown = target ? target.parts.map((part) => (typeof part === "string" ? part : part.base)).join("") : "";
  teach(written, shown === written ? deck.reading(target.parts) : null);
  // wordText gives a card's wordSay first (しずか, とき): the word as
  // written (静か, 時) is taught too.
  const expression = deck.wordText({ wordId: card.wordId });
  if (expression !== written) teach(expression, shown === expression ? deck.reading(target.parts) : null);
});
kanjiCourse.ENTRIES.forEach((entry) => entry.words.forEach((word) => teach(word.expression, word.kana)));
// A card that shows its word conjugated (降って います) gives no dictionary
// reading; Skoura's N5 word list has it. Readings only: a word still has to
// be on a card or in the Kanji course to count as taught.
require("../src/shared/n5-vocabulary-data.js").WORDS.forEach((word) => {
  [word.expression, ...(word.alternatives || [])].forEach((written) => {
    if (syllabus.has(written)) [word.kana, ...(word.alternateReadings || [])].forEach((kana) => syllabus.get(written).add(toHiragana(kana)));
  });
});

const papers = engine.loadPapers(data, { warn: (message) => assert.fail(message) });
assert.equal(papers.length, data.PAPERS.length, "every paper is valid");
assert.ok(papers.some((paper) => paper.sections.vocabulary), "practice test 1 has its vocabulary section");

papers.forEach((paper) => {
  engine.readySections(paper).forEach((sectionId) => {
    const items = engine.sectionItems(paper, sectionId);
    assert.equal(items.length, engine.questionCount(sectionId), `${paper.id} ${sectionId} has the official number of questions`);
    // Right answers spread over the positions, as on a real paper.
    const spread = [0, 0, 0, 0];
    items.forEach((item) => { spread[item.answer] += 1; });
    assert.ok(Math.max(...spread) - Math.min(...spread.slice(0, items[0].choiceCount)) <= 3, `${paper.id} ${sectionId} spreads its answers: ${spread}`);
    const tested = new Set();
    items.forEach(({ question, mondai }) => {
      const label = `${paper.id} ${question.id}`;
      assert.ok(Array.isArray(question.words) && question.words.length, `${label} lists its words`);
      question.words.forEach((word) => assert.ok(syllabus.has(word), `${label}: "${word}" is not a word Skoura teaches`));
      if (mondai === "kanji-reading") {
        // Only taught kanji, read as the course reads them.
        const word = engine.underlined(question.sentence);
        word.filter((segment) => typeof segment !== "string").forEach((segment) => {
          [...segment.base].forEach((ch) => assert.ok(taughtKanji.has(ch), `${label}: ${ch} is not one of the 104 kanji`));
          const known = [...syllabus.entries()].some(([written, readings]) => (written.startsWith(segment.base) && written.slice(segment.base.length).search(KANJI) !== 0)
            && [...readings].some((reading) => reading.startsWith(segment.reading)));
          assert.ok(known, `${label}: ${segment.base} is not taught with the reading ${segment.reading}`);
        });
        const key = engine.writtenOf(word);
        assert.ok(!tested.has(key), `${label} tests ${key} twice in one paper`);
        tested.add(key);
      }
      if (mondai === "orthography") {
        // The answer is a taught spelling of the word; no other choice is.
        const answer = question.choices[question.answer];
        assert.ok(syllabus.get(answer)?.has(question.reading), `${label}: ${answer} is not taught as ${question.reading}`);
        [...answer].filter((ch) => KANJI.test(ch)).forEach((ch) => assert.ok(taughtKanji.has(ch), `${label}: ${ch} is not one of the 104 kanji`));
        question.choices.forEach((choice, index) => {
          if (index !== question.answer) assert.ok(!syllabus.get(choice)?.has(question.reading), `${label}: choice ${index + 1} is also a spelling of ${question.reading}`);
        });
        assert.ok(!tested.has(answer), `${label} tests ${answer} twice in one paper`);
        tested.add(answer);
      }
      if (mondai === "kanji-reading") {
        // No wrong choice may be another reading of the word.
        const word = engine.underlined(question.sentence);
        const written = engine.writtenOf(word);
        question.choices.forEach((choice, index) => {
          if (index === question.answer) return;
          const other = syllabus.get(written);
          assert.ok(!other?.has(choice), `${label}: choice ${index + 1} is also a reading of ${written}`);
        });
      }
    });
  });
});

// ---- The papers don't share questions (spec section 7) ------------------------
{
  const seen = new Map();
  const once = (key, id) => {
    assert.ok(!seen.has(key) || seen.get(key) === id, `${id} repeats ${seen.get(key)} (${key.slice(0, 40)})`);
    seen.set(key, id);
  };
  papers.forEach((paper) => engine.readySections(paper).forEach((sectionId) => engine.sectionItems(paper, sectionId).forEach((item) => {
    const { question } = item;
    once(`Q:${lessons.plainText(question.sentence || question.prompt || "")}|${question.choices.map((choice) => lessons.plainText(choice)).join("/")}`, question.id);
    if (item.mondai === "kanji-reading") once(`R:${engine.writtenOf(engine.underlined(question.sentence))}`, question.id);
    if (item.mondai === "orthography") once(`O:${question.choices[question.answer]}`, question.id);
    if (item.group?.text) once(`T:${lessons.plainText(item.group.text)}`, item.group.id);
  })));
}

// ---- Grammar and reading: furigana, grammar points and the words of texts ----
const grammarData = require("../src/shared/n5-grammar-data.js");
const grammarLessons = require("../src/shared/grammar-lessons-data.js");
const taughtPoints = new Set(grammarLessons.LESSONS.flatMap((lesson) => lesson.pointIds || []));
const kanaOf = (text) => toHiragana(String(text)).replace(/[.\-]/g, "");
// Each taught kanji's readings, with the sound changes compounds make
// (voicing, and a small っ before the next kanji).
const VOICED = { か: "が", き: "ぎ", く: "ぐ", け: "げ", こ: "ご", さ: "ざ", し: "じ", す: "ず", せ: "ぜ", そ: "ぞ", た: "だ", ち: "ぢ", つ: "づ", て: "で", と: "ど", は: "ば", ひ: "び", ふ: "ぶ", へ: "べ", ほ: "ぼ" };
const kanjiReadings = new Map(kanjiCourse.ENTRIES.map((entry) => {
  const set = new Set();
  [...entry.onReadings, ...entry.kunReadings].forEach((raw) => {
    const reading = kanaOf(raw.split(".")[0]);
    set.add(reading);
    if (VOICED[reading[0]]) set.add(VOICED[reading[0]] + reading.slice(1));
    if (/[つくきち]$/.test(reading)) set.add(`${reading.slice(0, -1)}っ`);
  });
  return [entry.character, set];
}));
// Can these kanji be read this way, one taught reading per kanji?
const readable = (base, reading) => {
  if (!base) return reading === "";
  const options = kanjiReadings.get(base[0]);
  return Boolean(options) && [...options].some((option) => reading.startsWith(option) && readable(base.slice(1), reading.slice(option.length)));
};
// A furigana pair is right when Skoura teaches that spelling with that
// reading (or a word that starts with it, for okurigana), or when every kanji
// is taught and the reading is made of their readings (times, names).
// 来る is irregular: 来て, 来ました and 来ない read き and こ.
const IRREGULAR = new Map([["来", new Set(["く", "き", "こ"])]]);
const pairTaught = (base, reading) => {
  const hira = kanaOf(reading);
  if (IRREGULAR.get(base)?.has(hira)) return true;
  if (syllabus.get(base)?.has(hira)) return true;
  for (const [written, readings] of syllabus) {
    if (written.startsWith(base) && written.length > base.length && !KANJI.test(written[base.length]) && [...readings].some((full) => full.startsWith(hira))) return true;
  }
  return [...base].every((ch) => taughtKanji.has(ch)) && readable(base, hira);
};
const markupIn = (value) => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(markupIn);
  if (value && typeof value === "object") return Object.entries(value).filter(([key]) => !["id", "words", "points"].includes(key)).flatMap(([, child]) => markupIn(child));
  return [];
};

// Listening: furigana as above; every picture is one of the deck's; every
// spoken step has words and a known voice; the section fits in 30 minutes.
const deckPictures = require("../src/shared/deck-pictures-data.js");
papers.filter((paper) => paper.sections.listening).forEach((paper) => {
  markupIn(paper.sections.listening).forEach((markup) => {
    const parsed = lessons.parseMarkup(markup);
    if (!parsed.ok) return;
    parsed.runs.flatMap((run) => run.segments).filter((segment) => typeof segment !== "string").forEach(({ base, reading }) => {
      assert.ok(pairTaught(base, reading), `${paper.id} listening: [${base}|${reading}] is not a reading Skoura teaches`);
    });
  });
  const voices = new Set([engine.NARRATOR, ...Object.values(engine.SPEAKERS)]);
  let seconds = 0;
  engine.mondaiOf("listening").forEach((mondai) => engine.listeningIntro(mondai).forEach((step) => { seconds += step.pause || step.say.length * 0.16; }));
  engine.sectionItems(paper, "listening").forEach((item) => {
    if (item.mondai === "expression") assert.ok(deckPictures.byId(item.question.picture), `${paper.id} ${item.question.id}: no deck picture "${item.question.picture}"`);
    const steps = engine.listeningScript(item);
    steps.forEach((step) => {
      if ("pause" in step) assert.ok(step.pause > 0, `${item.question.id}: pauses are positive`);
      else assert.ok(step.say && voices.has(step.voice) && !/[[\]{}|]/.test(step.say), `${item.question.id}: every spoken step has plain words and a voice`);
      seconds += step.pause || step.say.length * 0.16;
    });
    assert.equal(steps[steps.length - 1].pause, engine.TIMING.answer[item.mondai], `${item.question.id} ends with the time to answer`);
  });
  assert.ok(seconds < 30 * 60, `${paper.id}: listening fits in 30 minutes (about ${Math.round(seconds / 60)})`);
  // Every spoken line has its clip made ahead (npm run exam-audio), so the
  // exam plays at once; a changed line without a new clip fails here.
  const audio = require("../src/shared/n5-exam-audio-data.js");
  const fsCheck = require("fs");
  const spokenSteps = [engine.SOUND_CHECK, ...engine.mondaiOf("listening").flatMap((mondai) => engine.listeningIntro(mondai)), ...engine.sectionItems(paper, "listening").flatMap((item) => engine.listeningScript(item))].filter((step) => step.say);
  spokenSteps.forEach((step) => {
    const key = engine.clipKey(step.voice, step.say);
    assert.ok(audio.has(key), `${paper.id}: no clip for "${step.say}" (${step.voice}); run npm run exam-audio`);
    assert.ok(fsCheck.existsSync(require("path").join(__dirname, "..", audio.FOLDER, `${key}.ogg`)), `${paper.id}: the clip file ${key}.ogg is missing`);
  });
  // Every step belongs to a part the paper can show.
  engine.sectionItems(paper, "listening").forEach((item) => engine.listeningScript(item).forEach((step) => {
    assert.ok(step.part === "number" || engine.PARTS[item.mondai].includes(step.part), `${item.question.id}: step part ${step.part}`);
  }));
  // 八日 is said ようか: speech uses the readings, never the kanji.
  assert.equal(engine.spoken("[四月|しがつ][八日|ようか]です。"), "しがつようかです。");
});

papers.filter((paper) => paper.sections["grammar-reading"]).forEach((paper) => {
  const section = paper.sections["grammar-reading"];
  let pairs = 0;
  markupIn(section).forEach((markup) => {
    const parsed = lessons.parseMarkup(markup);
    if (!parsed.ok) return;
    parsed.runs.flatMap((run) => run.segments).filter((segment) => typeof segment !== "string").forEach(({ base, reading }) => {
      pairs += 1;
      assert.ok(pairTaught(base, reading), `${paper.id}: [${base}|${reading}] is not a reading Skoura teaches`);
    });
  });
  assert.ok(pairs > 100, `${paper.id}: the grammar and reading section's furigana were checked (${pairs})`);
  engine.mondaiOf("grammar-reading").filter((mondai) => mondai.grouped).forEach((mondai) => {
    section[mondai.id].forEach((group) => group.words.forEach((word) => assert.ok(syllabus.has(word), `${paper.id} ${group.id}: "${word}" is not a word Skoura teaches`)));
  });
  engine.sectionItems(paper, "grammar-reading").filter((item) => ["grammar-form", "sentence-order", "text-grammar"].includes(item.mondai)).forEach(({ question }) => {
    question.points.forEach((id) => {
      assert.ok(grammarData.pointById(id), `${paper.id} ${question.id}: unknown grammar point ${id}`);
      assert.ok(taughtPoints.has(id), `${paper.id} ${question.id}: grammar point ${id} is not taught in a unit`);
    });
  });
});

console.log(`N5 exam tests passed (${papers.length} paper${papers.length === 1 ? "" : "s"}, ${papers.reduce((sum, paper) => sum + engine.readySections(paper).reduce((n, id) => n + engine.questionCount(id), 0), 0)} questions)`);
