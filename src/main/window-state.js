"use strict";

// A window opens where and how big the learner left it: its size and
// position (and whether it was maximized) are saved to a file in the data
// folder as it changes (window-state.json for the main window,
// notes-window-state.json for Notes' own window, each with its own smallest
// and first size), and read when the window is next created, after a
// restart too. A saved place that no longer fits any screen (a
// monitor unplugged, the resolution lowered) falls back to the default size,
// centred on the main screen.

const fs = require("fs");
const path = require("path");

const DEFAULT_WINDOW_SIZE = Object.freeze({ width: 1180, height: 760 });
const MIN_WINDOW_SIZE = Object.freeze({ width: 1000, height: 640 });

const whole = (value) => (Number.isFinite(Number(value)) ? Math.round(Number(value)) : null);

// A saved state, made safe: numbers only, never below the minimum size.
function normaliseWindowState(value, minSize = MIN_WINDOW_SIZE) {
  if (!value || typeof value !== "object") return null;
  const width = whole(value.width);
  const height = whole(value.height);
  if (!width || !height) return null;
  const x = whole(value.x);
  const y = whole(value.y);
  return {
    x,
    y,
    width: Math.max(minSize.width, width),
    height: Math.max(minSize.height, height),
    maximized: value.maximized === true
  };
}

// How much of a rectangle lies on a screen's work area.
function overlap(rect, area) {
  const width = Math.min(rect.x + rect.width, area.x + area.width) - Math.max(rect.x, area.x);
  const height = Math.min(rect.y + rect.height, area.y + area.height) - Math.max(rect.y, area.y);
  return width > 0 && height > 0 ? width * height : 0;
}

// The BrowserWindow options for a saved state on the screens there are now.
// The saved place is used when its title bar is on a screen (at least a
// 200 × 40 strip of the top), so the window can always be moved; its size
// is trimmed to that screen. Otherwise the size is kept if it fits the
// main screen, and the window is centred there.
function windowOptionsFor(saved, workAreas, { minSize = MIN_WINDOW_SIZE, defaultSize = DEFAULT_WINDOW_SIZE } = {}) {
  const state = normaliseWindowState(saved, minSize);
  const areas = (Array.isArray(workAreas) ? workAreas : []).filter((area) => area && area.width > 0 && area.height > 0);
  const primary = areas[0] || null;
  const fit = (size, area) => ({
    width: area ? Math.max(minSize.width, Math.min(size.width, area.width)) : size.width,
    height: area ? Math.max(minSize.height, Math.min(size.height, area.height)) : size.height
  });
  if (!state) return { ...fit(defaultSize, primary), maximized: false };
  if (state.x !== null && state.y !== null) {
    const titleBar = { x: state.x, y: state.y, width: state.width, height: 40 };
    const screen = areas
      .map((area) => ({ area, shared: overlap(titleBar, area) }))
      .sort((left, right) => right.shared - left.shared)[0];
    if (screen && screen.shared >= Math.min(200, state.width) * 40) {
      const size = fit(state, screen.area);
      // Keep it on that screen: no further right or lower than fits.
      const x = Math.min(Math.max(state.x, screen.area.x - size.width + 200), screen.area.x + screen.area.width - 200);
      const y = Math.min(Math.max(state.y, screen.area.y), screen.area.y + screen.area.height - 40);
      return { x, y, ...size, maximized: state.maximized };
    }
  }
  return { ...fit(state, primary), maximized: state.maximized };
}

function readWindowState(filePath, io = fs, minSize = MIN_WINDOW_SIZE) {
  try {
    return normaliseWindowState(JSON.parse(io.readFileSync(filePath, "utf8")), minSize);
  } catch {
    return null;
  }
}

function writeWindowState(filePath, value, io = fs, minSize = MIN_WINDOW_SIZE) {
  const state = normaliseWindowState(value, minSize);
  if (!state) return null;
  const temporary = `${filePath}.tmp`;
  io.mkdirSync(path.dirname(filePath), { recursive: true });
  io.writeFileSync(temporary, JSON.stringify(state, null, 2), "utf8");
  io.renameSync(temporary, filePath);
  return state;
}

// Watches a window and saves its state shortly after each move or resize,
// and at once when it closes. The size saved is the normal (unmaximized) one,
// so leaving maximized later goes back to the learner's own size.
// placed: the bounds the window was opened at. Windows' display scaling can
// round a new window a few pixels off what was asked for; until the learner
// moves or sizes it further than that, the asked-for bounds are kept, so it
// never creeps a little each time it opens.
const SETTLE_PIXELS = 8;
function rememberWindowState(window, filePath, { io = fs, delay = 400, setTimer = setTimeout, clearTimer = clearTimeout, minSize = MIN_WINDOW_SIZE, placed = null } = {}) {
  let timer = null;
  let paused = false;
  let asked = placed && ["x", "y", "width", "height"].every((key) => Number.isFinite(placed[key])) ? { ...placed } : null;
  const near = (bounds) => asked && ["x", "y", "width", "height"].every((key) => Math.abs(bounds[key] - asked[key]) <= SETTLE_PIXELS);
  const save = () => {
    timer = null;
    if (paused) return;
    if (!window || window.isDestroyed?.()) return;
    if (window.isMinimized?.()) return;
    let bounds = window.getNormalBounds ? window.getNormalBounds() : window.getBounds();
    if (near(bounds)) bounds = { x: asked.x, y: asked.y, width: asked.width, height: asked.height };
    else asked = null;
    try {
      writeWindowState(filePath, { ...bounds, maximized: Boolean(window.isMaximized?.()) }, io, minSize);
    } catch {
      // A state that can't be saved only means the next start uses the last one.
    }
  };
  const later = () => {
    if (timer) clearTimer(timer);
    timer = setTimer(save, delay);
  };
  ["resize", "move", "maximize", "unmaximize"].forEach((event) => window.on(event, later));
  window.on("close", () => {
    if (timer) clearTimer(timer);
    save();
  });
  // While paused nothing is kept: a place the window is only lent for a
  // while (half the screen beside Notes) never becomes its own.
  const pause = (on) => {
    paused = Boolean(on);
    if (paused && timer) {
      clearTimer(timer);
      timer = null;
    }
  };
  return { save, pause };
}

module.exports = {
  DEFAULT_WINDOW_SIZE,
  MIN_WINDOW_SIZE,
  normaliseWindowState,
  windowOptionsFor,
  readWindowState,
  writeWindowState,
  rememberWindowState
};
