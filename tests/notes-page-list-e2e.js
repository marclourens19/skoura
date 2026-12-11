"use strict";

// The page list, the way a mouse uses it, in Skoura's real page saving to a
// real notes store in a throwaway profile. Mouse and keys go through the
// browser's own input (the DevTools protocol), as a learner's would.
//
// A page with no icon shows a plain file (with lines once it has text) and
// "Add icon" on the page. A right click opens the page's menu, with its keys
// and when it was last edited. Ctrl+click and Shift+click choose several
// pages for the menu, Delete and dragging. Dragging a row moves pages before
// or after another, into one, or into a section; Escape cancels. The
// learner's own sections are added, named, renamed, reordered and deleted
// (their pages go back to Pages). Only the middle of the list scrolls; its
// head, Search, Journal, Study plans and Trash stay put. A page shows the
// pages inside it as blocks, kept in step with the list without counting
// as an edit; "/" Page makes one; Backspace on one asks to move that page to the Trash. Then
// Skoura is opened again on the same folder, as after a restart.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");
const model = require("../src/shared/notes-model.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-page-list");
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page", "notes-export-markdown"];
const NOW = Date.now();
const DAY_AGO = NOW - 24 * 3600 * 1000;
const id = (name) => `${name}`.toLowerCase().padEnd(16, "_");
const text = (words) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: words }] }] });

const PAGE_HELPERS = `
  window.t = {
    async until(test, what, ms = 6000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (test()) return true;
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      throw new Error("Timed out: " + what);
    },
    rowsOf(from = "pages") {
      return [...document.querySelectorAll('#notesView [role="treeitem"]')].filter((row) => row.dataset.from === from);
    },
    row(label, from = "pages") {
      return this.rowsOf(from).find((row) => row.querySelector(".notes-row-label")?.textContent === label);
    },
    // Every tree in the list, by its name: "Pages: A|  B" lines.
    trees() {
      return [...document.querySelectorAll('#notesView [role="tree"]')].map((tree) => tree.getAttribute("aria-label") + ": " +
        [...tree.querySelectorAll('[role="treeitem"]')].map((row) => "  ".repeat(Number(row.getAttribute("aria-level")) - 1) +
          row.querySelector(".notes-row-label").textContent).join("|")).join(" / ");
    },
    chosen() {
      return this.rowsOf().filter((row) => row.classList.contains("is-chosen")).map((row) => row.querySelector(".notes-row-label").textContent).join("|");
    },
    // Where to point at a row: its middle, or near its top or bottom edge.
    at(element, part = 0.5) {
      const box = element.getBoundingClientRect();
      return { x: Math.round(box.left + Math.min(120, box.width / 2)), y: Math.round(box.top + box.height * part) };
    },
    menu() {
      const menu = document.querySelector(".notes-menu");
      if (!menu) return null;
      return {
        heading: menu.querySelector(".notes-menu-heading")?.textContent ?? null,
        items: [...menu.querySelectorAll("[role=menuitem]")].map((item) => item.querySelector(".notes-menu-name").textContent +
          (item.querySelector(".notes-menu-hint") ? " " + item.querySelector(".notes-menu-hint").textContent : "") +
          (item.getAttribute("aria-disabled") === "true" ? " (off)" : "")),
        foot: menu.querySelector(".notes-menu-foot")?.textContent ?? null
      };
    },
    choose(name) {
      [...document.querySelectorAll(".notes-menu [role=menuitem]")].find((item) => item.querySelector(".notes-menu-name").textContent === name).click();
    },
    closeMenu() {
      document.querySelector(".notes-menu [role=menuitem]")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    },
    dialog() { return document.querySelector("#notesView dialog[open], dialog[open].settings-dialog"); },
    answer(label) {
      [...this.dialog().querySelectorAll("button")].find((button) => button.textContent === label).click();
    },
    title() { return document.querySelector("#notesView .notes-title")?.textContent; },
    subpages() {
      return [...document.querySelectorAll("#notesView .notes-blocks .notes-page-link")].map((link) => link.textContent).join("|");
    },
    editor() { return document.querySelector("#notesView .notes-blocks .ProseMirror"); },
    type(value) {
      const input = document.activeElement;
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    },
    key(key, extra = {}) {
      document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...extra }));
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
  return store;
}

// Grammar (文, with The て-form inside, which has text), Kanji (no icon,
// blank), Reading (no icon, with text) and Vocab (no icon, blank).
async function seed(folder) {
  let nb = model.createNotebook();
  const add = (options) => {
    nb = model.addPage(nb, { now: DAY_AGO, ...options }).notebook;
  };
  add({ id: id("grammar"), title: "Grammar", glyph: "文" });
  add({ id: id("teform"), parentId: id("grammar"), title: "The て-form" });
  add({ id: id("kanji"), title: "Kanji" });
  add({ id: id("reading"), title: "Reading" });
  add({ id: id("vocab"), title: "Vocab" });
  nb.pages[id("teform")] = { ...nb.pages[id("teform")], blank: false };
  nb.pages[id("reading")] = { ...nb.pages[id("reading")], blank: false };
  nb = model.setOpen(nb, id("grammar"), true);
  const store = createNotesStore({ directory: folder });
  const docs = { [id("teform")]: text("食べて"), [id("reading")]: text("Today I read a book.") };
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
    document.querySelector("#notesNav").click();
    await t.until(() => t.row("Grammar"), "the page list");
    // Until the list stops moving (the sidebar folds as Notes opens).
    let last = "";
    let same = 0;
    await t.until(() => {
      const now = String(Math.round(t.row("Grammar").getBoundingClientRect().left));
      same = now === last ? same + 1 : 0;
      last = now;
      return same >= 4;
    }, "a still page list");
    return true;`);
  const frame = () => js(`await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 200); }); return true;`);
  const MODS = { alt: 1, ctrl: 2, shift: 8 };
  const mods = (names = "") => names.split("+").filter(Boolean).reduce((sum, name) => sum + MODS[name], 0);
  async function click({ x, y }, { button = "left", with: held = "" } = {}) {
    const modifiers = mods(held);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, modifiers });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button, clickCount: 1, modifiers });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button, clickCount: 1, modifiers });
    await frame();
  }
  // Press, move in steps, and (unless keep) let go.
  async function drag(from, to, { keep = false } = {}) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: from.x, y: from.y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: from.x, y: from.y, button: "left", buttons: 1, clickCount: 1 });
    const steps = 6;
    for (let step = 1; step <= steps; step += 1) {
      const x = Math.round(from.x + ((to.x - from.x) * step) / steps);
      const y = Math.round(from.y + ((to.y - from.y) * step) / steps);
      await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", buttons: 1 });
    }
    await frame();
    if (keep) return;
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: to.x, y: to.y, button: "left", buttons: 0, clickCount: 1 });
    await frame();
  }
  async function key(name, held = "") {
    const codes = { Escape: 27, Delete: 46, Backspace: 8, Enter: 13, ArrowUp: 38, ArrowDown: 40 };
    const keyCode = codes[name] ?? name.toUpperCase().charCodeAt(0);
    const modifiers = mods(held);
    const textValue = name.length === 1 && !modifiers ? name : name === "Enter" && !modifiers ? "\r" : undefined;
    await send("Input.dispatchKeyEvent", { type: textValue ? "keyDown" : "rawKeyDown", key: name, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode, modifiers, text: textValue, unmodifiedText: textValue });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode, modifiers });
    await frame();
  }
  async function typeText(value) {
    for (const char of value) {
      if (char === "/") {
        await send("Input.dispatchKeyEvent", { type: "keyDown", key: "/", code: "Slash", windowsVirtualKeyCode: 191, nativeVirtualKeyCode: 191, text: "/", unmodifiedText: "/" });
        await send("Input.dispatchKeyEvent", { type: "keyUp", key: "/", code: "Slash", windowsVirtualKeyCode: 191, nativeVirtualKeyCode: 191 });
      } else {
        await send("Input.insertText", { text: char });
      }
      await frame();
    }
  }
  const point = async (code) => js(`return t.at(${code});`);
  return { win, js, click, drag, key, typeText, point, send, frame };
}

async function run() {
  const root = path.resolve(__dirname, "..");
  const folder = path.join(app.getPath("userData"), "notes");
  await seed(folder);
  let store = serve(folder);
  const problems = [];
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const readNotebook = () => JSON.parse(fs.readFileSync(path.join(folder, "notebook.json"), "utf8"));
  const readPage = (pageId) => JSON.parse(fs.readFileSync(path.join(folder, "pages", `${pageId}.json`), "utf8"));
  const settle = async () => { await wait(400); await store.flush(); };
  let skoura = await openSkoura(root, problems);
  let { js, click, drag, key, typeText, point, win } = skoura;

  // ---- Plain page icons ------------------------------------------------------------
  let now = await js(`
    const icon = (label) => {
      const glyph = t.row(label).querySelector(".notes-glyph");
      return glyph.classList.contains("is-plain") ? "plain:" + glyph.querySelectorAll("path").length : "card:" + glyph.textContent;
    };
    return { grammar: icon("Grammar"), kanji: icon("Kanji"), reading: icon("Reading"), teform: icon("The て-form") };`);
  check(now.grammar === "card:文", "a page with an icon keeps it");
  check(now.kanji === "plain:2" && now.teform === "plain:3" && now.reading === "plain:3",
    `a page with no icon shows a plain file, with lines once it has text (${JSON.stringify(now)})`);
  await click(await point(`t.row("Kanji")`));
  now = await js(`await t.until(() => t.title() === "Kanji", "Kanji opens");
    const button = document.querySelector("#notesView .notes-icon-button");
    return { bare: button.classList.contains("is-bare"), text: button.textContent, label: button.getAttribute("aria-label"),
      crumb: document.querySelector("#notesView .notes-crumb[aria-current] .notes-glyph").classList.contains("is-plain") };`);
  check(now.bare && now.text === "Add icon" && now.label === "Add an icon" && now.crumb, "the page itself offers Add icon; its crumb shows the plain file");

  // ---- The right-click menu ------------------------------------------------------------
  await click(await point(`t.row("Reading")`), { button: "right" });
  now = await js(`return t.menu();`);
  check(now.heading === "Page", "a right click opens the page's menu");
  check(now.items.join("|") === "Add to Favorites|Duplicate Ctrl+D|Rename F2|Add a page inside|Move to…|Move to Trash Del|Open beside Skoura (off)",
    `with every action and its key (${now.items.join("|")})`);
  check(/^Last edited(Today|Yesterday), \d+:\d\d$/.test(now.foot), `and when the page was last edited (${now.foot})`);
  await js(`t.closeMenu(); return true;`);

  // ---- Choosing several pages ------------------------------------------------------------
  await click(await point(`t.row("Reading")`), { with: "ctrl" });
  now = await js(`return { chosen: t.chosen(), title: t.title(), selected: t.rowsOf().filter((row) => row.getAttribute("aria-selected") === "true").length,
    multi: document.querySelector('#notesView [role="tree"]').getAttribute("aria-multiselectable") };`);
  check(now.chosen === "Kanji|Reading" && now.title === "Kanji", `Ctrl+click chooses a second page with the open one, opening neither (${now.chosen})`);
  check(now.selected === 2 && now.multi === "true", "screen readers hear both chosen");
  await click(await point(`t.row("Reading")`), { with: "ctrl" });
  now = await js(`return t.chosen();`);
  check(now === "Kanji", "Ctrl+click again leaves it out");
  await click(await point(`t.row("Kanji")`));
  await click(await point(`t.row("Vocab")`), { with: "shift" });
  now = await js(`return t.chosen();`);
  check(now === "Kanji|Reading|Vocab", `Shift+click chooses every page from the last one clicked (${now})`);
  await click(await point(`t.row("Vocab")`), { button: "right" });
  now = await js(`return t.menu();`);
  check(now.heading === "3 pages" && now.items.join("|") === "Add to Favorites|Duplicate Ctrl+D|Move to…|Move to Trash Del",
    `the menu then acts on all three (${now.heading}: ${now.items.join("|")})`);
  await js(`t.closeMenu(); return true;`);
  await js(`t.row("Vocab").focus(); return true;`);
  await key("Delete");
  now = await js(`await t.until(() => t.dialog(), "asked first"); const title = t.dialog().querySelector("h2, h3")?.textContent; t.answer("Keep it");
    await t.until(() => !t.dialog(), "kept"); return { title, trees: t.trees() };`);
  check(now.title === "Delete 3 pages?" && now.trees.includes("Kanji|Reading|Vocab"), `Delete asks once for all of them; Keep it keeps them (${now.title})`);
  await js(`t.row("Vocab").focus(); t.key("Escape"); return true;`);
  now = await js(`return t.chosen();`);
  check(now === "", "Escape lets them go");

  // ---- Dragging pages ------------------------------------------------------------------
  await drag(await point(`t.row("Vocab")`), await point(`t.row("Grammar"), 0.12`));
  now = await js(`return t.trees();`);
  check(now === "Pages: Vocab|Grammar|  The て-form|Kanji|Reading", `dragged to the top edge of a row, a page goes before it (${now})`);
  await drag(await point(`t.row("Reading")`), await point(`t.row("Kanji"), 0.5`));
  now = await js(`return { trees: t.trees(), open: t.row("Kanji").getAttribute("aria-expanded") };`);
  check(now.trees === "Pages: Vocab|Grammar|  The て-form|Kanji|  Reading" && now.open === "true", `dragged onto the middle of a row, it goes inside, which opens (${now.trees})`);
  await drag(await point(`t.row("Vocab")`), await point(`t.row("Reading"), 0.9`), { keep: true });
  now = await js(`return { line: Boolean(document.querySelector("#notesView .notes-drop-line")), ghost: document.querySelector(".notes-drag-ghost")?.textContent,
    dragging: document.querySelector("#notesView .notes-pages-body").classList.contains("is-dragging"), native: [...document.querySelectorAll("#notesView [draggable=true]")].length };`);
  check(now.line && now.ghost === "Vocab" && now.dragging, "while dragging, a card with its name follows the mouse and a blue line shows where it goes");
  check(now.native === 0, "nothing in the page list is the system's drag and drop");
  await key("Escape");
  await skoura.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 10, y: 10, button: "left", buttons: 0, clickCount: 1 });
  now = await js(`await new Promise((r) => setTimeout(r, 100)); return { trees: t.trees(), ghost: Boolean(document.querySelector(".notes-drag-ghost")), title: t.title() };`);
  check(now.trees === "Pages: Vocab|Grammar|  The て-form|Kanji|  Reading" && !now.ghost && now.title === "Kanji", "Escape cancels a drag: nothing moves, nothing opens");
  await click(await point(`t.row("Vocab")`), { with: "ctrl" });
  await drag(await point(`t.row("Vocab")`), await point(`t.row("The て-form"), 0.9`));
  now = await js(`return { trees: t.trees(), chosen: t.chosen() };`);
  check(now.trees === "Pages: Grammar|  The て-form|  Vocab|  Kanji|    Reading", `dragging one of the chosen pages moves them all, in the list's order, each with its sub-pages (${now.trees})`);
  await drag(await point(`t.row("The て-form")`), await point(`t.row("Grammar"), 0.5`));
  now = await js(`return t.trees();`);
  check(now === "Pages: Grammar|  Vocab|  Kanji|    Reading|  The て-form", `a page dropped on its own parent goes to its end (${now})`);
  await drag(await point(`t.row("Grammar")`), await point(`t.row("Reading"), 0.5`));
  now = await js(`return t.trees();`);
  check(now === "Pages: Grammar|  Vocab|  Kanji|    Reading|  The て-form", "a page can't be dragged into its own sub-pages");

  // ---- Sub-pages in the page -------------------------------------------------------------
  await settle();
  const editedBefore = readNotebook().pages[id("grammar")].editedAt;
  await click(await point(`t.row("Grammar")`));
  now = await js(`await t.until(() => t.title() === "Grammar" && t.subpages(), "Grammar's sub-pages"); return t.subpages();`);
  check(now === "The て-form|Vocab|Kanji", `a page shows the pages inside it as blocks; pages moved in since it was last open go at the end (${now})`);
  await settle();
  const grammarFile = readPage(id("grammar"));
  check(grammarFile.doc.content.filter((block) => block.type === "page_link").length === 3, "the blocks are saved in the page");
  check(readNotebook().pages[id("grammar")].editedAt === editedBefore, "keeping them in step isn't counted as the learner's edit");
  await click(await point(`[...document.querySelectorAll("#notesView .notes-page-link")].find((link) => link.textContent === "Vocab")`));
  now = await js(`await t.until(() => t.title() === "Vocab", "Vocab opens"); return t.title();`);
  check(now === "Vocab", "a sub-page block opens its page");
  await drag(await point(`t.row("Vocab")`), await point(`t.row("Grammar"), 0.12`));
  await click(await point(`t.row("Grammar")`));
  now = await js(`await t.until(() => t.title() === "Grammar" && t.subpages() === "The て-form|Kanji", "Vocab's block goes"); return t.subpages();`);
  check(now === "The て-form|Kanji", "a page moved out of it leaves it");

  // "/" Page: a new page inside, its block where the "/" was.
  await js(`const editor = t.editor(); editor.focus(); const end = editor.lastElementChild; getSelection().collapse(end, end.childNodes.length); return true;`);
  await typeText("/page");
  now = await js(`await t.until(() => document.querySelector(".notes-slash:not([hidden])"), "the / menu"); return document.querySelector(".notes-slash [aria-selected=true]")?.textContent;`);
  check(/^Page/.test(now), `typing "/page" offers Page (${now})`);
  await key("Enter");
  now = await js(`await t.until(() => t.title() === "" && t.row("Untitled"), "the new page"); return { rows: t.trees(), focus: document.activeElement?.classList.contains("notes-title-text") };`);
  check(now.rows.includes("Grammar|  Kanji|    Reading|  The て-form|  Untitled") && now.focus, `"/" Page makes a page inside, opened with its title ready (${now.rows})`);
  await click(await point(`t.row("Grammar")`));
  now = await js(`await t.until(() => t.title() === "Grammar" && t.subpages().includes("Untitled"), "Grammar again"); return t.subpages();`);
  check(now === "The て-form|Kanji|Untitled", `its block is in the page where "/" was typed (${now})`);

  // Typing can't take a sub-page block out; Backspace on one asks to trash it.
  await js(`t.editor().focus(); return true;`);
  await key("a", "ctrl");
  await key("Backspace");
  now = await js(`return t.subpages();`);
  check(now === "The て-form|Kanji|Untitled", `deleting everything leaves the sub-page blocks (${now})`);
  // The caret on the line under the last block, then Up chooses it.
  await js(`const editor = t.editor(); editor.focus(); const end = editor.lastElementChild; getSelection().collapse(end, end.childNodes.length); return true;`);
  await key("ArrowUp");
  now = await js(`return document.querySelector("#notesView .notes-page-link.ProseMirror-selectednode")?.textContent ?? null;`);
  check(now === "Untitled", `Up from the line below chooses the sub-page block (${now})`);
  await key("Backspace");
  now = await js(`await t.until(() => t.dialog(), "asked first"); const title = t.dialog().querySelector("h2, h3")?.textContent; t.answer("Delete");
    await t.until(() => !t.dialog() && !t.subpages().includes("Untitled"), "trashed"); return { title, subpages: t.subpages(), trash: document.querySelector('#notesView [data-place="trash"] small')?.textContent };`);
  check(now.title === "Delete “Untitled”?" && now.subpages === "The て-form|Kanji" && now.trash === "1",
    `Backspace on a chosen sub-page asks, then moves that page to the Trash and its block goes (${now.title})`);

  // ---- The learner's own sections ------------------------------------------------------
  await click(await point(`document.querySelector('#notesView [data-add="section"]')`));
  now = await js(`await t.until(() => document.activeElement?.classList.contains("notes-rename"), "naming the section");
    const placeholder = document.activeElement.placeholder; t.type("Exam prep"); t.key("Enter");
    await t.until(() => [...document.querySelectorAll("#notesView .notes-group")].some((group) => group.textContent === "Exam prep"), "the section");
    return { placeholder, groups: [...document.querySelectorAll("#notesView .notes-group")].map((group) => group.textContent).join("|"),
      add: Boolean([...document.querySelectorAll("#notesView [data-group-body]")].pop().querySelector('[data-add="page"]')) };`);
  check(now.placeholder === "Name this section" && now.groups === "Pages|Exam prep" && now.add, `Add a section names it in place, under Pages, ready for pages (${now.groups})`);
  await drag(await point(`t.row("Kanji")`), await point(`document.querySelector('#notesView [data-section] .notes-group')`));
  now = await js(`return t.trees();`);
  check(now === "Pages: Vocab|Grammar|  The て-form / Exam prep: Kanji|  Reading", `a page dragged onto a section goes into it (${now})`);
  await drag(await point(`t.row("Grammar")`), await point(`t.row("Kanji"), 0.12`));
  now = await js(`return t.trees();`);
  check(now === "Pages: Vocab / Exam prep: Grammar|  The て-form|Kanji|  Reading", `and between its pages, with its sub-pages (${now})`);
  await click(await point(`document.querySelector('#notesView [data-group-body=""] [data-add="page"]')`));
  await js(`await t.until(() => document.activeElement?.classList.contains("notes-rename"), "naming"); t.type("Diary"); t.key("Enter"); await t.until(() => t.row("Diary"), "Diary"); return true;`);
  await click(await point(`document.querySelector('#notesView [data-section] .notes-group')`));
  now = await js(`return t.menu();`);
  check(now.heading === "Section" && now.items.join("|") === "Rename F2|Add a page|Move up (off)|Move down (off)|Delete section", `a section has its own menu (${now.items.join("|")})`);
  await js(`t.choose("Rename"); await t.until(() => document.activeElement?.classList.contains("notes-rename"), "renaming"); t.type("SJP-5 prep"); t.key("Enter");
    await t.until(() => [...document.querySelectorAll("#notesView .notes-group")].some((group) => group.textContent === "SJP-5 prep"), "renamed"); return true;`);
  await click(await point(`document.querySelector('#notesView [data-add="section"]')`));
  await js(`await t.until(() => document.activeElement?.classList.contains("notes-rename"), "naming"); t.type("Reading club"); t.key("Enter");
    await t.until(() => [...document.querySelectorAll("#notesView .notes-group")].some((group) => group.textContent === "Reading club"), "second"); return true;`);
  await click(await point(`[...document.querySelectorAll('#notesView [data-section] .notes-group')].pop()`), { button: "right" });
  await js(`t.choose("Move up"); await t.until(() => [...document.querySelectorAll("#notesView .notes-group")].map((group) => group.textContent).join("|") === "Pages|Reading club|SJP-5 prep", "moved up"); return true;`);
  check(true, "sections can be reordered");
  await settle();
  // After a restart, sections and everything in them are as they were.
  win.destroy();
  store = serve(folder);
  skoura = await openSkoura(root, problems);
  ({ js, click, drag, key, typeText, point, win } = skoura);
  now = await js(`return { trees: t.trees(), groups: [...document.querySelectorAll("#notesView .notes-group")].map((group) => group.textContent).join("|") };`);
  check(now.groups === "Pages|Reading club|SJP-5 prep" && now.trees === "Pages: Vocab|Diary / SJP-5 prep: Grammar|  The て-form|Kanji|  Reading",
    `sections, their names, order and pages survive a restart (${now.groups} / ${now.trees})`);
  const notebook = readNotebook();
  const prep = notebook.sections.find((section) => section.name === "SJP-5 prep");
  check(readPage(id("kanji")).section === prep.id, "a page's own file knows its section, so the tree can be rebuilt");
  await click(await point(`[...document.querySelectorAll('#notesView [data-section] .notes-group')].pop()`));
  await js(`t.choose("Delete section"); await t.until(() => t.dialog(), "asked"); return true;`);
  now = await js(`const asked = t.dialog().textContent; t.answer("Delete section");
    await t.until(() => !t.dialog() && ![...document.querySelectorAll("#notesView .notes-group")].some((group) => group.textContent === "SJP-5 prep"), "gone");
    return { asked, trees: t.trees() };`);
  check(now.asked.includes("move to Pages") && now.trees === "Pages: Vocab|Diary|Grammar|  The て-form|Kanji|  Reading",
    `deleting a section asks, then its pages go back to Pages; nothing is deleted (${now.trees})`);

  // ---- Only the middle of the list scrolls ----------------------------------------------
  win.setContentSize(1366, 460);
  await wait(400);
  const layout = () => js(`
    const list = document.querySelector("#notesView .notes-pages");
    const middle = list.querySelector(".notes-pages-scroll");
    const box = (selector) => list.querySelector(selector).getBoundingClientRect();
    return { scrolls: middle.scrollHeight > middle.clientHeight + 40, listScroll: list.scrollTop + list.querySelector(".notes-pages-body").scrollTop,
      search: Math.round(box(".notes-search").top), trash: Math.round(box('[data-place="trash"]').bottom), bottom: Math.round(list.getBoundingClientRect().bottom),
      head: Math.round(box(".notes-pages-head").top) };`);
  const before = await layout();
  check(before.scrolls && before.trash <= before.bottom, `in a short window the middle of the list scrolls and Trash is still on screen (${JSON.stringify(before)})`);
  await js(`document.querySelector("#notesView .notes-pages-scroll").scrollTop = 10000; return true;`);
  const after = await layout();
  check(after.search === before.search && after.head === before.head && after.trash === before.trash && after.listScroll === 0,
    `scrolling it moves only the middle: the head, Search and Trash stay put (${JSON.stringify(after)})`);
  win.setContentSize(1366, 900);

  check(problems.length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  await settle();
  win.destroy();
  await store.flush();
  process.stdout.write(`Notes page list e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
