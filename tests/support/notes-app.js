"use strict";

// The real Skoura (src/main/main.js) on the run's throwaway profile, for the
// tests of Notes' own window. Call start() before anything else: it points
// Skoura at the profile, adds the test-only preloads, then starts it.
//
// raw-invoke-preload.js gives each page window.rawInvokeForTestBridge, as if
// its own script could call any channel (a compromised page).

const fs = require("fs");
const path = require("path");
const { app, BrowserWindow, session } = require("electron");
const { PROFILE_ENV, isTestProfile } = require("./electron-profile");

const results = [];
function check(ok, label) {
  results.push({ ok: Boolean(ok), label });
  process.stdout.write(`${ok ? "ok  " : "FAIL"} ${label}\n`);
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(test, label, timeout = 15000) {
  const started = Date.now();
  for (;;) {
    let value = null;
    try {
      value = await test();
    } catch {
      value = null;
    }
    if (value) return value;
    if (Date.now() - started > timeout) throw new Error(`Timed out waiting for ${label}`);
    await delay(100);
  }
}
const js = (contents, code) => contents.executeJavaScript(`(async () => { ${code} })()`, true);

// Input as the keyboard sends it, through the page's debugger.
async function cdp(contents, method, params) {
  if (!contents.debugger.isAttached()) contents.debugger.attach("1.3");
  return contents.debugger.sendCommand(method, params);
}
const KEYS = {
  Return: { key: "Enter", code: "Enter", keyCode: 13 },
  // Enter as a key that types, so a focused button is pressed by it.
  Enter: { key: "Enter", code: "Enter", keyCode: 13, text: "\r" },
  Escape: { key: "Escape", code: "Escape", keyCode: 27 },
  Backspace: { key: "Backspace", code: "Backspace", keyCode: 8 },
  Tab: { key: "Tab", code: "Tab", keyCode: 9 },
  ArrowDown: { key: "ArrowDown", code: "ArrowDown", keyCode: 40 },
  ArrowUp: { key: "ArrowUp", code: "ArrowUp", keyCode: 38 },
  ArrowRight: { key: "ArrowRight", code: "ArrowRight", keyCode: 39 },
  ArrowLeft: { key: "ArrowLeft", code: "ArrowLeft", keyCode: 37 },
  F2: { key: "F2", code: "F2", keyCode: 113 },
  Home: { key: "Home", code: "Home", keyCode: 36 },
  End: { key: "End", code: "End", keyCode: 35 },
  K: { key: "k", code: "KeyK", keyCode: 75 },
  Backslash: { key: "\\", code: "Backslash", keyCode: 220 },
  Slash: { key: "/", code: "Slash", keyCode: 191, text: "/" }
};
// modifiers: Alt 1, Ctrl 2, Meta 4, Shift 8 (the DevTools protocol's bits).
async function press(contents, name, modifiers = 0) {
  const { key, code, keyCode, text } = KEYS[name];
  await cdp(contents, "Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key, code, windowsVirtualKeyCode: keyCode, modifiers, ...(text ? { text, unmodifiedText: text } : {}) });
  await cdp(contents, "Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: keyCode, modifiers });
}
const type = (contents, text) => cdp(contents, "Input.insertText", { text });

// The caret at the end of the page's text.
const caretAtEnd = (contents, scope = "") => js(contents, `const t = document.querySelector("${scope} .notes-editor-text".trim());
  t.focus();
  const r = document.createRange();
  r.selectNodeContents(t);
  r.collapse(false);
  getSelection().removeAllRanges();
  getSelection().addRange(r);
  return true;`);

const notesWindows = () => BrowserWindow.getAllWindows()
  .filter((win) => !win.isDestroyed() && win.webContents.getURL().endsWith("/notes.html"));

let profile = null;
function start() {
  profile = process.env[PROFILE_ENV];
  if (!profile || !isTestProfile(profile)) {
    process.stderr.write("Run this with node tests/run-electron-test.js, which gives it a throwaway profile.\n");
    process.exit(2);
  }
  process.env.SKOURA_USER_DATA_DIR = profile;
  process.chdir(profile);
  if (!process.env.NOTES_TEST_GPU) app.commandLine.appendSwitch("disable-gpu");
  app.on("session-created", (made) => made.setSpellCheckerEnabled(false));
  const { NOTES_PARTITION } = require("../../src/main/notes-window");
  app.whenReady().then(() => {
    const register = (target, file) => {
      if (typeof target.registerPreloadScript === "function") target.registerPreloadScript({ type: "frame", filePath: file });
      else target.setPreloads([...target.getPreloads(), file]);
    };
    register(session.defaultSession, path.join(__dirname, "accept-terms-preload.js"));
    register(session.defaultSession, path.join(__dirname, "raw-invoke-preload.js"));
    register(session.fromPartition(NOTES_PARTITION), path.join(__dirname, "raw-invoke-preload.js"));
  });
  require("../../src/main/main.js");
  return profile;
}

// Skoura's window, ready, with the Welcome closed and the tray switch off.
async function skouraWindow() {
  await app.whenReady();
  const main = await until(() => BrowserWindow.getAllWindows().find((win) => win.webContents.getURL().includes("index.html")), "Skoura's window");
  const m = main.webContents;
  await until(() => !m.isLoading() && js(m, "return Boolean(document.getElementById('notesNav'));"), "Skoura's page");
  await js(m, "await window.desktop.setKeepRunningInTray(false); return true;");
  // A fresh profile starts with the Welcome; these tests don't need it.
  await until(() => js(m, "return document.getElementById('routineSetupDialog')?.open;"), "the Welcome", 5000).catch(() => {});
  await js(m, "document.getElementById('routineSetupDialog')?.close(); return true;");
  return main;
}

// The first page in Skoura's own Notes, named, with some text.
async function firstPage(main, title, text) {
  const m = main.webContents;
  await js(m, "document.getElementById('notesNav').click(); return true;");
  await until(() => js(m, "return Boolean(document.querySelector('#notesView .notes-empty-actions button'));"), "Notes' first page card");
  main.show();
  main.focus();
  await until(() => js(m, `if (document.activeElement?.tagName === "INPUT" && document.activeElement.closest("#notesView")) return true;
    if (!document.querySelector('#notesView [role="treeitem"]')) document.querySelector("#notesView .notes-empty-actions button")?.click();
    else document.querySelector('#notesView [role="treeitem"]').dispatchEvent(new KeyboardEvent("keydown", { key: "F2", bubbles: true }));
    return false;`), "the new page's name");
  await type(m, title);
  await press(m, "Return");
  await until(() => js(m, `return document.querySelector('#notesView .notes-crumb[aria-current="page"]')?.textContent === ${JSON.stringify(title)};`), "the page named");
  await js(m, "document.querySelector('#notesView .notes-editor-text').focus(); return true;");
  await type(m, text);
}

// Opens Notes' own window from Skoura's Notes, and waits for its page.
async function openBeside(main) {
  await js(main.webContents, "document.querySelector('#notesView .notes-page-beside').click(); return true;");
  const win = await until(() => notesWindows()[0], "Notes' window");
  await until(() => !win.isDestroyed() && !win.webContents.isLoading()
    && js(win.webContents, "return Boolean(document.querySelector('.notes-editor-text'));"), "Notes' window page");
  return win;
}

// What is saved on the profile: the notebook and a page's text by title.
function savedNotebook() {
  return JSON.parse(fs.readFileSync(path.join(profile, "notes", "notebook.json"), "utf8"));
}
function savedText(title) {
  const id = Object.values(savedNotebook().pages).find((page) => page.title === title)?.id;
  if (!id) return null;
  const page = JSON.parse(fs.readFileSync(path.join(profile, "notes", "pages", `${id}.json`), "utf8"));
  const words = [];
  const walk = (node) => {
    if (node?.text) words.push(node.text);
    (node?.content || []).forEach(walk);
  };
  walk(page.doc);
  return words.join("");
}

// Call it from app.on("will-quit"). Skoura's own quit ends the process with
// 0 whatever process.exitCode says, so a failed run ends it here with 1.
function report(name) {
  const failed = results.filter((result) => !result.ok);
  process.stdout.write(failed.length
    ? `\n${failed.length} of ${results.length} checks failed.\n`
    : `\n${name} passed (${results.length} checks).\n`);
  if (failed.length) app.exit(1);
  return failed.length ? 1 : 0;
}

// How many checks have failed so far.
const failures = () => results.filter((result) => !result.ok).length;

module.exports = {
  check, failures, delay, until, js, cdp, press, type, caretAtEnd, notesWindows,
  start, skouraWindow, firstPage, openBeside, savedNotebook, savedText, report,
  profile: () => profile
};
