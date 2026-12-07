"use strict";

// The tray menu (src/main/tray-menu.js): Discord's layout, the update
// check's message boxes, and the wiring in main.js.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ACKNOWLEDGEMENTS_URL, UPDATE_CHECK_CHANNEL, trayMenuTemplate, sendWhenLoaded } = require("../src/main/tray-menu.js");

(async () => {
  // The layout: a greyed title with the icon, the two actions, then Quit.
  const calls = [];
  const icon = { fake: "icon" };
  const menu = trayMenuTemplate({
    appName: "Skoura",
    icon,
    checkForUpdates: () => calls.push("check"),
    openAcknowledgements: () => calls.push("thanks"),
    quit: () => calls.push("quit")
  });
  assert.deepEqual(menu.map((item) => item.type === "separator" ? "---" : item.label),
    ["Skoura", "---", "Check for Updates…", "Acknowledgements", "---", "Quit Skoura"]);
  assert.equal(menu[0].enabled, false, "the title is greyed out and does nothing");
  assert.equal(menu[0].icon, icon, "the title carries the icon");
  assert.equal(menu[0].click, undefined);
  menu[2].click();
  menu[3].click();
  menu[5].click();
  assert.deepEqual(calls, ["check", "thanks", "quit"]);
  assert.equal(ACKNOWLEDGEMENTS_URL, "https://skoura.app/acknowledgements");
  assert.notEqual(menu[2].enabled, false, "Check for Updates… works normally");
  assert.notEqual(menu[3].enabled, false, "Acknowledgements works normally");

  // While an exam sitting or a Kana Test is on screen: the extras are greyed,
  // Quit still works.
  const busy = trayMenuTemplate({ appName: "Skoura", icon, busy: true, checkForUpdates() {}, openAcknowledgements() {}, quit() {} });
  assert.equal(busy[2].enabled, false, "Check for Updates… is greyed during a test");
  assert.equal(busy[3].enabled, false, "Acknowledgements is greyed during a test");
  assert.notEqual(busy[5].enabled, false, "Quit still works during a test");

  // Check for Updates… reaches the page once it has loaded.
  const sent = [];
  const fakeWindow = (loading) => {
    let onLoad = null, destroyed = false;
    return {
      isDestroyed: () => destroyed,
      destroy() { destroyed = true; },
      load() { onLoad?.(); },
      webContents: {
        isLoading: () => loading,
        once: (event, callback) => { assert.equal(event, "did-finish-load"); onLoad = callback; },
        send: (channel) => sent.push(channel)
      }
    };
  };
  assert.equal(sendWhenLoaded(fakeWindow(false)), true);
  assert.deepEqual(sent, ["tray-update-check"], "a loaded page is asked at once");
  const loading = fakeWindow(true);
  sendWhenLoaded(loading);
  assert.equal(sent.length, 1, "a loading page isn't asked yet");
  loading.load();
  assert.equal(sent.length, 2, "it's asked when it has loaded");
  const gone = fakeWindow(true);
  sendWhenLoaded(gone);
  gone.destroy();
  gone.load();
  assert.equal(sent.length, 2, "a window closed meanwhile isn't asked");
  assert.equal(sendWhenLoaded(null), false);
  assert.equal(UPDATE_CHECK_CHANNEL, "tray-update-check");

  // main.js uses this menu, opens the window on a click, and keeps the old
  // items out.
  const main = fs.readFileSync(path.join(__dirname, "../src/main/main.js"), "utf8");
  const tray = main.slice(main.indexOf("function createTray()"), main.indexOf("function destroyTray()"));
  assert.match(tray, /refreshTrayMenu\(\);/, "createTray builds the menu through refreshTrayMenu");
  assert.match(tray, /Menu\.buildFromTemplate\(trayMenuTemplate\(/);
  assert.match(tray, /tray\.on\("click", showMainWindow\)/);
  assert.match(tray, /shell\.openExternal\(ACKNOWLEDGEMENTS_URL\)/);
  assert.doesNotMatch(tray, /Quit completely|label: `Open/);
  assert.match(tray, /checkForUpdates: \(\) => \{ if \(!notificationHold\.on\) sendWhenLoaded\(showMainWindow\(\)\); \}/, "Check for Updates… opens the window and asks the page (not during a test)");
  assert.match(tray, /openAcknowledgements: \(\) => \{ if \(!notificationHold\.on\) shell\.openExternal/, "Acknowledgements does nothing during a test");
  assert.match(tray, /busy: notificationHold\.on/, "the menu is greyed while the screen guard is on");
  assert.match(main, /onChange: \(\) => refreshTrayMenu\(\)/, "the menu is rebuilt when the guard turns on or off");
  // (The held notifications: tests/notification-hold-unit.js.)
  assert.doesNotMatch(main, /showMessageBox/, "no plain Windows message box");
  // The page: Skoura's own dialog, through Settings' own check.
  const preload = fs.readFileSync(path.join(__dirname, "../src/main/preload.js"), "utf8");
  assert.match(preload, /onTrayUpdateCheck: \(callback\) => \{\s*ipcRenderer\.on\("tray-update-check", \(\) => callback\(\)\);/);
  const settings = fs.readFileSync(path.join(__dirname, "../src/renderer/settings-controller.js"), "utf8");
  const run = settings.slice(settings.indexOf("async function runTrayUpdateCheck"), settings.indexOf("window.desktop?.onTrayUpdateCheck"));
  assert.match(run, /window\.desktop\.checkForUpdates\(\)/);
  assert.match(run, /showUpdateResult\(result\)/, "the answer shows in Settings too");
  const html = fs.readFileSync(path.join(__dirname, "../src/index.html"), "utf8");
  assert.match(html, /<dialog id="updateCheckDialog" class="settings-dialog settings-sheet is-narrow"/);

  console.log("Tray menu tests passed (Discord's layout, Check for Updates in Skoura's own dialog, Acknowledgements, greyed and held during a test).");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
