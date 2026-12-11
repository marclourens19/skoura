"use strict";

// Grammar's old log (My log) moving into Notes, in Skoura's real page with a
// real notes store in a throwaway profile. Each "start" reloads the page, as
// starting Skoura does.
//
// Checked: an empty or missing log makes nothing; each entry becomes a page
// in a "Grammar log" page, once, and a second start copies nothing; the old
// log is never changed; a big log; odd and damaged entries; a move cut short
// (a page that won't save, a notebook save that breaks) changes nothing and
// finishes next start without doubles; restoring a 0.2.2 and a 0.2.4 backup
// moves its log the same way; the My log tab is gone; the Dictionary adds a
// pattern to the Grammar log page and finds it again; Resources opens it.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-grammar-log");
app.on("window-all-closed", () => {});

const LOG_KEY = "japanese-grammar-log-v1";
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page"];
const DAY = 86400000;
const BASE = Date.UTC(2026, 10, 2, 9);
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "backup-0.2.2.json"), "utf8"));

const entry = (id, pattern, extra = {}) => ({
  id, pattern, example: "", note: "", source: "other", confidence: "fuzzy", createdAt: BASE, updatedAt: BASE, ...extra
});
const LOG = { entries: [
  entry("g-1", "〜ながら", { example: "音楽を聞きながら、勉強します。", note: "Two things at once. The main action goes last.", source: "tae-kim", createdAt: BASE, updatedAt: BASE + DAY }),
  entry("g-2", "〜てから", { example: "ごはんを食べてから、出かけます。", source: "genki", confidence: "solid", createdAt: BASE + DAY }),
  entry("g-3", "〜でしょう", { example: "あしたは雨でしょう。", source: "skoura-lesson", createdAt: BASE + 2 * DAY }),
  entry("g-4", "〜たい", { example: "日本に行きたいです。", source: "other", confidence: "solid", createdAt: BASE + 3 * DAY })
] };

// ---- The notes store, with faults to order --------------------------------------------------------

let store = null;
let folder = null;
let fault = {};
let folderCount = 0;

function serve() {
  folderCount += 1;
  folder = path.join(app.getPath("userData"), `notes-${folderCount}`);
  store = createNotesStore({ directory: folder });
  fault = {};
  for (const channel of CHANNELS) ipcMain.removeHandler(channel);
  ipcMain.handle("notes-load-notebook", () => store.loadNotebook());
  ipcMain.handle("notes-save-notebook", (_event, notebook) => {
    if (fault.notebook === "throw") throw new Error("The disk went away.");
    if (fault.notebook === "refuse") return { ok: false, error: "Disk full." };
    return store.saveNotebook(notebook);
  });
  ipcMain.handle("notes-load-page", (_event, id) => store.loadPage(id));
  ipcMain.handle("notes-save-page", (_event, page) => {
    if (Number.isInteger(fault.pagesLeft)) {
      if (fault.pagesLeft === 0) return { ok: false, error: "Disk full." };
      fault.pagesLeft -= 1;
    }
    return store.savePage(page);
  });
  ipcMain.handle("notes-delete-page", (_event, id) => store.deletePage(id));
}

async function disk() {
  await store.flush();
  const file = path.join(folder, "notebook.json");
  const notebook = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
  const pagesDir = path.join(folder, "pages");
  const files = fs.existsSync(pagesDir) ? fs.readdirSync(pagesDir).filter((name) => name.endsWith(".json")) : [];
  const page = (id) => JSON.parse(fs.readFileSync(path.join(pagesDir, `${id}.json`), "utf8"));
  const lines = (id) => page(id).doc.content.map((block) => (block.content || []).map((node) => node.text).join(""));
  return { notebook, files, page, lines };
}

// The Grammar log page and its pages, as saved.
function grammarLog(nb) {
  const folderId = nb.grammarLog?.pageId;
  const kids = (nb.order[folderId] || []).map((id) => nb.pages[id]);
  return { folderId, folder: nb.pages[folderId], kids };
}

// ---- Skoura's page --------------------------------------------------------------------------------

const PAGE_HELPERS = `
  window.t = {
    async until(test, what, ms = 15000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (await test()) return true;
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      throw new Error("Timed out: " + what);
    },
    q(selector) { return document.querySelector("#notesView " + selector); }
  };
  true;
`;

async function openSkoura(problems) {
  const win = new BrowserWindow({
    show: true, x: -6000, y: 0, width: 1366, height: 900, skipTaskbar: true, focusable: false,
    webPreferences: { contextIsolation: true, preload: path.join(__dirname, "support", "notes-desktop-preload.js"), backgroundThrottling: false }
  });
  win.webContents.session.webRequest.onBeforeRequest({ urls: ["http://*/*", "https://*/*", "ftp://*/*"] }, (_details, answer) => answer({ cancel: true }));
  win.webContents.on("console-message", (event) => {
    if (event.level === "error") problems.push(`${event.level}: ${event.message}`);
  });
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  const page = path.join(__dirname, "..", "src", "index.html");
  // A start: Skoura's page loads, and its start-up runs the move.
  const start = async () => {
    await win.loadFile(page, { query: { view: "dashboard" } });
    await win.webContents.executeJavaScript(PAGE_HELPERS);
    return js(`
      accountability.onboarded = true;
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      await t.until(() => grammarLogMove !== null, "the move starts at start-up");
      return grammarLogMove;`);
  };
  await win.loadFile(page, { query: { view: "dashboard" } });
  await js(`localStorage.setItem("skoura-terms-v1", JSON.stringify({ version: "alpha-0.4" })); return true;`);
  // Leaving the page before the test changes stores: a page saves its open
  // notes as it goes, and they must land in the store they came from. The
  // blank page shares Skoura's local storage, so the log can still be set.
  const leave = async () => {
    await win.loadFile(path.join(__dirname, "support", "blank.html"));
    await store.flush();
  };
  return { win, js, start, leave };
}

async function run() {
  const problems = [];
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  serve();
  const { js, start, leave } = await openSkoura(problems);
  const fresh = async () => {
    await leave();
    serve();
  };
  const setLog = (value) => js(`
    ${value === undefined ? `localStorage.removeItem(${JSON.stringify(LOG_KEY)});` : `localStorage.setItem(${JSON.stringify(LOG_KEY)}, ${JSON.stringify(typeof value === "string" ? value : JSON.stringify(value))});`}
    return true;`);
  const storedLog = () => js(`return localStorage.getItem(${JSON.stringify(LOG_KEY)});`);

  // ---- No log, an empty log, a damaged log: nothing is made ----------------------------------------
  for (const [value, what] of [[undefined, "no log"], [{ entries: [] }, "an empty log"], ["not json {", "a damaged log"], [{ entries: "x" }, "a log of the wrong shape"], [{ entries: [null, 5, { note: "no pattern" }] }, "a log with no usable entry"]]) {
    await setLog(value);
    check(await start() === true, `${what}: start-up goes on`);
    const now = await disk();
    check(!now.notebook && now.files.length === 0, `${what}: nothing is written to the notes`);
  }

  // ---- The move ------------------------------------------------------------------------------------
  const lesson = await js(`
    await loadFeatureScript("renderer/skoura-refs.js");
    const entries = await skouraLinkCatalogue();
    const engine = window.GrammarLessonsEngine;
    const data = window.GrammarLessonsData;
    const units = new Set(data.UNITS.map((unit) => unit.id));
    const lessons = engine.loadLessons(data.LESSONS, { warn: () => {}, knownUnit: (id) => units.has(id) });
    const taught = engine.lessonsForPoint(lessons, grammarPointForPattern("〜でしょう").id)[0];
    const found = entries.find((each) => each.type === "grammar-lesson" && each.id === taught.id);
    return { id: taught.id, label: found.label };`);
  const unnamed = { pattern: "〜まで", example: "五時まで働きます。", source: "immersion", confidence: "fuzzy", createdAt: BASE + 4 * DAY, updatedAt: BASE + 4 * DAY };
  const withUnnamed = { entries: [...LOG.entries, unnamed] };
  await setLog(withUnnamed);
  const before = await storedLog();
  check(await start() === true, "the move works");
  let now = await disk();
  let log = grammarLog(now.notebook);
  check(log.folder?.title === "Grammar log" && log.folder.icon?.glyph === "録" && now.notebook.order.root.includes(log.folderId), "a Grammar log page in the page list");
  assert.deepEqual(log.kids.map((page) => page.title), ["〜ながら", "〜てから", "〜でしょう", "〜たい", "〜まで"]);
  checks += 1;
  assert.deepEqual(log.kids.map((page) => page.icon?.glyph), ["な", "て", "で", "た", "ま"]);
  checks += 1;
  assert.deepEqual(log.kids.map((page) => page.tags), [["fuzzy"], ["solid"], ["fuzzy"], ["solid"], ["fuzzy"]]);
  checks += 1;
  check(log.kids[0].createdAt === BASE && log.kids[0].editedAt === BASE + DAY, "each page keeps its entry's times");
  assert.deepEqual(log.kids[2].links.lesson, { type: "grammar-lesson", id: lesson.id, label: lesson.label });
  checks += 1;
  assert.deepEqual(now.lines(log.kids[0].id), ["Learned from: Tae Kim's Guide", "音楽を聞きながら、勉強します。", "Two things at once. The main action goes last."]);
  checks += 1;
  assert.deepEqual(now.lines(log.kids[2].id), ["あしたは雨でしょう。"]);
  checks += 1;
  assert.deepEqual(now.lines(log.kids[3].id), ["日本に行きたいです。"]);
  checks += 1;
  assert.deepEqual(now.lines(log.kids[4].id), ["Learned from: Immersion", "五時まで働きます。"]);
  checks += 1;
  check(now.notebook.grammarLog.entries.length === 5 && now.files.length === 6, "the record lists every entry; six page files");
  check(await storedLog() === before, "the old log is left exactly as it was");

  // A second start copies nothing (the entry stored without an id too).
  const saved = JSON.stringify(now.notebook);
  check(await start() === true, "a second start");
  now = await disk();
  check(JSON.stringify(now.notebook) === saved && now.files.length === 6, "copies nothing");

  // ---- Grammar: the tab is gone; Grammar says where notes live ---------------------------------------
  const grammar = await js(`
    await showView("grammar");
    return {
      tabs: [...document.querySelectorAll('#grammarView [role="tab"]')].map((tab) => tab.textContent.trim()),
      line: document.querySelector("#grammarView .page-heading p").textContent,
      gone: !document.querySelector("#grammarLogTab, #grammarLogPage, #grammarEntryDialog")
    };`);
  assert.deepEqual(grammar.tabs, ["Lessons", "Dictionary", "Resources"]);
  checks += 1;
  check(grammar.line === "Learn why the grammar works and look up any N5 point. Your own notes live in Notes.", "Grammar's header points to Notes");
  check(grammar.gone, "My log's tab, page and dialog are gone");

  // ---- The Grammar log page in Notes ------------------------------------------------------------------
  const shown = await js(`
    document.querySelector("#grammarResourcesTab").click();
    await t.until(() => [...document.querySelectorAll("#grammarResources .grammar-study-banner button")].find((b) => b.textContent === "Open Grammar log"), "Resources");
    [...document.querySelectorAll("#grammarResources .grammar-study-banner button")].find((b) => b.textContent === "Open Grammar log").click();
    await t.until(() => t.q(".notes-title-text")?.textContent === "Grammar log" && t.q(".notes-glog-list"), "the Grammar log page");
    await t.until(() => [...document.querySelectorAll("#notesView .notes-glog-row small")].every((small) => small.textContent), "the examples");
    return {
      rows: [...document.querySelectorAll("#notesView .notes-glog-row")].map((row) => [row.querySelector("strong").textContent, row.querySelector("small").textContent, row.querySelector(".grammar-pill")?.textContent]),
      moved: [...document.querySelectorAll("#notesView .notes-prop")].find((row) => row.querySelector("dt").textContent === "Moved")?.querySelector("dd").textContent,
      open: [...document.querySelectorAll('#notesView .notes-page-row[aria-selected="true"]')].map((row) => row.dataset.id)
    };`);
  assert.deepEqual(shown.rows[0], ["〜ながら", "音楽を聞きながら、勉強します。", "fuzzy"]);
  checks += 1;
  check(shown.rows.length === 5 && shown.rows[1][2] === "solid", "Resources opens the Grammar log page, listing every pattern with its example and its tag");
  check(shown.moved === "From Grammar's My log: 5 patterns, nothing lost", `it says where they came from (${shown.moved})`);
  const opened = await js(`
    document.querySelectorAll("#notesView .notes-glog-row")[2].click();
    await t.until(() => t.q(".notes-title-text")?.textContent === "〜でしょう" && t.q(".notes-editor-text"), "a pattern's page");
    return { lesson: t.q(".notes-props .notes-link-chip")?.textContent, text: t.q(".notes-editor-text").textContent, tag: t.q(".notes-tag")?.textContent };`);
  check(opened.lesson === lesson.label && opened.text === "あしたは雨でしょう。" && opened.tag === "fuzzy", "a row opens its page: the lesson link, the example and the tag");

  // ---- The Dictionary adds a pattern ------------------------------------------------------------------
  const added = await js(`
    await showView("grammar");
    const api = await ensureGrammarLessonsFeature();
    window.GrammarLessonsController = { ...api, learnedPointIds: () => N5GrammarData.POINTS.map((point) => point.id) };
    setGrammarMode("library");
    await refreshGrammarNotesPatterns();
    const point = N5GrammarData.POINTS.find((each) => each.id === "kedo");
    openGrammarDetail(point.id);
    const label = document.querySelector("#grammarDetailSave").textContent;
    document.querySelector("#grammarDetailSave").click();
    await t.until(() => t.q(".notes-title-text")?.textContent === point.pattern && t.q(".notes-editor-text"), "the new page");
    await new Promise((resolve) => setTimeout(resolve, 600));
    return { label, pattern: point.pattern, example: point.example.japanese, text: t.q(".notes-editor-text").innerText, tag: t.q(".notes-tag")?.textContent,
      crumbs: [...document.querySelectorAll("#notesView .notes-crumb")].map((part) => part.lastElementChild.textContent) };`);
  check(added.label === "Add to Grammar log", "the Dictionary's button says Add to Grammar log");
  check(added.text.startsWith(added.example) && added.tag === "fuzzy", "it makes the pattern's page with the Dictionary's example, tagged fuzzy");
  assert.deepEqual(added.crumbs, ["Grammar log", added.pattern]);
  checks += 1;
  now = await disk();
  log = grammarLog(now.notebook);
  check(log.kids.length === 6 && log.kids.at(-1).title === added.pattern, "in the Grammar log page, saved");
  const again = await js(`
    await showView("grammar");
    await refreshGrammarNotesPatterns();
    openGrammarDetail("kedo");
    const label = document.querySelector("#grammarDetailSave").textContent;
    const state = document.querySelector("#grammarDetailLogState").hidden ? "" : document.querySelector("#grammarDetailLogState").textContent;
    document.querySelector("#grammarDetailSave").click();
    await t.until(() => t.q(".notes-title-text")?.textContent === ${JSON.stringify(added.pattern)} && t.q(".notes-editor-text"), "the same page");
    return { label, state };`);
  check(again.label === "Open in Grammar log" && again.state === "In your Grammar log", "the next time it says it is there");
  now = await disk();
  check(grammarLog(now.notebook).kids.length === 6, "and opens the same page, making no other");
  const filter = await js(`
    await showView("grammar");
    setGrammarMode("library");
    await refreshGrammarNotesPatterns();
    [...document.querySelectorAll("#grammarLibraryFilters button")].find((b) => b.textContent.startsWith("In Grammar log")).click();
    return [...document.querySelectorAll(".grammar-library-point")].map((point) => point.dataset.point || point.querySelector(".grammar-library-point-pattern")?.textContent);`);
  check(filter.length >= 2, `"In Grammar log" lists the patterns with a page (${filter.length})`);
  await js(`window.GrammarLessonsController = await ensureGrammarLessonsFeature(); return true;`);

  // ---- A move cut short ------------------------------------------------------------------------------
  // A page won't save: the pages written are taken away; nothing changes.
  await fresh();
  await setLog(LOG);
  fault.pagesLeft = 2;
  check(await start() === false, "a page that won't save stops the move");
  now = await disk();
  check(!now.notebook && now.files.length === 0, "the pages already written are taken away");
  check(await storedLog() === JSON.stringify(LOG), "the old log is untouched");
  fault = {};
  check(await start() === true, "the next start tries again");
  now = await disk();
  check(grammarLog(now.notebook).kids.length === 4 && now.files.length === 5, "and moves everything once");

  // The notebook refuses to save: the same.
  await fresh();
  fault.notebook = "refuse";
  check(await start() === false, "a notebook that won't save stops the move");
  now = await disk();
  check(now.files.length === 0, "its pages are taken away");
  fault = {};
  await start();
  now = await disk();
  check(grammarLog(now.notebook).kids.length === 4, "next start it moves");

  // The notebook save breaks on the way (a crash): the pages stay, and the
  // next start puts them back and copies nothing twice.
  await fresh();
  fault.notebook = "throw";
  check(await start() === false, "a notebook save that breaks stops the move");
  now = await disk();
  check(!now.notebook && now.files.length === 5, "the pages written stay");
  fault = {};
  check(await start() === true, "the next start finishes");
  now = await disk();
  const origins = Object.values(now.notebook.pages).map((page) => page.origin).filter(Boolean).sort();
  assert.deepEqual(origins, ["grammar-log", "grammar-log:g-1", "grammar-log:g-2", "grammar-log:g-3", "grammar-log:g-4"]);
  checks += 1;
  check(grammarLog(now.notebook).kids.length === 4, "every entry once, in the Grammar log page");
  check(now.notebook.grammarLog.entries.length === 4, "and the record is written again from the pages");

  // ---- A big log -------------------------------------------------------------------------------------
  await fresh();
  const big = { entries: Array.from({ length: 1500 }, (_, index) => entry(`big-${index}`, `〜パターン${index}`, {
    example: `例文${index}です。`, note: "x".repeat(index % 7 ? 40 : 1000), confidence: index % 3 ? "fuzzy" : "solid", createdAt: BASE + index * 1000, updatedAt: BASE + index * 1000
  })) };
  await setLog(big);
  const took = Date.now();
  check(await start() === true, "a log of 1,500 patterns moves");
  const seconds = (Date.now() - took) / 1000;
  now = await disk();
  log = grammarLog(now.notebook);
  check(log.kids.length === 1500 && now.files.length === 1501, `every one is a page (${seconds.toFixed(1)} s)`);
  check(log.kids[0].title === "〜パターン0" && log.kids.at(-1).title === "〜パターン1499", "in the order they were kept");
  check(seconds < 120, "in good time");
  const bigList = await js(`
    await showView("notes");
    await rendererControllers.get("notes").openGrammarLog();
    await t.until(() => document.querySelectorAll("#notesView .notes-glog-row").length === 1500, "the long list");
    await t.until(() => document.querySelector("#notesView .notes-glog-row small").textContent, "the first example");
    return document.querySelector("#notesView .notes-glog-row small").textContent;`);
  check(bigList === "例文0です。", "the Grammar log page lists all 1,500");

  // ---- Odd entries -----------------------------------------------------------------------------------
  await fresh();
  await setLog({ entries: [
    entry("same", "は"), entry("same", "が"), entry("", ""), entry("cut", "〜"),
    entry("odd", "〜ている", { confidence: "expert", source: "wikipedia", createdAt: "soon" }),
    entry("html", "<b>も</b>", { example: "<img src=x onerror=alert(1)>" }),
    { id: "lines", pattern: "〜の", example: "line one\nline two", note: "a\n\n\nb" }
  ] });
  check(await start() === true, "odd entries move");
  now = await disk();
  log = grammarLog(now.notebook);
  assert.deepEqual(log.kids.map((page) => page.title).sort(), ["<b>も</b>", "〜", "〜の", "〜ている", "は"].sort());
  checks += 1;
  const html = log.kids.find((page) => page.title === "<b>も</b>");
  assert.deepEqual(now.lines(html.id), ["<img src=x onerror=alert(1)>"]);
  checks += 1;
  const lines = log.kids.find((page) => page.title === "〜の");
  assert.deepEqual(now.lines(lines.id), ["line one", "line two", "a", "b"]);
  checks += 1;
  const shownHtml = await js(`
    await showView("notes");
    await rendererControllers.get("notes").openGrammarLog();
    await t.until(() => t.q(".notes-glog-row"), "the list");
    return !document.querySelector("#notesView .notes-glog-list b, #notesView .notes-glog-list img");`);
  check(shownHtml, "text that looks like code is shown as text");

  // ---- Restoring a 0.2.2 backup and a 0.2.4 backup ------------------------------------------------------
  // Notes that already hold g-1 to g-4; the 0.2.2 backup's log holds g-1 and
  // one more. The restore leaves the notes alone and the next start moves
  // the new one only.
  await fresh();
  await setLog(LOG);
  await start();
  const backup022 = { ...fixture.backup, data: { ...fixture.backup.data, [LOG_KEY]: { entries: [LOG.entries[0], entry("g-9", "〜ましょう", { example: "いっしょに行きましょう。", source: "cure-dolly" })] } } };
  const restored = await js(`
    const { restore, error } = readBackup(${JSON.stringify(JSON.stringify(backup022))});
    if (error) throw new Error(error);
    const result = await applyBackupRestore(restore, {});
    return result.ok;`);
  check(restored, "a 0.2.2 backup with a log restores");
  check(await start() === true, "Skoura starts again after it");
  now = await disk();
  log = grammarLog(now.notebook);
  assert.deepEqual(log.kids.map((page) => page.title), ["〜ながら", "〜てから", "〜でしょう", "〜たい", "〜ましょう"]);
  checks += 1;
  check(now.lines(log.kids[4].id)[0] === "Learned from: Cure Dolly", "its new entry moves the same way; the one already moved isn't copied");

  // A 0.2.4 backup into notes that have none: everything moves.
  await fresh();
  await setLog(undefined);
  await start();
  const backup024 = { ...fixture.backup, exportedAt: "2026-12-05T10:00:00.000Z", data: { ...fixture.backup.data, [LOG_KEY]: LOG, "japanese-grammar-lessons-v1": { version: 1, lessons: {}, units: {} } } };
  const restored024 = await js(`
    const { restore, error } = readBackup(${JSON.stringify(JSON.stringify(backup024))});
    if (error) throw new Error(error);
    return (await applyBackupRestore(restore, {})).ok;`);
  check(restored024, "a 0.2.4 backup restores");
  await start();
  now = await disk();
  check(grammarLog(now.notebook).kids.length === 4 && now.notebook.grammarLog.entries.length === 4, "and its log moves into the notes");
  check(JSON.parse(await storedLog()).entries.length === 4, "the restored log itself stays, for an older Skoura");

  const unexpected = problems.filter((line) => !/Failed to load resource|net::ERR_/.test(line));
  check(unexpected.length === 0, `no errors on the page (${unexpected.join(" | ")})`);
  process.stdout.write(`Notes grammar log e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  console.error(error);
  app.exit(1);
});
