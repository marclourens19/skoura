// The certification exam's guard against screenshots, screen recordings and
// copying, on while a sitting's questions are on screen.
//
// Screenshots: Electron's content protection (Windows' display affinity,
// WDA_EXCLUDEFROMCAPTURE) leaves Skoura's window out of every capture. On
// its own that shows whatever is behind the window, so a plain black window,
// the shield, is kept the same size directly behind Skoura: a screenshot,
// a Snipping Tool crop or a screen recording shows a black rectangle where
// the exam is. The shield never takes focus and has no taskbar button.
//
// Copying: the keys that copy, cut, select all, print or save are swallowed
// before the page sees them (the page also refuses copy, cut, drag and its
// own menu: exam-controller.js).
"use strict";

// Ctrl (or Cmd) with these keys does nothing while the guard is on.
const BLOCKED_WITH_CONTROL = new Set(["c", "x", "a", "p", "s", "insert"]);

function blockedInput(input) {
  if (input.type !== "keyDown") return false;
  const key = String(input.key || "").toLowerCase();
  if ((input.control || input.meta) && BLOCKED_WITH_CONTROL.has(key)) return true;
  // Shift+Delete cuts and Shift+F10 / the menu key open a context menu.
  if (input.shift && (key === "delete" || key === "f10")) return true;
  if (key === "contextmenu") return true;
  return false;
}

// The part of the window you can see. Windows counts an invisible resize
// border (about 7 px at the left, right and bottom) in a window's bounds; a
// shield that size would show as a black line round Skoura. So: the page's
// sides and bottom, and the window's own top (the title bar has no
// invisible border).
function visibleBounds(window) {
  const outer = window.getBounds();
  const inner = window.getContentBounds();
  return { x: inner.x, y: outer.y, width: inner.width, height: Math.max(1, inner.y + inner.height - outer.y) };
}

// onChange(on): told whenever the guard turns on or off, however that
// happens (the page, a reload, a crash, the window closing).
function createExamShield({ BrowserWindow, setInterval: every = setInterval, clearInterval: stop = clearInterval, onChange = () => {} }) {
  let guarded = null;
  let shield = null;
  let timer = null;
  let detach = [];

  // The shield goes directly behind the window, wherever the window is in
  // the stack: above it, then the window above the shield. Neither is
  // activated, and nothing else is moved.
  function arrange() {
    if (!guarded || guarded.isDestroyed() || !shield || shield.isDestroyed()) return;
    const hidden = !guarded.isVisible() || guarded.isMinimized();
    if (hidden) {
      if (shield.isVisible()) shield.hide();
      return;
    }
    shield.setBounds(visibleBounds(guarded));
    if (!shield.isVisible()) shield.showInactive();
    shield.moveAbove(guarded.getMediaSourceId());
    guarded.moveAbove(shield.getMediaSourceId());
  }

  function on(window) {
    if (guarded === window) {
      arrange();
      return;
    }
    off();
    if (!window || window.isDestroyed()) return;
    guarded = window;
    window.setContentProtection(true);
    onChange(true);
    shield = new BrowserWindow({
      ...visibleBounds(window),
      show: false,
      frame: false,
      thickFrame: false,
      hasShadow: false,
      focusable: false,
      skipTaskbar: true,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      backgroundColor: "#000000",
      title: "",
      // It never loads a page: its background is all it shows.
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, devTools: false, javascript: false }
    });
    // Clicks go through it while it catches up with a window being dragged.
    shield.setIgnoreMouseEvents(true);

    const input = (event, details) => {
      if (blockedInput(details)) event.preventDefault();
    };
    const events = ["focus", "move", "resize", "maximize", "unmaximize", "restore", "show", "hide", "minimize", "enter-full-screen", "leave-full-screen"];
    events.forEach((name) => window.on(name, arrange));
    window.webContents.on("before-input-event", input);
    // A reload or a crash ends the guard: the page asks again when a
    // sitting's questions are back on screen.
    const reset = () => off();
    window.webContents.on("did-start-navigation", navigationReset);
    window.webContents.on("render-process-gone", reset);
    window.on("closed", reset);
    function navigationReset(details) {
      if (details?.isMainFrame === true && details?.isSameDocument !== true) off();
    }
    detach = [
      () => events.forEach((name) => window.removeListener(name, arrange)),
      () => window.webContents.removeListener("before-input-event", input),
      () => window.webContents.removeListener("did-start-navigation", navigationReset),
      () => window.webContents.removeListener("render-process-gone", reset),
      () => window.removeListener("closed", reset)
    ];
    // Other windows can be raised between the two without Skoura knowing
    // (another app's own z-order calls), so the pair is put back each second.
    timer = every(arrange, 1000);
    arrange();
  }

  function off() {
    if (timer) stop(timer);
    timer = null;
    detach.forEach((undo) => {
      try { undo(); } catch { /* the window is already gone */ }
    });
    detach = [];
    if (shield && !shield.isDestroyed()) shield.destroy();
    shield = null;
    const was = Boolean(guarded);
    if (guarded && !guarded.isDestroyed()) guarded.setContentProtection(false);
    guarded = null;
    if (was) onChange(false);
  }

  return Object.freeze({
    set(window, enabled) {
      if (enabled) on(window);
      else off();
      return { ok: true, on: Boolean(guarded) };
    },
    off,
    get active() { return Boolean(guarded); }
  });
}

module.exports = { createExamShield, blockedInput, visibleBounds };
