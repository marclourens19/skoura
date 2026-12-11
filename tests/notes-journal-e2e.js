"use strict";

// The journal, in Skoura's real page with a real notes store in a
// throwaway profile. "Today" is Skoura's own (localDateKey), which the test
// moves to cross midnight and to set the clock back.
//
// One page a day: Journal opens today's, kept only once written in (a blank
// day is never saved). Its icon is the weekday's kanji, its title the date,
// and its "Studied" line comes from the main process (notes-study-day).
// ‹ › step a day (not past today, unless a later page exists), Month shows
// the calendar with written days tinted and today outlined. Writing across
// midnight stays in the day it was; a blank today follows the clock.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");
const studyDay = require("../src/main/notes-study-day");
const model = require("../src/shared/notes-model.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-journal");
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page", "notes-export-markdown", "notes-study-day"];
const id = (name) => `${name}`.toLowerCase().padEnd(16, "_");
const local = (date, hours, minutes = 0, seconds = 0) => {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day, hours, minutes, seconds).getTime();
};
const text = (words) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: words }] }] });

// The answer log and the daily snapshot, as the main process would read them.
const ANSWERS = [
  ...Array.from({ length: 6 }, (_, index) => ({ at: local("2026-12-08", 8, index * 2), section: "grammar", item: `pattern-${index}`, ms: 30000 })),
  ...Array.from({ length: 20 }, (_, index) => ({ at: local("2026-12-08", 19, 0, index * 10), section: "vocab", item: `word-${index}`, ms: 4000 })),
  { at: local("2026-12-08", 21), section: "kana", item: "hiragana:あ", ms: 1500 }
];
const DATA = { "skoura-daily-snapshot-v1": JSON.stringify({ version: 1, days: { "2026-12-08": { account: { today: { done: 2, minutes: 5 } } } } }) };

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
    place(kind) { return this.q('[data-place="' + kind + '"]'); },
    title() { return this.q(".notes-title")?.textContent; },
    crumbs() { return this.all(".notes-crumbs .notes-crumb").map((crumb) => crumb.textContent).join(" / "); },
    editor() { return this.q(".notes-blocks .ProseMirror"); },
    text() { return this.editor()?.textContent || ""; },
    studied() { return [...(this.q(".notes-journal-study")?.children || [])].map((part) => part.textContent.trim()).join(" "); },
    button(label) { return this.all("button").find((each) => each.textContent.trim() === label || each.getAttribute("aria-label") === label); },
    day(date) { return this.q('.notes-journal-day[data-date="' + date + '"]'); },
    caretAtEnd() {
      const editor = this.editor();
      editor.focus();
      const last = [...editor.children].filter((node) => node.matches("p")).pop();
      getSelection().collapse(last, last.childNodes.length);
    },
    // Skoura's clock, for the journal: today is whatever the test says.
    setToday(date) {
      window.__journalToday = date;
      window.dispatchEvent(new Event("focus"));
    }
  };
  if (!window.__realLocalDateKey) {
    window.__realLocalDateKey = window.localDateKey;
    window.localDateKey = (date) => (date === undefined && window.__journalToday ? window.__journalToday : window.__realLocalDateKey(date));
  }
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
  // As main.js does it, with this test's records.
  ipcMain.handle("notes-study-day", (_event, date) => studyDay.studyDay({
    date,
    data: DATA,
    answersBetween: (from, to) => ANSWERS.filter((answer) => answer.at >= from && answer.at < to)
  }));
  return store;
}

async function seed(folder) {
  let nb = model.createNotebook();
  nb = model.addPage(nb, { id: id("trip"), title: "My trip", now: Date.now() }).notebook;
  nb = model.journalPage(nb, "2026-12-01", { id: id("dec1"), now: local("2026-12-01", 20) }).notebook;
  nb = model.journalPage(nb, "2026-12-07", { id: id("dec7"), now: local("2026-12-07", 21) }).notebook;
  const docs = {
    [id("trip")]: text("Kyoto, day one."),
    [id("dec1")]: text("Kana row た done. Slow but right."),
    [id("dec7")]: text("Finally got the て-form of 行く right.")
  };
  const store = createNotesStore({ directory: folder });
  for (const pageId of Object.keys(nb.pages)) await store.savePage({ ...nb.pages[pageId], doc: docs[pageId] || model.emptyDoc() });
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
    t.setToday("2026-12-08");
    document.querySelector("#notesNav").click();
    await t.until(() => t.row("My trip"), "the page list");
    return true;`);
  const frame = () => js(`await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 200); }); return true;`);
  async function click({ x, y }) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
    await frame();
  }
  async function typeText(value) {
    for (const char of value) {
      await send("Input.insertText", { text: char });
      await frame();
    }
  }
  const at = async (code) => js(`const box = (${code}).getBoundingClientRect(); return { x: Math.round(box.left + Math.min(60, box.width / 2)), y: Math.round(box.top + box.height / 2) };`);
  return { win, js, click, typeText, at };
}

async function run() {
  const root = path.resolve(__dirname, "..");
  const folder = path.join(app.getPath("userData"), "notes");
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const onDisk = () => JSON.parse(fs.readFileSync(path.join(folder, "notebook.json"), "utf8"));
  const pageFile = (pageId) => {
    try { return JSON.parse(fs.readFileSync(path.join(folder, "pages", `${pageId}.json`), "utf8")); } catch { return null; }
  };
  const words = (doc) => JSON.stringify(doc || {}).match(/"text":"([^"]*)"/g)?.map((part) => part.slice(8, -1)).join("") || "";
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
  const pagesBefore = fs.readdirSync(path.join(folder, "pages")).length;
  serve(folder);
  const problems = [];
  let { win, js, click, typeText, at } = await openSkoura(root, problems);
  const show = (code) => js(`return (${code});`);

  // ---- Today's page, before it is written in ---------------------------------------------
  await click(await at(`t.place("journal")`));
  let now = await js(`await t.until(() => t.title() === "Tuesday 8 December" && t.editor(), "today's page"); return {
    crumbs: t.crumbs(), icon: t.q(".notes-icon-button .notes-glyph")?.textContent, active: t.place("journal").classList.contains("is-active"),
    hint: t.q(".notes-empty-hint")?.dataset.hint, kept: t.q(".notes-journal-kept")?.textContent,
    view: t.all(".kh-segment").map((each) => each.textContent + ":" + each.getAttribute("aria-pressed")).join(","),
    nextOff: t.button("Next day").disabled, tools: t.q(".notes-tools").hidden, editable: t.q(".notes-title-text").isContentEditable };`);
  check(now.crumbs === "Journal / Tuesday 8 December" && now.active, `Journal opens today's page (${now.crumbs})`);
  check(now.icon === "火", `its icon is the weekday's kanji (${now.icon})`);
  check(now.hint === "Write about today…" && now.kept === "Today's page is kept once you write in it.", "a blank today asks to be written in, and says it is kept once it is");
  check(now.view === "Day:true,Month:false", `the Day · Month switch shows Day (${now.view})`);
  check(now.nextOff, "› can't go past today");
  check(now.tools && !now.editable, "a blank day has no page menu, and its title is the date, not typed");
  now = await js(`await t.until(() => /min/.test(t.studied()), "the day's study"); return t.studied();`);
  check(now === "14 min · 1 kana · 20 words · 6 questions · 2 Today tasks", `the Studied line is the day's records (${now})`);
  check(!onDisk().journal["2026-12-08"], "nothing is saved for a day that is only looked at");

  // Leaving it blank keeps nothing.
  await click(await at(`t.row("My trip")`));
  await js(`await t.until(() => t.title() === "My trip", "My trip"); return true;`);
  await wait(900);
  check(!onDisk().journal["2026-12-08"] && fs.readdirSync(path.join(folder, "pages")).length === pagesBefore, "a blank day left behind leaves no page and no file");

  // ---- Writing in it keeps it -----------------------------------------------------------
  await click(await at(`t.place("journal")`));
  await js(`await t.until(() => t.title() === "Tuesday 8 December" && t.editor(), "today again"); t.caretAtEnd(); return true;`);
  await typeText("Learned 行く.");
  await until(() => onDisk().journal["2026-12-08"], "today's page in the notebook");
  const dec8 = onDisk().journal["2026-12-08"];
  await until(() => words(pageFile(dec8)?.doc) === "Learned 行く.", "today's text on disk");
  const saved = pageFile(dec8);
  check(saved.kind === "journal" && saved.date === "2026-12-08" && saved.title === "Tuesday 8 December 2026", "once written in, today's page is kept as a journal page");
  now = await show(`{ kept: Boolean(t.q(".notes-journal-kept")), tools: t.q(".notes-tools").hidden, star: t.q(".notes-page-star").hidden }`);
  check(!now.kept && !now.tools && now.star, "the 'kept once you write' line goes, and the page menu (not Favorites) shows");
  // A journal day can't hold pages, so "/" doesn't offer Page.
  await typeText(" ");
  await js(`t.caretAtEnd(); return true;`);
  await win.webContents.debugger.sendCommand("Input.dispatchKeyEvent", { type: "keyDown", key: "/", code: "Slash", windowsVirtualKeyCode: 191, nativeVirtualKeyCode: 191, text: "/", unmodifiedText: "/" });
  await win.webContents.debugger.sendCommand("Input.dispatchKeyEvent", { type: "keyUp", key: "/", code: "Slash", windowsVirtualKeyCode: 191, nativeVirtualKeyCode: 191 });
  now = await js(`await t.until(() => document.querySelector(".notes-slash-item")?.offsetParent, "the / menu"); return [...document.querySelectorAll(".notes-slash-item")].map((item) => item.querySelector("strong")?.textContent || item.textContent);`);
  check(now.length > 5 && !now.some((name) => /^Page/.test(name)) && now.some((name) => /^Picture/.test(name)), `"/" in a journal day offers no Page (${now.length} choices)`);
  await win.webContents.debugger.sendCommand("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Escape", windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
  await win.webContents.debugger.sendCommand("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
  await js(`await t.until(() => !document.querySelector(".notes-slash-item")?.offsetParent, "the menu closed"); return true;`);
  for (let index = 0; index < 2; index += 1) {
    await win.webContents.debugger.sendCommand("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Backspace", windowsVirtualKeyCode: 8, nativeVirtualKeyCode: 8 });
    await win.webContents.debugger.sendCommand("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", windowsVirtualKeyCode: 8, nativeVirtualKeyCode: 8 });
  }
  now = await js(`await t.until(() => t.text() === "Learned 行く.", "the / taken out again"); return t.text();`);

  // ---- ‹ › step a day ------------------------------------------------------------------------
  await click(await at(`t.button("Previous day")`));
  now = await js(`await t.until(() => t.title() === "Monday 7 December" && /行く/.test(t.text()), "7 December"); await t.until(() => t.studied(), "its study"); return {
    icon: t.q(".notes-icon-button .notes-glyph")?.textContent, studied: t.studied(), nextOn: !t.button("Next day").disabled };`);
  check(now.icon === "月" && now.nextOn, "‹ goes to the day before, with its own text and kanji");
  check(now.studied === "Nothing recorded", `a day with no study says so (${now.studied})`);
  await click(await at(`t.button("Previous day")`));
  now = await js(`await t.until(() => t.title() === "Sunday 6 December" && t.editor(), "6 December"); return t.q(".notes-empty-hint")?.dataset.hint;`);
  check(now === "Write about this day…", "an earlier blank day asks about that day");
  await click(await at(`t.button("Today")`));
  await js(`await t.until(() => t.title() === "Tuesday 8 December" && /Learned/.test(t.text()), "back to today"); return true;`);
  await wait(700);
  check(!onDisk().journal["2026-12-06"], "the blank day passed through was not kept");

  // ---- The month -------------------------------------------------------------------------------
  await click(await at(`t.button("Month")`));
  now = await js(`await t.until(() => t.day("2026-12-07")?.textContent.includes("行く"), "the month's text"); return {
    crumbs: t.crumbs(), heading: t.q(".notes-journal-month-title")?.textContent,
    pages: t.all(".notes-journal-day.is-page").map((cell) => cell.dataset.date).join(","),
    today: t.all(".notes-journal-day.is-today").map((cell) => cell.dataset.date).join(","),
    todayLook: getComputedStyle(t.day("2026-12-08")).boxShadow,
    dots: t.all(".notes-journal-day *").filter((node) => { const box = node.getBoundingClientRect(); return box.width > 0 && box.width < 12 && box.height < 12 && getComputedStyle(node).borderRadius !== "0px"; }).length,
    first: t.day("2026-12-01").textContent, future: t.day("2026-12-09").tagName, past: t.day("2026-12-02").tagName,
    out: t.all(".notes-journal-day.is-out").length, cells: t.all(".notes-journal-day").length,
    tint: getComputedStyle(t.day("2026-12-07")).backgroundColor, plain: getComputedStyle(t.day("2026-12-02")).backgroundColor };`);
  check(now.crumbs === "Journal / December 2026" && now.heading === "December 2026", "Month shows the month, named");
  check(now.pages === "2026-12-01,2026-12-07,2026-12-08", `days with a page are tinted (${now.pages})`);
  check(now.tint !== now.plain && now.dots === 0, "the whole tile is tinted; no dots");
  check(now.today === "2026-12-08" && /inset/.test(now.todayLook), "today has the blue inset outline");
  check(now.first.includes("Kana row た done"), "a day's tile shows the start of its text");
  check(now.future === "SPAN" && now.past === "BUTTON", "days after today can't be opened; earlier ones can");
  check(now.cells === 35 && now.out === 4, `whole Monday-to-Sunday weeks (${now.cells} cells, ${now.out} from other months)`);
  await click(await at(`t.button("Previous month")`));
  now = await js(`await t.until(() => t.q(".notes-journal-month-title")?.textContent === "November 2026", "November"); return { next: t.button("Next month").disabled, pages: t.all(".notes-journal-day.is-page").length };`);
  check(now.pages === 0 && !now.next, "‹ goes to the month before");
  await click(await at(`t.button("Next month")`));
  now = await js(`await t.until(() => t.q(".notes-journal-month-title")?.textContent === "December 2026", "December"); return t.button("Next month").disabled;`);
  check(now, "› stops at this month");
  await click(await at(`t.day("2026-12-01")`));
  now = await js(`await t.until(() => t.title() === "Tuesday 1 December" && /Kana row/.test(t.text()), "1 December"); return t.all(".kh-segment").map((each) => each.getAttribute("aria-pressed")).join(",");`);
  check(now === "true,false", "a day in the month opens it in Day");

  // ---- Crossing midnight while writing ---------------------------------------------------------
  await click(await at(`t.button("Today")`));
  await js(`await t.until(() => t.title() === "Tuesday 8 December" && /Learned/.test(t.text()), "today"); t.caretAtEnd(); return true;`);
  await typeText(" Late");
  await js(`t.setToday("2026-12-09"); return true;`);
  await typeText(" night.");
  now = await js(`await new Promise((r) => setTimeout(r, 300)); return { title: t.title(), text: t.text(), next: !t.button("Next day").disabled };`);
  check(now.title === "Tuesday 8 December" && now.text === "Learned 行く. Late night.", "writing across midnight stays in the day it began");
  check(now.next, "› can now go on to the new day");
  await until(() => words(pageFile(dec8)?.doc) === "Learned 行く. Late night.", "the late words saved in 8 December");
  check(!onDisk().journal["2026-12-09"], "nothing is made for the new day by the clock alone");
  await click(await at(`t.place("journal")`));
  now = await js(`await t.until(() => t.title() === "Wednesday 9 December" && t.editor(), "the new today"); return t.q(".notes-icon-button .notes-glyph")?.textContent;`);
  check(now === "水", "after midnight, Journal opens the new day");
  // A blank today follows the clock.
  await js(`t.setToday("2026-12-10"); return true;`);
  now = await js(`await t.until(() => t.title() === "Thursday 10 December", "the blank today moves on"); return t.q(".notes-journal-kept")?.textContent;`);
  check(now === "Today's page is kept once you write in it.", "a blank today follows midnight to the new day");

  // ---- A clock set back ---------------------------------------------------------------------------
  await js(`t.setToday("2026-12-05"); return true;`);
  await click(await at(`t.place("journal")`));
  now = await js(`await t.until(() => t.title() === "Saturday 5 December" && t.editor(), "the earlier today"); return !t.button("Next day").disabled;`);
  check(now, "with the clock set back, › still reaches the pages written later");
  await click(await at(`t.button("Next day")`));
  now = await js(`await t.until(() => t.title() === "Monday 7 December", "the next page written"); return t.title();`);
  check(now === "Monday 7 December", "› skips the empty days after today to the next page");
  await click(await at(`t.button("Next day")`));
  now = await js(`await t.until(() => t.title() === "Tuesday 8 December", "8 December"); return { off: t.button("Next day").disabled, text: t.text() };`);
  check(now.off && now.text === "Learned 行く. Late night.", "and stops after the last one; its text is all there");
  await click(await at(`t.button("Month")`));
  now = await js(`await t.until(() => t.day("2026-12-08"), "the month"); return { eight: t.day("2026-12-08").tagName, six: t.day("2026-12-06").tagName, today: t.all(".is-today").map((cell) => cell.dataset.date).join() };`);
  check(now.eight === "BUTTON" && now.six === "SPAN" && now.today === "2026-12-05", "the month marks the earlier today; a later day with a page still opens");
  await js(`t.setToday("2026-12-08"); return true;`);

  // ---- Delete and undo ----------------------------------------------------------------------------------
  await click(await at(`t.day("2026-12-08")`));
  await js(`await t.until(() => t.title() === "Tuesday 8 December" && /Learned/.test(t.text()), "8 December"); return true;`);
  await click(await at(`t.q(".notes-page-more")`));
  now = await js(`await t.until(() => document.querySelector(".notes-menu"), "the page menu"); return [...document.querySelectorAll(".notes-menu [role=menuitem]")].map((item) => item.textContent.trim()).join(",");`);
  check(now === "Export as Markdown,Move to Trash", `a day's menu: Export and Move to Trash (${now})`);
  await js(`[...document.querySelectorAll(".notes-menu [role=menuitem]")].find((item) => /Trash/.test(item.textContent)).click(); await t.until(() => t.button("Delete"), "the question"); t.button("Delete").click(); return true;`);
  now = await js(`await t.until(() => t.title() === "Tuesday 8 December" && t.text() === "" && t.q(".notes-journal-kept"), "the day blank again"); return t.place("trash").textContent;`);
  check(/1/.test(now), "a deleted day goes to the Trash and the day is blank again");
  await until(() => !onDisk().journal["2026-12-08"] && onDisk().trash.some((entry) => entry.id === dec8), "the deletion saved");
  await js(`t.all(".notes-note button").find((each) => /Undo/.test(each.textContent)).click(); await t.until(() => /Learned/.test(t.text()), "the day back"); return true;`);
  await until(() => onDisk().journal["2026-12-08"] === dec8, "the day back on disk");
  check(onDisk().journal["2026-12-08"] === dec8 && !onDisk().trash.length, "Undo puts the day back as it was");

  // ---- After a restart ----------------------------------------------------------------------------------
  win.destroy();
  serve(folder);
  ({ win, js, click, typeText, at } = await openSkoura(root, problems));
  await click(await at(`t.place("journal")`));
  now = await js(`await t.until(() => t.title() === "Tuesday 8 December" && /Late night/.test(t.text()), "today after a restart"); return t.text();`);
  check(now === "Learned 行く. Late night.", "after a restart, today's page is there");
  check(Object.keys(onDisk().journal).sort().join(",") === "2026-12-01,2026-12-07,2026-12-08", `only the written days are kept (${Object.keys(onDisk().journal)})`);

  win.destroy();
  check(problems.filter((line) => !/Failed to load resource: net::ERR_FILE_NOT_FOUND/.test(line)).length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  process.stdout.write(`Notes journal e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
