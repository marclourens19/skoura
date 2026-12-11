"use strict";

// Notes beside Skoura: its own window, which shows only the notes.
//
// It loads src/notes.html (never index.html, so no second copy of Skoura
// and its study state ever runs) with its own preload, which offers only
// the notes calls, and its own in-memory session, so it can't see Skoura's
// local storage. The main process answers it on the notes channels only,
// checked by sender (main.js).
//
// One at a time: opening it again brings it forward. Its X saves the page
// first, then closes it; Skoura's Notes view then shows that page. The
// two share the screen Skoura is on half and half, as Windows' Snap would
// place them: Skoura on the left, Notes on the right, their visible edges
// meeting. Skoura may be narrower than its usual minimum while they do,
// and gets its place and size back when Notes closes (unless the learner
// moved it meanwhile). On a screen too small for two halves, Notes opens
// to the right of Skoura when there is room, or else against the screen's
// right edge, over Skoura's right side; after that where the learner
// left it.

const path = require("path");
const { MIN_WINDOW_SIZE, windowOptionsFor, readWindowState, rememberWindowState } = require("./window-state");

const NOTES_ENTRY = path.resolve(__dirname, "../notes.html");
const NOTES_PRELOAD = path.join(__dirname, "notes-preload.js");
const NOTES_ICON = path.resolve(__dirname, "../../assets/icons/notes.png");
// Its own session, in memory only (no "persist:").
const NOTES_PARTITION = "skoura-notes-window";
const NOTES_TITLE = "Notes · Skoura";
const NOTES_MIN_SIZE = Object.freeze({ width: 420, height: 520 });
const NOTES_DEFAULT_SIZE = Object.freeze({ width: 760, height: 860 });
// How long the page may take to save before the window closes anyway.
const SAVE_WAIT_MS = 3000;

// Half the screen is used when each half is at least this wide: Skoura's
// sidebar folds to its rail below 900, and every section fits from 640.
const HALF_MIN_WIDTH = 640;

const isLive = (window) => Boolean(window) && !window.isDestroyed();

// The two halves of a work area, Skoura's on the left; null when a half
// would be too small for Skoura.
function halves(area) {
  const left = Math.floor(area.width / 2);
  if (left < HALF_MIN_WIDTH || area.height < MIN_WINDOW_SIZE.height) return null;
  return {
    skoura: { x: area.x, y: area.y, width: left, height: area.height },
    notes: { x: area.x + left, y: area.y, width: area.width - left, height: area.height }
  };
}

// Windows draws an invisible resize border on a framed window's left, right
// and bottom. A window's bounds include it and its content's don't, so the
// difference is that border; adding it on puts the visible edges where they
// are asked to be.
function frameBorders(window) {
  const outer = window.getBounds();
  const inner = window.getContentBounds();
  const side = (value) => Math.max(0, Math.min(24, Math.round(value)));
  return {
    left: side(inner.x - outer.x),
    right: side(outer.x + outer.width - inner.x - inner.width),
    bottom: side(outer.y + outer.height - inner.y - inner.height)
  };
}

function withBorders(place, borders) {
  return {
    x: place.x - borders.left,
    y: place.y,
    width: place.width + borders.left + borders.right,
    height: place.height + borders.bottom
  };
}

// The first place: Skoura's height, to its right if the screen has room;
// otherwise against the screen's right edge, over Skoura's right side.
// mainBounds: Skoura's window; area: the work area of its screen.
function firstPlace(mainBounds, area, size = NOTES_DEFAULT_SIZE) {
  const width = Math.max(NOTES_MIN_SIZE.width, Math.min(size.width, area.width));
  const height = Math.max(NOTES_MIN_SIZE.height, Math.min(mainBounds?.height || size.height, area.height));
  const areaRight = area.x + area.width;
  const mainRight = mainBounds ? mainBounds.x + mainBounds.width : areaRight;
  const x = mainBounds && areaRight - mainRight >= width ? mainRight : areaRight - width;
  const top = mainBounds ? mainBounds.y : area.y;
  const y = Math.min(Math.max(top, area.y), area.y + area.height - height);
  return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height), maximized: false };
}

// electron: { BrowserWindow, screen }. mainWindow() -> Skoura's window.
// askToSave(window) -> a promise once its page has saved (or given up).
// guard(webContents, entry) keeps the page on notes.html. onChange(open)
// tells Skoura's window. stateFile: where its place is kept.
function createNotesWindow({
  electron,
  mainWindow,
  holdMainPlace = () => {},
  askToSave,
  guard,
  stateFile,
  backgroundColor = () => undefined,
  devTools = false,
  onChange = () => {},
  saveWait = SAVE_WAIT_MS
}) {
  const { BrowserWindow, screen } = electron;
  let window = null;
  let closing = null;
  // While the two share the screen: Skoura's place before, and the place
  // it was given.
  let shared = null;

  // Skoura takes the left half of its screen; returns Notes' half (with the
  // frame's border added on), or null when the screen is too small (or
  // Skoura is minimised or full screen). Both windows have the same frame:
  // its border is measured on Skoura's, which is on screen (a window not
  // yet shown reports a wider one).
  function shareScreen() {
    const main = mainWindow();
    if (!isLive(main) || main.isMinimized() || main.isFullScreen()) return null;
    const split = halves(screen.getDisplayMatching(main.getBounds()).workArea);
    if (!split) return null;
    const before = { bounds: main.getNormalBounds(), maximized: main.isMaximized() };
    holdMainPlace(true);
    if (main.isMaximized()) main.unmaximize();
    main.setMinimumSize(Math.min(MIN_WINDOW_SIZE.width, split.skoura.width), MIN_WINDOW_SIZE.height);
    const borders = frameBorders(main);
    main.setBounds(withBorders(split.skoura, borders));
    shared = { before, given: main.getBounds() };
    return withBorders(split.notes, borders);
  }

  // Notes closed: Skoura's usual minimum again, and its earlier place when
  // it is still where it was put.
  function giveScreenBack() {
    if (!shared) return;
    const { before, given } = shared;
    shared = null;
    const main = mainWindow();
    holdMainPlace(false);
    if (!isLive(main)) return;
    main.setMinimumSize(MIN_WINDOW_SIZE.width, MIN_WINDOW_SIZE.height);
    if (main.isMinimized() || main.isFullScreen() || main.isMaximized()) return;
    const now = main.getBounds();
    const untouched = ["x", "y", "width", "height"].every((key) => Math.abs(now[key] - given[key]) <= 2);
    if (untouched) {
      main.setBounds(before.bounds);
      if (before.maximized) main.maximize();
    } else if (now.width < MIN_WINDOW_SIZE.width) {
      const area = screen.getDisplayMatching(now).workArea;
      const width = Math.min(MIN_WINDOW_SIZE.width, area.width);
      const x = Math.max(area.x, Math.min(now.x, area.x + area.width - width));
      main.setBounds({ ...now, x, width });
    }
  }

  function placement() {
    const primary = screen.getPrimaryDisplay();
    const displays = [primary, ...screen.getAllDisplays().filter((display) => display.id !== primary.id)];
    const saved = readWindowState(stateFile(), undefined, NOTES_MIN_SIZE);
    if (saved) {
      return windowOptionsFor(saved, displays.map((display) => display.workArea), { minSize: NOTES_MIN_SIZE, defaultSize: NOTES_DEFAULT_SIZE });
    }
    const main = mainWindow();
    const bounds = isLive(main) ? main.getBounds() : null;
    const display = bounds ? screen.getDisplayMatching(bounds) : primary;
    return firstPlace(bounds, display.workArea);
  }

  function create() {
    const half = shareScreen();
    const place = half ? { ...half, maximized: false } : placement();
    const made = new BrowserWindow({
      show: false,
      ...(place.x !== undefined ? { x: place.x, y: place.y } : {}),
      width: place.width,
      height: place.height,
      minWidth: NOTES_MIN_SIZE.width,
      minHeight: NOTES_MIN_SIZE.height,
      backgroundColor: backgroundColor(),
      title: NOTES_TITLE,
      icon: NOTES_ICON,
      autoHideMenuBar: true,
      webPreferences: {
        preload: NOTES_PRELOAD,
        partition: NOTES_PARTITION,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        devTools
      }
    });
    window = made;
    // Set again the way Skoura's half was: a new window's size is read a
    // little differently (a few pixels short at the bottom).
    if (half) made.setBounds(half);
    if (place.maximized) made.maximize();
    rememberWindowState(made, stateFile(), {
      minSize: NOTES_MIN_SIZE,
      placed: place.x !== undefined ? { x: place.x, y: place.y, width: place.width, height: place.height } : null
    });
    guard(made.webContents, NOTES_ENTRY);
    // The page's own title stays the window's.
    made.on("page-title-updated", (event) => event.preventDefault());
    made.once("ready-to-show", () => {
      if (!isLive(made)) return;
      made.show();
      made.focus();
    });
    // X: the page saves first, then the window closes.
    made.on("close", (event) => {
      if (made.notesSaved) return;
      event.preventDefault();
      close();
    });
    // Its page gone (a crash, or killed): nothing more can be saved, so it
    // closes, and Skoura's own Notes reads what was saved.
    made.webContents.on("render-process-gone", () => { close(); });
    made.on("closed", () => {
      if (window === made) window = null;
      closing = null;
      giveScreenBack();
      onChange(false);
    });
    made.loadFile(NOTES_ENTRY);
    onChange(true);
    return made;
  }

  // Opens it, or brings it forward when it is open.
  function open() {
    if (isLive(window)) {
      if (window.isMinimized()) window.restore();
      window.show();
      window.focus();
      return window;
    }
    return create();
  }

  // Saves its page, then closes it. Resolves once it is gone. A page that
  // doesn't answer in time (hung) is closed anyway, at once: whatever it
  // sends after that is refused, as it no longer comes from Notes' window.
  function close() {
    if (!isLive(window)) return Promise.resolve(false);
    if (closing) return closing;
    const target = window;
    closing = new Promise((resolve) => {
      target.once("closed", () => resolve(true));
      let timer = null;
      const waited = new Promise((done) => { timer = setTimeout(() => done("late"), saveWait); });
      Promise.race([askToSave(target).then(() => "saved", () => "saved"), waited])
        .then((how) => {
          clearTimeout(timer);
          if (!isLive(target)) return;
          target.notesSaved = true;
          if (how === "late" || target.webContents.isCrashed()) target.destroy();
          else target.close();
        });
    });
    return closing;
  }

  return {
    open,
    close,
    isOpen: () => isLive(window),
    window: () => (isLive(window) ? window : null),
    // Whether an IPC message came from its page.
    isSender: (sender) => isLive(window) && sender === window.webContents
  };
}

module.exports = {
  NOTES_ENTRY,
  NOTES_PRELOAD,
  NOTES_PARTITION,
  NOTES_TITLE,
  NOTES_MIN_SIZE,
  NOTES_DEFAULT_SIZE,
  HALF_MIN_WIDTH,
  firstPlace,
  halves,
  withBorders,
  createNotesWindow
};
