"use strict";

// The Notes page list in Skoura's real page, saving into a real notes store
// in a throwaway profile. Every tree action, by mouse and by keyboard: add a
// page and a page inside, rename (menu and F2), open and close, arrows,
// Enter, Favorites, Move to… (and cancel), Duplicate, Alt+Shift+Up/Down,
// Move to Trash (menu and Delete) with Undo. Then Skoura is opened again on
// the same folder, as after a restart, and everything must be as it was.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-tree");
// The test closes Skoura's window and opens a new one, as after a restart:
// Electron must not quit in between.
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page"];

// Helpers the test uses inside the page. Keys go to whatever has focus, as a
// learner's would.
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
    rows(from = "pages") {
      return [...document.querySelectorAll('#notesView [role="treeitem"]')].filter((row) => row.dataset.from === from).map((row) => ({
        label: row.querySelector(".notes-row-label")?.textContent ?? null,
        level: Number(row.getAttribute("aria-level")),
        expanded: row.getAttribute("aria-expanded"),
        selected: row.getAttribute("aria-selected") === "true",
        tab: row.tabIndex
      }));
    },
    row(label, from = "pages") {
      return [...document.querySelectorAll('#notesView [role="treeitem"]')]
        .find((row) => row.dataset.from === from && row.querySelector(".notes-row-label")?.textContent === label);
    },
    labels(from = "pages") { return this.rows(from).map((row) => "  ".repeat(row.level - 1) + row.label).join("|"); },
    focused() { return document.activeElement?.querySelector?.(".notes-row-label")?.textContent ?? document.activeElement?.className; },
    key(key, extra = {}) {
      document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...extra }));
    },
    type(text) {
      const input = document.activeElement;
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    },
    menuItems() { return [...document.querySelectorAll(".notes-menu [role=menuitem]")].map((item) => item.querySelector(".notes-menu-name").textContent + (item.getAttribute("aria-disabled") === "true" ? " (off)" : "")); },
    openMenu(label, from = "pages") {
      const item = this.row(label, from).parentElement;
      item.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
      item.querySelector(".notes-more").click();
    },
    choose(text) {
      [...document.querySelectorAll(".notes-menu [role=menuitem]")].find((item) => item.querySelector(".notes-menu-name").textContent === text).click();
    },
    title() { return document.querySelector("#notesView .notes-title")?.textContent; },
    note() {
      const note = document.querySelector("#notesView .notes-note");
      return note.hidden ? null : note.querySelector(".task-handoff-done").textContent + ": " + note.querySelector(".task-handoff-next").textContent;
    }
  };
  true;
`;

function serve(folder) {
  const store = createNotesStore({ directory: folder });
  for (const channel of CHANNELS) ipcMain.removeHandler(channel);
  ipcMain.handle("notes-load-notebook", () => store.loadNotebook());
  ipcMain.handle("notes-save-notebook", (_event, notebook) => store.saveNotebook(notebook));
  ipcMain.handle("notes-load-page", (_event, id) => store.loadPage(id));
  ipcMain.handle("notes-save-page", (_event, page) => store.savePage(page));
  ipcMain.handle("notes-delete-page", (_event, id) => store.deletePage(id));
  return store;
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
    await t.until(() => document.querySelector("#notesView .notes-empty-card, #notesView [role=treeitem]"), "the notebook");
    return true;`);
  return { win, js };
}

async function run() {
  const root = path.resolve(__dirname, "..");
  const folder = path.join(app.getPath("userData"), "notes");
  let store = serve(folder);
  const problems = [];
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  let { win, js } = await openSkoura(root, problems);

  // ---- A first page, from the first-run card --------------------------------
  let now = await js(`
    const empty = document.querySelector("#notesView .notes-empty-card");
    const pagesLabel = [...document.querySelectorAll("#notesView .notes-group")].map((group) => group.textContent).join("|");
    const places = [...document.querySelectorAll("#notesView .notes-place .notes-row-label")].map((label) => label.textContent).join("|");
    [...empty.querySelectorAll("button")].find((b) => b.textContent === "New page").click();
    await t.until(() => document.activeElement?.classList.contains("notes-rename"), "renaming the new page");
    const placeholder = document.activeElement.placeholder;
    t.type("Grammar");
    t.key("Enter");
    await t.until(() => t.row("Grammar"), "the Grammar row");
    return { empty: Boolean(empty), pagesLabel, places, placeholder, labels: t.labels(), title: t.title(), focused: t.focused(),
      search: document.querySelector("#notesView .notes-search").textContent };`);
  check(now.empty, "a new notebook shows its first-run card");
  check(now.pagesLabel === "Pages" && now.places === "Journal|Study plans|Trash", `the list shows Journal, Study plans, Pages and Trash (${now.pagesLabel} / ${now.places})`);
  check(now.search === "SearchCtrl K", "the search field shows Ctrl K");
  check(now.placeholder === "Untitled", "a new page is named in its row, Untitled until it is");
  check(now.labels === "Grammar" && now.title === "Grammar" && now.focused === "Grammar", `New page makes, names and opens a page (${JSON.stringify(now)})`);

  // ---- Add a page, and pages inside ------------------------------------------
  now = await js(`
    document.querySelector("#notesView .notes-add").click();
    await t.until(() => document.activeElement?.classList.contains("notes-rename"), "renaming");
    t.type("Kanji");
    t.key("Enter");
    await t.until(() => t.row("Kanji"), "the Kanji row");
    t.openMenu("Grammar");
    const items = t.menuItems();
    t.choose("Add a page inside");
    await t.until(() => document.activeElement?.classList.contains("notes-rename"), "renaming inside");
    t.type("The て-form");
    t.key("Enter");
    await t.until(() => t.row("The て-form"), "the child row");
    // From the keyboard: Shift+F10 opens the row's menu.
    t.row("Grammar").focus();
    t.key("F10", { shiftKey: true });
    await t.until(() => document.querySelector(".notes-menu"), "the menu from the keyboard");
    const menuFocus = document.activeElement.querySelector(".notes-menu-name").textContent;
    t.key("ArrowDown");
    t.key("ArrowDown");
    t.key("ArrowDown");
    const fourth = document.activeElement.querySelector(".notes-menu-name").textContent;
    document.activeElement.click();
    await t.until(() => document.activeElement?.classList.contains("notes-rename"), "renaming inside, by keys");
    t.type("は or が?");
    t.key("Enter");
    await t.until(() => t.row("は or が?"), "the second child");
    return { items, menuFocus, fourth, labels: t.labels(), rows: t.rows() };`);
  check(now.items.join("|") === "Add to Favorites|Duplicate|Rename|Add a page inside|Move to…|Move to Trash|Open beside Skoura (off)",
    `the row menu has every action, Open beside Skoura greyed (${now.items})`);
  check(now.menuFocus === "Add to Favorites" && now.fourth === "Add a page inside", "Shift+F10 opens the menu on its first item; arrows move");
  check(now.labels === "Grammar|  The て-form|  は or が?|Kanji", `pages go inside and their parent opens (${now.labels})`);
  check(now.rows[0].expanded === "true" && now.rows[1].level === 2 && now.rows[3].expanded === null, "levels and open state are told to screen readers");

  // ---- Arrows, Enter, opening and closing ---------------------------------------
  now = await js(`
    t.row("Grammar").focus();
    t.key("ArrowDown");
    const down = t.focused();
    t.key("ArrowLeft");
    const toParent = t.focused();
    t.key("ArrowLeft");
    await t.until(() => t.row("Grammar").getAttribute("aria-expanded") === "false", "closing");
    const closed = t.labels();
    t.key("ArrowRight");
    await t.until(() => t.row("Grammar").getAttribute("aria-expanded") === "true", "opening");
    t.key("ArrowRight");
    const firstChild = t.focused();
    t.key("End");
    const end = t.focused();
    t.key("Enter");
    await t.until(() => t.title() === "Kanji", "opening Kanji");
    const selected = t.rows().filter((row) => row.selected).map((row) => row.label).join("|");
    t.key("Home");
    const home = t.focused();
    // The caret opens and closes with the mouse too.
    t.row("Grammar").querySelector(".notes-caret").click();
    await t.until(() => t.row("Grammar").getAttribute("aria-expanded") === "false", "the caret closes");
    t.row("Grammar").querySelector(".notes-caret").click();
    await t.until(() => t.row("Grammar").getAttribute("aria-expanded") === "true", "the caret opens");
    const tabStops = t.rows().filter((row) => row.tab === 0).length;
    // A click on a row opens its page; the bar shows where it is.
    t.row("は or が?").click();
    await t.until(() => t.title() === "は or が?", "a click opens the page");
    const crumbs = [...document.querySelectorAll("#notesView .notes-crumb")].map((crumb) => crumb.textContent).join(" / ");
    return { down, toParent, closed, firstChild, end, selected, home, tabStops, crumbs };`);
  check(now.down === "The て-form" && now.toParent === "Grammar", "Down goes to the next row, Left to the parent");
  check(now.closed === "Grammar|Kanji", "Left closes an open page");
  check(now.firstChild === "The て-form", "Right opens, then goes to the first sub-page");
  check(now.end === "Kanji" && now.home === "Grammar", "Home and End go to the first and last rows");
  check(now.selected === "Kanji", "Enter opens the page and marks its row");
  check(now.tabStops === 1, "each tree is one Tab stop");
  check(now.crumbs === "Grammar / は or が?", `the bar shows where the page is (${now.crumbs})`);

  // ---- Rename: F2 and the menu; Escape cancels -------------------------------------
  now = await js(`
    t.row("Kanji").focus();
    t.key("F2");
    await t.until(() => document.activeElement?.classList.contains("notes-rename"), "F2");
    t.type("Not this");
    t.key("Escape");
    await t.until(() => t.row("Kanji"), "the old name back");
    const afterEscape = t.focused();
    t.openMenu("Kanji");
    t.choose("Rename");
    await t.until(() => document.activeElement?.classList.contains("notes-rename"), "Rename from the menu");
    t.type("Kanji notes");
    t.key("Enter");
    await t.until(() => t.row("Kanji notes"), "the new name");
    return { afterEscape, labels: t.labels(), focused: t.focused(), title: t.title() };`);
  check(now.afterEscape === "Kanji", "Escape keeps the old name and the focus");
  check(now.labels === "Grammar|  The て-form|  は or が?|Kanji notes" && now.focused === "Kanji notes", "F2 and Rename rename in the row");

  // ---- Alt+Shift+Up/Down moves among siblings ---------------------------------------
  now = await js(`
    t.row("Kanji notes").focus();
    t.key("ArrowUp", { altKey: true, shiftKey: true });
    await t.until(() => t.labels().startsWith("Kanji notes"), "moving up");
    const up = t.labels();
    const focus = t.focused();
    t.key("ArrowUp", { altKey: true, shiftKey: true });
    const stillTop = t.labels();
    t.row("は or が?").focus();
    t.key("ArrowUp", { altKey: true, shiftKey: true });
    await t.until(() => t.labels().includes("は or が?|  The て-form"), "a child moving up");
    const child = t.labels();
    t.key("ArrowDown", { altKey: true, shiftKey: true });
    await t.until(() => t.labels().includes("The て-form|  は or が?"), "and back down");
    t.row("Kanji notes").focus();
    t.key("ArrowDown", { altKey: true, shiftKey: true });
    await t.until(() => t.labels().endsWith("Kanji notes"), "moving down");
    return { up, focus, stillTop, child, back: t.labels() };`);
  check(now.up === "Kanji notes|Grammar|  The て-form|  は or が?" && now.focus === "Kanji notes", "Alt+Shift+Up moves a page up and keeps the focus on it");
  check(now.stillTop === now.up, "the first page can't go higher");
  check(now.child === "Kanji notes|Grammar|  は or が?|  The て-form", "sub-pages move among their siblings");
  check(now.back === "Grammar|  The て-form|  は or が?|Kanji notes", "Alt+Shift+Down moves them back");

  // ---- Favorites ---------------------------------------------------------------------
  now = await js(`
    t.openMenu("The て-form");
    t.choose("Add to Favorites");
    await t.until(() => t.rows("favorites").length === 1, "a favorite");
    const groups = [...document.querySelectorAll("#notesView .notes-group")].map((group) => group.textContent).join("|");
    t.openMenu("The て-form", "favorites");
    const items = t.menuItems();
    document.querySelector(".notes-menu [role=menuitem]").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    t.row("The て-form", "favorites").click();
    await t.until(() => t.title() === "The て-form", "opening from Favorites");
    return { groups, items, favorites: t.labels("favorites"),
      selected: t.rows("favorites")[0].selected && !t.rows().find((row) => row.label === "The て-form").selected, menuGone: !document.querySelector(".notes-menu") };`);
  check(now.groups === "Favorites|Pages" && now.favorites === "The て-form", "Add to Favorites lists it under Favorites, above Pages");
  check(now.items[0] === "Remove from Favorites", "the menu then offers Remove from Favorites");
  check(now.selected, "a page opened from Favorites is marked there");
  check(now.menuGone, "Escape closes the menu");

  // ---- Move to… -----------------------------------------------------------------------
  now = await js(`
    t.openMenu("Kanji notes");
    t.choose("Move to…");
    await t.until(() => document.querySelector(".notes-move[open]"), "the Move to dialog");
    const dialog = document.querySelector(".notes-move");
    const options = () => [...dialog.querySelectorAll("[role=option]")].map((option) => option.querySelector("strong").textContent + (option.classList.contains("is-here") ? " (here)" : "")).join("|");
    const heading = dialog.querySelector("h2").textContent;
    const all = options();
    const active = dialog.querySelector(".is-active strong").textContent;
    // Escape cancels and gives the focus back.
    dialog.dispatchEvent(new Event("cancel"));
    dialog.close();
    await t.until(() => !document.querySelector(".notes-move"), "cancelled");
    const cancelled = t.labels();
    const focusBack = t.focused();
    // Move Grammar's own sub-page offers no place inside Grammar's branch for Grammar.
    t.openMenu("Grammar");
    t.choose("Move to…");
    await t.until(() => document.querySelector(".notes-move[open]"), "the dialog for Grammar");
    const forGrammar = [...document.querySelectorAll(".notes-move [role=option] strong")].map((s) => s.textContent).join("|");
    document.querySelector(".notes-move").close();
    await t.until(() => !document.querySelector(".notes-move"), "closed");
    // Typing finds a page; Enter moves it there.
    t.openMenu("Kanji notes");
    t.choose("Move to…");
    await t.until(() => document.querySelector(".notes-move[open]"), "the dialog again");
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const typingReady = document.activeElement === document.querySelector(".notes-move input");
    t.type("GRAM");
    const found = [...document.querySelectorAll(".notes-move [role=option] strong")].map((s) => s.textContent).join("|");
    t.key("Enter");
    await t.until(() => !document.querySelector(".notes-move") && t.labels().includes("  Kanji notes"), "moved");
    const moved = t.labels();
    const movedFocus = t.focused();
    // Nothing matches: it says so.
    t.openMenu("Kanji notes");
    t.choose("Move to…");
    await t.until(() => document.querySelector(".notes-move[open]"), "the dialog once more");
    const here = [...document.querySelectorAll(".notes-move [role=option]")].filter((o) => o.classList.contains("is-here")).map((o) => o.querySelector("strong").textContent).join("|");
    t.type("restaurant");
    const none = document.querySelector(".notes-move-none").textContent;
    document.querySelector(".notes-move").close();
    await t.until(() => !document.querySelector(".notes-move"), "closed again");
    return { heading, all, active, cancelled, focusBack, forGrammar, typingReady, found, moved, movedFocus, here, none };`);
  check(now.heading === "Move “Kanji notes” to…", "the dialog says which page moves");
  check(now.all === "Pages (here)|Grammar|The て-form|は or が?", `it offers the top and every other page, the current place marked (${now.all})`);
  check(now.active === "Grammar", "the first place it can go is chosen");
  check(now.cancelled === "Grammar|  The て-form|  は or が?|Kanji notes" && now.focusBack === "Kanji notes", "cancel changes nothing and gives the focus back");
  check(now.forGrammar === "Pages|Kanji notes", `a page can't go inside itself or its sub-pages (${now.forGrammar})`);
  check(now.typingReady, "the find field has the keyboard");
  check(now.found === "Grammar", "typing finds a page, any case");
  check(now.moved === "Grammar|  The て-form|  は or が?|  Kanji notes" && now.movedFocus === "Kanji notes", `Enter moves it there and keeps the focus on it (${now.moved})`);
  check(now.here === "Grammar" && now.none === "Nothing matches “restaurant”.", "the place it is now is marked; no match is said");

  // ---- Duplicate ------------------------------------------------------------------------
  now = await js(`
    t.openMenu("Grammar");
    t.choose("Duplicate");
    await t.until(() => t.row("Grammar (copy)"), "the copy");
    const top = t.labels();
    t.row("Grammar (copy)").focus();
    t.key("ArrowRight");
    await t.until(() => t.row("Grammar (copy)").getAttribute("aria-expanded") === "true", "the copy opens");
    return { top, title: t.title(), all: t.labels() };`);
  check(now.top.startsWith("Grammar|  The て-form|  は or が?|  Kanji notes|Grammar (copy)") && now.title === "Grammar (copy)",
    `Duplicate copies the page and its sub-pages just after it, and opens it (${now.top})`);
  check(now.all.endsWith("Grammar (copy)|  The て-form|  は or が?|  Kanji notes"), "the copy has its own sub-pages");

  // ---- Move to Trash, Undo -----------------------------------------------------------------
  now = await js(`
    const sheet = () => document.querySelector("dialog.notes-confirm[open]");
    // Delete asks first; Keep it leaves the page where it is.
    t.row("Grammar (copy)").focus();
    t.key("Delete");
    await t.until(() => sheet(), "the question");
    const asked = { title: sheet().querySelector("h2").textContent, subtitle: sheet().querySelector(".settings-sheet-head p").textContent,
      inside: sheet().querySelector(".settings-sheet-text")?.textContent, focused: document.activeElement.textContent,
      buttons: [...sheet().querySelectorAll("button")].map((b) => b.textContent).join("|") };
    [...sheet().querySelectorAll("button")].find((b) => b.textContent === "Keep it").click();
    await t.until(() => !sheet(), "the question closed");
    const kept = Boolean(t.row("Grammar (copy)")) && t.focused() === "Grammar (copy)";
    t.key("Delete");
    await t.until(() => sheet(), "the question again");
    sheet().querySelector(".settings-button-primary").click();
    await t.until(() => !t.row("Grammar (copy)"), "trashed");
    const after = t.labels();
    const note = t.note();
    const trashCount = document.querySelector('#notesView [data-place="trash"] small')?.textContent;
    const focus = t.focused();
    document.querySelector("#notesView .notes-note button").click();
    await t.until(() => t.row("Grammar (copy)"), "undone");
    const undone = t.labels();
    const noteGone = t.note() === null;
    // A favorite moved to the Trash leaves Favorites; Undo puts it back.
    t.openMenu("The て-form");
    t.choose("Move to Trash");
    await t.until(() => sheet(), "the question for the favorite");
    sheet().querySelector(".settings-button-primary").click();
    await t.until(() => !t.rows("favorites").length, "the favorite trashed");
    const groupsWhileTrashed = [...document.querySelectorAll("#notesView .notes-group")].map((group) => group.textContent).join("|");
    document.querySelector("#notesView .notes-note button").click();
    await t.until(() => t.rows("favorites").length === 1, "the favorite back");
    // Gone for real: the copy goes to the Trash.
    t.openMenu("Grammar (copy)");
    t.choose("Move to Trash");
    await t.until(() => sheet(), "the question from the menu");
    sheet().querySelector(".settings-button-primary").click();
    await t.until(() => !t.row("Grammar (copy)"), "trashed by the menu");
    document.querySelector('#notesView [data-place="trash"]').click();
    await t.until(() => t.title() === "Trash", "the Trash");
    const trashed = [...document.querySelectorAll("#notesView .notes-trash-row strong")].map((s) => s.textContent).join("|");
    return { asked, kept, after, note, trashCount, focus, undone, noteGone, groupsWhileTrashed, trashed, final: t.labels() };`);
  check(now.asked.title === "Delete “Grammar (copy)”?" && now.asked.subtitle.startsWith("Are you sure?") && now.asked.inside === "The 3 pages inside it go too."
    && now.asked.buttons === "Keep it|Delete" && now.asked.focused === "Delete", `Delete asks first (${JSON.stringify(now.asked)})`);
  check(now.kept, "Keep it leaves the page, with the focus back on its row");
  check(now.after === "Grammar|  The て-form|  は or が?|  Kanji notes", "Delete moves the page and its sub-pages to the Trash");
  check(now.note === "Moved to Trash: Grammar (copy)", `a note says so and offers Undo (${now.note})`);
  check(now.trashCount === "1", "the Trash row counts it");
  check(now.focus === "Kanji notes", `the focus moves to a neighbouring row (${now.focus})`);
  check(now.undone.endsWith("Grammar (copy)|  The て-form|  は or が?|  Kanji notes") && now.noteGone, "Undo puts it back where it was");
  check(now.groupsWhileTrashed === "Pages", "a trashed favorite leaves Favorites");
  check(now.trashed === "Grammar (copy)", "the Trash lists what is in it");

  // ---- Nothing in the list can be dragged ----------------------------------------------------
  now = await js(`
    const draggable = [...document.querySelectorAll("#notesView *")].filter((node) => node.draggable || node.getAttribute("draggable") === "true").length;
    return { draggable };`);
  check(now.draggable === 0, "no row, glyph or icon is draggable");

  // ---- After a restart: everything as it was ----------------------------------------------
  await wait(400);
  await store.flush();
  win.destroy();
  store = serve(folder);
  ({ win, js } = await openSkoura(root, problems));
  now = await js(`
    await t.until(() => t.row("Grammar"), "the tree after a restart");
    return { labels: t.labels(), favorites: t.labels("favorites"), trash: document.querySelector('#notesView [data-place="trash"] small')?.textContent,
      open: t.rows()[0].expanded, title: t.title() };`);
  check(now.labels === "Grammar|  The て-form|  は or が?|  Kanji notes", `the tree, its order and what was open survive a restart (${now.labels})`);
  check(now.favorites === "The て-form" && now.trash === "1", "Favorites and the Trash survive a restart");
  const notebook = JSON.parse(fs.readFileSync(path.join(folder, "notebook.json"), "utf8"));
  const kanji = Object.values(notebook.pages).find((page) => page.title === "Kanji notes");
  const grammar = Object.values(notebook.pages).find((page) => page.title === "Grammar");
  const kanjiFile = JSON.parse(fs.readFileSync(path.join(folder, "pages", `${kanji.id}.json`), "utf8"));
  check(kanji.parentId === grammar.id && kanjiFile.parentId === grammar.id && kanjiFile.title === "Kanji notes",
    "each page's own file knows its new name and place, so the tree can be rebuilt from the pages");
  check(fs.readdirSync(path.join(folder, "pages")).length === Object.keys(notebook.pages).length, "every page, copies too, has its own file");

  // Collapse, restart again: closed stays closed.
  await js(`t.row("Grammar").focus(); t.key("ArrowLeft"); await t.until(() => t.row("Grammar").getAttribute("aria-expanded") === "false", "closed"); return true;`);
  await wait(400);
  await store.flush();
  win.destroy();
  store = serve(folder);
  ({ win, js } = await openSkoura(root, problems));
  now = await js(`await t.until(() => t.row("Grammar"), "the tree"); return t.labels();`);
  check(now === "Grammar", "a closed page stays closed after a restart");

  check(problems.length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  win.destroy();
  await store.flush();
  process.stdout.write(`Notes tree e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
