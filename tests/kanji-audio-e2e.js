"use strict";
// Word audio and stroke order in the Kanji lessons. Audio, as WaniKani's: listen buttons on a word
// lesson (its hero, each reading, the words and sentences on a kanji's
// pages) and in the quiz, and a word said aloud after a right reading unless
// that's turned off in the gear. A silent stand-in voice records what would
// be said, so nothing plays and the test doesn't need VOICEVOX.
const assert = require("assert"), path = require("path");
const { app, BrowserWindow } = require("electron");
require("./support/electron-profile").useIsolatedProfile(app, "kanji-audio");
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1280, height: 900, webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error" || event.level === 3) errors.push(event.message); });
  await win.loadURL(`file://${path.resolve(__dirname, "../src/index.html").replace(/\\/g, "/")}?view=dashboard`);
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };

  await js(`
    window.tick = () => new Promise((resolve) => setTimeout(resolve, 0));
    window.waitFor = async (test) => { for (let i = 0; i < 300; i += 1) { if (test()) return true; await new Promise((r) => setTimeout(r, 10)); } return false; };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    document.querySelector("#kanjiNav").click();
    await waitFor(() => window.KanjiHome && document.querySelector("#kanjiHomeStartLessons"));
    // Level 1's radicals and kanji are passed, so its words come up next.
    const course = KanjiHome.course;
    const at = Date.now() - 86400000;
    course.items.filter((item) => item.level === 1 && item.type !== "word").forEach((item) => {
      kanjiData.srs.items[item.id] = { stage: 5, dueAt: at + 30 * 86400000, learnedAt: at, reviewedAt: at, knownAt: at, correct: 4, incorrect: 0, migrated: false };
    });
    saveKanjiData();
    return true;
  `);

  // Without a voice (no desktop bridge here) the lesson has no buttons.
  const openWordLesson = `
    KanjiHome.render(); await tick();
    document.querySelector("#kanjiHomeStartLessons").click(); await tick();
    for (let guard = 0; KanjiHome.screen() === "lesson" && !document.querySelector(".kh-lesson-hero.is-word") && guard < 100; guard += 1) {
      document.querySelector("#kanjiLessonNext").click(); await tick();
    }
    return Boolean(document.querySelector(".kh-lesson-hero.is-word"));
  `;
  check(await js(openWordLesson), "a word lesson comes after level 1's kanji");
  check(await js(`return !JapaneseVoice.available() && !document.querySelector(".kh-listen");`), "no listen buttons without a voice");

  // The stand-in voice: buttons like the real one's, and a record of speech.
  await js(`
    window.__said = [];
    const listeners = new Set();
    const speak = (text, { onEnd } = {}) => { __said.push(String(text)); setTimeout(() => onEnd?.(), 5); };
    window.JapaneseVoice = Object.freeze({
      available: () => true,
      speak,
      stop: () => {},
      prefetch: () => {},
      onChange: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
      button(text, { label = text, className = "" } = {}) {
        const node = document.createElement("button");
        node.type = "button";
        node.className = "vl-listen " + className;
        node.dataset.said = text;
        node.setAttribute("aria-label", "Listen: " + label);
        node.addEventListener("click", () => speak(text));
        return node;
      }
    });
    return true;
  `);
  // The lesson already open is drawn again, now with its buttons.
  await js(`KanjiHome.render(); await tick(); return true;`);
  const lesson = await js(`
    const item = KanjiHome.course.items.find((row) => row.type === "word" && row.text === document.querySelector(".kh-lesson-hero-text").textContent);
    const hero = document.querySelector("#kanjiLessonListen");
    const kana = KanjiWordNotes.spokenText(item.word, KanjiSrs.visibleWord(item.word));
    hero.click();
    // The reading tab: a button for each reading.
    const readingTab = document.querySelector("#kanjiLessonTab-reading");
    readingTab?.click(); await tick();
    const readings = [item.word.kana, ...(item.word.alternateReadings || [])].map((value) => (value === item.word.kana ? kana : value.replace(/～/g, "")));
    const readingButtons = [...document.querySelectorAll(".kh-reading-values .kh-listen")].map((node) => node.dataset.said);
    // The context tab: the word's sentence, said from its furigana.
    document.querySelector("#kanjiLessonTab-context").click(); await tick();
    await waitFor(() => document.querySelector(".kh-sentence .kh-listen"));
    const sentence = document.querySelector(".kh-sentence .kh-listen")?.dataset.said || "";
    const shown = document.querySelector(".kh-sentence .kh-sentence-ja")?.cloneNode(true);
    shown?.querySelectorAll("rt, rp").forEach((node) => node.remove());
    const written = KanjiWordNotes.spokenSentence(KanjiWordNotes.noteFor(item.word.id)?.sentence?.ja || "") || shown?.textContent.trim() || "";
    return { text: item.text, kana, heroSaid: hero?.dataset.said, besideTitle: hero?.parentElement?.querySelector("#kanjiLessonTitle") === hero?.previousElementSibling && !hero?.closest(".kh-lesson-hero-glyph"), said: __said.slice(), readings, readingButtons, hasReadingTab: Boolean(readingTab), sentence, written };
  `);
  check(lesson.heroSaid === lesson.kana && lesson.said[0] === lesson.kana, `the word's hero says it as the voice should (${lesson.text}: ${lesson.heroSaid})`);
  check(lesson.besideTitle, "the word's listen button sits beside its English title, not on the coloured panel");
  check(lesson.hasReadingTab && JSON.stringify(lesson.readingButtons) === JSON.stringify(lesson.readings), `a listen button for each reading of ${lesson.text}`);
  check(lesson.sentence && lesson.sentence === lesson.written, `the sentence is said as the voice should (as written, with misread words from furigana): ${lesson.sentence}`);

  // Stroke order: the word's last tab shows each of its course kanji, with a
  // numbered diagram and a box per stroke, each adding one stroke.
  const strokes = await js(`
    document.querySelector("#kanjiLessonTab-strokes")?.click(); await tick();
    const item = KanjiHome.course.items.find((row) => row.type === "word" && row.text === document.querySelector(".kh-lesson-hero-text").textContent);
    const expected = item.kanjiIds.map((id) => KanjiHome.course.byId.get(id).character);
    const blocks = [...document.querySelectorAll(".kh-stroke-order")].map((block) => {
      const data = KanjiStrokes.forCharacter(block.dataset.character);
      const steps = [...block.querySelectorAll(".kh-stroke-step-svg")];
      return {
        character: block.dataset.character,
        main: block.querySelectorAll(".kh-stroke-svg .kh-stroke-path").length === data.strokes.length && block.querySelectorAll(".kh-stroke-number").length === data.strokes.length,
        steps: steps.length === data.strokes.length && steps.every((svg, index) => svg.querySelectorAll(".kh-stroke-path").length === index + 1 && svg.querySelectorAll(".is-current").length === 1 && Boolean(svg.querySelector(".kh-stroke-start")))
      };
    });
    const play = document.querySelector(".kh-stroke-play");
    play?.click(); await tick();
    const animating = (document.querySelector(".kh-stroke-svg .kh-stroke-path")?.getAnimations() || []).length > 0;
    // Windows with animations turned off (as on a server) asks for reduced
    // motion: then Play stays hidden and nothing moves.
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    return { last: [...document.querySelectorAll(".kh-lesson-tab")].pop()?.textContent, expected, blocks, animating, reduced, playHidden: Boolean(play?.hidden), played: play?.textContent, credit: document.querySelector(".kh-stroke-credit")?.textContent || "" };
  `);
  check(strokes.last === "Stroke order", "a word lesson's last tab is Stroke order");
  check(JSON.stringify(strokes.blocks.map((block) => block.character)) === JSON.stringify(strokes.expected), `stroke order for each kanji in the word (${strokes.expected.join("")})`);
  check(strokes.blocks.length > 0 && strokes.blocks.every((block) => block.main && block.steps), "a numbered diagram and one box per stroke");
  if (strokes.reduced) check(strokes.playHidden && !strokes.animating, "with reduced motion, Play is hidden and nothing moves");
  else check(strokes.animating && strokes.played === "Replay", "Play draws the strokes in order");
  check(strokes.credit.includes("KanjiVG") && strokes.credit.includes("CC BY-SA 3.0"), "KanjiVG is credited");

  // A kanji's own pages: its words, and which reading each uses.
  const kanjiPages = await js(`
    KanjiHome.openKanji("日"); await tick();
    const dialog = document.querySelector("dialog[open]");
    const words = dialog ? dialog.querySelectorAll(".grammar-detail-example-row .kh-listen").length : 0;
    dialog?.close();
    return words;
  `);
  check(kanjiPages > 0, `a kanji's page has a listen button on each word (${kanjiPages})`);

  // The quiz: a word's button after any answer, and its kana said after a
  // right reading, not after its meaning.
  const quiz = await js(`
    document.querySelector("#kanjiSummaryHome")?.click();
    KanjiHome.render(); await tick();
    // Finish this lesson batch, then the quiz.
    while (KanjiHome.screen() === "lesson") { document.querySelector("#kanjiLessonNext").click(); await tick(); }
    const out = { readingSaid: [], meaningSaid: [], buttons: 0, words: 0, offSaid: [] };
    const answer = async (right) => {
      const question = KanjiHome.question();
      const item = KanjiHome.course.byId.get(question.id);
      const answers = KanjiSrs.answersFor(item);
      document.querySelector("#kanjiQuizInput").value = right ? (question.ask === "meaning" ? answers.meanings[0] : answers.readings[0]) : (question.ask === "meaning" ? "xylophone" : "ぬぬ");
      __said.length = 0;
      document.querySelector(".kh-quiz-form").requestSubmit(); await tick();
      return { item, question };
    };
    for (let guard = 0; KanjiHome.screen() === "quiz" && guard < 80; guard += 1) {
      const { item, question } = await answer(true);
      if (item.type === "word") {
        out.words += 1;
        if (document.querySelector("#kanjiQuizListen")) out.buttons += 1;
        (question.ask === "reading" ? out.readingSaid : out.meaningSaid).push([KanjiWordNotes.spokenText(item.word, KanjiSrs.visibleWord(item.word)), __said.slice()]);
      } else if (document.querySelector("#kanjiQuizListen")) out.buttons += 100;
      document.querySelector(".kh-quiz-form").requestSubmit(); await tick();
    }
    out.ended = KanjiHome.screen() !== "quiz";
    return out;
  `);
  check(quiz.ended && quiz.words > 0 && quiz.buttons === quiz.words, `every word answer has a listen button, kanji and radicals none (${quiz.buttons}/${quiz.words})`);
  check(quiz.readingSaid.length > 0 && quiz.readingSaid.every(([kana, said]) => said.length === 1 && said[0] === kana), "a right reading says the word");
  check(quiz.meaningSaid.every(([, said]) => said.length === 0), "a meaning answer says nothing by itself");

  // The gear's switch turns the say-aloud off, and it's saved.
  const off = await js(`
    const box = document.querySelector("#kanjiAutoplayAudio");
    const wasOn = box.checked;
    box.checked = false; box.dispatchEvent(new Event("change"));
    const saved = JSON.parse(localStorage.getItem(KANJI_PRACTICE_KEY)).settings.autoplayAudio;
    // Every taught word's review is due now: answer readings right.
    const now = Date.now();
    Object.entries(kanjiData.srs.items).forEach(([id, record]) => { if (id.startsWith("word:")) record.dueAt = now - 1000; });
    saveKanjiData();
    document.querySelector("#kanjiSummaryHome")?.click();
    KanjiHome.render(); await tick();
    document.querySelector("#kanjiHomeStartReviews").click(); await tick();
    let saidAfterReading = 0, readings = 0;
    for (let guard = 0; KanjiHome.screen() === "quiz" && guard < 80; guard += 1) {
      const question = KanjiHome.question();
      const item = KanjiHome.course.byId.get(question.id);
      const answers = KanjiSrs.answersFor(item);
      document.querySelector("#kanjiQuizInput").value = question.ask === "meaning" ? answers.meanings[0] : answers.readings[0];
      __said.length = 0;
      document.querySelector(".kh-quiz-form").requestSubmit(); await tick();
      if (item.type === "word" && question.ask === "reading") { readings += 1; saidAfterReading += __said.length; }
      document.querySelector(".kh-quiz-form").requestSubmit(); await tick();
    }
    return { wasOn, saved, readings, saidAfterReading };
  `);
  check(off.wasOn, "say-aloud starts on, as WaniKani's does");
  check(off.saved === false, "turning it off is saved");
  check(off.readings > 0 && off.saidAfterReading === 0, `with it off, right readings say nothing (${off.readings} readings)`);

  check(errors.length === 0, `no renderer errors: ${errors.join(" | ")}`);
  process.stdout.write(`Kanji audio e2e passed (${checks} checks).\n`);
  app.exit(0);
}).catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
