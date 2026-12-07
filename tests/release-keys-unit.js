"use strict";

// The installed app's keys (src/main/release-keys.js): no menu, no reload or
// developer keys, F11 for full screen, and every other key left alone.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { releaseKeyAction, useReleaseKeys } = require("../src/main/release-keys.js");

const down = (key, keys = {}) => ({ type: "keyDown", key, control: false, shift: false, alt: false, meta: false, ...keys });

// Reload, force reload and developer tools, however they're pressed.
for (const [input, label] of [
  [down("r", { control: true }), "Ctrl+R"],
  [down("R", { control: true, shift: true }), "Ctrl+Shift+R"],
  [down("r", { meta: true }), "Cmd+R"],
  [down("F5"), "F5"],
  [down("F5", { control: true }), "Ctrl+F5"],
  [down("F5", { shift: true }), "Shift+F5"],
  [down("F12"), "F12"],
  [down("I", { control: true, shift: true }), "Ctrl+Shift+I"],
  [down("J", { control: true, shift: true }), "Ctrl+Shift+J"],
  [down("C", { control: true, shift: true }), "Ctrl+Shift+C"],
  [down("F11", { control: true }), "Ctrl+F11"]
]) assert.equal(releaseKeyAction(input), "block", label);

assert.equal(releaseKeyAction(down("F11")), "fullscreen", "F11 goes full screen");
assert.equal(releaseKeyAction(down("F11", { shift: true })), "fullscreen", "Shift+F11 too");

// Everything else is the page's: typing, its shortcuts, editing in fields.
for (const [input, label] of [
  [down("r"), "r"], [down("R", { shift: true }), "R"], [down("c", { control: true }), "Ctrl+C"], [down("v", { control: true }), "Ctrl+V"],
  [down("a", { control: true }), "Ctrl+A"], [down("z", { control: true }), "Ctrl+Z"], [down("b", { control: true }), "Ctrl+B (the sidebar)"],
  [down("i", { control: true }), "Ctrl+I"], [down("Escape"), "Escape"], [down("Enter"), "Enter"], [down("1"), "1 (an answer)"],
  [{ ...down("F5"), type: "keyUp" }, "a key going up"], [null, "nothing"], [{}, "an empty event"]
]) assert.equal(releaseKeyAction(input), null, label);

// The wiring: no application menu; every window's keys go through the rule.
const calls = [];
const listeners = {};
const windowState = { fullScreen: false, fullScreenable: true, destroyed: false };
const window = {
  isDestroyed: () => windowState.destroyed,
  isFullScreenable: () => windowState.fullScreenable,
  isFullScreen: () => windowState.fullScreen,
  setFullScreen: (value) => { windowState.fullScreen = value; calls.push(["fullscreen", value]); }
};
const app = { on: (name, listener) => { listeners[name] = listener; } };
const Menu = { setApplicationMenu: (menu) => calls.push(["menu", menu]) };
const BrowserWindow = { fromWebContents: () => window };
useReleaseKeys({ app, Menu, BrowserWindow });
assert.deepEqual(calls.shift(), ["menu", null], "no application menu");
let keyListener = null;
listeners["web-contents-created"]({}, { on: (name, listener) => { if (name === "before-input-event") keyListener = listener; } });
assert.ok(keyListener, "each new page's keys are watched");
const press = (input) => {
  let prevented = false;
  keyListener({ preventDefault: () => { prevented = true; } }, input);
  return prevented;
};
assert.equal(press(down("r", { control: true })), true, "Ctrl+R is swallowed");
assert.equal(press(down("c", { control: true })), false, "Ctrl+C reaches the page");
assert.equal(press(down("F11")), true, "F11 is handled here");
assert.deepEqual(calls.pop(), ["fullscreen", true], "F11 goes full screen");
press(down("F11"));
assert.deepEqual(calls.pop(), ["fullscreen", false], "and back");
windowState.fullScreenable = false;
press(down("F11"));
assert.equal(calls.length, 0, "a window that can't go full screen stays as it is");

// main.js uses it in the installed app only, inside the packaged-only block.
const main = fs.readFileSync(path.join(__dirname, "../src/main/main.js"), "utf8");
const packagedBlock = main.slice(main.indexOf("if (app.isPackaged) {"), main.indexOf("const { version: APP_VERSION }"));
assert.match(packagedBlock, /require\("\.\/release-keys"\)\.useReleaseKeys\(\{ app, Menu, BrowserWindow \}\);/, "main.js turns the menu and keys off in the installed app");
assert.equal(main.split("useReleaseKeys").length, 2, "and nowhere else");

console.log("Release key tests passed (no menu, no reload or developer keys, F11 full screen).");
