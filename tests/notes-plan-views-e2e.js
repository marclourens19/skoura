"use strict";

// A study plan's Board and Calendar, and Fill from my progress, in Skoura's
// real page with a real notes store in a throwaway profile. Today is 9
// December 2026 by Skoura's clock (localDateKey).
//
// Board: To do, Doing and Done columns; a card moves from its menu or with
// Alt+← and Alt+→ (nothing is dragged), the arrows go between cards, Space
// ticks, Enter names, Delete removes (Undo), New task in a column.
// Calendar: the month with each task on its due day, ‹ Today ›, a chip's
// menu, Show in table, tasks without a date counted.
// Fill: the suggestions from seeded records (through the read-only
// notes-study-progress call), ticks and the count, Add, Undo, nothing
// suggested twice, a plan with no exam date, one whose date has passed,
// and progress that can't be read. The chosen view is there after a restart.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");
const { studyProgress, KEYS } = require("../src/main/notes-study-progress");
const model = require("../src/shared/notes-model.js");
const lessonsData = require("../src/shared/grammar-lessons-data");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-plan-views");
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page", "notes-export-markdown", "notes-study-progress"];
const id = (name) => `${name}`.toLowerCase().padEnd(16, "_");
const KEYS_CODES = { Enter: 13, Escape: 27, Tab: 9, Delete: 46, Home: 36, End: 35, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, F10: 121, " ": 32 };
const TODAY = "2026-12-09";

// The learner's records: Unit 1 passed, kana mastered, 40 of 103 kanji,
// 180 words mature, 2 of 4 books, no practice exam yet.
const SEEDED = {
  [KEYS.lessons]: JSON.stringify({
    lessons: Object.fromEntries(lessonsData.LESSONS.filter((lesson) => lesson.unit === lessonsData.UNITS[0].id).map((lesson) => [lesson.id, { completed: true, firstCompletedAt: 1 }])),
    units: { [lessonsData.UNITS[0].id]: { passed: true, firstPassedAt: 1 } }
  }),
  [KEYS.snapshot]: JSON.stringify({ version: 1, days: { [TODAY]: { levels: { N5: { kana: { total: 214, mastered: 214 }, kanji: { total: 103, known: 40 }, vocab: { total: 1261, strong: 180 } } }, account: {} } } }),
  [KEYS.reading]: JSON.stringify({ 300011: { pagesRead: 10 }, 300012: { pagesRead: 10 } })
};
const BOOKS = [{ id: 300011, pages: 10 }, { id: 300012, pages: 10 }, { id: 300013, pages: 10 }, { id: 300014, pages: 10 }];
let progressAnswer = () => studyProgress({ data: SEEDED, books: BOOKS });
let progressCalls = 0;

const PAGE_HELPERS = `
  window.t = {
    async until(test, what, ms = 8000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (test()) return true;
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      throw new Error("Timed out: " + what);
    },
    q(selector) { return document.querySelector("#notesView " + selector); },
    all(selector) { return [...document.querySelectorAll("#notesView " + selector)]; },
    row(label) {
      return this.all('[role="treeitem"]').find((row) => row.querySelector(".notes-row-label")?.textContent === label);
    },
    title() { return this.q(".notes-title")?.textContent; },
    view(name) { return this.q('.notes-plan-head [data-view="' + name + '"]'); },
    pressed() { return this.all(".notes-plan-head .kh-segment").filter((each) => each.getAttribute("aria-pressed") === "true").map((each) => each.textContent).join(","); },
    board() {
      return this.all(".notes-board-col").map((column) => column.querySelector(".notes-board-head span").textContent + ":" +
        [...column.querySelectorAll(".notes-board-card .notes-plan-text")].map((each) => each.textContent).join("/"));
    },
    card(task) { return this.all(".notes-board-card").find((each) => each.querySelector(".notes-plan-text")?.textContent === task); },
    focused() {
      const active = document.activeElement;
      return active?.closest(".notes-board-card")?.querySelector(".notes-plan-text")?.textContent
        || (active?.dataset?.column && active.closest("tr").querySelector(".notes-plan-text")?.textContent + ":" + active.dataset.column)
        || active?.getAttribute("aria-label") || active?.className || "";
    },
    chips(date) { return [...(this.q('.notes-plan-day[data-date="' + date + '"]')?.querySelectorAll(".notes-plan-chip") || [])].map((each) => each.textContent); },
    tasks() { return this.all(".notes-plan-row .notes-plan-text").map((each) => each.textContent); },
    prop(name) {
      const row = this.all(".notes-prop").find((each) => each.querySelector("dt")?.textContent.trim() === name);
      return row?.querySelector("dd")?.textContent.trim();
    },
    menu() { return [...document.querySelectorAll(".notes-menu [role^=menuitem]")].map((item) => item.textContent.trim()); },
    choose(label) { [...document.querySelectorAll(".notes-menu [role^=menuitem]")].find((item) => item.textContent.trim() === label).click(); },
    fill() { return document.querySelector("dialog.notes-fill[open]"); },
    fillRows() {
      return [...document.querySelectorAll("dialog.notes-fill .notes-fill-row")].map((row) => [
        row.querySelector("strong").textContent, row.querySelector("small").textContent,
        row.querySelector(".notes-fill-due")?.textContent || "", row.querySelector("input").checked].join("|"));
    },
    fillButton(label) { return [...document.querySelectorAll("dialog.notes-fill button")].find((each) => each.textContent === label); },
    note() {
      const note = this.q(".notes-note");
      return note && !note.hidden ? note.textContent : "";
    }
  };
  true;
`;

function serve(folder) {
  const store = createNotesStore({ directory: folder });
  for (const channel of CHANNELS) ipcMain.removeHandler(channel);
  ipcMain.handle("notes-load-notebook", () => store.loadNotebook());
  ipcMain.handle("notes-save-notebook", (_event, notebook) => store.saveNotebook(notebook));
  ipcMain.handle("notes-load-page", (_event, pageId) => store.loadPage(pageId));
  ipcMain.handle("notes-save-page", (_event, page) => store.savePage(page));
  ipcMain.handle("notes-delete-page", (_event, pageId) => store.deletePage(pageId));
  ipcMain.handle("notes-export-markdown", () => ({ ok: false, canceled: true }));
  ipcMain.handle("notes-study-progress", () => {
    progressCalls += 1;
    return progressAnswer();
  });
  return store;
}

async function seed(folder) {
  const now = Date.now() - 3600000;
  let nb = model.createNotebook();
  nb = model.addPage(nb, { id: id("trip"), title: "My trip", now }).notebook;
  nb = model.addPage(nb, { id: id("plan"), kind: "plan", title: "Ready for SJP-5", now }).notebook;
  nb = model.setExamDate(nb, id("plan"), "2027-07-05", { now });
  const rows = [
    ["Finish Unit 7", "grammar", "2026-12-14", "done"],
    ["Unit 8 lessons", "grammar", "2026-12-21", "doing"],
    ["First 40 kanji", "kanji", "2026-12-31", "doing"],
    ["300 words mature", "vocab", "2027-01-15", "todo"],
    ["Practice exam", "exam", "2026-12-21", "todo"]
  ];
  rows.forEach(([task, section, due, status], index) => {
    nb = model.addTask(nb, id("plan"), { task, section, due, status }, { id: id(`r${index}`), now }).notebook;
  });
  nb = model.addPage(nb, { id: id("nodate"), kind: "plan", title: "No date yet", now }).notebook;
  nb = model.addPage(nb, { id: id("past"), kind: "plan", title: "Last time", now }).notebook;
  nb = model.setExamDate(nb, id("past"), "2026-07-05", { now });
  const store = createNotesStore({ directory: folder });
  for (const pageId of Object.keys(nb.pages)) await store.savePage({ ...nb.pages[pageId], doc: model.emptyDoc() });
  await store.saveNotebook(nb);
  await store.flush();
}

async function openSkoura(root, problems) {
  const win = new BrowserWindow({
    show: true, x: -6000, y: 0, width: 1366, height: 900, skipTaskbar: true, focusable: false,
    webPreferences: { contextIsolation: true, preload: path.join(__dirname, "support", "notes-tree-preload.js"), backgroundThrottling: false }
  });
  win.webContents.on("console-message", (event) => {
    if (event.level === "warning" || event.level === "error") problems.push(`${event.level}: ${event.message}`);
  });
  const dbg = win.webContents.debugger;
  dbg.attach("1.3");
  const send = (method, params = {}) => Promise.race([dbg.sendCommand(method, params), wait(20000).then(() => { throw new Error(`${method} timed out`); })]);
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  const page = path.join(root, "src", "index.html");
  await win.loadFile(page, { query: { view: "dashboard" } });
  await js(`localStorage.setItem("skoura-terms-v1", JSON.stringify({ version: "alpha-0.4" })); return true;`);
  await win.loadFile(page, { query: { view: "dashboard" } });
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await win.webContents.executeJavaScript(PAGE_HELPERS);
  await js(`
    accountability.onboarded = true;
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    window.desktop = { ...(window.desktop || {}), notes: window.notesTestStore };
    const realDateKey = window.localDateKey;
    window.localDateKey = (date) => (date === undefined ? "${TODAY}" : realDateKey(date));
    document.querySelector("#notesNav").click();
    await t.until(() => t.row("My trip"), "the page list");
    return true;`);
  const frame = () => js(`await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 120); }); return true;`);
  async function click({ x, y }) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
    await frame();
  }
  // One key; mods "alt", "shift" or "alt+shift".
  async function key(name, mods = "") {
    const code = KEYS_CODES[name];
    const modifiers = (mods.includes("alt") ? 1 : 0) + (mods.includes("shift") ? 8 : 0);
    const text = modifiers ? undefined : name === "Enter" ? "\r" : name === " " ? " " : undefined;
    await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key: name, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, modifiers, text, unmodifiedText: text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, modifiers });
    await frame();
  }
  async function typeText(value) {
    for (const char of value) await send("Input.insertText", { text: char });
    await frame();
  }
  // Where to click: scrolled into view first when it is off screen (a
  // smaller screen shrinks the test's window).
  const at = async (code) => js(`const target = (${code}); target.scrollIntoView({ block: "nearest" }); const box = target.getBoundingClientRect(); return { x: Math.round(box.left + Math.min(40, box.width / 2)), y: Math.round(box.top + box.height / 2) };`);
  return { win, js, click, key, typeText, at };
}

async function run() {
  const root = path.resolve(__dirname, "..");
  const folder = path.join(app.getPath("userData"), "notes");
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const onDisk = () => JSON.parse(fs.readFileSync(path.join(folder, "notebook.json"), "utf8"));
  const saved = (page = "plan") => onDisk().pages[id(page)].plan;
  async function until(test, what, ms = 8000) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      try { if (test()) return true; } catch { /* not written yet */ }
      await wait(50);
    }
    throw new Error(`Timed out: ${what}`);
  }

  fs.mkdirSync(folder, { recursive: true });
  await seed(folder);
  serve(folder);
  const problems = [];
  let { win, js, click, key, typeText, at } = await openSkoura(root, problems);

  await click(await at(`t.row("Ready for SJP-5")`));
  await js(`await t.until(() => t.title() === "Ready for SJP-5" && t.q(".notes-plan-row"), "the plan"); return true;`);
  check(await js(`return t.pressed();`) === "Table", "a plan opens on its table");

  // ---- Board -------------------------------------------------------------------------------
  const editedBefore = onDisk().pages[id("plan")].editedAt;
  await click(await at(`t.view("board")`));
  let now = await js(`await t.until(() => t.q(".notes-board"), "the board"); return {
    board: t.board(), pressed: t.pressed(), counts: t.all(".notes-board-count").map((each) => each.textContent).join(","),
    dragged: document.querySelectorAll("#notesView .notes-board [draggable=true]").length,
    meta: t.card("300 words mature").querySelector(".notes-board-meta").textContent };`);
  check(now.pressed === "Board", "Board is chosen");
  check(now.board.join(" | ") === "To do:300 words mature/Practice exam | Doing:Unit 8 lessons/First 40 kanji | Done:Finish Unit 7", `three columns (${now.board.join(" | ")})`);
  check(now.counts === "2,2,1", "each column's count");
  check(now.meta === "Vocab15 Jan 2027", `a card's section and due date (${now.meta})`);
  check(now.dragged === 0, "nothing on the board can be dragged");
  await until(() => saved().view === "board", "the view saved");
  check(saved().view === "board", "the chosen view is saved");
  check(onDisk().pages[id("plan")].editedAt === editedBefore, "switching views isn't an edit");

  // Keys: across, down, Alt+→ moves a card, and the keyboard goes with it.
  await js(`t.card("300 words mature").querySelector(".notes-board-face").focus(); return true;`);
  check(await js(`return t.all(".notes-board-face").filter((each) => each.tabIndex === 0).length;`) === 1, "one card takes Tab");
  await key("ArrowDown");
  check(await js(`return t.focused();`) === "Practice exam", "↓ goes to the next card");
  await key("ArrowRight");
  check(await js(`return t.focused();`) === "First 40 kanji", "→ goes to the next column");
  await key("ArrowRight", "alt");
  now = await js(`await t.until(() => t.board()[2].includes("First 40 kanji"), "moved to Done"); return { board: t.board(), focused: t.focused() };`);
  check(now.board[1] === "Doing:Unit 8 lessons" && now.board[2] === "Done:Finish Unit 7/First 40 kanji", `Alt+→ moves the card to Done (${now.board.join(" | ")})`);
  check(now.focused === "First 40 kanji", "and the card keeps the keyboard");
  await key("ArrowLeft", "alt");
  await key("ArrowLeft", "alt");
  now = await js(`await t.until(() => t.board()[0].includes("First 40 kanji"), "moved to To do"); return { board: t.board(), focused: t.focused() };`);
  check(now.board[0] === "To do:First 40 kanji/300 words mature/Practice exam" && now.focused === "First 40 kanji", `Alt+← twice: back to To do (${now.board[0]})`);
  await until(() => saved().rows.find((row) => row.task === "First 40 kanji").status === "todo", "the move saved");
  check(true, "a move is saved");

  // Space ticks: the card goes to Done.
  await key(" ");
  now = await js(`await t.until(() => t.board()[2].includes("First 40 kanji"), "ticked"); return { focused: t.focused(), done: t.card("First 40 kanji").classList.contains("is-done"), progress: t.prop("Progress") };`);
  check(now.done && now.focused === "First 40 kanji" && now.progress === "2 of 5 done", "Space ticks it: Done, struck through, progress up");

  // The card's menu.
  await js(`t.card("300 words mature").querySelector(".notes-board-face").focus(); return true;`);
  await key("F10", "shift");
  now = await js(`await t.until(() => t.menu().length, "the card menu"); return t.menu().join(",");`);
  check(now === "Move to Doing,Move to Done,Edit,Delete", `a card's menu, from Shift+F10 (${now})`);
  await js(`t.choose("Move to Doing"); await t.until(() => t.board()[1].includes("300 words mature"), "moved"); return true;`);
  check(await js(`return t.focused();`) === "300 words mature", "Move to Doing, and the card keeps the keyboard");
  await click(await at(`t.card("Unit 8 lessons").querySelector(".notes-board-more")`));
  now = await js(`await t.until(() => t.menu().length, "the ••• menu"); return t.menu().join(",");`);
  check(now === "Move to To do,Move to Done,Edit,Delete", "••• opens the same menu");
  await js(`t.choose("Edit"); await t.until(() => t.q(".notes-board .notes-plan-input"), "editing"); return true;`);
  await js(`t.q(".notes-board .notes-plan-input").select(); return true;`);
  await typeText("Unit 8: ている");
  await key("Enter");
  now = await js(`await t.until(() => t.card("Unit 8: ている"), "renamed"); return t.focused();`);
  check(now === "Unit 8: ている", "Edit names the card in place");

  // New task in a column.
  await click(await at(`t.q('.notes-board-add[data-add="doing"]')`));
  await js(`await t.until(() => document.activeElement?.classList.contains("notes-plan-input"), "naming"); return true;`);
  await typeText("Kanji 41–60");
  await key("Enter");
  now = await js(`await t.until(() => t.card("Kanji 41–60"), "the new card"); return t.board()[1];`);
  check(now === "Doing:Unit 8: ている/300 words mature/Kanji 41–60", `New task in Doing (${now})`);
  await until(() => saved().rows.some((row) => row.task === "Kanji 41–60" && row.status === "doing"), "the new card saved");
  check(true, "it is saved as Doing");

  // Delete and Undo.
  await js(`t.card("Kanji 41–60").querySelector(".notes-board-face").focus(); return true;`);
  await key("Delete");
  now = await js(`await t.until(() => !t.card("Kanji 41–60"), "deleted"); await t.until(() => t.note(), "the note"); return t.note();`);
  check(/Task deleted/.test(now), "Delete removes the card, with Undo");
  await js(`t.all(".notes-note button").find((each) => /Undo/.test(each.textContent)).click(); await t.until(() => t.card("Kanji 41–60"), "back"); return true;`);
  check(true, "Undo brings it back");

  // ---- Calendar ------------------------------------------------------------------------------
  await click(await at(`t.view("calendar")`));
  now = await js(`await t.until(() => t.q(".notes-plan-calendar"), "the calendar"); return {
    month: t.q(".notes-plan-cal-title").textContent, today: t.q(".notes-plan-day.is-today")?.dataset.date,
    fourteenth: t.chips("2026-12-14"), twentyFirst: t.chips("2026-12-21"), tinted: t.all(".notes-plan-day.is-page").map((each) => each.dataset.date).join(","),
    undated: t.q(".notes-plan-undated")?.textContent, label: t.q('.notes-plan-day[data-date="2026-12-21"]').getAttribute("aria-label"),
    cells: t.all(".notes-plan-day").length };`);
  check(now.month === "December 2026" && now.today === TODAY, `the month of today, today outlined (${now.month}, ${now.today})`);
  check(now.cells === 35, "whole weeks");
  check(now.fourteenth.join() === "Finish Unit 7" && now.twentyFirst.join() === "Unit 8: ている,Practice exam", `tasks on their due days (${now.twentyFirst})`);
  check(now.tinted === "2026-12-14,2026-12-21,2026-12-31", `days with tasks are tinted (${now.tinted})`);
  check(now.label === "Monday 21 December, 2 tasks", `a day says what's on it (${now.label})`);
  check(now.undated === "1 task has no due date. It's in the table.", "a task without a date is counted");
  check(await js(`return t.q(".notes-plan-day.is-page .notes-plan-chip.is-done")?.textContent;`) === "Finish Unit 7", "a done task's chip is struck through");
  await click(await at(`t.q('.notes-plan-cal-head [aria-label="Next month"]')`));
  now = await js(`await t.until(() => t.q(".notes-plan-cal-title").textContent === "January 2027", "next month"); return t.chips("2027-01-15");`);
  check(now.join() === "300 words mature", "› shows next month's tasks");
  await click(await at(`t.q('.notes-plan-cal-head [aria-label="This month"]')`));
  await js(`await t.until(() => t.q(".notes-plan-cal-title").textContent === "December 2026", "back"); return true;`);
  check(true, "Today goes back to this month");
  await click(await at(`t.all(".notes-plan-chip").find((each) => each.textContent === "Practice exam")`));
  now = await js(`await t.until(() => t.menu().length, "the chip menu"); return t.menu().join(",");`);
  check(now === "Move to Doing,Move to Done,Show in table,Delete", `a chip's menu (${now})`);
  await js(`t.choose("Move to Done"); await t.until(() => t.all(".notes-plan-chip.is-done").some((each) => each.textContent === "Practice exam"), "done"); return true;`);
  check(await js(`return t.focused();`) === "Practice exam, Done, Exam", "the chip keeps the keyboard after a move");
  await click(await at(`t.all(".notes-plan-chip").find((each) => each.textContent === "Practice exam")`));
  await js(`await t.until(() => t.menu().length, "the chip menu"); t.choose("Show in table"); await t.until(() => t.q(".notes-plan-table"), "the table"); return true;`);
  now = await js(`return { pressed: t.pressed(), focused: t.focused() };`);
  check(now.pressed === "Table" && now.focused === "Practice exam:task", `Show in table opens the table on that task (${now.focused})`);

  // ---- Fill from my progress ----------------------------------------------------------------
  const before = saved().rows.length;
  await click(await at(`t.q(".notes-plan-fill")`));
  now = await js(`await t.until(() => t.fill(), "the sheet"); return { rows: t.fillRows(), add: t.fillButton("Add " + t.fillRows().length + " tasks")?.textContent, why: Boolean(document.querySelector(".notes-fill-why")) };`);
  const units = lessonsData.UNITS.length;
  check(now.rows.length === (units - 1) + 4 + 4 + 1 + 1, `one per unfinished unit, kanji, words, books and the exam (${now.rows.length})`);
  check(now.rows.every((row) => row.endsWith("|true")), "all ticked at first");
  check(!now.why, "with an exam date, nothing to explain");
  check(now.rows[0] === `Finish Unit 2: ${lessonsData.UNITS[1].title}|${lessonsData.LESSONS.filter((lesson) => lesson.unit === lessonsData.UNITS[1].id).length} lessons left|21 Dec|true`, `the first suggestion (${now.rows[0]})`);
  check(now.rows.includes("Know 55 kanji|40 known so far|27 Jan 2027|true"), "kanji from the records");
  check(now.rows.includes("Get 450 words to mature|180 mature so far|27 Jan 2027|true"), "words from the records");
  check(now.rows.includes("Finish all 4 books|2 books finished so far|21 Jun 2027|true"), "books from the shelf");
  check(now.rows.includes("Take a full practice exam|Not taken yet|21 Jun 2027|true"), "the practice exam two weeks before");
  check(!now.rows.some((row) => /kana/.test(row)), "kana all mastered: nothing for kana");
  check(now.add === `Add ${now.rows.length} tasks`, "Add counts the ticks");
  const total = now.rows.length;
  // Untick all but three.
  await js(`[...document.querySelectorAll("dialog.notes-fill .notes-fill-row")].slice(3).forEach((row) => row.click()); return true;`);
  now = await js(`return { rows: t.fillRows().filter((row) => row.endsWith("|true")).length, add: document.querySelector(".notes-fill-add").textContent, ticks: document.querySelectorAll("dialog.notes-fill .notes-plan-tick.is-on").length };`);
  check(now.rows === 3 && now.add === "Add 3 tasks" && now.ticks === 3, "unticking: the count follows");
  await click(await at(`document.querySelector(".notes-fill-add")`));
  now = await js(`await t.until(() => !t.fill(), "closed"); await t.until(() => t.note(), "the note"); return { note: t.note(), tasks: t.tasks() };`);
  check(/3 tasks added/.test(now.note), `Add adds them and says so (${now.note})`);
  check(now.tasks.slice(-3).join("/") === `Finish Unit 2: ${lessonsData.UNITS[1].title}/Finish Unit 3: ${lessonsData.UNITS[2].title}/Finish Unit 4: ${lessonsData.UNITS[3].title}`, "the three are at the end of the table");
  await until(() => saved().rows.length === before + 3, "the three saved");
  const addedRow = saved().rows[before];
  check(addedRow.section === "grammar" && addedRow.due === "2026-12-21" && addedRow.status === "todo" && addedRow.ref?.type === "grammar-unit", "with section, due date, To do and what it stands for");
  // Undo takes all three away.
  await js(`t.all(".notes-note button").find((each) => /Undo/.test(each.textContent)).click(); return true;`);
  await until(() => saved().rows.length === before, "the undo saved");
  check(await js(`return t.tasks().length;`) === before, "Undo takes all three away");
  // Again: add every suggestion; then nothing is suggested twice.
  await click(await at(`t.q(".notes-plan-fill")`));
  await js(`await t.until(() => t.fill(), "the sheet"); return true;`);
  await click(await at(`document.querySelector(".notes-fill-add")`));
  await until(() => saved().rows.length === before + total, "all added");
  check(true, `Add ${total} tasks adds them all`);
  await click(await at(`t.q(".notes-plan-fill")`));
  now = await js(`await t.until(() => t.fill(), "the sheet"); return { rows: t.fillRows().length, text: t.fill().querySelector(".settings-sheet-head p").textContent, buttons: [...t.fill().querySelectorAll("button")].map((each) => each.textContent).join(",") };`);
  check(now.rows === 0 && /Nothing to suggest/.test(now.text) && now.buttons === "Close", "nothing is suggested twice");
  await key("Escape");
  check(await js(`await t.until(() => !t.fill(), "closed"); return document.activeElement?.classList.contains("notes-plan-fill");`), "Escape closes it; the button has the keyboard again");
  const calls = progressCalls;

  // No exam date, and one that has passed.
  await click(await at(`t.row("No date yet")`));
  await js(`await t.until(() => t.title() === "No date yet" && t.q(".notes-plan-fill"), "the plan"); return true;`);
  await click(await at(`t.q(".notes-plan-fill")`));
  now = await js(`await t.until(() => t.fill(), "the sheet"); return { why: document.querySelector(".notes-fill-why")?.textContent, dues: t.fillRows().map((row) => row.split("|")[2]).filter(Boolean).length, first: t.fillRows()[0] };`);
  check(/Add an exam date/.test(now.why) && now.dues === 0, "no exam date: said so, and no due dates");
  check(now.first.startsWith("Finish Unit 2"), "in section order");
  await click(await at(`t.fillButton("Cancel")`));
  await js(`await t.until(() => !t.fill(), "closed"); return true;`);
  check(saved("nodate").rows.length === 0, "Cancel adds nothing");
  await click(await at(`t.row("Last time")`));
  await js(`await t.until(() => t.title() === "Last time" && t.q(".notes-plan-fill"), "the plan"); return true;`);
  await click(await at(`t.q(".notes-plan-fill")`));
  now = await js(`await t.until(() => t.fill(), "the sheet"); return { why: document.querySelector(".notes-fill-why")?.textContent, dues: t.fillRows().map((row) => row.split("|")[2]).filter(Boolean).length };`);
  check(/exam date has passed/.test(now.why) && now.dues === 0, "an exam date that has passed: said so, no due dates");
  await key("Escape");
  await js(`await t.until(() => !t.fill(), "closed"); return true;`);
  check(progressCalls === calls + 2, "the progress is read each time the sheet opens");

  // Progress that can't be read.
  progressAnswer = () => ({ ok: false, error: "no" });
  await click(await at(`t.q(".notes-plan-fill")`));
  now = await js(`await t.until(() => t.note(), "the note"); return { note: t.note(), sheet: Boolean(t.fill()) };`);
  check(/Your progress can't be read/.test(now.note) && !now.sheet, "progress that can't be read: said so, no sheet");

  // ---- After a restart -----------------------------------------------------------------------
  await click(await at(`t.row("Ready for SJP-5")`));
  await js(`await t.until(() => t.title() === "Ready for SJP-5" && t.view("calendar"), "the plan"); return true;`);
  await click(await at(`t.view("calendar")`));
  await until(() => saved().view === "calendar", "calendar saved");
  win.destroy();
  serve(folder);
  ({ win, js, click, key, typeText, at } = await openSkoura(root, problems));
  await click(await at(`t.row("Ready for SJP-5")`));
  now = await js(`await t.until(() => t.title() === "Ready for SJP-5" && t.q(".notes-plan-calendar"), "the calendar again"); return { pressed: t.pressed(), chips: t.chips("2026-12-21") };`);
  check(now.pressed === "Calendar" && now.chips.slice(0, 2).join() === "Unit 8: ている,Practice exam", `after a restart the plan opens on its calendar, as left (${now.pressed}: ${now.chips})`);

  win.destroy();
  check(problems.filter((line) => !/Failed to load resource: net::ERR_FILE_NOT_FOUND/.test(line)).length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  process.stdout.write(`Notes plan views e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
