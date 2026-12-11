"use strict";

// Two windows, one notebook: the real Skoura (src/main/main.js) on a
// throwaway profile, trying to lose or overwrite an edit. Run with:
// node tests/run-electron-test.js tests/notes-two-windows-e2e.js
//
// While Notes is open in its own window only that window writes the notes
// (the main process refuses Skoura's page, however it asks), and Skoura's
// own Notes stops saving; when the window closes, Skoura's Notes reads what
// it saved. Checked against: Skoura's hidden copy saving (minimised), a
// compromised Skoura page writing directly, typing fast then closing at
// once, the window's page crashing, the window's page hanging, Skoura's page
// crashing, going to sleep, a backup restore, and focus.

const { app, BrowserWindow, powerMonitor } = require("electron");
const {
  check, delay, until, js, type, caretAtEnd, notesWindows, start, skouraWindow, firstPage, openBeside,
  savedNotebook, savedText, report
} = require("./support/notes-app");

start();

app.on("will-quit", () => { process.exitCode = report("Notes two windows e2e"); });

const TITLE = "One notebook";
const away = (m) => js(m, "return document.getElementById('notesView').classList.contains('is-away');");
const paused = (m) => js(m, "return notesArea.isPaused();");
// Skoura's Notes is back: not away, read again, showing the page.
const docked = (m, text) => until(() => js(m, `if (document.getElementById("notesView").classList.contains("is-away") || notesArea.isPaused()) return null;
  const t = document.querySelector("#notesView .notes-editor-text")?.textContent || "";
  return t.includes(${JSON.stringify(text)}) ? t : null;`), `Skoura's Notes showing "${text}"`);
const savedHas = (text) => until(() => (savedText(TITLE) || "").includes(text), `"${text}" saved`);

async function run() {
  const main = await skouraWindow();
  const m = main.webContents;
  await firstPage(main, TITLE, "Start.");
  await savedHas("Start.");

  // ---- Opening: Skoura's copy saves, then stops ----------------------------------------------
  let win = await openBeside(main);
  let n = win.webContents;
  check(await away(m) && await paused(m), "while Notes' window is open, Skoura's Notes shows the card and stops saving");
  await caretAtEnd(n);
  await type(n, " From the window.");
  await savedHas("From the window.");
  // The window writes the page, then the notebook's index a moment later:
  // take the snapshot once its own saves have settled (no change for 1.5 s),
  // so only a write from Skoura's hidden copy can change it below.
  let settled = JSON.stringify(savedNotebook());
  for (let quiet = 0; quiet < 1500; quiet += 250) {
    await delay(250);
    const now = JSON.stringify(savedNotebook());
    if (now !== settled) { settled = now; quiet = -250; }
  }
  const before = settled;

  // ---- Skoura's hidden copy never saves over it ---------------------------------------------
  main.minimize();
  await until(() => js(m, "return document.visibilityState === 'hidden';"), "Skoura hidden", 5000).catch(() => {});
  await js(m, "await notesArea.saveNow(); window.dispatchEvent(new Event('pagehide')); return true;");
  await delay(1500);
  main.restore();
  const after = savedNotebook();
  const was = JSON.parse(before);
  const changed = [...new Set([...Object.keys(was), ...Object.keys(after)])]
    .filter((key) => JSON.stringify(was[key]) !== JSON.stringify(after[key]));
  check((savedText(TITLE) || "").includes("From the window.") && !changed.length,
    `Skoura's out-of-date copy saves nothing while the window is open (hidden, page closing, asked to save)${changed.length ? `: changed ${changed.join(", ")}` : ""}`);

  // ---- A compromised Skoura page can't write either -----------------------------------------
  const stale = await js(m, `const loaded = await window.desktop.notes.loadNotebook();
    const notebook = loaded.notebook;
    const id = Object.keys(notebook.pages)[0];
    notebook.pages[id].title = "Overwritten";
    const answers = [
      await window.rawInvokeForTestBridge("notes-save-notebook", notebook),
      await window.rawInvokeForTestBridge("notes-save-page", { id, title: "Overwritten", doc: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Gone" }] }] } }),
      await window.rawInvokeForTestBridge("notes-delete-page", id),
      await window.desktop.notes.saveNotebook(notebook)
    ];
    return answers.map((answer) => answer.ok === false && answer.elsewhere === true);`);
  check(stale.every(Boolean), "the main process refuses every write from Skoura's page while the window is open");
  check(savedNotebook().pages[Object.keys(savedNotebook().pages)[0]].title === TITLE && (savedText(TITLE) || "").includes("From the window."),
    "nothing it sent reached the notes");
  check(await js(n, "return (await window.desktop.notes.loadNotebook()).ok === true;"), "the window still reads and writes");

  // ---- Focus: the window doesn't take it -----------------------------------------------------
  main.focus();
  await delay(300);
  const focusedBefore = BrowserWindow.getFocusedWindow() === main;
  await js(m, "await window.desktop.setNativeTheme('dark'); await window.desktop.setNativeTheme('system'); return true;");
  await caretAtEnd(n);
  await type(n, " Typed unseen.");
  await savedHas("Typed unseen.");
  check(!focusedBefore || BrowserWindow.getFocusedWindow() === main, "saving and theme changes never take the focus from Skoura");

  // ---- Typing fast, then closing at once ----------------------------------------------------
  await caretAtEnd(n);
  for (const word of [" one", " two", " three", " four", " five"]) await type(n, word);
  win.close();
  const shown = await docked(m, "one two three four five");
  check(shown.includes("From the window. Typed unseen. one two three four five"), "closing mid-typing saves every word, and Skoura's Notes shows them");
  check((savedText(TITLE) || "").includes("one two three four five"), "and they are on disk");

  // ---- Skoura's Notes writes again -----------------------------------------------------------
  await caretAtEnd(m, "#notesView");
  await type(m, " Back in Skoura.");
  await savedHas("Back in Skoura.");
  check(true, "after the window closes, Skoura's own Notes saves again");

  // ---- The window's page crashes ------------------------------------------------------------
  win = await openBeside(main);
  n = win.webContents;
  await caretAtEnd(n);
  await type(n, " Before the crash.");
  await savedHas("Before the crash.");
  n.forcefullyCrashRenderer();
  await until(() => !notesWindows().length, "the crashed window gone");
  await docked(m, "Before the crash.");
  check(true, "a crashed Notes window closes, and Skoura's Notes shows what it had saved");
  await caretAtEnd(m, "#notesView");
  await type(m, " After the crash.");
  await savedHas("After the crash.");
  check(true, "and Skoura's own Notes can save again");

  // ---- The window's page hangs ----------------------------------------------------------------
  win = await openBeside(main);
  n = win.webContents;
  await caretAtEnd(n);
  await type(n, " Before the hang.");
  await savedHas("Before the hang.");
  n.executeJavaScript("const end = Date.now() + 8000; while (Date.now() < end) {} 1;").catch(() => {});
  await delay(200);
  const asked = Date.now();
  win.close();
  await until(() => !notesWindows().length, "the hung window gone", 8000);
  const took = Date.now() - asked;
  await docked(m, "Before the hang.");
  check(took < 6000, `a hung Notes window is closed anyway after a few seconds (${took} ms), and Skoura's Notes is back`);

  // ---- Skoura's page crashes while the window is open ------------------------------------------
  win = await openBeside(main);
  n = win.webContents;
  m.forcefullyCrashRenderer();
  await delay(500);
  await caretAtEnd(n);
  await type(n, " Skoura crashed.");
  await savedHas("Skoura crashed.");
  check(true, "with Skoura's page crashed, the window still saves");
  m.reload();
  await until(() => !m.isLoading() && js(m, "return Boolean(document.getElementById('notesNav'));"), "Skoura's page again");
  await js(m, "document.getElementById('routineSetupDialog')?.close(); document.getElementById('notesNav').click(); return true;");
  check(await until(() => js(m, "return document.getElementById('notesView').classList.contains('is-away') && typeof notesArea !== 'undefined' && notesArea.isPaused();"), "the card after the reload"),
    "Skoura's page, started again, finds the window open and shows the card");

  // ---- Going to sleep saves at once -----------------------------------------------------------
  await caretAtEnd(n);
  await type(n, " Asleep.");
  powerMonitor.emit("suspend");
  await delay(350);
  check((savedText(TITLE) || "").includes("Asleep."), "going to sleep saves the window's page at once, before its own pause");

  // ---- A backup restore closes the window first -------------------------------------------------
  const refused = await js(m, "return window.desktop.notes.restoreBegin({ date: '2026-01-01' });");
  check(refused.ok === false && /Close Notes' own window/.test(refused.error || ""), "the main process won't restore notes while the window is open");
  await js(m, "await closeNotesWindowFirst(); return true;");
  check(!notesWindows().length && !(await away(m)) && !(await paused(m)), "Settings closes the window (it saves) and Skoura's Notes is back before a restore");
  check((await docked(m, "Asleep.")).includes("Skoura crashed. Asleep."), "with everything the window wrote");

  // Every word written, in either window, in order.
  check((savedText(TITLE) || "") === "Start. From the window. Typed unseen. one two three four five Back in Skoura. Before the crash. After the crash. Before the hang. Skoura crashed. Asleep.",
    "nothing was lost or overwritten");
  app.quit();
}

run().catch((error) => {
  check(false, `the run finished (${error.stack || error.message})`);
  app.exit(1);
});
