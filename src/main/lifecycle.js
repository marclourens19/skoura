"use strict";

const fs = require("fs/promises");
const path = require("path");
const { fileURLToPath } = require("url");

function startupIntent(argv = []) {
  const hidden = Array.isArray(argv) && argv.includes("--hidden");
  return { hidden, showWindow: !hidden };
}

function isLiveWindow(window) {
  return Boolean(window && !window.isDestroyed());
}

function isAllowedNavigation(targetUrl, entryPath) {
  try {
    const parsed = new URL(String(targetUrl));
    if (parsed.protocol !== "file:") return false;
    return path.resolve(fileURLToPath(parsed)).toLowerCase()
      === path.resolve(entryPath).toLowerCase();
  } catch {
    return false;
  }
}

// A link the page may open in the browser: https on its normal port, on an
// approved host, with no user name or password in it. Returns the address
// to open, or null.
function approvedExternalUrl(rawUrl, allowedHosts) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl));
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || parsed.port !== "" || parsed.username || parsed.password) return null;
  return allowedHosts.has(parsed.hostname.toLowerCase()) ? parsed.href : null;
}

function attachNavigationGuards(webContents, entryPath) {
  webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  webContents.on("will-navigate", (event, targetUrl) => {
    if (!isAllowedNavigation(targetUrl, entryPath)) event.preventDefault();
  });
}

function createWindowLifecycle({
  getWindow,
  setWindow,
  createWindow,
  isQuitting,
  shouldKeepRunning = () => true,
  onQuitFromClose = () => {},
  onBackgroundClose = () => {}
}) {
  function show() {
    let window = getWindow();
    if (!isLiveWindow(window)) {
      window = createWindow({ show: true });
      return window;
    }
    if (window.isMinimized()) window.restore();
    window.show();
    window.focus();
    return window;
  }

  function close(window, event) {
    if (isQuitting()) return false;
    // Quitting from the window's X: the window stays until Skoura has
    // finished quitting (before-quit), so the page can still save its work.
    if (!shouldKeepRunning()) {
      event.preventDefault();
      onQuitFromClose();
      return true;
    }
    event.preventDefault();
    window.hide();
    onBackgroundClose();
    return true;
  }

  function closed(window) {
    if (getWindow() === window) setWindow(null);
  }

  return { show, close, closed };
}

function presentNotification(NotificationClass, options, onClick = () => {}) {
  if (!NotificationClass?.isSupported?.()) return false;
  const notification = new NotificationClass(options);
  notification.on("click", onClick);
  notification.show();
  return true;
}

function sendWindowEvent(getWindow, channel, timestamp = Date.now()) {
  const window = getWindow();
  if (!isLiveWindow(window)) return false;
  window.webContents.send(channel, timestamp);
  return true;
}

function createBackgroundForwarder(getWindow, now = Date.now) {
  return {
    tick: () => sendWindowEvent(getWindow, "background-tick", now()),
    suspend: () => sendWindowEvent(getWindow, "system-suspend", now()),
    resume: () => sendWindowEvent(getWindow, "system-resume", now())
  };
}

function createQuitHandler({ app, setQuitting, schedule = setImmediate }) {
  return () => {
    setQuitting(true);
    schedule(() => app.quit());
    return { ok: true };
  };
}

function createGracefulBeforeQuit({ setQuitting, stopBackgroundWork, closeResources, finishQuit }) {
  let finished = false;
  let closing = null;
  return (event) => {
    setQuitting(true);
    stopBackgroundWork();
    if (finished) return;
    event.preventDefault();
    if (closing) return;
    closing = Promise.resolve()
      .then(closeResources)
      .catch(() => {})
      .finally(() => {
        finished = true;
        finishQuit();
      });
  };
}

// Antivirus scanners and the Windows search indexer briefly hold newly written
// files open, so a rename onto the real file can fail with EPERM or EBUSY even
// though nothing is wrong. A few short retries ride that out.
const RETRYABLE_RENAME_CODES = new Set(["EPERM", "EBUSY", "EACCES"]);
const RENAME_RETRY_DELAYS_MS = [20, 50, 100, 200, 400, 800];
let temporaryFileCounter = 0;

async function renameWithRetry(io, from, to, delays) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      await io.rename(from, to);
      return;
    } catch (error) {
      if (attempt >= delays.length || !RETRYABLE_RENAME_CODES.has(error?.code)) throw error;
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
  }
}

async function writeAtomicJsonFile(target, record, maxBytes, io = fs, retryDelays = RENAME_RETRY_DELAYS_MS) {
  const text = JSON.stringify(record);
  if (Buffer.byteLength(text) > maxBytes) return { ok: false, error: "too large" };
  // Every write gets its own temporary file, so two writes can never
  // interleave inside one and rename a mixed snapshot into place.
  temporaryFileCounter += 1;
  const temporary = `${target}.${process.pid}-${Date.now()}-${temporaryFileCounter}.tmp`;
  try {
    await io.writeFile(temporary, text, "utf8");
    await renameWithRetry(io, temporary, target, retryDelays);
    return { ok: true, bytes: Buffer.byteLength(text) };
  } catch (error) {
    try { await io.unlink(temporary); } catch {}
    return { ok: false, error: error.message };
  }
}

// Temporary files left behind by a crash mid-write. Only safe to call while
// no write to the same target is running.
async function removeTemporaryFiles(target, io = fs) {
  const directory = path.dirname(target);
  const prefix = `${path.basename(target)}.`;
  let names = [];
  try {
    names = await io.readdir(directory);
  } catch {
    return;
  }
  await Promise.all(names
    .filter((name) => name.startsWith(prefix) && name.endsWith(".tmp"))
    .map((name) => io.unlink(path.join(directory, name)).catch(() => {})));
}

// Runs writes to one durable file strictly one at a time. Each value is a
// complete snapshot, so only the newest waiting one is kept: callers whose
// snapshot was superseded get the result of the newer write that covers them.
// pause() drops the waiting snapshot and resolves once any write already in
// progress has finished, so nothing can recreate the file while it is deleted.
function createSnapshotWriter(write) {
  let active = null;
  let waiting = null;
  let paused = false;

  function settle(callers, result) {
    callers.forEach((resolve) => resolve(result));
  }

  function pump() {
    if (active || paused || !waiting) return;
    const { value, callers } = waiting;
    waiting = null;
    active = Promise.resolve()
      .then(() => write(value))
      .catch((error) => ({ ok: false, error: error?.message || String(error) }))
      .then((result) => {
        active = null;
        settle(callers, result);
        pump();
      });
  }

  return {
    write(value) {
      if (paused) return Promise.resolve({ ok: false, error: "Saving is paused while local data is deleted." });
      return new Promise((resolve) => {
        if (waiting) {
          waiting.value = value;
          waiting.callers.push(resolve);
        } else {
          waiting = { value, callers: [resolve] };
        }
        pump();
      });
    },
    async pause() {
      paused = true;
      if (waiting) {
        settle(waiting.callers, { ok: false, error: "Saving was cancelled because local data is being deleted." });
        waiting = null;
      }
      while (active) await active;
    },
    resume() {
      paused = false;
    }
  };
}

module.exports = {
  startupIntent,
  isLiveWindow,
  isAllowedNavigation,
  approvedExternalUrl,
  attachNavigationGuards,
  createWindowLifecycle,
  presentNotification,
  sendWindowEvent,
  createBackgroundForwarder,
  createQuitHandler,
  createGracefulBeforeQuit,
  writeAtomicJsonFile,
  renameWithRetry,
  RENAME_RETRY_DELAYS_MS,
  removeTemporaryFiles,
  createSnapshotWriter
};
