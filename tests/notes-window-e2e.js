"use strict";

// Notes beside Skoura: Notes' own window, in the real app (src/main/main.js)
// on a throwaway profile. Run with: node tests/run-electron-test.js tests/notes-window-e2e.js
//
// It checks that the window is only the notes (its own page, preload and
// in-memory session), that the main process answers it on the notes
// channels only, even when its page is compromised, where it opens, that
// one opens at a time, that Skoura's Notes view shows its card, that its X
// saves and puts the page back in Skoura, that it remembers its place, that
// the theme, links and a section's Notes button reach it, and that quitting
// Skoura saves it.

const fs = require("fs");
const path = require("path");
const { app, BrowserWindow, screen, session } = require("electron");
const {
  check, delay, until, js, press, type, notesWindows, start, skouraWindow, firstPage, report
} = require("./support/notes-app");

const profile = start();
const { NOTES_PARTITION, NOTES_TITLE, firstPlace, halves, withBorders } = require("../src/main/notes-window");
const near = (a, b, by = 2) => Math.abs(a - b) <= by;

// ---- First place, without a window ------------------------------------------------------------
{
  const area = { x: 0, y: 0, width: 2560, height: 1400 };
  const roomy = firstPlace({ x: 100, y: 80, width: 1180, height: 760 }, area);
  check(roomy.x === 1280 && roomy.y === 80 && roomy.height === 760, "first place: to the right of Skoura, at its height, when the screen has room");
  const full = firstPlace({ x: 0, y: 0, width: 1920, height: 1040 }, { x: 0, y: 0, width: 1920, height: 1040 });
  check(full.x === 1920 - full.width && full.y === 0, "first place: against the screen's right edge, over Skoura, when it fills the screen");
  const second = firstPlace({ x: 1920, y: 0, width: 1000, height: 700 }, { x: 1920, y: 0, width: 1920, height: 1040 });
  check(second.x === 2920 && second.x + second.width <= 3840, "first place: on Skoura's own screen");
  const small = firstPlace({ x: 0, y: 0, width: 1000, height: 640 }, { x: 0, y: 0, width: 1100, height: 700 });
  check(small.width >= 420 && small.height >= 520 && small.x + small.width <= 1100, "first place: never below its smallest size, never off the screen");
  const split = halves({ x: 0, y: 0, width: 1536, height: 912 });
  check(split.skoura.x === 0 && split.skoura.width === 768 && split.notes.x === 768 && split.notes.width === 768 && split.notes.height === 912,
    "beside Skoura: a 1536-wide screen is two halves of 768, Skoura's on the left");
  const odd = halves({ x: 1920, y: 40, width: 1367, height: 728 });
  check(odd.skoura.width + odd.notes.width === 1367 && odd.notes.x === 1920 + odd.skoura.width && odd.notes.y === 40, "two halves fill an odd width exactly, on Skoura's own screen");
  check(halves({ x: 0, y: 0, width: 1280, height: 720 }).skoura.width === 640 && halves({ x: 0, y: 0, width: 1229, height: 824 }) === null && halves({ x: 0, y: 0, width: 1600, height: 600 }) === null,
    "a screen too small for two halves of Skoura keeps the first place");
  const framed = withBorders({ x: 0, y: 0, width: 768, height: 912 }, { left: 7, right: 7, bottom: 7 });
  check(framed.x === -7 && framed.width === 782 && framed.height === 919 && framed.y === 0, "Windows' invisible window border is added on, so the visible edges meet");
}

let finalText = null;
let quitChecked = false;
app.on("will-quit", () => {
  if (quitChecked) return;
  quitChecked = true;
  try {
    const notebook = JSON.parse(fs.readFileSync(path.join(profile, "notes", "notebook.json"), "utf8"));
    const id = Object.values(notebook.pages).find((page) => page.title === "Beside Skoura")?.id;
    const page = id ? JSON.parse(fs.readFileSync(path.join(profile, "notes", "pages", `${id}.json`), "utf8")) : null;
    check(JSON.stringify(page?.doc || {}).includes(finalText), "quitting Skoura saves what was typed in Notes' window first");
  } catch (error) {
    check(false, `quitting Skoura saves Notes' window (${error.message})`);
  }
  process.exitCode = report("Notes window e2e");
});

async function run() {
  const main = await skouraWindow();
  const m = main.webContents;

  // ---- A page in Skoura's own Notes --------------------------------------------------------
  await firstPage(main, "Beside Skoura", "Written in Skoura.");
  const beside = await js(m, `const b = document.querySelector("#notesView .notes-page-beside");
    return { label: b.getAttribute("aria-label"), disabled: b.getAttribute("aria-disabled"), tip: b.dataset.tooltip };`);
  check(beside.label === "Open beside Skoura" && beside.disabled === null && beside.tip === "Open beside Skoura", "Open beside Skoura is a working button in Skoura's Notes");

  // ---- Open beside Skoura -------------------------------------------------------------------
  const skouraBefore = main.getBounds();
  // Skoura's own window record (none yet when it was never moved).
  const skouraRecord = () => {
    try {
      return fs.readFileSync(path.join(profile, "window-state.json"), "utf8");
    } catch {
      return null;
    }
  };
  const recordBefore = skouraRecord();
  await js(m, "document.querySelector('#notesView .notes-page-beside').click(); return true;");
  const win = await until(() => notesWindows()[0], "Notes' window");
  const n = win.webContents;
  await until(() => !n.isLoading() && js(n, "return Boolean(document.querySelector('.notes-crumb[aria-current=\"page\"]'));"), "Notes' window page");
  await until(() => win.isVisible(), "Notes' window shown");
  const prefs = n.getLastWebPreferences();
  check(prefs.sandbox === true && prefs.contextIsolation === true && prefs.nodeIntegration === false, "Notes' window: sandbox, context isolation, no node");
  check(n.session === session.fromPartition(NOTES_PARTITION) && !n.session.isPersistent() && n.session !== m.session, "Notes' window has its own in-memory session");
  check(win.getTitle() === NOTES_TITLE, `its title is "${NOTES_TITLE}"`);
  check(n.getURL().endsWith("/src/notes.html"), "it loads notes.html, never index.html");
  const area = screen.getDisplayMatching(skouraBefore).workArea;
  const split = halves(area);
  if (split) {
    // The two share the screen like Windows' Snap: their content (inside
    // the frame's thin visible edge) meets in the middle and reaches the
    // screen's sides and the taskbar.
    await until(() => near(win.getContentBounds().x, split.notes.x) || null, "Notes on its half").catch(() => {});
    const mc = main.getContentBounds();
    const nc = win.getContentBounds();
    const shared = JSON.stringify({ area, skoura: mc, notes: nc });
    check(near(mc.x, area.x) && near(mc.x + mc.width, split.notes.x) && near(nc.x, split.notes.x) && near(nc.x + nc.width, area.x + area.width),
      `Skoura and Notes share the screen half and half, edge to edge (${shared})`);
    check(near(main.getBounds().y, area.y) && near(win.getBounds().y, area.y) && near(mc.y + mc.height, area.y + area.height) && near(nc.y + nc.height, area.y + area.height),
      `both reach from the top of the screen to the taskbar (${shared})`);
    check(main.getMinimumSize()[0] <= split.skoura.width, "Skoura may be narrower than usual while they share the screen");
    await delay(700);
    const record = skouraRecord();
    check(record === recordBefore, `Skoura doesn't keep its half as its own place (${record})`);
    const rail = await until(() => js(m, "return document.documentElement.dataset.sidebar === 'collapsed' && innerWidth < 900;"), "the rail").catch(() => false);
    check(rail || split.skoura.width >= 900, "on its half Skoura's sidebar folds to the rail");
  } else {
    const expected = firstPlace(skouraBefore, area);
    const wb = win.getBounds();
    check(near(wb.x, expected.x) && near(wb.y, expected.y) && near(wb.width, expected.width), "it opens in its first place");
  }

  const inside = await js(n, `return {
    keys: Object.keys(window.desktop).sort(),
    notes: Object.keys(window.desktop.notes).length,
    node: typeof require + "/" + typeof process,
    storage: localStorage.length,
    page: document.querySelector('.notes-crumb[aria-current="page"]').textContent,
    text: document.querySelector('.notes-editor-text')?.textContent || "",
    folded: document.querySelector('.notes-area').classList.contains('is-pages-hidden'),
    besideHidden: document.querySelector('.notes-page-beside').hidden,
    show: !document.querySelector('.notes-pages-show').hidden,
    title: document.title
  };`);
  check(inside.keys.join() === "notes,notesWindow,platform", "its page sees only the notes calls");
  check(inside.node === "undefined/undefined", "no node in its page");
  const mainStorage = await js(m, "return localStorage.length;");
  check(inside.storage === 0 && mainStorage > 0, "it can't see Skoura's local storage");
  check(inside.page === "Beside Skoura" && inside.text.includes("Written in Skoura."), "it opens on the page Skoura was showing, saved");
  check(inside.folded && inside.show, "its page list starts folded, with » to open it");
  check(inside.besideHidden, "it has no Open beside Skoura button of its own");
  const picture = await js(n, `return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve("loaded");
    img.onerror = () => resolve("refused");
    img.src = "skoura-picture://bundle/any.png";
  });`);
  check(picture === "refused", "Skoura's pictures (skoura-picture:) aren't there");
  check(!session.fromPartition(NOTES_PARTITION).protocol.isProtocolHandled("skoura-picture")
    && session.fromPartition(NOTES_PARTITION).protocol.isProtocolHandled("skoura-note-file"), "only skoura-note-file: is registered on its session");

  // ---- Refused channels, even from a compromised page ---------------------------------------
  // Every channel Skoura's page alone may use, read from main.js, so one
  // added later is tried too.
  const mainSource = fs.readFileSync(path.join(__dirname, "..", "src", "main", "main.js"), "utf8");
  const skouraOnly = [...mainSource.matchAll(/handleTrusted\("([a-z0-9-]+)"/g)].map((found) => found[1]);
  check(skouraOnly.length >= 60 && skouraOnly.includes("clear-local-data") && skouraOnly.includes("store-persist"), `Skoura's own channels were found in main.js (${skouraOnly.length})`);
  const answered = [];
  for (const channel of skouraOnly) {
    const reply = await js(n, `return window.rawInvokeForTestBridge(${JSON.stringify(channel)}).then(() => "answered", () => "refused");`);
    if (reply !== "refused") answered.push(channel);
  }
  check(!answered.length, `Notes' window is refused every one of Skoura's ${skouraOnly.length} own channels${answered.length ? ` (answered: ${answered.join(", ")})` : ""}`);
  check(await js(n, "return window.rawInvokeForTestBridge('notes-load-notebook').then((r) => r.ok === true, () => false);"), "Notes' window is answered on a notes channel");
  // Export looks a page up only by a real page id: one like "__proto__" is
  // refused at once, with no save dialog.
  for (const pageId of ["__proto__", "constructor", "../notebook"]) {
    const reply = await js(m, `return window.rawInvokeForTestBridge("notes-export-markdown", { pageId: ${JSON.stringify(pageId)} });`);
    check(reply?.ok === false && /isn't in your notes/.test(reply.error), `exporting "${pageId}" is refused at once`);
  }
  for (const channel of ["notes-window-theme", "notes-window-catalogue", "notes-window-open-link"]) {
    const reply = await js(m, `return window.rawInvokeForTestBridge(${JSON.stringify(channel)}).then(() => "answered", () => "refused");`);
    check(reply === "refused", `Skoura's window is refused Notes' window's own "${channel}"`);
  }

  // ---- It stays on notes.html ---------------------------------------------------------------
  const opened = await js(n, "return window.open('index.html') === null;");
  await delay(300);
  check(opened && BrowserWindow.getAllWindows().length === 2, "window.open is refused");
  await js(n, "location.href = 'index.html'; return true;");
  await delay(500);
  check(n.getURL().endsWith("/src/notes.html"), "it can't navigate to index.html");

  // ---- Skoura's Notes view while it is open -------------------------------------------------
  const card = await until(() => js(m, `const view = document.getElementById("notesView");
    if (!view.classList.contains("is-away")) return null;
    const card = view.querySelector(".notes-away");
    return {
      shown: getComputedStyle(card).display !== "none",
      areaHidden: getComputedStyle(view.querySelector(".notes-area")).display === "none",
      inert: view.querySelector(".notes-area").inert,
      title: card.querySelector("h2").textContent,
      text: card.querySelector("p").textContent,
      buttons: [...card.querySelectorAll("button")].map((b) => b.textContent + "|" + b.className)
    };`), "the card in Skoura");
  check(card.shown && card.areaHidden && card.inert, "Skoura's Notes view shows the card instead of the page");
  check(card.title === "Notes is open in its own window." && card.text === "Your pages are there, beside Skoura.", "the card says where Notes is");
  check(card.buttons.length === 2 && card.buttons[0].startsWith("Bring it back|") && card.buttons[1].startsWith("Show it|")
    && card.buttons.every((b) => b.includes("kh-button-outline")), "the card has Bring it back and Show it, both outlined");

  // ---- One at a time ------------------------------------------------------------------------
  main.focus();
  await js(m, "document.querySelector('#notesView .notes-away-show').click(); return true;");
  await js(m, "await window.desktop.notesWindow.open(); return true;");
  await delay(400);
  check(notesWindows().length === 1 && notesWindows()[0] === win, "Show it brings the same window forward; only one opens");

  // ---- Its page list folds over the page ----------------------------------------------------
  await js(n, "document.querySelector('.notes-pages-show').click(); return true;");
  const unfolded = await until(() => js(n, `const pages = document.querySelector(".notes-pages");
    if (document.querySelector(".notes-area").classList.contains("is-pages-hidden")) return null;
    return { position: getComputedStyle(pages).position, inert: pages.inert, rows: document.querySelectorAll('[role="treeitem"]').length,
      focus: document.activeElement?.classList.contains("notes-pages-hide") };`), "the page list open");
  const besidePage = await js(n, `await new Promise((resolve) => setTimeout(resolve, 300));
    const list = document.querySelector(".notes-pages").getBoundingClientRect();
    const page = document.querySelector(".notes-page").getBoundingClientRect();
    return { narrow: innerWidth < 600, listRight: list.right, pageLeft: page.left, pageRight: page.right, width: innerWidth };`);
  if (!besidePage.narrow) {
    check(unfolded.position !== "absolute" && !unfolded.inert && unfolded.rows >= 1 && unfolded.focus && besidePage.pageLeft >= besidePage.listRight - 1 && near(besidePage.pageRight, besidePage.width),
      `» opens the page list beside the page, which moves over so nothing is behind it; the keyboard on « (${JSON.stringify(besidePage)})`);
    await press(n, "Escape");
    await delay(200);
    check(await js(n, "return !document.querySelector('.notes-area').classList.contains('is-pages-hidden');"), "beside the page, Escape leaves it open (it covers nothing)");
    await js(n, "document.querySelector('.notes-pages-hide').click(); return true;");
    check(await until(() => js(n, "return document.querySelector('.notes-area').classList.contains('is-pages-hidden');"), "folded by «"), "« folds it, and the page takes the whole window");
  }
  // A window too narrow for both: the list across the whole window, over
  // the page; Escape, or choosing what to show, folds it.
  const halfPlace = win.getBounds();
  await until(async () => {
    win.setBounds({ ...halfPlace, width: 470 });
    await delay(150);
    return js(n, "return innerWidth < 600;");
  }, "a narrow window");
  await js(n, "document.querySelector('.notes-pages-show').click(); return true;");
  const across = await until(() => js(n, `const pages = document.querySelector(".notes-pages");
    if (document.querySelector(".notes-area").classList.contains("is-pages-hidden")) return null;
    const box = pages.getBoundingClientRect();
    // Once it has slid in.
    if (getComputedStyle(pages).position === "absolute" && Math.abs(box.left) > 1) return null;
    return { position: getComputedStyle(pages).position, left: box.left, right: box.right, width: innerWidth, focus: document.activeElement?.classList.contains("notes-pages-hide") };`), "the page list open in a narrow window");
  check(across.position === "absolute" && near(across.left, 0) && near(across.right, across.width) && across.focus, `in a narrow window » opens the list across the whole window (${JSON.stringify(across)})`);
  await press(n, "Escape");
  check(await until(() => js(n, "return document.querySelector('.notes-area').classList.contains('is-pages-hidden');"), "folded again"), "Escape folds it away again");
  await js(n, "document.querySelector('.notes-pages-show').click(); return true;");
  await until(() => js(n, "return !document.querySelector('.notes-area').classList.contains('is-pages-hidden');"), "open again");
  await delay(250);
  await js(n, "document.querySelector('.notes-pages .notes-place').click(); return true;");
  check(await until(() => js(n, "return document.querySelector('.notes-area').classList.contains('is-pages-hidden');"), "folded after choosing"), "choosing what to show folds the list away");
  win.setBounds(halfPlace);
  await delay(300);

  // ---- Theme ----------------------------------------------------------------------------------
  await js(m, "await window.desktop.setNativeTheme('dark'); return true;");
  check(await until(() => js(n, "return document.documentElement.dataset.theme === 'dark';"), "dark"), "the theme follows Skoura's (dark)");
  await js(m, "await window.desktop.setNativeTheme('light'); return true;");
  check(await until(() => js(n, "return document.documentElement.dataset.theme === 'light';"), "light"), "the theme follows Skoura's (light)");
  await js(m, "await window.desktop.setNativeTheme('system'); return true;");
  check(await until(() => js(n, "return !document.documentElement.dataset.theme;"), "system"), "the theme follows Skoura's (Windows)");

  // ---- Links and what can be linked ---------------------------------------------------------
  const catalogue = await js(n, "return window.desktop.notesWindow.linkCatalogue();");
  check(catalogue.ok && catalogue.entries.length > 100 && catalogue.entries.some((entry) => entry.type === "grammar-lesson"), "what can be linked comes from Skoura's window");
  await js(n, "await window.desktop.notesWindow.openLink({ type: 'exam', id: 'n5', label: 'Exam' }); return true;");
  check(await until(() => js(m, "return !document.getElementById('examView')?.hidden;"), "the Exam in Skoura"), "a link in Notes' window opens in Skoura's window");
  check(notesWindows().length === 1, "Notes' window stays open");
  const bad = await js(n, "return window.desktop.notesWindow.openLink({ type: 'Bad Type!', id: '' });");
  check(bad.ok === false, "a link the main process can't read is refused");

  // ---- A section's Notes button opens its page there ----------------------------------------
  await js(m, "await openNotesFor({ type: 'exam', id: 'n5', label: 'Exam' }); return true;");
  check(await until(() => js(n, "return document.querySelector('.notes-crumb[aria-current=\"page\"]')?.lastElementChild?.textContent === 'Exam';"), "the Exam page in Notes' window"),
    "a section's Notes button opens the page in Notes' window");
  check(await js(m, "return document.getElementById('notesView').classList.contains('is-away');"), "Skoura's Notes view keeps its card");

  // ---- X saves and puts Notes back in Skoura ------------------------------------------------
  await js(n, `const row = [...document.querySelectorAll('[role="treeitem"]')].find((r) => r.textContent.includes("Beside Skoura"));
    document.querySelector(".notes-pages-show").click();
    row.querySelector(".notes-tree-name, .notes-row-name, span")?.click() ?? row.click();
    return true;`);
  await until(() => js(n, "return document.querySelector('.notes-crumb[aria-current=\"page\"]')?.textContent === 'Beside Skoura' && Boolean(document.querySelector('.notes-editor-text'));"), "back on the page");
  await js(n, "document.querySelector('.notes-pages-hide').click(); const t = document.querySelector('.notes-editor-text'); t.focus(); const r = document.createRange(); r.selectNodeContents(t); r.collapse(false); getSelection().removeAllRanges(); getSelection().addRange(r); return true;");
  await type(n, " Written beside.");
  win.setBounds({ x: area.x + 40, y: area.y + 30, width: 640, height: 700 });
  await delay(700);
  win.close();
  await until(() => !notesWindows().length, "Notes' window closed");
  const back = await until(() => js(m, `const view = document.getElementById("notesView");
    if (view.classList.contains("is-away")) return null;
    return { crumb: document.querySelector('#notesView .notes-crumb[aria-current="page"]')?.textContent, text: document.querySelector("#notesView .notes-editor-text")?.textContent || "" };`), "Notes back in Skoura");
  await js(m, "document.getElementById('notesNav').click(); return true;");
  const shownBack = await until(() => js(m, `const t = document.querySelector("#notesView .notes-editor-text")?.textContent || "";
    return t.includes("Written beside.") ? { crumb: document.querySelector('#notesView .notes-crumb[aria-current="page"]')?.textContent, text: t } : null;`), "the page back in Skoura");
  check(back && shownBack.crumb === "Beside Skoura" && shownBack.text.includes("Written in Skoura. Written beside."), "X saves, and Skoura's Notes view opens on that page");
  if (split) {
    const now = main.getBounds();
    check(near(now.x, skouraBefore.x) && near(now.width, skouraBefore.width) && near(now.height, skouraBefore.height) && main.getMinimumSize()[0] === 1000,
      `Skoura gets its own place and size back when Notes closes (${JSON.stringify({ before: skouraBefore, now })})`);
    // (Notes in Skoura with its page list open folds the sidebar: one at a
    // time.) On Today the sidebar is as the learner left it, open.
    await js(m, "document.getElementById('dashboardNav').click(); return true;");
    check(await until(() => js(m, "return document.documentElement.dataset.sidebar !== 'collapsed';"), "the sidebar open").catch(() => false), "and its sidebar as the learner left it");
    await js(m, "document.getElementById('notesNav').click(); return true;");
    await until(() => js(m, "return Boolean(document.querySelector('#notesView .notes-page-beside')) && !document.getElementById('notesView').hidden;"), "Notes again");
  }

  // ---- It remembers its place ---------------------------------------------------------------
  await js(m, "document.querySelector('#notesView .notes-page-beside').click(); return true;");
  const again = await until(() => notesWindows()[0], "Notes' window again");
  await until(() => again.isVisible(), "shown again");
  const placed = again.getBounds();
  // Windows' display scaling may round a window a few pixels.
  if (split) {
    await until(() => near(again.getContentBounds().x, split.notes.x) || null, "Notes on its half again").catch(() => {});
    check(near(again.getContentBounds().x, split.notes.x) && near(main.getContentBounds().x + main.getContentBounds().width, split.notes.x), "beside Skoura it takes its half again, wherever it was left");
  } else {
    check(near(placed.x, area.x + 40, 8) && near(placed.width, 640, 8) && near(placed.height, 700, 8), "it opens where and how big it was left");
  }
  const saved = JSON.parse(fs.readFileSync(path.join(profile, "notes-window-state.json"), "utf8"));
  check(Math.abs(saved.width - 640) <= 8 && Math.abs(saved.height - 700) <= 8, "its place is kept in its own record");

  // ---- Bring it back --------------------------------------------------------------------------
  await until(() => js(again.webContents, "return Boolean(document.querySelector('.notes-editor-text'));"), "its page");
  await js(m, "document.querySelector('#notesView .notes-away-back').click(); return true;");
  await until(() => !notesWindows().length, "closed by Bring it back");
  check(await until(() => js(m, "return !document.getElementById('notesView').classList.contains('is-away') && Boolean(document.querySelector('#notesView .notes-editor-text'));"), "Notes back"),
    "Bring it back closes it and puts Notes back in Skoura");
  const kept = JSON.parse(fs.readFileSync(path.join(profile, "notes-window-state.json"), "utf8"));
  if (!split) check(kept.width === saved.width && kept.height === saved.height && kept.x === saved.x && kept.y === saved.y, "opening and closing it doesn't make it creep");

  // ---- Closing Skoura's window closes it too (kept in the tray) -----------------------------
  await js(m, "await window.desktop.setKeepRunningInTray(true); return true;");
  await js(m, "document.querySelector('#notesView .notes-page-beside').click(); return true;");
  const third = await until(() => notesWindows()[0], "Notes' window a third time");
  await until(() => !third.webContents.isLoading() && js(third.webContents, "return Boolean(document.querySelector('.notes-editor-text'));"), "its page");
  main.close();
  await until(() => !notesWindows().length, "Notes' window closed with Skoura's");
  check(!main.isDestroyed() && !main.isVisible(), "with Keep running in the tray on, closing Skoura's window hides it, and closes Notes' window");

  // ---- Quitting saves it --------------------------------------------------------------------
  await js(m, "await window.desktop.setKeepRunningInTray(false); return true;");
  main.show();
  await js(m, "document.querySelector('#notesView .notes-page-beside').click(); return true;");
  const last = await until(() => notesWindows()[0], "Notes' window a fourth time");
  await until(() => !last.webContents.isLoading() && js(last.webContents, "return Boolean(document.querySelector('.notes-editor-text'));"), "its page");
  await js(last.webContents, "const t = document.querySelector('.notes-editor-text'); t.focus(); const r = document.createRange(); r.selectNodeContents(t); r.collapse(false); getSelection().removeAllRanges(); getSelection().addRange(r); return true;");
  finalText = "Typed just before quitting.";
  await type(last.webContents, ` ${finalText}`);
  const draggable = await js(last.webContents, "return document.querySelectorAll('[draggable=\"true\"]').length;");
  check(draggable === 0, "nothing in Notes' window can be dragged");
  app.quit();
}

run().catch((error) => {
  check(false, `the run finished (${error.stack || error.message})`);
  app.exit(1);
});
