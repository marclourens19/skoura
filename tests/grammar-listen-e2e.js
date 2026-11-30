"use strict";

// Grammar audio and Learn more: a
// listen button on every line the lesson offers to say, dialogues spoken line
// by line with B in the other voice, a second click slower, and the lesson's
// Learn more link; then the finished sentence after an answer, the exam
// review and the Dictionary. The window has no desktop bridge, so a stand-in voice
// records what it is asked to say instead of talking.

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "grammar-listen");

async function run() {
  const win = new BrowserWindow({
    show: false, width: 1280, height: 860,
    webPreferences: { contextIsolation: true, backgroundThrottling: false }
  });
  win.webContents.on("console-message", (event) => { if (event.level === "error") console.error("renderer:", event.message); });
  await win.loadFile(path.resolve(__dirname, "../src/index.html"));
  const evaluate = async (source) => {
    const result = await win.webContents.executeJavaScript(`Promise.resolve().then(() => ${source})
      .then((value) => ({ value }), (error) => ({ error: String(error?.message || error) }))`);
    if (result.error) throw new Error(result.error);
    return result.value;
  };

  const observed = await evaluate(`(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    const calls = [];
    window.JapaneseVoice = {
      ...window.JapaneseVoice,
      available: () => true,
      prefetch() {},
      credit: () => "VOICEVOX:四国めたん",
      voice: () => "female",
      onChange: () => () => {},
      speak: (text, { rate, voice, onEnd } = {}) => {
        calls.push({ text, rate, voice: voice || "" });
        setTimeout(() => onEnd?.(), 0);
        return true;
      }
    };
    await showView("grammar");
    // The lessons load on demand: wait for them before giving lesson 1 a
    // Learn more link for this check.
    for (let tries = 0; tries < 80 && !window.GrammarLessonsData?.LESSONS; tries += 1) await wait(100);
    const lesson = window.GrammarLessonsData.LESSONS[0];
    lesson.learnMore = { source: "tofugu", url: "https://www.tofugu.com/japanese-grammar/wa-particle/" };
    // Open the unit, then its first lesson; on a busy machine either click
    // may land before the page is ready, so keep going until it opens.
    for (let tries = 0; tries < 60 && !document.querySelector("#grammarView .grammar-listen"); tries += 1) {
      const buttons = [...document.querySelectorAll("#grammarView button")];
      (buttons.find((button) => /^Start/.test(button.textContent.trim()))
        || buttons.find((button) => /First sentences/.test(button.textContent)))?.click();
      await wait(250);
    }

    const buttons = [...document.querySelectorAll("#grammarView .grammar-listen")];
    if (!buttons.length) {
      return { debug: {
        slots: document.querySelectorAll("#grammarView .grammar-listen-slot").length,
        lessonOpen: Boolean(document.querySelector("#grammarView .grammar-lesson-section")),
        buttons: [...document.querySelectorAll("#grammarView button")].map((button) => button.textContent.trim()).slice(0, 12),
        speech: Boolean(window.GrammarSpeech)
      } };
    }
    const expected = window.GrammarSpeech.lessonSpeech(lesson);
    const result = {
      buttonsMatchLines: buttons.length === expected.length && buttons.length > 0,
      buttonsAreButtons: buttons.every((button) => button.tagName === "BUTTON" && button.type === "button" && button.tabIndex === 0),
      labelled: buttons.every((button) => /^Listen: \\S/.test(button.getAttribute("aria-label"))),
      credited: buttons.every((button) => button.title.includes("VOICEVOX:四国めたん"))
    };

    // The opening dialogue: A in the chosen voice, B in the other, in order.
    const dialogue = buttons[0];
    dialogue.click();
    await wait(50);
    result.dialogue = calls.map((call) => [call.text, call.voice, call.rate]);
    result.nextIsSlower = dialogue.getAttribute("aria-label").startsWith("Listen slower:") && dialogue.title.startsWith("Listen slower");
    calls.length = 0;
    dialogue.click();
    await wait(50);
    result.slowRates = calls.map((call) => call.rate);
    result.backToNormal = dialogue.getAttribute("aria-label").startsWith("Listen:");

    // A sentence breakdown says the sentence, without furigana or highlights.
    calls.length = 0;
    const breakdown = document.querySelector("#grammarView .grammar-lesson-breakdown-sentence .grammar-listen");
    breakdown?.click();
    await wait(50);
    result.breakdown = calls.map((call) => call.text);

    // Another button stops the first part way through a dialogue.
    calls.length = 0;
    window.JapaneseVoice.speak = (text, { rate, voice, onEnd } = {}) => { calls.push({ text, rate, voice: voice || "" }); window.__end = onEnd; return true; };
    dialogue.click();
    buttons[1].click();
    window.__end?.();
    await wait(50);
    result.interrupted = calls.map((call) => call.text).length === 2 && !dialogue.classList.contains("is-playing");

    const learnMore = document.querySelector("#grammarLessonLearnMore");
    result.learnMore = learnMore ? [learnMore.getAttribute("aria-label"), learnMore.textContent.trim()] : null;
    return result;
  })()`);

  if (observed.debug) throw new Error(`No listen buttons: ${JSON.stringify(observed.debug)}`);
  assert.equal(observed.buttonsMatchLines, true, "every spoken line has a listen button");
  assert.equal(observed.buttonsAreButtons, true, "listen buttons are real buttons in the tab order");
  assert.equal(observed.labelled, true, "each says what it plays");
  assert.equal(observed.credited, true, "each credits VOICEVOX");
  assert.deepEqual(observed.dialogue, [
    ["はじめまして。私はマイです。よろしくおねがいします。", "", 0.9],
    ["はじめまして。私はケンです。学生です。", "male", 0.9]
  ], "a dialogue is said line by line, B in the other voice");
  assert.equal(observed.nextIsSlower, true, "the next click is slower");
  assert.deepEqual(observed.slowRates, [0.65, 0.65]);
  assert.equal(observed.backToNormal, true, "and the one after is normal again");
  assert.deepEqual(observed.breakdown, ["私は学生です。"]);
  assert.equal(observed.interrupted, true, "a new button stops the old dialogue");
  assert.deepEqual(observed.learnMore, [
    "Read more about The Topic Particle は on Tofugu (opens in your browser)",
    "Read more about this on Tofugu"
  ]);

  // Answers, exam reviews and the Dictionary. Every lesson and unit
  // test passed, so the quizzes and the exams open.
  await evaluate(`(() => {
    const data = window.GrammarLessonsData;
    const lessons = Object.fromEntries(data.LESSONS.map((lesson) => [lesson.id, { completed: true, attempts: 1, bestCorrect: 10, bestTotal: 10 }]));
    const units = Object.fromEntries(data.UNITS.map((unit) => [unit.id, { passed: true, attempts: 1, bestCorrect: 50, bestTotal: 50 }]));
    localStorage.setItem(GRAMMAR_LESSONS_KEY, JSON.stringify({ version: 1, lessons, units }));
  })()`);
  await win.webContents.reload();
  await new Promise((resolve) => win.webContents.once("did-finish-load", resolve));
  const later = await evaluate(`(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const waitFor = async (check, message) => {
      for (let attempt = 0; attempt < 200; attempt += 1) {
        if (check()) return;
        await wait(30);
      }
      throw new Error(message);
    };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    const calls = [];
    window.JapaneseVoice = {
      ...window.JapaneseVoice,
      available: () => true,
      prefetch() {},
      credit: () => "VOICEVOX:四国めたん",
      voice: () => "female",
      onChange: () => () => {},
      speak: (text, { rate, voice, onEnd } = {}) => {
        calls.push(text);
        setTimeout(() => onEnd?.(), 0);
        return true;
      }
    };
    const heard = async (button) => {
      calls.length = 0;
      button.click();
      await wait(80);
      return [...calls];
    };
    const result = {};
    await showView("grammar");
    document.querySelector("#grammarLessonsTab").click();
    await waitFor(() => document.querySelectorAll(".grammar-unit-card").length > 0, "Grammar lessons did not load");
    const lessons = window.GrammarLessonsData.LESSONS;
    const card = () => document.querySelector(".grammar-quiz-card");
    const choose = (index) => card().querySelector('.grammar-lesson-choice[data-answer-index="' + index + '"]').click();

    // A quiz: nothing to hear until the question is answered, then the
    // finished sentence, with its own say text (何 read なん).
    GrammarLessonsController.takeQuiz("ko-so-a-do");
    await waitFor(card, "The quiz did not start");
    const first = lessons.find((lesson) => lesson.id === "ko-so-a-do").practice.questions[0];
    result.quizSilentBefore = !card().querySelector(".grammar-listen");
    choose(first.answer);
    await wait(30);
    const quizButton = card().querySelector(".grammar-lesson-feedback .grammar-listen");
    result.quizAfter = quizButton ? await heard(quizButton) : null;
    result.quizSay = first.say;

    // "Which sentence is NOT correct Japanese?": the broken answer is never said.
    GrammarLessonsController.takeQuiz("kore-kono");
    await waitFor(card, "The second quiz did not start");
    const questions = lessons.find((lesson) => lesson.id === "kore-kono").practice.questions;
    for (const question of questions.slice(0, 2)) {
      choose(question.answer);
      await wait(20);
      document.querySelector("#grammarQuizNext").click();
      await wait(20);
    }
    choose(questions[2].answer);
    await wait(30);
    result.wrongFormQuestion = questions[2].prompt;
    result.wrongFormSilent = Boolean(card().querySelector(".grammar-lesson-feedback")) && !card().querySelector(".grammar-lesson-feedback .grammar-listen");

    // A practice exercise: heard after Check.
    const shipped = window.GrammarLessonsData;
    window.GrammarLessonsData = { ...shipped, LESSONS: shipped.LESSONS.map((lesson) => lesson.id === "masen-ka" ? { ...lesson, exercises: lesson.exercises.filter((exercise) => exercise.type === "order") } : lesson) };
    GrammarLessonsController.practise("masen-ka");
    await waitFor(card, "Practice did not start");
    result.practiceSilentBefore = !card().querySelector(".grammar-listen");
    [...card().querySelectorAll(".grammar-practice-bank .grammar-practice-tile")].forEach((button) => button.click());
    document.querySelector("#grammarPracticeCheck").click();
    await wait(30);
    const practiceButton = card().querySelector(".grammar-lesson-feedback .grammar-listen");
    result.practiceAfter = practiceButton ? (await heard(practiceButton)).length : 0;
    window.GrammarLessonsData = shipped;

    // An exam paper: no audio while it runs; after handing in, the review
    // says the question's finished passage.
    GrammarLessonsController.showExams();
    await wait(50);
    document.querySelector('[data-exam-start="paper-1"]').click();
    await waitFor(() => document.activeElement?.id === "grammarExamBegin", "The exam cover did not open");
    document.querySelector("#grammarExamBegin").click();
    await waitFor(() => document.activeElement?.id === "grammarExamQuestion", "The paper did not start");
    const stage = () => document.querySelector("#grammarExamStage");
    const items = GrammarExamEngine.paperItems(GrammarExamData.PAPERS[0]);
    let silentPaper = true;
    for (const item of items) {
      stage().querySelector('[data-exam-question="' + item.number + '"]').click();
      await wait(20);
      silentPaper &&= !document.querySelector("#grammarExam .grammar-listen");
      stage().querySelector('.grammar-exam-choices [data-answer-index="' + (item.number === 17 ? (item.answer + 1) % 4 : item.answer) + '"]').click();
      await wait(20);
    }
    result.examSilentDuringPaper = silentPaper;
    document.querySelector("#grammarExamNext").click();
    await waitFor(() => document.activeElement?.id === "grammarExamResultsHeading", "Handing in did not show the results");
    const reviewButton = document.querySelector(".grammar-exam-review-item .grammar-listen");
    const passage = items[16].passage;
    result.examReview = reviewButton ? await heard(reviewButton) : null;
    result.examExpected = GrammarSpeech.speechLines(GrammarSpeech.examLine("passage", null, passage), passage.say).map((line) => line.text);
    document.querySelector("#grammarExamDone").click();
    await wait(50);

    // The Dictionary: the entry's own example, with its say text.
    setGrammarMode("library");
    openGrammarDetail("sore");
    await waitFor(() => document.querySelector("#grammarDetailDialog").open, "The Dictionary entry did not open");
    await wait(50);
    const own = document.querySelector("#grammarDetailJapanese").parentElement.querySelector(".grammar-listen");
    result.dictionaryOwn = own ? await heard(own) : null;
    result.dictionaryButtons = document.querySelectorAll("#grammarDetailDialog .grammar-listen").length;
    result.dictionaryButtonsAreButtons = [...document.querySelectorAll("#grammarDetailDialog .grammar-listen")].every((button) => button.tagName === "BUTTON" && /^Listen( slower)?: \\S/.test(button.getAttribute("aria-label")));
    document.querySelector("#grammarDetailDialog").close();
    return result;
  })()`);

  assert.equal(later.quizSilentBefore, true, "a quiz question has nothing to hear before it is answered");
  assert.deepEqual(later.quizAfter, [later.quizSay], "after the answer, the finished sentence is said with its say text");
  assert.match(later.wrongFormQuestion, /NOT correct/);
  assert.equal(later.wrongFormSilent, true, "a broken sentence chosen as the wrong one is never said");
  assert.equal(later.practiceSilentBefore, true, "a practice exercise has nothing to hear before Check");
  assert.equal(later.practiceAfter, 1, "after Check, the finished sentence is said");
  assert.equal(later.examSilentDuringPaper, true, "nothing is said while a paper runs");
  assert.deepEqual(later.examReview, later.examExpected, "the review says the finished passage, line by line");
  assert.ok(later.examReview.length > 0);
  assert.deepEqual(later.dictionaryOwn, ["それはなんですか。"], "the Dictionary entry's example is said with its say text");
  assert.ok(later.dictionaryButtons >= 1);
  assert.equal(later.dictionaryButtonsAreButtons, true);
  console.log("Grammar listen and Learn more e2e passed.");
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => app.exit(2), 60000).unref();
