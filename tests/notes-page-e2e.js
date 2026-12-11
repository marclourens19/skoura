"use strict";

// A Notes page in Skoura's real page, saving into a real notes store in a
// throwaway profile: the top bar, the page icon and its picker, the title,
// the tags, the page menu, and saving. Typing saves 600 ms after it stops;
// leaving the page, switching to another section, and Skoura asking (as it
// does before it quits, sleeps or hides its window) save at once, even while
// a slow save is still running. A failed save says so and later succeeds.
// The page comes back exactly, with its caret and scroll, after a restart
// and after the page crashes.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");
const model = require("../src/shared/notes-model.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-page");
// The test closes Skoura's window and opens a new one, as after a restart.
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page", "notes-export-markdown"];
const NOW = Date.now();
const id = (name) => name.toLowerCase().padEnd(16, "_");

// A page with one of most kinds of text, and enough lines to scroll.
const RICH = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Examples" }] },
    { type: "paragraph", content: [
      { type: "text", text: "る-verbs: " },
      { type: "ruby", attrs: { rt: "た" }, content: [{ type: "text", text: "食" }] },
      { type: "text", marks: [{ type: "strong" }], text: "べて" }
    ] },
    { type: "bullet_list", content: [{ type: "list_item", content: [{ type: "paragraph", content: [{ type: "text", text: "買って" }] }] }] },
    { type: "todo_list", content: [{ type: "todo_item", attrs: { checked: true }, content: [{ type: "paragraph", content: [{ type: "text", text: "Finish Lesson 44" }] }] }] },
    ...Array.from({ length: 60 }, (_, index) => ({ type: "paragraph", content: [{ type: "text", text: `Line ${index + 1}` }] }))
  ]
};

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
    q(selector) { return document.querySelector("#notesView " + selector); },
    row(label, from = "pages") {
      return [...document.querySelectorAll('#notesView [role="treeitem"]')]
        .find((row) => row.dataset.from === from && row.querySelector(".notes-row-label")?.textContent === label);
    },
    labels(from = "pages") {
      return [...document.querySelectorAll('#notesView [role="treeitem"]')].filter((row) => row.dataset.from === from)
        .map((row) => row.querySelector(".notes-row-label").textContent).join("|");
    },
    editor() { return document.querySelector("#notesView .notes-editor-text"); },
    doc() { return this.editor()?.pmViewDesc?.node?.toJSON() ?? null; },
    title() { return this.q(".notes-title-text")?.textContent ?? null; },
    save() { return this.q(".notes-save")?.textContent ?? null; },
    crumbs() { return [...document.querySelectorAll("#notesView .notes-crumb")].map((crumb) => crumb.textContent).join(" / "); },
    glyph() { return this.q(".notes-icon-button .notes-glyph")?.textContent ?? null; },
    props() {
      return [...document.querySelectorAll("#notesView .notes-prop")].map((row) => row.querySelector("dt").textContent + ": " +
        [...row.querySelector("dd").childNodes].map((node) => node.textContent || node.value || node.getAttribute?.("aria-label") || "").filter(Boolean).join(", ")).join(" | ");
    },
    tags() { return [...document.querySelectorAll("#notesView .notes-tag")].map((tag) => tag.firstChild.textContent).join("|"); },
    insert(text) { document.execCommand("insertText", false, text); },
    key(key, extra = {}) {
      document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...extra }));
    },
    // Puts the caret in the editor's text: the line that reads line, at offset.
    caret(line, offset) {
      const node = [...this.editor().querySelectorAll("p")].find((p) => p.textContent === line).firstChild;
      this.editor().focus();
      getSelection().collapse(node, offset);
    },
    where() {
      const selection = getSelection();
      if (!this.editor()?.contains(selection.anchorNode)) return null;
      return selection.anchorNode.textContent + "@" + selection.anchorOffset;
    },
    menuItems() { return [...document.querySelectorAll(".notes-menu [role=menuitem]")].map((item) => item.textContent + (item.getAttribute("aria-disabled") === "true" ? " (off)" : "")); },
    choose(text) { [...document.querySelectorAll(".notes-menu [role=menuitem]")].find((item) => item.textContent === text).click(); },
    note() {
      const note = document.querySelector("#notesView .notes-note");
      return note.hidden ? null : note.querySelector(".task-handoff-done").textContent + ": " + note.querySelector(".task-handoff-next").textContent;
    }
  };
  true;
`;

// What the store does can be slowed or made to fail, as a busy or full disk
// would.
const disk = { delay: 0, fail: false, exported: [] };

function serve(folder) {
  const store = createNotesStore({ directory: folder });
  for (const channel of CHANNELS) ipcMain.removeHandler(channel);
  const writing = (work) => async (...args) => {
    if (disk.delay) await wait(disk.delay);
    if (disk.fail) return { ok: false, error: "The disk is full." };
    return work(...args);
  };
  ipcMain.handle("notes-load-notebook", () => store.loadNotebook());
  ipcMain.handle("notes-save-notebook", writing((_event, notebook) => store.saveNotebook(notebook)));
  ipcMain.handle("notes-load-page", (_event, pageId) => store.loadPage(pageId));
  ipcMain.handle("notes-save-page", writing((_event, page) => store.savePage(page)));
  ipcMain.handle("notes-delete-page", (_event, pageId) => store.deletePage(pageId));
  ipcMain.handle("notes-export-markdown", (_event, request) => {
    disk.exported.push(request.pageId);
    return { ok: true };
  });
  return store;
}

// As Skoura's main process does before quitting, sleeping or hiding: ask the
// page to save and wait for its answer.
let ticket = 0;
function askToSave(win) {
  ticket += 1;
  const mine = ticket;
  return new Promise((resolve) => {
    const answer = (_event, value) => {
      if (value !== mine) return;
      ipcMain.removeListener("notes-save-now-done", answer);
      resolve(true);
    };
    ipcMain.on("notes-save-now-done", answer);
    win.webContents.send("notes-save-now", mine);
  });
}

async function seed(folder) {
  let nb = model.createNotebook();
  const add = (options) => { nb = model.addPage(nb, { now: NOW - 3 * 3600 * 1000, ...options }).notebook; };
  add({ id: id("grammar"), title: "Grammar", glyph: "文" });
  add({ id: id("teform"), parentId: id("grammar"), title: "The て-form",
    lesson: { type: "grammar-lesson", id: "n5-45", label: "Lesson 45 · Linking Actions with て" } });
  add({ id: id("kanji"), title: "Kanji" });
  nb = model.setTags(nb, id("teform"), ["verbs"], { now: NOW - 3 * 3600 * 1000 });
  nb = model.setOpen(nb, id("grammar"), true);
  const store = createNotesStore({ directory: folder });
  for (const pageId of Object.keys(nb.pages)) {
    await store.savePage({ ...nb.pages[pageId], doc: pageId === id("teform") ? RICH : model.emptyDoc() });
  }
  await store.saveNotebook(nb);
  await store.flush();
}

async function openSkoura(root, problems) {
  const win = new BrowserWindow({
    show: false,
    width: 1366,
    height: 860,
    webPreferences: { contextIsolation: true, preload: path.join(__dirname, "support", "notes-tree-preload.js"), backgroundThrottling: false }
  });
  win.webContents.on("console-message", (event) => {
    if (event.level === "warning" || event.level === "error") problems.push(`${event.level}: ${event.message}`);
  });
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  const page = path.join(root, "src", "index.html");
  await win.loadFile(page, { query: { view: "dashboard" } });
  await js(`localStorage.setItem("skoura-terms-v1", JSON.stringify({ version: "alpha-0.4" })); return true;`);
  await win.loadFile(page, { query: { view: "dashboard" } });
  await win.webContents.executeJavaScript(PAGE_HELPERS);
  await js(`
    accountability.onboarded = true;
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    window.desktop = { ...(window.desktop || {}), notes: window.notesTestStore };
    document.querySelector("#notesNav").click();
    await t.until(() => t.q(".notes-empty-card, .notes-editor-text, .notes-text-problem"), "the page");
    return true;`);
  return { win, js };
}

async function run() {
  const root = path.resolve(__dirname, "..");
  const folder = path.join(app.getPath("userData"), "notes");
  await seed(folder);
  let store = serve(folder);
  const problems = [];
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const readPage = (pageId) => JSON.parse(fs.readFileSync(path.join(folder, "pages", `${pageId}.json`), "utf8"));
  const readNotebook = () => JSON.parse(fs.readFileSync(path.join(folder, "notebook.json"), "utf8"));
  const textOf = (doc) => JSON.stringify(doc);
  // The page's own saves reach the store, then the store finishes writing.
  const settle = async () => { await wait(300); await store.flush(); };
  let { win, js } = await openSkoura(root, problems);

  // ---- The page head and the bar ----------------------------------------------
  let now = await js(`
    return { crumbs: t.crumbs(), title: t.title(), glyph: t.glyph(), props: t.props(), save: t.save(),
      tools: [...document.querySelectorAll("#notesView .notes-tool")].map((tool) => tool.getAttribute("aria-label") + (tool.getAttribute("aria-disabled") === "true" ? " (off)" : "")).join("|"),
      subpages: [...document.querySelectorAll("#notesView .notes-blocks .notes-page-link")].map((link) => link.textContent).join("|"), iconSize: t.q(".notes-icon-button .notes-glyph").getBoundingClientRect().width };`);
  check(now.crumbs === "文Grammar" && now.title === "Grammar" && now.glyph === "文", `with nothing open before, Notes opens the first page (${now.crumbs})`);
  check(now.tools === "Open beside Skoura (off)|Add to Favorites|More", `the bar's tools (${now.tools})`);
  check(/^Tags: Add a tag \| Edited: (Today|Yesterday), \d+:\d\d$/.test(now.props), `an empty page shows Tags and Edited (${now.props})`);
  check(now.save === "Edited yesterday" || now.save.startsWith("Edited today, "), `the bar says when the page was edited (${now.save})`);
  check(now.subpages === "The て-form", `the page inside it shows in the page as a block, without counting as an edit (${now.subpages})`);
  check(Math.round(now.iconSize) === 76, `the page icon is 76 px (${now.iconSize})`);

  now = await js(`
    t.row("The て-form").click();
    await t.until(() => t.doc(), "the て-form text");
    const chip = t.q(".notes-link-chip");
    return { crumbs: t.crumbs(), props: t.props(), chip: chip.querySelector("img").getAttribute("src"), doc: t.doc() };`);
  check(now.crumbs === "文Grammar / The て-form", `the crumbs show the way (${now.crumbs})`);
  check(now.props.startsWith("Lesson: Lesson 45 · Linking Actions with て | Tags: verbs, Add a tag | Edited: "), `Lesson, Tags and Edited (${now.props})`);
  check(now.chip.endsWith("assets/icons/grammar.png"), "a lesson link shows the Grammar icon");
  check(textOf(now.doc) === textOf(RICH), "the page's text opens exactly as it was saved");
  now = await js(`
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const scroller = t.q(".notes-scroll");
    const track = t.q("#notesPageScrollbar");
    const before = track.querySelector(".settings-scrollbar-thumb").style.transform;
    scroller.scrollTop = 400;
    scroller.dispatchEvent(new Event("scroll"));
    const after = track.querySelector(".settings-scrollbar-thumb").style.transform;
    scroller.scrollTop = 0;
    return { shown: !track.hidden, role: track.getAttribute("role"), label: track.getAttribute("aria-label"),
      native: scroller.offsetWidth - scroller.clientWidth, moved: before !== after,
      list: t.q(".notes-pages-scroll").offsetWidth - t.q(".notes-pages-scroll").clientWidth, listTrack: t.q("#notesPagesScrollbar").getAttribute("role") };`);
  check(now.shown && now.role === "scrollbar" && now.label === "Page position" && now.moved, `a long page shows Skoura's own scroll bar, which follows the page (${JSON.stringify(now)})`);
  check(now.native === 0 && now.list === 0 && now.listTrack === "scrollbar", "the system scroll bars are gone from the page and the page list");

  // ---- Typing saves 600 ms after it stops ------------------------------------------
  const te = id("teform");
  const before = readPage(te).editedAt;
  await js(`t.caret("Line 1", 6); t.insert(" one"); return true;`);
  await wait(300);
  await js(`t.insert(" two"); return true;`);
  await wait(300);
  await js(`t.insert(" three"); return true;`);
  await wait(350);
  check(!textOf(readPage(te).doc).includes("one"), "nothing saves while typing goes on");
  await wait(600);
  await store.flush();
  const saved = readPage(te);
  check(textOf(saved.doc).includes("Line 1 one two three"), "the text saves once typing stops");
  check(saved.editedAt > before && readNotebook().pages[te].editedAt === saved.editedAt, "the page and the notebook both know it was edited");
  check(!("doc" in readNotebook().pages[te]), "the notebook still keeps no text");
  now = await js(`return { save: t.save(), props: t.props() };`);
  check(now.save === "Edited just now" && /Edited: Today, \d+:\d\d$/.test(now.props), `the bar says "Edited just now" (${now.save})`);

  // ---- The title -----------------------------------------------------------------
  now = await js(`
    const title = t.q(".notes-title-text");
    title.focus();
    getSelection().selectAllChildren(title);
    t.insert("The て-form notes");
    await t.until(() => t.row("The て-form notes"), "the row's new name");
    const live = { row: Boolean(t.row("The て-form notes")), crumbs: t.crumbs() };
    t.insert("x".repeat(250));
    const length = title.textContent.length;
    getSelection().selectAllChildren(title);
    t.insert("The て-form notes");
    t.key("Enter");
    return { ...live, length, focus: t.editor().contains(document.activeElement) || document.activeElement === t.editor(), title: t.title() };`);
  check(now.row && now.crumbs.endsWith("The て-form notes"), "the page list and the crumbs follow the title as it is typed");
  check(now.length === 200, `a title stops at 200 characters (${now.length})`);
  check(now.focus && now.title === "The て-form notes", "Enter in the title goes to the text, with no new line");
  await wait(900);
  await store.flush();
  check(readNotebook().pages[te].title === "The て-form notes" && readPage(te).title === "The て-form notes", "the new title is saved in the notebook and the page's file");

  // ---- The page icon ----------------------------------------------------------------
  // With no icon chosen the picker opens on Icons: groups, a filter, Random.
  now = await js(`
    t.q(".notes-icon-button").click();
    const picker = t.q(".notes-icons");
    const filter = picker.querySelector(".notes-icons-search input");
    const tabs = [...picker.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent + (tab.getAttribute("aria-selected") === "true" ? "*" : "")).join("|");
    const groups = [...picker.querySelectorAll(".notes-icons-group h3")].map((h) => h.textContent);
    const opened = { focused: document.activeElement === filter, tabs, groups: groups.slice(0, 3).join("|"), count: picker.querySelectorAll(".notes-icons-symbol").length,
      firstLetterOff: picker.querySelector(".notes-icons-head .settings-button").disabled,
      first: picker.querySelector(".notes-icons-symbol").getAttribute("aria-label"),
      brands: Boolean(picker.querySelector('[data-icon="apple-logo"], [data-icon="google-logo"]')) };
    t.insert("book open");
    const shown = [...picker.querySelectorAll(".notes-icons-symbol")].filter((b) => !b.hidden && !b.closest(".notes-icons-group").hidden).map((b) => b.dataset.icon);
    t.key("ArrowDown");
    const arrowed = document.activeElement.dataset.icon;
    t.key("ArrowRight");
    const right = document.activeElement.dataset.icon;
    document.activeElement.click();
    await t.until(() => !t.q(".notes-icons"), "the picker closed");
    const art = t.q(".notes-icon-button .notes-glyph.is-symbol svg path")?.getAttribute("d") || "";
    return { ...opened, shown, arrowed, right, art: art.length > 20, label: t.q(".notes-icon-button").getAttribute("aria-label"),
      row: Boolean(t.row("The て-form notes").querySelector(".notes-glyph.is-symbol svg")),
      crumb: Boolean(document.querySelector("#notesView .notes-crumb:last-child .notes-glyph.is-symbol")) };`);
  check(now.focused && now.tabs === "Letters|Icons*" && now.firstLetterOff, `with no icon, the picker opens on Icons with the filter ready (${now.tabs})`);
  check(now.groups === "People|Nature|Weather" && now.count > 1400 && now.first === "smiley" && !now.brands, `the icons come in groups, faces first, no brand logos (${now.groups}, ${now.count})`);
  check(now.shown.includes("book-open") && now.shown.length < 20, `the filter finds icons by name and tag (${now.shown.join(", ")})`);
  check(now.arrowed === now.shown[0] && now.right === now.shown[1], `Down goes from the filter to the icons; arrows move between them (${now.arrowed}, ${now.right})`);
  check(now.art && now.row && now.crumb && now.label === `Page icon: ${now.right.replace(/-/g, " ")}. Change it`, `the chosen icon shows on the page, in the list and in the crumbs (${now.label})`);
  await settle();
  check(JSON.stringify(readNotebook().pages[te].icon) === JSON.stringify({ symbol: now.right }) && JSON.stringify(readPage(te).icon) === JSON.stringify({ symbol: now.right }), "the icon is saved by name");

  now = await js(`
    t.q(".notes-icon-button").click();
    const picker = t.q(".notes-icons");
    const active = picker.querySelector(".notes-icons-symbol.is-active")?.dataset.icon;
    const filter = picker.querySelector(".notes-icons-search input");
    t.insert("nothing-like-this");
    const none = !picker.querySelector(".notes-icons-none").hidden;
    t.q("#notesIconsTab-letters").click();
    const field = t.q(".notes-icons-field");
    const onLetters = document.activeElement === field;
    const letters = [...picker.querySelectorAll(".notes-icons-choice")].map((choice) => choice.getAttribute("aria-label")).join("");
    t.insert("😀");
    const refused = { invalid: field.getAttribute("aria-invalid"), note: picker.querySelector(".notes-icons-note").textContent };
    field.value = "";
    t.insert("形");
    await t.until(() => t.glyph() === "形", "the new icon");
    t.key("Escape");
    return { active, none, onLetters, letters, refused, glyph: t.glyph(), closed: !t.q(".notes-icons"), back: document.activeElement === t.q(".notes-icon-button"),
      crumbs: t.crumbs(), row: t.row("The て-form notes").querySelector(".notes-glyph").textContent };`);
  check(now.active === "book-open-text" || Boolean(now.active), `the picker marks the icon in use (${now.active})`);
  check(now.none, "a filter that finds nothing says so");
  check(now.onLetters && now.letters.startsWith("てT文語漢") && Array.from(now.letters).length === 21, `Letters: the field, and choices starting with the title's own letters (${now.letters})`);
  check(now.refused.invalid === "true" && now.refused.note.startsWith("That can't be a letter icon"), "an emoji typed as a letter is refused and said so");
  check(now.glyph === "形" && now.crumbs.includes("形") && now.row === "形", "a typed character becomes the icon everywhere");
  check(now.closed && now.back, "Escape closes the picker and goes back to the icon");
  now = await js(`
    t.q(".notes-icon-button").click();
    const onLetters = t.q("#notesIconsTab-letters").getAttribute("aria-selected") === "true";
    [...t.q(".notes-icons").querySelectorAll(".notes-icons-choice")].find((choice) => choice.getAttribute("aria-label") === "文").click();
    const chosen = t.glyph();
    t.q(".notes-icon-button").click();
    t.q("#notesIconsTab-icons").click();
    t.q(".notes-icons-tools .settings-button").click();
    const random = Boolean(t.q(".notes-icon-button .notes-glyph.is-symbol"));
    t.q(".notes-icon-button").click();
    t.q(".notes-icons .notes-icons-head .settings-button").click();
    const bare = t.q(".notes-icon-button");
    return { onLetters, chosen, random, reset: bare.classList.contains("is-bare") ? bare.textContent : t.glyph(),
      row: t.q(".notes-page-row.is-active .notes-glyph.is-plain") !== null, closed: !t.q(".notes-icons") };`);
  check(now.onLetters, "with a letter chosen, the picker opens on Letters");
  check(now.chosen === "文" && now.random && now.reset === "Add icon" && now.row && now.closed, `a letter choice and Random set the icon; Remove icon leaves the page with none: a plain file in the list, "Add icon" on the page (${now.reset})`);
  await settle();
  check(readNotebook().pages[te].icon === null && readPage(te).icon === null, "the icon is saved at once");

  // ---- Tags ---------------------------------------------------------------------------
  now = await js(`
    t.q(".notes-tag-add").click();
    t.insert("Unit 7"); t.key("Enter");
    t.insert("review"); t.key("Enter");
    const added = t.tags();
    t.key("Backspace");
    const removed = t.tags();
    t.key("Escape");
    const closed = !t.q(".notes-tag-input");
    t.q(".notes-tag-remove").click();
    return { added, removed, closed, after: t.tags() };`);
  check(now.added === "verbs|Unit 7|review", `tags are added with Enter (${now.added})`);
  check(now.removed === "verbs|Unit 7" && now.closed, "Backspace in the empty field takes the last tag off; Escape closes it");
  check(now.after === "Unit 7", "a tag's x removes it");
  await settle();
  check(textOf(readNotebook().pages[te].tags) === '["Unit 7"]' && textOf(readPage(te).tags) === '["Unit 7"]', "tags are saved at once");

  // ---- The star and the page menu ----------------------------------------------------------
  now = await js(`
    t.q(".notes-page-star").click();
    const favorites = t.labels("favorites");
    const pressed = t.q(".notes-page-star").getAttribute("aria-pressed");
    t.q(".notes-page-more").click();
    const items = t.menuItems().join("|");
    t.choose("Export as Markdown");
    await t.until(() => t.note(), "the export note");
    return { favorites, pressed, items, note: t.note() };`);
  check(now.favorites === "The て-form notes" && now.pressed === "true", "the star adds the page to Favorites");
  check(now.items === "Rename|Add a page inside|Remove from Favorites|Move to…|Duplicate|Open beside Skoura (off)|Export as Markdown|Move to Trash", `the page menu (${now.items})`);
  check(disk.exported.join() === te && now.note === "Exported: The て-form notes was saved as Markdown.", "Export as Markdown exports this page");

  // ---- Leaving the page and switching sections save at once ------------------------------------
  await js(`t.caret("Line 2", 6); t.insert(" left"); t.row("Kanji").click(); return true;`);
  await settle();
  check(textOf(readPage(te).doc).includes("Line 2 left"), "opening another page saves the one left at once");
  await js(`
    await t.until(() => t.title() === "Kanji" && t.editor(), "Kanji");
    t.editor().focus(); t.insert("Kanji notes");
    document.querySelector("#dashboardNav").click();
    return true;`);
  await settle();
  check(textOf(readPage(id("kanji")).doc).includes("Kanji notes"), "going to another section saves at once");

  // ---- Skoura asks to save: before it quits, sleeps or hides --------------------------------------
  await js(`document.querySelector("#notesNav").click(); await t.until(() => t.title() === "Kanji" && t.editor(), "Kanji again"); return true;`);
  await js(`t.editor().focus(); getSelection().collapse(t.editor().querySelector("p").firstChild, 11); t.insert(" quit"); return true;`);
  await askToSave(win);
  await store.flush();
  check(textOf(readPage(id("kanji")).doc).includes("Kanji notes quit"), "asked to save (quitting, sleep), typing not yet saved is saved before the answer");
  disk.delay = 700;
  await js(`t.insert(" slow"); return true;`);
  await wait(650);
  await js(`t.insert(" during"); return true;`);
  await wait(350);
  const sawSaving = await js(`return t.save();`);
  await askToSave(win);
  await store.flush();
  disk.delay = 0;
  check(sawSaving === "Saving…", `a save that takes a moment shows "Saving…" (${sawSaving})`);
  check(textOf(readPage(id("kanji")).doc).includes("Kanji notes quit slow during"), "asked to save during a slow save, the answer waits for everything");

  // ---- A failed save says so, and works later ----------------------------------------------------
  disk.fail = true;
  await js(`t.insert(" lost?"); return true;`);
  await wait(900);
  now = await js(`await t.until(() => t.q(".notes-save.is-problem"), "the problem"); return t.save();`);
  check(now === "Not saved: try again", `a failed save says so (${now})`);
  disk.fail = false;
  await wait(3300);
  await store.flush();
  now = await js(`return t.save();`);
  check(now === "Edited just now" && textOf(readPage(id("kanji")).doc).includes("quit slow during lost?"), "it is tried again by itself and then saved");
  disk.fail = true;
  await js(`t.insert(" again"); return true;`);
  await wait(900);
  await js(`await t.until(() => t.q(".notes-save-again"), "try again"); return true;`);
  disk.fail = false;
  await js(`t.q(".notes-save-again").click(); await t.until(() => t.save() === "Edited just now", "saved"); return true;`);
  await store.flush();
  check(textOf(readPage(id("kanji")).doc).includes("lost? again"), "try again saves at once");

  // ---- Caret and scroll come back --------------------------------------------------------------
  now = await js(`
    t.row("The て-form notes").click();
    await t.until(() => t.title() === "The て-form notes" && t.editor(), "the て-form page");
    t.caret("Line 40", 4);
    await new Promise((resolve) => setTimeout(resolve, 60));
    t.q(".notes-scroll").scrollTop = 600;
    t.row("Kanji").click();
    await t.until(() => t.title() === "Kanji" && t.editor(), "Kanji");
    // Back through the page list, then into the text: the caret is where it was.
    t.row("The て-form notes").click();
    await t.until(() => t.title() === "The て-form notes" && t.editor(), "the て-form page again");
    const top = t.q(".notes-scroll").scrollTop;
    t.editor().focus();
    await new Promise((resolve) => setTimeout(resolve, 60));
    return { top, where: t.where() };`);
  check(Math.abs(now.top - 600) <= 2, `the scroll comes back (${now.top})`);
  check(now.where === "Line 40@4", `the caret comes back (${now.where})`);

  // ---- After a restart: the last page, its caret and scroll, exactly --------------------------------
  const exact = await js(`return t.doc();`);
  await js(`t.caret("Line 50", 2); await new Promise((resolve) => setTimeout(resolve, 60)); t.q(".notes-scroll").scrollTop = 900; return true;`);
  await askToSave(win);
  await store.flush();
  win.destroy();
  store = serve(folder);
  ({ win, js } = await openSkoura(root, problems));
  now = await js(`
    await t.until(() => t.title() === "The て-form notes" && t.editor(), "the last page");
    await new Promise((resolve) => setTimeout(resolve, 60));
    return { doc: t.doc(), top: t.q(".notes-scroll").scrollTop, where: t.where(), props: t.props() };`);
  check(now.doc && textOf(now.doc) === textOf(exact), "after a restart the page's text is exactly as it was");
  check(Math.abs(now.top - 900) <= 2 && now.where === "Line 50@2", `Notes reopens the last page with its caret and scroll (${now.where}, ${now.top})`);
  check(now.props.includes("Unit 7"), "and its details");

  // ---- After the page crashes: what was saved is there --------------------------------------------
  await js(`t.caret("Line 3", 6); t.insert(" before the crash"); return true;`);
  await wait(900);
  await store.flush();
  win.webContents.forcefullyCrashRenderer();
  await wait(300);
  win.destroy();
  store = serve(folder);
  ({ win, js } = await openSkoura(root, problems));
  now = await js(`await t.until(() => t.editor(), "the page after a crash"); return JSON.stringify(t.doc());`);
  check(now.includes("Line 3 before the crash"), "text saved before a crash is there after it");

  // ---- A damaged page file is kept, never emptied --------------------------------------------------
  fs.writeFileSync(path.join(folder, "pages", `${id("grammar")}.json`), "{ not json", "utf8");
  now = await js(`
    t.row("Grammar").click();
    await t.until(() => t.q(".notes-text-problem"), "the problem card");
    return { problem: t.q(".notes-text-problem h2").textContent, editor: Boolean(t.editor()) };`);
  check(now.problem === "This page's text couldn't be read" && !now.editor, "a page whose file can't be read says so and shows no editor");
  check(fs.readdirSync(path.join(folder, "damaged")).length === 1, "the damaged file is kept aside");

  // ---- Main process: quitting, sleeping and hiding ask the page first -------------------------------
  const main = fs.readFileSync(path.join(root, "src", "main", "main.js"), "utf8");
  check(/await askPageToSaveNotes\(mainWindow\)[\s\S]{0,200}notesStore\.flush\(\)/.test(main), "before quitting, Skoura asks the page to save, then waits for the store");
  check(/powerMonitor\.on\("suspend", \(\) => \{\s*Promise\.allSettled\(\[askPageToSaveNotes\(mainWindow\), askPageToSaveNotes\(notesWindow\.window\(\)\)\]\)/.test(main), "going to sleep asks both pages to save");
  check(/if \(!quitting\) askPageToSaveNotes\(window\)/.test(main), "hiding the window asks the page to save");

  const draggable = await js(`return [...document.querySelectorAll("#notesView *")].filter((node) => node.draggable || node.getAttribute("draggable") === "true").length;`);
  check(draggable === 0, "nothing in Notes can be dragged");
  check(problems.length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  win.destroy();
  await store.flush();
  process.stdout.write(`Notes page e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
