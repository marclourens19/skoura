"use strict";
// The certification exam's guard in the main process (src/main/exam-shield.js):
// content protection and the black shield go on and off with the sitting,
// the shield follows the window, and the copy keys are swallowed.
const assert = require("assert");
const { EventEmitter } = require("events");
const { createExamShield, blockedInput } = require("../src/main/exam-shield");

let passed = 0;
function check(condition, message) {
  assert.ok(condition, message);
  passed += 1;
}

class FakeWindow extends EventEmitter {
  constructor(options = {}) {
    super();
    this.options = options;
    this.bounds = { x: options.x || 10, y: options.y || 20, width: options.width || 800, height: options.height || 600 };
    this.visible = false;
    this.minimized = false;
    this.destroyed = false;
    this.protection = false;
    this.ignoreMouse = false;
    this.webContents = new EventEmitter();
    this.calls = [];
    FakeWindow.all.push(this);
    this.id = FakeWindow.all.length;
  }
  isDestroyed() { return this.destroyed; }
  destroy() { this.destroyed = true; this.visible = false; }
  isVisible() { return this.visible; }
  isMinimized() { return this.minimized; }
  getBounds() { return { ...this.bounds }; }
  // As on Windows: a 7 px invisible border at the left, right and bottom,
  // and a 30 px title bar.
  getContentBounds() { const b = this.bounds; return { x: b.x + 7, y: b.y + 30, width: b.width - 14, height: b.height - 37 }; }
  setBounds(bounds) { this.bounds = { ...bounds }; }
  showInactive() { this.visible = true; this.calls.push("showInactive"); }
  hide() { this.visible = false; }
  setContentProtection(on) { this.protection = on; }
  setIgnoreMouseEvents(on) { this.ignoreMouse = on; }
  getMediaSourceId() { return `window:${this.id}:0`; }
  moveAbove(id) { this.calls.push(`above ${id}`); }
}
FakeWindow.all = [];

let ticking = null;
const shield = createExamShield({ BrowserWindow: FakeWindow, setInterval: (fn) => (ticking = fn, 7), clearInterval: () => { ticking = null; } });
const main = new FakeWindow();
main.visible = true;

shield.set(main, true);
const cover = FakeWindow.all[1];
check(main.protection === true, "the window is left out of screenshots and recordings");
check(cover && cover.options.backgroundColor === "#000000" && cover.options.focusable === false && cover.options.skipTaskbar === true, "a black shield that never takes focus and has no taskbar button");
check(cover.options.webPreferences.javascript === false && cover.ignoreMouse === true, "the shield runs nothing and lets clicks through");
const seen = (b) => ({ x: b.x + 7, y: b.y, width: b.width - 14, height: b.height - 7 });
check(cover.visible && JSON.stringify(cover.getBounds()) === JSON.stringify(seen(main.getBounds())), "the shield covers exactly the part of the window you can see, not its invisible border");
check(cover.calls.includes(`above ${main.getMediaSourceId()}`) && main.calls.at(-1) === `above ${cover.getMediaSourceId()}`, "the shield goes directly behind the window");
check(typeof ticking === "function", "the pair is put back in order each second");

main.bounds = { x: 100, y: 120, width: 1000, height: 700 };
main.emit("move");
check(JSON.stringify(cover.getBounds()) === JSON.stringify(seen(main.bounds)), "the shield follows the window when it moves");
main.minimized = true;
main.emit("minimize");
check(!cover.visible, "a minimised window leaves no black box on screen");
main.minimized = false;
main.emit("restore");
check(cover.visible, "the shield comes back with the window");

const keys = (input) => {
  const event = { prevented: false, preventDefault() { this.prevented = true; } };
  main.webContents.emit("before-input-event", event, { type: "keyDown", ...input });
  return event.prevented;
};
check(keys({ key: "c", control: true }) && keys({ key: "x", control: true }) && keys({ key: "a", control: true }) && keys({ key: "Insert", control: true }), "copy, cut, select all and Ctrl+Insert do nothing");
check(keys({ key: "p", control: true }) && keys({ key: "s", control: true }), "print and save do nothing");
check(keys({ key: "Delete", shift: true }) && keys({ key: "F10", shift: true }) && keys({ key: "ContextMenu" }), "Shift+Delete and the menu keys do nothing");
check(!keys({ key: "1" }) && !keys({ key: "Tab" }) && !keys({ key: "Enter" }) && !keys({ key: "c" }), "answering keys still work");
check(blockedInput({ type: "keyUp", key: "c", control: true }) === false, "only key presses are looked at");

shield.set(main, false);
check(main.protection === false && cover.destroyed && ticking === null, "off: the window can be captured again and the shield is gone");
check(main.listenerCount("move") === 0 && main.webContents.listenerCount("before-input-event") === 0, "off: nothing is left listening");
check(!keys({ key: "c", control: true }), "off: copy works again");

shield.set(main, true);
const second = FakeWindow.all.at(-1);
main.webContents.emit("did-start-navigation", { isMainFrame: true, isSameDocument: false });
check(!shield.active && second.destroyed && main.protection === false, "a reload ends the guard");
shield.set(main, true);
main.webContents.emit("did-start-navigation", { isMainFrame: false, isSameDocument: false });
check(shield.active, "a frame inside the page doesn't end it");
main.emit("closed");
check(!shield.active, "closing the window ends it");

// onChange: told each time the guard turns on or off, however it ends (the
// main process holds notifications and greys the tray meanwhile).
{
  const changes = [];
  const watched = createExamShield({ BrowserWindow: FakeWindow, setInterval: () => 9, clearInterval: () => {}, onChange: (on) => changes.push(on) });
  const window = new FakeWindow();
  window.visible = true;
  watched.set(window, true);
  watched.set(window, true);
  check(changes.join() === "true", "onChange hears the guard turn on, once");
  watched.set(window, false);
  watched.set(window, false);
  check(changes.join() === "true,false", "and turn off, once");
  watched.set(window, true);
  window.webContents.emit("did-start-navigation", { isMainFrame: true, isSameDocument: false });
  check(changes.join() === "true,false,true,false", "a reload turning it off is heard");
  watched.set(window, true);
  window.emit("closed");
  check(changes.join() === "true,false,true,false,true,false", "the window closing is heard");
}

// The main process's own copy (copy-text) copies nothing while the guard is on.
const mainSource = require("fs").readFileSync(require("path").join(__dirname, "../src/main/main.js"), "utf8");
const copyStart = mainSource.indexOf('handleTrusted("copy-text"');
const copyHandler = mainSource.slice(copyStart, mainSource.indexOf("clipboard.writeText(text)", copyStart));
check(/^\s+if \(examShield\.active\) return \{ ok: false,/m.test(copyHandler), "copy-text refuses while the guard is on, before it writes anything");

console.log(`Exam shield unit checks passed (${passed}).`);
