"use strict";

// Search and the Trash, in Skoura's real page with a real notes store in a
// throwaway profile. Today is 9 December 2026 by Skoura's clock.
//
// Search: Ctrl K and the page list's Search field open it; results are
// grouped (Pages, Journal, Study plans) with highlights; Japanese matching
// (a furigana reading, kana either way, long vowels); the arrows and Enter
// open a result; Escape closes and gives the keyboard back; nothing found
// says so; new typing is found at once; the index is read from the page
// files after a restart; pages in the Trash aren't found.
// Trash: each page with where it came from and when; Restore puts it back;
// Delete forever asks (Keep page first), then its files go; Empty Trash
// asks, says how many, then all go; an empty Trash says so; a page left
// in the Trash since January is still there after a restart.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");
const model = require("../src/shared/notes-model.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-search-trash");
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page", "notes-export-markdown"];
const id = (name) => `${name}`.toLowerCase().padEnd(16, "_");
const KEYS_CODES = { Enter: 13, Escape: 27, Tab: 9, Delete: 46, Home: 36, End: 35, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, k: 75, " ": 32 };
const TODAY = "2026-12-09";
let lastCheck = "";

const text = (value) => ({ type: "text", text: value });
const ruby = (base, reading) => ({ type: "ruby", attrs: { rt: reading }, content: [text(base)] });
const para = (...content) => ({ type: "paragraph", content });
const doc = (...blocks) => ({ type: "doc", content: blocks });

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
    find() { return document.querySelector("dialog.notes-find[open]"); },
    input() { return document.querySelector("dialog.notes-find input"); },
    results() {
      return [...document.querySelectorAll("dialog.notes-find .notes-find-list > *")].map((each) =>
        each.classList.contains("notes-find-group") ? "# " + each.textContent
          : each.querySelector("strong").textContent + (each.querySelector("em") ? " (" + each.querySelector("em").textContent + ")" : ""));
    },
    marks() { return [...document.querySelectorAll("dialog.notes-find .notes-find-option mark")].map((each) => each.textContent); },
    snippets() { return [...document.querySelectorAll("dialog.notes-find .notes-find-option small")].map((each) => each.textContent); },
    active() { return document.querySelector("dialog.notes-find .notes-find-option.is-active strong")?.textContent; },
    trash() {
      return this.all(".notes-trash-row").map((row) => row.querySelector("strong").textContent + " | " + row.querySelector("small").textContent);
    },
    trashButton(title, label) {
      return this.all(".notes-trash-row").find((row) => row.querySelector("strong").textContent === title)
        ?.querySelector('[aria-label="' + label + '"]');
    },
    confirm() { return document.querySelector("dialog.notes-confirm[open]"); },
    confirmText() { const dialog = this.confirm(); return dialog ? [...dialog.querySelectorAll("h2, p")].map((each) => each.textContent).join(" / ") : ""; },
    confirmButton(label) { return [...(this.confirm()?.querySelectorAll("button") || [])].find((each) => each.textContent === label); },
    note() {
      const note = this.q(".notes-note");
      return note && !note.hidden ? note.innerText.split(/\\s+/).join(" ").trim() : "";
    },
    focusedText() { const active = document.activeElement; return active?.getAttribute("aria-label") || active?.textContent || ""; }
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
  return store;
}

async function seed(folder) {
  const now = Date.now() - 3600000;
  const docs = {};
  let nb = model.createNotebook();
  const page = (name, options, body) => {
    nb = model.addPage(nb, { id: id(name), now, ...options }).notebook;
    docs[id(name)] = body || model.emptyDoc();
  };
  page("grammar", { title: "Grammar" });
  page("te", { title: "The て-form", parentId: id("grammar") },
    doc(para(text("る-verbs are easy: drop る and add て.")), para(ruby("食", "た"), text("べる becomes 食べて."))));
  page("review", { title: "Unit 7 review", parentId: id("grammar") }, doc(para(text("1. Make the て-form: る-verbs drop る, add て"))));
  page("count", { title: "Counting things", parentId: id("grammar") }, doc(para(text("つ counts small things"))));
  page("kata", { title: "Katakana words" }, doc(para(text("コーヒー and ケーキ at the カフェ"))));
  page("oldkana", { title: "Old kana notes" }, doc(para(text("あいうえお"))));
  page("inside", { title: "Inside old", parentId: id("oldkana") }, doc(para(text("かきくけこ"))));
  page("week", { kind: "plan", title: "Week 2 plan" });
  page("ancient", { title: "Ancient page" }, doc(para(text("from long ago"))));
  page("plan", { kind: "plan", title: "Ready for SJP-5" });
  nb = model.addTask(nb, id("plan"), { task: "Finish Unit 7: The て-form", section: "grammar" }, { id: id("r0"), now }).notebook;
  nb = model.journalPage(nb, "2026-12-07", { id: id("dec7"), now }).notebook;
  docs[id("dec7")] = doc(para(text("Finally got the て-form of 行く right.")));
  nb = model.trash(nb, id("ancient"), { now: new Date(2026, 0, 2, 12).getTime() });
  nb = model.trash(nb, id("week"), { now: new Date(2026, 10, 28, 12).getTime() });
  nb = model.trash(nb, id("oldkana"), { now: new Date(2026, 11, 3, 12).getTime() });
  nb = model.trash(nb, id("count"), { now: Date.now() - 60000 });
  const store = createNotesStore({ directory: folder });
  for (const pageId of Object.keys(nb.pages)) await store.savePage({ ...model.pageDetails(nb.pages[pageId]), doc: docs[pageId] || model.emptyDoc() });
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
    await t.until(() => t.row("Grammar"), "the page list");
    return true;`);
  const frame = () => js(`await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 120); }); return true;`);
  async function click({ x, y }) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
    await frame();
  }
  // One key; mods "ctrl", "alt", "shift".
  async function key(name, mods = "") {
    const code = KEYS_CODES[name];
    const modifiers = (mods.includes("alt") ? 1 : 0) + (mods.includes("ctrl") ? 2 : 0) + (mods.includes("shift") ? 8 : 0);
    const text = modifiers ? undefined : name === "Enter" ? "\r" : name === " " ? " " : undefined;
    const keyCode = name === "k" ? "KeyK" : name;
    await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key: name, code: keyCode, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, modifiers, text, unmodifiedText: text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code: keyCode, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, modifiers });
    await frame();
  }
  async function typeText(value) {
    for (const char of value) await send("Input.insertText", { text: char });
    await frame();
  }
  const at = async (code) => js(`const box = (${code}).getBoundingClientRect(); return { x: Math.round(box.left + Math.min(40, box.width / 2)), y: Math.round(box.top + box.height / 2) };`);
  return { win, js, click, key, typeText, at };
}

async function run() {
  const root = path.resolve(__dirname, "..");
  const folder = path.join(app.getPath("userData"), "notes");
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; lastCheck = label; };
  const onDisk = () => JSON.parse(fs.readFileSync(path.join(folder, "notebook.json"), "utf8"));
  const pageFile = (name) => fs.existsSync(path.join(folder, "pages", `${id(name)}.json`));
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
  check(pageFile("oldkana") && pageFile("inside"), "the seeded pages have their files");
  serve(folder);
  const problems = [];
  let { win, js, click, key, typeText, at } = await openSkoura(root, problems);
  const search = async (query) => {
    await js(`const input = t.input(); input.value = ""; input.dispatchEvent(new Event("input")); input.focus(); return true;`);
    await typeText(query);
    return js(`return { results: t.results(), marks: t.marks(), snippets: t.snippets(), active: t.active() };`);
  };

  // ---- Ctrl K ------------------------------------------------------------------------------------
  await click(await at(`t.row("Katakana words")`));
  await js(`await t.until(() => t.title() === "Katakana words" && t.q(".ProseMirror"), "the page"); t.q(".ProseMirror").focus(); return true;`);
  await key("k", "ctrl");
  let now = await js(`await t.until(() => t.find(), "search"); return {
    focused: document.activeElement === t.input(), placeholder: t.input().placeholder, results: t.results(),
    keys: document.querySelector("dialog.notes-find .notes-keys").textContent,
    dragged: document.querySelectorAll("dialog.notes-find [draggable=true]").length };`);
  check(now.focused && now.placeholder === "Search your notes", `Ctrl K in a page opens search, the field ready (${JSON.stringify(now)} ${await js("return document.activeElement?.outerHTML.slice(0,200)")})`);
  check(now.results[0] === "# Recent" && now.results.length > 1 && !now.results.some((each) => /Counting things|Old kana|Ancient/.test(each)), `before typing: recent pages, none from the Trash (${now.results})`);
  check(now.keys === "↑↓moveEnteropenEscclose", "the keys are shown");
  check(now.dragged === 0, "nothing in search can be dragged");

  now = await search("て-form");
  check(now.results.join(" | ") === "# Pages | The て-form (Grammar) | Unit 7 review (Grammar) | # Journal | Monday 7 December 2026 | # Study plans | Ready for SJP-5",
    `grouped results, title matches first (${now.results.join(" | ")})`);
  check(now.marks.filter((each) => each === "て-form").length === 4, `the matches are highlighted (${now.marks})`);
  check(now.snippets.includes("Finally got the て-form of 行く right.") && now.snippets.includes("Finish Unit 7: The て-form"), "snippets: a journal day's text, a plan's task");
  check(now.active === "The て-form", "the first result is chosen");
  await key("ArrowDown");
  await key("ArrowDown");
  check(await js(`return t.active();`) === "Monday 7 December 2026", "↓ moves down the results");
  await key("ArrowUp");
  await key("ArrowUp");
  await key("ArrowUp");
  check(await js(`return t.active();`) === "Ready for SJP-5", "↑ from the top goes round to the last");
  await key("Enter");
  now = await js(`await t.until(() => !t.find() && t.title() === "Ready for SJP-5", "the plan opened"); return { title: t.title(), selected: t.row("Ready for SJP-5")?.getAttribute("aria-current") };`);
  check(now.title === "Ready for SJP-5", "Enter opens the chosen result");

  // ---- The page list's Search field; Japanese matching -------------------------------------------------
  await click(await at(`t.q(".notes-search")`));
  await js(`await t.until(() => t.find(), "search"); return true;`);
  now = await search("たべる");
  check(now.results.join(" | ") === "# Pages | The て-form (Grammar)" && now.marks.join() === "食べる", `a furigana reading finds its kanji, highlighted (${now.results} / ${now.marks})`);
  now = await search("こうひい");
  check(now.results.join(" | ") === "# Pages | Katakana words" && now.marks.join() === "コーヒー", `hiragana with おう finds コーヒー (${now.marks})`);
  now = await search("ｶﾌｪ");
  check(now.marks.join() === "カフェ", "half-width katakana finds full-width");
  now = await search("ＤＲＯＰ る");
  check(now.results.join(" | ") === "# Pages | The て-form (Grammar) | Unit 7 review (Grammar)", "full-width letters, two words");
  now = await search("counting");
  check(now.results.length === 0, "a page in the Trash isn't found");
  check(await js(`return document.querySelector("dialog.notes-find .notes-find-none").textContent;`) === "Nothing matches “counting”.Search looks in titles, text and furigana readings.", "nothing found: said so");
  await key("Escape");
  now = await js(`await t.until(() => !t.find(), "closed"); return document.activeElement?.classList.contains("notes-search");`);
  check(now, "Escape closes it; the Search field has the keyboard again");

  // A click on a result; new typing is found at once.
  await key("k", "ctrl");
  await js(`await t.until(() => t.find(), "search"); return true;`);
  await search("かふぇ");
  await click(await at(`document.querySelector("dialog.notes-find .notes-find-option")`));
  await js(`await t.until(() => !t.find() && t.title() === "Katakana words" && t.q(".ProseMirror"), "opened"); return true;`);
  await js(`const editor = t.q(".ProseMirror"); editor.focus(); const range = document.createRange(); range.selectNodeContents(editor); range.collapse(false); const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range); return true;`);
  await typeText(" and トマト");
  await key("k", "ctrl");
  await js(`await t.until(() => t.find(), "search"); return true;`);
  now = await search("とまと");
  check(now.results.join(" | ") === "# Pages | Katakana words" && now.marks.join() === "トマト", `what was just typed is found (${now.results})`);
  await key("Escape");
  await js(`await t.until(() => !t.find(), "closed"); return true;`);
  // Not while a dialog is open.
  await click(await at(`t.q(".notes-search")`));
  await js(`await t.until(() => t.find(), "search"); return true;`);
  await key("k", "ctrl");
  check(await js(`return document.querySelectorAll("dialog.notes-find").length;`) === 1, "Ctrl K again doesn't open a second panel");
  await key("Escape");
  await js(`await t.until(() => !t.find(), "closed"); return true;`);

  // ---- Trash ---------------------------------------------------------------------------------------
  await click(await at(`t.place("trash")`));
  now = await js(`await t.until(() => t.q(".notes-trash-row"), "the Trash"); return {
    title: t.title(), lead: t.q(".notes-trash-lead").textContent, rows: t.trash(),
    empty: t.q(".notes-empty-trash")?.textContent, count: t.place("trash").textContent };`);
  check(now.title === "Trash" && now.lead === "Pages stay here until you delete them. Restore puts a page back where it was.", "the Trash page and what it says");
  check(now.rows.join(" / ") === "Counting things | From Grammar · Moved to Trash today / Old kana notes | From Pages · 3 December / Week 2 plan | From Study plans · 28 November / Ancient page | From Pages · 2 January", `each page, where from and when, newest first (${now.rows.join(" / ")})`);
  check(now.empty === "Empty Trash" && /4$/.test(now.count), "Empty Trash, and the count in the page list");

  // Restore.
  await click(await at(`t.trashButton("Counting things", "Restore Counting things")`));
  now = await js(`await t.until(() => t.trash().length === 3, "restored"); return { rows: t.trash(), note: t.note(), focused: t.focusedText(), back: Boolean(t.row("Counting things")) };`);
  check(now.back && !now.rows.some((row) => row.startsWith("Counting")), "Restore puts the page back in the page list");
  check(now.note === "Restored Counting things, back in Grammar", `the note says where (${now.note})`);
  check(now.focused === "Restore Old kana notes", "the keyboard goes to the next row");
  await until(() => !onDisk().trash.some((entry) => entry.id === id("count")) && onDisk().pages[id("count")].parentId === id("grammar"), "the restore saved");
  check(true, "the restore is saved, inside Grammar again");
  await key("k", "ctrl");
  await js(`await t.until(() => t.find(), "search"); return true;`);
  now = await search("counts small");
  check(now.results.join(" | ") === "# Pages | Counting things (Grammar)", "a restored page is found again");
  await key("Escape");
  await js(`await t.until(() => !t.find(), "closed"); return true;`);

  // Delete forever: asks, Keep page first.
  await click(await at(`t.trashButton("Old kana notes", "Delete Old kana notes forever")`));
  now = await js(`await t.until(() => t.confirm(), "asked"); return { text: t.confirmText(), focused: document.activeElement?.textContent, danger: t.confirmButton("Delete forever").className };`);
  check(now.text === "Delete this page forever? / This can't be undone. / “Old kana notes”, the page inside it and their pictures will be removed from this PC.", `it asks first (${now.text})`);
  check(now.focused === "Keep page" && /is-danger-fill/.test(now.danger), "Keep page has the keyboard; Delete forever is red");
  await key("Enter");
  now = await js(`await t.until(() => !t.confirm(), "kept"); return { rows: t.trash().length, focused: t.focusedText() };`);
  check(now.rows === 3 && now.focused === "Delete Old kana notes forever", "Keep page keeps it");
  await click(await at(`t.trashButton("Old kana notes", "Delete Old kana notes forever")`));
  await js(`await t.until(() => t.confirm(), "asked"); return true;`);
  await click(await at(`t.confirmButton("Delete forever")`));
  now = await js(`await t.until(() => t.trash().length === 2, "deleted"); return { rows: t.trash(), focused: t.focusedText() };`);
  check(!now.rows.some((row) => row.startsWith("Old kana")) && now.focused === "Restore Week 2 plan", "the page is gone; the keyboard goes to the next row");
  await until(() => !pageFile("oldkana") && !pageFile("inside"), "the files deleted");
  check(!onDisk().pages[id("oldkana")] && !onDisk().pages[id("inside")] && !onDisk().trash.some((entry) => entry.id === id("oldkana")), "the page and the page inside it are out of the notebook");
  check(!pageFile("oldkana") && !pageFile("inside"), "and their files are deleted");

  // ---- After a restart: nothing left the Trash by itself; search reads the files ------------------------
  win.destroy();
  serve(folder);
  ({ win, js, click, key, typeText, at } = await openSkoura(root, problems));
  await key("k", "ctrl");
  await js(`await t.until(() => t.find(), "search"); return true;`);
  await js(`await new Promise((r) => setTimeout(r, 400)); return true;`);
  now = await search("たべる");
  check(now.results.join(" | ") === "# Pages | The て-form (Grammar)", "after a restart the text is searched without opening a page");
  now = await search("とまと");
  check(now.results.join(" | ") === "# Pages | Katakana words", "and what was typed before");
  await key("Escape");
  await js(`await t.until(() => !t.find(), "closed"); return true;`);
  await click(await at(`t.place("trash")`));
  now = await js(`await t.until(() => t.q(".notes-trash-row"), "the Trash"); return t.trash().map((row) => row.split(" | ")[0]);`);
  check(now.join() === "Week 2 plan,Ancient page", `a page in the Trash since January is still there (${now})`);

  // Empty Trash: asks, says how many.
  await click(await at(`t.q(".notes-empty-trash")`));
  now = await js(`await t.until(() => t.confirm(), "asked"); return { text: t.confirmText(), buttons: [...t.confirm().querySelectorAll("button")].map((each) => each.textContent).join(","), focused: document.activeElement?.textContent };`);
  check(now.text === "Empty the Trash? / This can't be undone. / All 2 pages in the Trash and their pictures will be removed from this PC.", `Empty Trash asks, with how many (${now.text})`);
  check(now.buttons === "Keep them,Delete 2 pages" && now.focused === "Keep them", "Keep them has the keyboard");
  await key("Escape");
  check(await js(`await t.until(() => !t.confirm(), "kept"); return t.trash().length;`) === 2, "Escape keeps them");
  await click(await at(`t.q(".notes-empty-trash")`));
  await js(`await t.until(() => t.confirm(), "asked"); return true;`);
  await click(await at(`t.confirmButton("Delete 2 pages")`));
  now = await js(`await t.until(() => t.q(".notes-trash-empty"), "empty"); return {
    card: t.q(".notes-trash-empty").textContent, note: t.note(), count: t.place("trash").textContent.trim(), focused: document.activeElement?.textContent };`);
  check(now.card === "Nothing in the trash.Pages you move to Trash wait here until you delete them.", "an empty Trash says so");
  check(now.note === "Trash emptied 2 pages deleted forever" && now.count === "Trash", `the note, and no count in the page list (${now.note} / ${now.count})`);
  check(now.focused === "Nothing in the trash.", "the keyboard is on the empty card");
  await until(() => !pageFile("week") && !pageFile("ancient") && onDisk().trash.length === 0, "emptied on disk");
  check(!onDisk().pages[id("week")] && !onDisk().pages[id("ancient")], "both pages and their files are gone");
  check(pageFile("te") && pageFile("count") && pageFile("kata"), "every other page keeps its file");

  win.destroy();
  check(problems.filter((line) => !/Failed to load resource: net::ERR_FILE_NOT_FOUND/.test(line)).length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  process.stdout.write(`Notes search and Trash e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\nAfter: ${lastCheck}\n`);
  app.exit(1);
});
