"use strict";

// "Notes" inside the sections, in Skoura's real window with a real notes
// store in a throwaway profile.
//
// A Grammar lesson, a kanji's entry, a Vocab card's answer side and a book
// each have one quiet Settings button. It opens the learner's page about
// that thing in Notes: the page whose Lesson property links to it (its
// folders opened in the page list), or, when there is none, a new page with
// the thing's name as its title, the Lesson property set and its glyph as
// its icon, with the caret on its first line. A page in the Trash doesn't
// count. While a test is running the buttons are hidden and do nothing.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");
const model = require("../src/shared/notes-model.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-sections");
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page", "notes-export-markdown"];
const NOW = Date.now();
const FOLDER = "kanji___________";
const EAT = "eat_____________";
const OLD_WORD = "oldword_________";
const OTHER = "other___________";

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
    editor() { return document.querySelector("#notesView .notes-editor-text"); },
    // What Notes shows: the page's title, icon, Lesson chip, the selected
    // row in the page list, and whether the caret is in the page's text.
    shown() {
      const notes = document.querySelector("#notesView");
      const row = notes.querySelector('.notes-page-row[aria-selected="true"][data-from="pages"]');
      return {
        visible: !notes.hidden,
        title: this.q(".notes-title-text")?.textContent ?? null,
        icon: this.q(".notes-icon-button")?.textContent.trim() ?? null,
        lesson: this.q(".notes-props .notes-link-chip")?.textContent ?? null,
        row: row?.dataset.id ?? null,
        writing: Boolean(this.editor()?.contains(document.activeElement)),
        text: this.editor()?.textContent ?? null
      };
    },
    // A button once it has stopped moving (a card turning over moves it).
    async steady(selector) {
      let last = "";
      let same = 0;
      await this.until(() => {
        const box = document.querySelector(selector)?.getBoundingClientRect();
        const now = box ? [box.left, box.top, box.width, box.height].map(Math.round).join(",") : "";
        same = now && now === last ? same + 1 : 0;
        last = now;
        return same >= 4;
      }, "a still " + selector);
      return this.button(selector);
    },
    // A section's Notes button, as it is drawn.
    button(selector) {
      const node = document.querySelector(selector);
      if (!node) return null;
      const box = node.getBoundingClientRect();
      const icon = node.querySelector("img");
      return {
        x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2),
        height: Math.round(box.height), left: Math.round(box.left), right: Math.round(box.right),
        shown: box.width > 0 && getComputedStyle(node).display !== "none",
        classes: node.className, text: node.textContent.trim(), label: node.getAttribute("aria-label"), tooltip: node.dataset.tooltip,
        icon: icon?.getAttribute("src")?.split("/").pop() ?? null, iconSize: icon ? Math.round(icon.getBoundingClientRect().width) : 0,
        drag: node.draggable === false && icon?.draggable === false
      };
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
  ipcMain.handle("notes-export-markdown", () => ({ ok: true }));
  return store;
}

const P = (text) => ({ type: "paragraph", content: text ? [{ type: "text", text }] : [] });

// A folded "Kanji" page with the learner's page about 食 under it; a page
// about the word 食べる in the Trash; and one more page, open last.
async function seed(folder) {
  let nb = model.createNotebook();
  const at = { now: NOW - 3600 * 1000 };
  nb = model.addPage(nb, { id: OTHER, title: "Study log", ...at }).notebook;
  nb = model.addPage(nb, { id: FOLDER, title: "Kanji", ...at }).notebook;
  nb = model.addPage(nb, { id: EAT, parentId: FOLDER, title: "My 食 notes", glyph: "食", lesson: { type: "kanji", id: "食", label: "食" }, ...at }).notebook;
  nb = model.addPage(nb, { id: OLD_WORD, title: "Old word page", lesson: { type: "word", id: "taberu", label: "食べる" }, ...at }).notebook;
  nb = model.trash(nb, OLD_WORD, at);
  nb = model.setLast(nb, { id: OTHER, anchor: 1, head: 1, top: 0 });
  const store = createNotesStore({ directory: folder });
  for (const [id, text] of [[OTHER, "Today I studied."], [FOLDER, ""], [EAT, "食 is in 食べる."], [OLD_WORD, "Gone."]]) {
    await store.savePage({ ...model.pageDetails(nb.pages[id]), doc: { type: "doc", content: [P(text)] } });
  }
  await store.saveNotebook(nb);
  await store.flush();
}

async function openSkoura(root, problems) {
  const win = new BrowserWindow({
    show: true, x: -6000, y: 0, width: 1366, height: 900, skipTaskbar: true, focusable: false,
    webPreferences: { contextIsolation: true, preload: path.join(__dirname, "support", "notes-tree-preload.js"), backgroundThrottling: false }
  });
  win.webContents.session.webRequest.onBeforeRequest({ urls: ["http://*/*", "https://*/*", "ftp://*/*"] }, (_details, answer) => answer({ cancel: true }));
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
    const picture = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
    window.desktop = {
      ...(window.desktop || {}), notes: window.notesTestStore,
      listReadingBooks: async () => [{ id: 300001, title: "ねこの いちにち", titleRuby: [["ねこの いちにち"]], level: "S", pages: 2, cover: picture }],
      loadReadingPage: async () => picture
    };
    await ensureNotesFeature();
    return true;`);
  const frame = () => js(`await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 200); }); return true;`);
  async function click({ x, y }) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
    await frame();
  }
  async function type(text) {
    for (const char of text) {
      await send("Input.insertText", { text: char });
      await frame();
    }
  }
  return { win, js, click, type, frame };
}

async function run() {
  const root = path.resolve(__dirname, "..");
  const folder = path.join(app.getPath("userData"), "notes");
  await seed(folder);
  const store = serve(folder);
  const problems = [];
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const skoura = await openSkoura(root, problems);
  const { js, click, type } = skoura;
  const onDisk = async () => {
    await js(`await new Promise((r) => setTimeout(r, 900)); return true;`);
    await store.flush();
    const nb = JSON.parse(fs.readFileSync(path.join(folder, "notebook.json"), "utf8"));
    return nb;
  };
  const livePages = (nb) => Object.values(nb.pages).filter((page) => page.kind === "page" && !nb.trash.some((entry) => entry.id === page.id));
  const notesOpen = (what) => js(`await t.until(() => { const s = t.shown(); return s.visible && s.title !== null && t.editor(); }, ${JSON.stringify(what)}); await new Promise((r) => setTimeout(r, 150)); return t.shown();`);
  let now;
  let button;

  // ---- A Grammar lesson ------------------------------------------------------------------------
  const lesson = await js(`const entries = await skouraLinkCatalogue(); const entry = entries.find((each) => each.type === "grammar-lesson");
    return { id: entry.id, label: entry.label, start: SkouraLinks.pageStart(entry) };`);
  await js(`await openSkouraRef({ type: "grammar-lesson", id: ${JSON.stringify(lesson.id)} }); await t.until(() => document.querySelector("#grammarLessonNotes"), "the lesson"); return true;`);
  button = await js(`return t.button("#grammarLessonNotes");`);
  const end = await js(`return t.button("#grammarLessonEnd");`);
  check(button.shown && button.text === "Notes" && /\bsettings-button\b/.test(button.classes) && !/pill/.test(button.classes), `the lesson has a quiet Settings button called Notes (${button.classes})`);
  check(button.icon === "notes.png" && button.iconSize === 18 && button.drag, `with the Notes icon, which can't be dragged (${button.icon}, ${button.iconSize} px)`);
  check(button.right < end.left && end.left - button.right <= 12 && button.height === end.height, `it sits just left of End lesson, as tall (${button.height} and ${end.height} px)`);
  check(button.tooltip === "Open this lesson's page in Notes" && button.label === button.tooltip, "its tooltip says what it opens");
  await click(button);
  now = await notesOpen("the lesson's page");
  check(now.title === lesson.start.title && now.icon === lesson.start.glyph, `it makes the lesson's page: its title and glyph (${now.title}, ${now.icon})`);
  check(now.lesson === lesson.label, `with the Lesson property set (${now.lesson})`);
  check(now.writing, "and the caret waits on its first line");
  const lessonPage = now.row;
  check(Boolean(lessonPage), "the new page is chosen in the page list");
  await type("Remember the order.");
  let nb = await onDisk();
  check(nb.pages[lessonPage]?.links.lesson?.id === lesson.id && nb.pages[lessonPage].icon?.glyph === lesson.start.glyph, "it is saved with its link and its icon");
  check(nb.order.root?.at(-1) === lessonPage, "at the end of the page list");
  const before = livePages(nb).length;
  await js(`await openSkouraRef({ type: "grammar-lesson", id: ${JSON.stringify(lesson.id)} }); await t.until(() => document.querySelector("#grammarLessonNotes"), "the lesson again"); return true;`);
  await click(await js(`return t.button("#grammarLessonNotes");`));
  now = await notesOpen("the lesson's page again");
  check(now.row === lessonPage && now.text.includes("Remember the order."), "the second time it opens the same page, with what was written");
  check(now.writing, "ready to write again");
  nb = await onDisk();
  check(livePages(nb).length === before, "and makes no new page");

  // ---- A kanji's entry ------------------------------------------------------------------------
  await js(`await openSkouraRef({ type: "kanji", id: "食" }); await t.until(() => document.querySelector("#kanjiItemDialog[open] #kanjiItemDialogNotes"), "the kanji's entry"); return true;`);
  button = await js(`return t.button("#kanjiItemDialogNotes");`);
  check(button.shown && /\bsettings-button\b/.test(button.classes) && button.tooltip === "Open this kanji's page in Notes", "a kanji's entry has the Notes button");
  await click(button);
  now = await notesOpen("the kanji's page");
  check(await js(`return !document.querySelector("#kanjiItemDialog")?.open;`), "the entry closes as Notes opens");
  check(now.row === EAT && now.title === "My 食 notes" && now.text === "食 is in 食べる.", `it opens the learner's own page about 食, kept as they named it (${now.title})`);
  check(await js(`return document.querySelector('#notesView .notes-page-row[data-id="${FOLDER}"][data-from="pages"]').getAttribute("aria-expanded") === "true";`), "the page it is under opens in the page list");
  check(now.writing, "the caret is in the page");
  nb = await onDisk();
  check(nb.open.includes(FOLDER), "and the page list remembers it open");

  // ---- A Vocab card's answer side ---------------------------------------------------------------------
  await js(`await showView("vocab"); await t.until(() => document.querySelector("#vocabDeckStudy"), "the deck"); document.querySelector("#vocabDeckStudy").click();
    await t.until(() => document.querySelector("#vocabStudyCard"), "a card"); return true;`);
  check(await js(`return !document.querySelector("#vocabStudyNotes");`), "a card's question side has no Notes button");
  await js(`document.dispatchEvent(new KeyboardEvent("keydown", { key: " ", code: "Space", bubbles: true })); await t.until(() => document.querySelector("#vocabStudyNotes"), "the answer side"); return true;`);
  const word = await js(`const entries = await skouraLinkCatalogue(); const card = VocabDeckCards.CARDS.find((each) => document.querySelector("#vocabStudyCard .vh-card-word")?.textContent.includes(VocabCourse.wordById(each.wordId).expression));
    const entry = entries.find((each) => each.type === "word" && each.id === card.wordId); return { id: card.wordId, label: entry?.label, start: SkouraLinks.pageStart(entry) };`);
  button = await js(`return t.steady("#vocabStudyNotes");`);
  check(button.shown && button.tooltip === "Open this word's page in Notes" && button.icon === "notes.png", "a card's answer side has the Notes button");
  await click(button);
  now = await notesOpen("the word's page");
  check(now.title === word.start.title && now.icon === word.start.glyph && now.lesson === word.label, `it makes the word's page (${now.title}, ${now.icon}, ${now.lesson})`);
  check(now.writing, "ready to write in");

  // A page in the Trash isn't the word's page: 食べる gets a new one.
  await js(`await showView("vocab"); return true;`);
  const madeForTaberu = await js(`return rendererControllers.get("notes").openFor({ type: "word", id: "taberu", label: "食べる" });`);
  await js(`await showView("notes"); return true;`);
  now = await notesOpen("食べる's page");
  check(madeForTaberu && madeForTaberu !== OLD_WORD && now.title === "食べる" && now.icon === "食", `a page in the Trash doesn't count: a new page is made (${now.title})`);
  nb = await onDisk();
  check(nb.trash.some((entry) => entry.id === OLD_WORD), "the old page stays in the Trash");

  // ---- A book --------------------------------------------------------------------------------------
  await js(`await openSkouraRef({ type: "book", id: "300001" }); await t.until(() => !document.querySelector("#readingView").hidden && document.querySelector("#readingBookTitle").textContent, "the book"); return true;`);
  button = await js(`return t.button("#readingNotes");`);
  const back = await js(`return t.button("#readingBack");`);
  check(button.shown && button.right < back.left && button.height === back.height, `a book's header has the Notes button, left of Back to bookshelf and as tall (${button.height} and ${back.height} px)`);
  check(button.tooltip === "Open this book's page in Notes" && button.drag, "with its tooltip, and nothing in it can be dragged");
  await click(button);
  now = await notesOpen("the book's page");
  check(now.title === "ねこの いちにち" && now.icon === "ね" && now.lesson === "ねこの いちにち", `it makes the book's page (${now.title}, ${now.icon})`);
  nb = await onDisk();
  const bookPage = livePages(nb).find((page) => page.links.lesson?.type === "book");
  check(bookPage?.links.lesson.id === "300001", "its link keeps the book's number");

  // ---- During a test ------------------------------------------------------------------------------
  await js(`await openSkouraRef({ type: "book", id: "300001" }); await t.until(() => !document.querySelector("#readingView").hidden, "the book again"); ScreenGuard.set("exam", true); return true;`);
  button = await js(`return t.button("#readingNotes");`);
  check(!button.shown, "while a test runs the buttons are hidden");
  now = await js(`const result = await openNotesFor({ type: "book", id: "300001" }); return { result, notes: !document.querySelector("#notesView").hidden };`);
  check(now.result === null && !now.notes, "and Notes doesn't open from them");
  await js(`ScreenGuard.set("exam", false); return true;`);
  button = await js(`return t.button("#readingNotes");`);
  check(button.shown, "after the test they are back");

  // ---- Everything is on disk -----------------------------------------------------------------------
  nb = await onDisk();
  const about = livePages(nb).map((page) => `${page.links.lesson?.type || "-"}:${page.links.lesson?.id || "-"}`).sort();
  check(JSON.stringify(about) === JSON.stringify(["-:-", "-:-", "book:300001", `grammar-lesson:${lesson.id}`, "kanji:食", `word:${word.id}`, "word:taberu"].sort()), `one page for each thing (${about})`);
  for (const page of livePages(nb)) {
    const file = JSON.parse(fs.readFileSync(path.join(folder, "pages", `${page.id}.json`), "utf8"));
    check(JSON.stringify(file.links) === JSON.stringify(page.links), `${page.title}'s file has its link too`);
  }

  check(problems.length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  skoura.win.destroy();
  await store.flush();
  process.stdout.write(`Notes in the sections e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
