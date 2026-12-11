"use strict";

// Notes is never open during a test: the real Skoura (src/main/main.js) on a
// throwaway profile. Run with:
// node tests/run-electron-test.js tests/notes-lock-e2e.js
//
// Each marked test starts with Notes open (beside Skoura mid-typing, or in
// Skoura), and Notes is shut before the cover or first question shows, with
// nothing typed lost. Then every way to open it is tried during the test,
// Skoura's page is crashed mid-test, and practice runs are checked to leave
// Notes alone.

const { app } = require("electron");
const {
  check, delay, until, js, type, caretAtEnd, notesWindows, start, skouraWindow, firstPage, openBeside,
  savedText, report
} = require("./support/notes-app");

start();

app.on("will-quit", () => { process.exitCode = report("Notes lock e2e"); });

const TITLE = "Study notes";
const LOCKED = "Notes is closed until the test ends.";

// What Skoura's page shows of the lock, and what the main process holds.
const lockState = (m) => js(m, `const nav = document.getElementById("notesNav");
  return {
    page: NotesLock.active,
    main: (await window.desktop.notesLock.state()).locked,
    html: document.documentElement.classList.contains("is-notes-locked"),
    disabled: nav.getAttribute("aria-disabled") === "true",
    tooltip: nav.dataset.tooltip
  };`);
const isLocked = async (m) => {
  const state = await lockState(m);
  return state.page && state.main && state.html && state.disabled && state.tooltip === LOCKED;
};
const isOpen = async (m) => {
  const state = await lockState(m);
  return !state.page && !state.main && !state.html && !state.disabled && state.tooltip === "Notes";
};

// Every way into Notes, during a test. Each answers whether Notes showed.
async function tryToOpen(m, label) {
  const tries = await js(m, `const shown = () => !document.getElementById("notesView").hidden;
    const results = {};
    results.window = (await window.desktop.notesWindow.open()).ok === true;
    results.relay = (await window.rawInvokeForTestBridge("notes-window-relay", "openGrammarLog", null)).ok === true;
    document.getElementById("notesNav").click();
    await new Promise((r) => setTimeout(r, 150));
    results.sidebar = shown();
    await showView("notes");
    results.showView = shown();
    results.button = (await openNotesFor({ type: "kana", id: "あ", label: "あ" })) !== null || shown();
    for (const code of ["KeyK", "Backslash"]) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: code === "KeyK" ? "k" : "\\\\", code, ctrlKey: true, bubbles: true }));
    }
    await new Promise((r) => setTimeout(r, 150));
    results.keys = shown() || Boolean(document.querySelector(".notes-find[open], dialog.notes-find[open]"));
    results.sectionButtons = [...document.querySelectorAll(".button.notes-section-button")].some((b) => b.offsetParent !== null);
    return results;`);
  app.emit("second-instance", {}, [], process.cwd(), {});
  await delay(400);
  tries.secondInstance = notesWindows().length > 0;
  tries.windowAfter = notesWindows().length > 0;
  const opened = Object.entries(tries).filter(([, value]) => value).map(([key]) => key);
  check(!opened.length, `${label}: no way into Notes (${opened.join(", ") || "sidebar, Show, section buttons, the window, its relay, Ctrl+K, Ctrl+\\, a second Skoura"})`);
}

async function run() {
  const main = await skouraWindow();
  const m = main.webContents;
  await firstPage(main, TITLE, "Before the tests.");
  await until(() => (savedText(TITLE) || "").includes("Before the tests."), "the first text saved");
  check(await isOpen(m), "before any test, Notes is open to use");

  // ---- The SJP exam, with Notes beside Skoura mid-typing ---------------------------------------
  const win = await openBeside(main);
  const n = win.webContents;
  check(await js(n, "return (await window.rawInvokeForTestBridge('exam-guard', true).then(() => 'ran', () => 'refused')) === 'refused';"),
    "Notes' window can't turn on the exam's screen shield");
  await caretAtEnd(n);
  await type(n, " Typed beside the exam.");
  await js(m, `document.getElementById("examNav").click();
    for (let i = 0; i < 200 && !document.querySelector(".exam-test-card"); i += 1) await new Promise((r) => setTimeout(r, 25));
    document.querySelector('[data-exam-open="practice-1"]').click();
    await new Promise((r) => setTimeout(r, 50));
    return true;`);
  // The window is hidden in the same moment the cover shows.
  const atCover = await js(m, `document.querySelector('[data-exam-start="practice-1:vocabulary"]').click();
    return { cover: Boolean(document.querySelector(".n5-exam-cover")), line: [...document.querySelectorAll(".n5-exam-note-en")].some((n) => n.textContent === "Skoura Notes is closed until the test ends.") };`);
  check(atCover.cover && atCover.line, "the exam's cover says Notes is closed (ちゅうい)");
  const hiddenAt = Date.now();
  await until(() => win.isDestroyed() || !win.isVisible(), "Notes' window hidden", 2000);
  check(Date.now() - hiddenAt < 1000, "Notes' window is hidden as the cover shows, before it saves");
  await until(() => !notesWindows().length, "Notes' window closed");
  check((savedText(TITLE) || "").includes("Typed beside the exam."), "what was being typed beside Skoura is saved first");
  check(await isLocked(m), "during the exam Notes is locked, in the page and the main process, its sidebar item greyed with the reason");
  await tryToOpen(m, "the exam");

  // ---- Skoura's page crashes mid-test ----------------------------------------------------------
  m.forcefullyCrashRenderer();
  await delay(300);
  app.emit("second-instance", {}, [], process.cwd(), {});
  await delay(300);
  check(!notesWindows().length, "with Skoura's page crashed mid-test, Notes stays shut");
  m.reload();
  await until(() => !m.isLoading() && js(m, "return Boolean(document.getElementById('notesNav')) && typeof NotesLock !== 'undefined';"), "Skoura's page again");
  await js(m, "await NotesLock.ready; document.getElementById('routineSetupDialog')?.close(); return true;");
  check(await isOpen(m), "after the reload the practice sitting is over, so the page settles the lock and Notes opens again");

  // ---- The Kana Test, with Notes showing in Skoura ---------------------------------------------
  await js(m, "await showView('notes'); return true;");
  await until(() => js(m, "return Boolean(document.querySelector('#notesView .notes-editor-text'));"), "Skoura's Notes page");
  await caretAtEnd(m, "#notesView");
  await type(m, " Typed in Skoura.");
  const kana = await js(m, `setKanaTestMode(true);
    await showView("kana");
    const rule = [...document.querySelectorAll(".kana-test-rules .settings-row")].some((row) => row.textContent.includes("Skoura Notes is closed until the test ends."));
    elements.kanaTestCards.querySelector('[data-kana-test-start="hiragana"]').click();
    return { rule, item: !document.getElementById("kanaTestPrompt").closest("[hidden]") };`);
  check(kana.rule, "the Kana Test's rules say Notes is closed");
  check(kana.item && await isLocked(m), "the Kana Test locks Notes from its first item");
  await until(() => (savedText(TITLE) || "").includes("Typed in Skoura."), "Skoura's Notes saved", 4000)
    .then(() => check(true, "what was typed in Skoura's Notes is saved when the test takes over"))
    .catch(() => check(false, "what was typed in Skoura's Notes is saved when the test takes over"));
  await tryToOpen(m, "the Kana Test");
  await js(m, `document.getElementById("kanaTestEnd").click();
    document.getElementById("kanaTestConfirmEnd").click();
    return true;`);
  await until(() => js(m, "return !document.getElementById('kanaTestDone').closest('[hidden]');"), "the Kana Test's results");
  check(await isOpen(m), "Notes opens again when the results show");
  await js(m, "document.getElementById('kanaTestDone').click(); setKanaTestMode(false); return true;");

  // ---- Grammar: a lesson quiz locks, practice doesn't ------------------------------------------
  const grammar = await js(m, `await showView("grammar");
    for (let i = 0; i < 200 && !window.GrammarLessonsController; i += 1) await new Promise((r) => setTimeout(r, 25));
    const lesson = GrammarLessonsData.LESSONS[0].id;
    const practised = GrammarLessonsController.practise(lesson);
    const duringPractice = NotesLock.active;
    return { lesson, practised, duringPractice };`);
  check(grammar.practised && !grammar.duringPractice, "a Grammar practice run leaves Notes open");
  await js(m, "await showView('dashboard'); return true;");
  const quiz = await js(m, `await showView("grammar");
    return GrammarLessonsController.takeQuiz(GrammarLessonsData.LESSONS[0].id);`);
  check(quiz && await isLocked(m), "a Grammar lesson quiz locks Notes");
  await tryToOpen(m, "a Grammar quiz");
  await js(m, "await showView('dashboard'); return true;");
  check(await isOpen(m), "leaving the quiz opens Notes again");

  // ---- Kanji: a lesson quiz locks --------------------------------------------------------------
  const kanji = await js(m, `document.getElementById("kanjiNav").click();
    for (let i = 0; i < 200 && !document.querySelector("#kanjiHomeStartLessons"); i += 1) await new Promise((r) => setTimeout(r, 25));
    document.querySelector("#kanjiHomeStartLessons").click();
    await new Promise((r) => setTimeout(r, 50));
    for (let i = 0; i < 200 && KanjiHome.screen() === "lesson"; i += 1) {
      if (NotesLock.active) return { early: true };
      document.querySelector("#kanjiLessonNext").click();
      await new Promise((r) => setTimeout(r, 10));
    }
    return { screen: KanjiHome.screen(), early: false };`);
  check(!kanji.early && kanji.screen === "quiz" && await isLocked(m), "a Kanji lesson leaves Notes open; its quiz locks it");
  await tryToOpen(m, "a Kanji quiz");
  await js(m, `document.getElementById("kanjiQuizEnd").click();
    await new Promise((r) => setTimeout(r, 100));
    document.querySelector("#kanjiQuizConfirmEnd, .kh-end-confirm button")?.click();
    return true;`);
  await until(() => js(m, "return KanjiHome.screen() !== 'quiz';"), "the Kanji quiz ended", 4000).catch(() => {});
  check(await isOpen(m), "ending the Kanji quiz opens Notes again");

  // ---- Afterwards ------------------------------------------------------------------------------
  const beside = await openBeside(main);
  check(Boolean(beside) && !beside.isDestroyed(), "after the tests Notes opens beside Skoura again");
  check((await js(beside.webContents, "return document.querySelector('.notes-editor-text').textContent;"))
    .includes("Before the tests. Typed beside the exam. Typed in Skoura."), "with everything typed before each test");
  app.quit();
}

run().catch((error) => {
  check(false, `the run finished (${error.stack || error.message})`);
  app.exit(1);
});
