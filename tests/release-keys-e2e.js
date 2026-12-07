"use strict";
// The installed app's keys in a real window (src/main/release-keys.js).
// The window stays hidden and never takes focus, so the test can't catch
// what someone is typing elsewhere (a shown, focused window did, 4 Dec).
// Key presses go straight to the page, and the page writes down every key
// it gets. First a control: without the release keys the page gets Ctrl+R.
// Then, as in the installed app: there's no menu, so no menu key exists;
// Ctrl+R, Ctrl+Shift+R, F5, F12 and Ctrl+Shift+I/J never reach the page,
// nothing reloads and the developer tools stay shut; typing and the
// field's own shortcuts still work.
const assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path");
const { app, BrowserWindow, Menu } = require("electron");
const { useReleaseKeys } = require("../src/main/release-keys.js");
require("./support/electron-profile").useIsolatedProfile(app, "release-keys");
app.disableHardwareAcceleration();
// Closing the control's window mustn't end the test.
app.on("window-all-closed", () => {});

const PAGE = path.join(os.tmpdir(), `skoura-release-keys-${process.pid}.html`);
fs.writeFileSync(PAGE, `<!doctype html><meta charset="utf-8"><title>keys</title><input id="field" value="abc">
<script>window.keys = []; addEventListener("keydown", (event) => keys.push((event.ctrlKey ? "Ctrl+" : "") + (event.shiftKey ? "Shift+" : "") + event.key.toUpperCase()), true);</script>`);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function open() {
  const win = new BrowserWindow({ show: false, width: 420, height: 200, webPreferences: { contextIsolation: true, devTools: true } });
  let loads = 0;
  win.webContents.on("did-finish-load", () => { loads += 1; });
  await win.loadFile(PAGE);
  const js = (code) => win.webContents.executeJavaScript(code);
  const press = async (keyCode, modifiers = []) => {
    win.webContents.sendInputEvent({ type: "keyDown", keyCode, modifiers });
    win.webContents.sendInputEvent({ type: "char", keyCode, modifiers });
    win.webContents.sendInputEvent({ type: "keyUp", keyCode, modifiers });
    await wait(300);
  };
  return { win, js, press, loads: () => loads };
}

app.whenReady().then(async () => {
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const BLOCKED = [["R", ["control"], "Ctrl+R"], ["R", ["control", "shift"], "Ctrl+Shift+R"], ["F5", [], "F5"], ["F12", [], "F12"], ["I", ["control", "shift"], "Ctrl+Shift+I"], ["J", ["control", "shift"], "Ctrl+Shift+J"]];

  // Control: the key presses do reach the page.
  check(Menu.getApplicationMenu() !== null, "control: a development run has Electron's menu");
  const before = await open();
  await before.press("R", ["control"]);
  await before.press("F12");
  const seen = await before.js("window.keys.join()");
  check(seen.includes("Ctrl+R") && seen.includes("F12"), `control: without the release keys the page gets Ctrl+R and F12 (${seen})`);
  before.win.destroy();

  // As in the installed app.
  useReleaseKeys({ app, Menu, BrowserWindow });
  check(Menu.getApplicationMenu() === null, "no application menu at all, so no menu key exists");
  const after = await open();
  for (const [key, modifiers, label] of BLOCKED) {
    await after.press(key, modifiers);
    const keys = await after.js("window.keys.join()");
    check(keys === "", `${label} never reaches the page (${keys})`);
  }
  await wait(1000); // as long as a reload could take to start
  check(after.loads() === 1, `nothing reloaded (${after.loads()} loads)`);
  check(!after.win.webContents.isDevToolsOpened(), "the developer tools stayed shut");
  // Typing and the field's own shortcuts still work.
  await after.js(`document.querySelector("#field").focus(); true`);
  await after.press("A", ["control"]);
  await after.press("x");
  check(await after.js(`document.querySelector("#field").value`) === "x", "Ctrl+A then typing still replaces a field's text");
  await after.press("Z", ["control"]);
  check(await after.js(`document.querySelector("#field").value`) === "abc", "Ctrl+Z still undoes");
  check((await after.js("window.keys.join()")) === "Ctrl+A,X,Ctrl+Z", "and those keys reach the page");
  after.win.destroy();
  fs.rmSync(PAGE, { force: true });
  console.log(`Release keys e2e passed (${checks} checks).`);
  app.exit(0);
}).catch((error) => {
  console.error(error);
  fs.rmSync(PAGE, { force: true });
  app.exit(1);
});
