"use strict";

const assert = require("assert");
const { EventEmitter } = require("events");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");
const {
  startupIntent,
  attachNavigationGuards,
  createWindowLifecycle,
  presentNotification,
  createBackgroundForwarder,
  createQuitHandler,
  createGracefulBeforeQuit,
  writeAtomicJsonFile,
  removeTemporaryFiles,
  createSnapshotWriter
} = require("../src/main/lifecycle");
const Module = require("module");
const {
  normaliseAppPreferences,
  readAppPreferences,
  writeAppPreferences
} = require("../src/main/app-preferences");
const {
  normaliseWindowState,
  windowOptionsFor,
  readWindowState,
  writeWindowState,
  rememberWindowState
} = require("../src/main/window-state");

function fakeWindow() {
  const sent = [];
  return {
    hidden: false,
    shown: false,
    focused: false,
    restored: false,
    minimized: false,
    destroyed: false,
    webContents: { send: (channel, value) => sent.push([channel, value]) },
    isDestroyed() { return this.destroyed; },
    isMinimized() { return this.minimized; },
    restore() { this.restored = true; this.minimized = false; },
    show() { this.shown = true; },
    focus() { this.focused = true; },
    hide() { this.hidden = true; },
    sent
  };
}

// Startup intent: a login launch stays hidden, a normal launch opens the app.
assert.deepEqual(startupIntent(["electron", ".", "--hidden"]), { hidden: true, showWindow: false });
assert.deepEqual(startupIntent(["electron", "."]), { hidden: false, showWindow: true });

// Tray close and reopen: closing hides instead of destroying; reopen restores focus.
let activeWindow = fakeWindow();
let backgroundNotices = 0;
let createdWindows = 0;
const lifecycle = createWindowLifecycle({
  getWindow: () => activeWindow,
  setWindow: (value) => { activeWindow = value; },
  createWindow: () => { createdWindows += 1; activeWindow = fakeWindow(); return activeWindow; },
  isQuitting: () => false,
  onBackgroundClose: () => { backgroundNotices += 1; }
});
let prevented = false;
assert.equal(lifecycle.close(activeWindow, { preventDefault: () => { prevented = true; } }), true);
assert.equal(prevented, true);
assert.equal(activeWindow.hidden, true);
assert.equal(backgroundNotices, 1);
activeWindow.minimized = true;
lifecycle.show();
assert.equal(activeWindow.restored, true);
assert.equal(activeWindow.shown, true);
assert.equal(activeWindow.focused, true);
activeWindow.destroyed = true;
lifecycle.show();
assert.equal(createdWindows, 1, "A destroyed window is recreated from the tray action.");
const oldWindow = activeWindow;
lifecycle.closed(oldWindow);
assert.equal(activeWindow, null);

// Disabling background mode lets the native close proceed and requests a full
// quit instead of hiding a now-inaccessible window in the tray.
activeWindow = fakeWindow();
let foregroundCloseQuit = 0;
let foregroundClosePrevented = false;
const foregroundLifecycle = createWindowLifecycle({
  getWindow: () => activeWindow,
  setWindow: (value) => { activeWindow = value; },
  createWindow: () => activeWindow,
  isQuitting: () => false,
  shouldKeepRunning: () => false,
  onQuitFromClose: () => { foregroundCloseQuit += 1; }
});
assert.equal(foregroundLifecycle.close(activeWindow, { preventDefault: () => { foregroundClosePrevented = true; } }), true);
assert.equal(foregroundClosePrevented, true, "Background-off close waits for the quit, so the page can save first.");
assert.equal(activeWindow.hidden, false);
assert.equal(foregroundCloseQuit, 1);

// Notifications: unsupported platforms do nothing; supported notifications wire clicks.
class FakeNotification extends EventEmitter {
  static supported = true;
  static isSupported() { return this.supported; }
  constructor(options) { super(); this.options = options; FakeNotification.last = this; }
  show() { this.shown = true; }
}
let notificationClicks = 0;
assert.equal(presentNotification(FakeNotification, { title: "Study", body: "Kana" }, () => {
  notificationClicks += 1;
}), true);
assert.equal(FakeNotification.last.shown, true);
FakeNotification.last.emit("click");
assert.equal(notificationClicks, 1);
FakeNotification.supported = false;
assert.equal(presentNotification(FakeNotification, { title: "No-op" }), false);
FakeNotification.supported = true;

// Suspend and resume are forwarded with stable timestamps only while a live window exists.
activeWindow = fakeWindow();
let timestamp = 100;
const background = createBackgroundForwarder(() => activeWindow, () => ++timestamp);
assert.equal(background.tick(), true);
assert.equal(background.suspend(), true);
assert.equal(background.resume(), true);
assert.deepEqual(activeWindow.sent, [
  ["background-tick", 101],
  ["system-suspend", 102],
  ["system-resume", 103]
]);
activeWindow.destroyed = true;
assert.equal(background.resume(), false);

// The in-app Quit action acknowledges immediately, marks the lifecycle as
// quitting, then exits on the next turn so the IPC response is not interrupted.
let quitFlag = false;
let quitCalls = 0;
let scheduledQuit = null;
const quitHandler = createQuitHandler({
  app: { quit: () => { quitCalls += 1; } },
  setQuitting: (value) => { quitFlag = value; },
  schedule: (callback) => { scheduledQuit = callback; }
});
assert.deepEqual(quitHandler(), { ok: true });
assert.equal(quitFlag, true);
assert.equal(quitCalls, 0, "Quit is scheduled after the response.");
scheduledQuit();
assert.equal(quitCalls, 1);

// The first native quit waits for queued database work; the second pass exits
// only after resources have closed. Repeated quit signals share one close.
const gracefulQuitTest = (async () => {
  let resolveResourceClose;
  let resourceCloseCalls = 0;
  let finishQuitCalls = 0;
  let backgroundStopCalls = 0;
  const resourceClose = new Promise((resolve) => { resolveResourceClose = resolve; });
  const gracefulQuit = createGracefulBeforeQuit({
    setQuitting: (value) => { quitFlag = value; },
    stopBackgroundWork: () => { backgroundStopCalls += 1; },
    closeResources: () => { resourceCloseCalls += 1; return resourceClose; },
    finishQuit: () => { finishQuitCalls += 1; }
  });
  let preventedQuit = 0;
  gracefulQuit({ preventDefault: () => { preventedQuit += 1; } });
  gracefulQuit({ preventDefault: () => { preventedQuit += 1; } });
  assert.equal(resourceCloseCalls, 0, "resource closing starts on the promise turn");
  assert.equal(preventedQuit, 2, "quit is held while resource shutdown is pending");
  await Promise.resolve();
  assert.equal(resourceCloseCalls, 1, "repeated quit signals share one resource close");
  resolveResourceClose();
  await resourceClose;
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(finishQuitCalls, 1, "the native quit resumes after resources close");
  gracefulQuit({ preventDefault: () => { preventedQuit += 1; } });
  assert.equal(preventedQuit, 2, "the resumed native quit is not prevented");
  assert.equal(backgroundStopCalls, 3, "background work is stopped on every quit signal");
})();

// AnkiConnect: every request settles, even when the reply is too large, cut
// off or endless, and the review polls read only cards Anki changed in the window.
let ankiConnectTestsFinished = false;
process.on("exit", () => {
  if (ankiConnectTestsFinished) return;
  process.stderr.write("AnkiConnect client tests never finished: a request is still pending.\n");
  process.exitCode = 1;
});
(async () => {
  const http = require("http");
  const { createAnkiConnect, ANKI_CONNECT_TOO_LARGE } = require("../src/main/anki/connect");

  function startFakeAnkiConnect(handle) {
    const calls = [];
    const server = http.createServer((request, response) => {
      const parts = [];
      request.on("data", (data) => parts.push(data));
      request.on("end", () => {
        const { action, params } = JSON.parse(Buffer.concat(parts).toString("utf8"));
        calls.push({ action, params });
        handle(action, params, response);
      });
    });
    // Unreferenced so a regression that leaves a request pending fails the
    // run below rather than holding the test process open.
    server.unref();
    return new Promise((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve({
        calls,
        port: server.address().port,
        reads: (action) => calls.filter((call) => call.action === action).map((call) => call.params.cards),
        close: () => new Promise((done) => { server.closeAllConnections(); server.close(done); })
      }));
    });
  }
  function sendResult(response, result, error = null) {
    const body = JSON.stringify({ result, error });
    response.writeHead(200, { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) });
    response.end(body);
  }
  // A small in-memory collection: card id -> { mod (seconds), reviews (ms ids), infoBytes }.
  function fakeCollection(cards, { modTimeSupported = true } = {}) {
    return (action, params, response) => {
      if (action === "findCards") return sendResult(response, [...cards.keys()]);
      if (action === "cardsModTime") {
        if (!modTimeSupported) return sendResult(response, null, "unsupported action");
        return sendResult(response, params.cards.map((cardId) => ({ cardId, mod: cards.get(cardId).mod })));
      }
      if (action === "getReviewsOfCards") {
        return sendResult(response, Object.fromEntries(params.cards.map((cardId) => [
          cardId,
          cards.get(cardId).reviews.map((id) => ({ id, ease: 3, ivl: 1, lastIvl: 0, factor: 2500, time: 4000, type: cards.get(cardId).type ?? 1 }))
        ])));
      }
      if (action === "cardsInfo") {
        return sendResult(response, params.cards.map((cardId) => ({
          cardId,
          note: cards.get(cardId).noteId ?? cardId * 10,
          deckName: "Core",
          modelName: "Basic",
          fields: { Front: { value: `card ${cardId}` }, Back: { value: "x".repeat(cards.get(cardId).infoBytes || 0) } }
        })));
      }
      const noteForCard = (id) => cards.get(id).noteId ?? id * 10;
      if (action === "cardsToNotes") {
        return sendResult(response, [...new Set(params.cards.map(noteForCard))]);
      }
      if (action === "notesInfo") {
        return sendResult(response, params.notes.map((noteId) => ({
          noteId, tags: ["n5"], modelName: "Basic", cards: [...cards.keys()].filter((id) => noteForCard(id) === noteId)
        })));
      }
      return sendResult(response, null, "unsupported action");
    };
  }

  const answered = (reviews, extra = {}) => ({ reviews, mod: Math.floor(Math.max(...reviews) / 1000), ...extra });
  const T0 = Date.UTC(2026, 9, 13, 9, 0, 0);

  {
    const cards = new Map([
      [11, answered([T0 + 5000, T0 + 12000], { noteId: 100, type: 0 })],
      [12, answered([T0 + 10000], { noteId: 100, type: 0 })],
      [13, answered([T0 + 11000], { noteId: 200, type: 0 })],
      [14, answered([T0 - 500000], { noteId: 200, type: 1 })],
      [15, answered([T0 - 400000, T0 + 14000], { type: 0 })],
      [16, answered([T0 + 16000], { type: 1 })],
      [17, answered([T0 + 18000], { type: 0 })]
    ]);
    const fake = await startFakeAnkiConnect(fakeCollection(cards));
    try {
      const endedAt = T0 + 60000;
      const client = createAnkiConnect({ port: fake.port, now: () => endedAt });
      const reading = await client.ankiUniqueCardsReviewed(T0, endedAt, { newWords: true });
      assert.deepEqual([reading.available, reading.uniqueCards, reading.newWords], [true, 6, 2],
        `Repeated answers and sibling cards count once, while reviews of familiar notes do not count as new words: ${JSON.stringify(reading)}`);
      assert.deepEqual(fake.reads("getReviewsOfCards").at(-1), [14], "Older sibling history is checked");
      fake.calls.length = 0;
      assert.equal((await client.ankiUniqueCardsReviewed(T0, endedAt, { newWords: true })).newWords, 2);
      assert.ok(!fake.calls.some(({ action }) => ["cardsToNotes", "notesInfo"].includes(action)), "An unchanged set of new cards reuses its word count");
    } finally {
      await fake.close();
    }
  }
  // Transport: oversized, declared-oversized, cut-off and endless replies all settle.
  const transport = await startFakeAnkiConnect((action, _params, response) => {
    if (action === "streamTooMuch") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.write(`{"result":"${"x".repeat(4096)}`);
      response.end("\"}");
    } else if (action === "declareTooMuch") {
      response.writeHead(200, { "Content-Length": 8192 });
      response.end("x".repeat(8192));
    } else if (action === "cutOff") {
      response.writeHead(200, { "Content-Length": 500 });
      response.write("{\"result\":");
      setTimeout(() => response.socket.destroy(), 20);
    } else if (action === "trickle") {
      response.writeHead(200, { "Content-Type": "application/json" });
      const drip = setInterval(() => response.write(" "), 20);
      response.on("close", () => clearInterval(drip));
    } else if (action === "version") {
      sendResult(response, 6);
    } else {
      sendResult(response, null, "unsupported action");
    }
  });
  const client = createAnkiConnect({ port: transport.port, maxBytes: 1024, deadlineMs: 300, timeoutMs: 1000 });
  const settles = (action) => Promise.race([
    client.ankiConnectRequest(action),
    new Promise((_resolve, reject) => {
      setTimeout(() => reject(new Error(`AnkiConnect request "${action}" never settled`)), 3000).unref();
    })
  ]);
  assert.deepEqual(await settles("version"), { result: 6 });
  assert.deepEqual(await settles("nothing"), { error: "unsupported action" });
  assert.deepEqual(
    await settles("streamTooMuch"),
    { error: ANKI_CONNECT_TOO_LARGE },
    "a reply that grows past the limit settles with an error instead of hanging"
  );
  assert.deepEqual(await settles("declareTooMuch"), { error: ANKI_CONNECT_TOO_LARGE });
  assert.match((await settles("cutOff")).error, /partway/, "a dropped connection settles");
  assert.match((await settles("trickle")).error, /too long/, "a reply that never ends hits the deadline");
  await transport.close();
  const refused = await createAnkiConnect({ port: transport.port }).ankiConnectRequest("version");
  assert.deepEqual(refused, { error: "unavailable" }, "a closed port reads as AnkiConnect being unavailable");


  // Today's card count: only cards changed since the session start are read,
  // and a card Anki has not touched since the previous poll is not read again.
  {
    const cards = new Map([
      [1, answered([T0 - 3600000])],
      [2, answered([T0 - 7200000, T0 + 10000, T0 + 20000])],
      [3, answered([T0 + 15000])]
    ]);
    const fake = await startFakeAnkiConnect(fakeCollection(cards));
    let clock = T0 + 60000;
    const client = createAnkiConnect({ port: fake.port, now: () => clock });
    const poll = async () => {
      fake.calls.length = 0;
      const reading = await client.ankiUniqueCardsReviewed(T0, clock);
      return [reading.uniqueCards, reading.attempts];
    };

    assert.deepEqual(await poll(), [2, 3]);
    assert.deepEqual(fake.reads("getReviewsOfCards"), [[2, 3]], "a card last changed before the session is never read");
    assert.deepEqual(await poll(), [2, 3]);
    assert.deepEqual(fake.reads("getReviewsOfCards"), [], "an unchanged card is not read again");

    cards.set(3, answered([T0 + 15000, T0 + 70000]));
    clock = T0 + 80000;
    assert.deepEqual(await poll(), [2, 4], "a second answer is another attempt, not another card");
    assert.deepEqual(fake.reads("getReviewsOfCards"), [[3]]);

    // Two answers inside one clock second leave the modification time
    // unchanged, so a card read during that second is read again next time.
    cards.set(4, answered([T0 + 80100]));
    clock = T0 + 80500;
    assert.deepEqual(await poll(), [3, 5]);
    cards.get(4).reviews.push(T0 + 80900);
    clock = T0 + 85000;
    assert.deepEqual(await poll(), [3, 6]);
    assert.deepEqual(fake.reads("getReviewsOfCards"), [[4]]);
    await fake.close();

    // AnkiConnect builds without cardsModTime still count correctly by reading every card.
    const legacy = await startFakeAnkiConnect(fakeCollection(cards, { modTimeSupported: false }));
    const legacyReading = await createAnkiConnect({ port: legacy.port }).ankiUniqueCardsReviewed(T0, T0 + 85000);
    assert.deepEqual([legacyReading.uniqueCards, legacyReading.attempts], [3, 6]);
    assert.deepEqual(legacy.reads("getReviewsOfCards"), [[1, 2, 3, 4]]);
    await legacy.close();
  }

  // Session capture: reads only changed cards, and a capped reply is cut in
  // time order with completeThrough, so the rest can be read by a later call.
  {
    const cards = new Map([
      [1, answered([T0 + 10000, T0 + 20000])],
      [2, answered([T0 + 15000])],
      [3, answered([T0 + 30000])],
      [9, answered([T0 - 7200000])]
    ]);
    const fake = await startFakeAnkiConnect(fakeCollection(cards));
    const client = createAnkiConnect({ port: fake.port, maxSessionCards: 2 });
    const first = await client.ankiSessionReviews(T0, T0 + 60000);
    assert.equal(first.available, true);
    assert.equal(first.truncated, true);
    assert.equal(first.completeThrough, T0 + 20000);
    assert.deepEqual(first.reviews.map((review) => [review.cardId, review.reviewId]), [
      [1, T0 + 10000], [2, T0 + 15000], [1, T0 + 20000]
    ]);
    assert.deepEqual(first.cards.map((card) => card.cardId), [1, 2]);
    assert.ok(!fake.reads("getReviewsOfCards").flat().includes(9), "a card untouched in the window is not read");

    const rest = await client.ankiSessionReviews(first.completeThrough, T0 + 60000);
    assert.equal(rest.truncated, false);
    assert.equal(rest.completeThrough, undefined);
    assert.deepEqual(
      rest.reviews.filter((review) => review.reviewId > first.completeThrough).map((review) => [review.cardId, review.reviewId]),
      [[3, T0 + 30000]]
    );
    await fake.close();
  }

  // Card details come in small batches, and a batch that is still too large
  // is split. One card too large on its own keeps its reviews, without details.
  {
    const many = new Map(Array.from({ length: 45 }, (_, index) => [index + 1, answered([T0 + 1000 + index])]));
    const manyFake = await startFakeAnkiConnect(fakeCollection(many));
    const manyDetail = await createAnkiConnect({ port: manyFake.port }).ankiSessionReviews(T0, T0 + 60000);
    assert.equal(manyDetail.cards.length, 45);
    assert.ok(manyFake.reads("cardsInfo").every((batch) => batch.length <= 20), "cardsInfo batches stay small");
    await manyFake.close();

    const heavy = new Map([
      [1, answered([T0 + 1000], { infoBytes: 1200 })],
      [2, answered([T0 + 2000], { infoBytes: 1200 })],
      [3, answered([T0 + 3000], { infoBytes: 1200 })],
      [4, answered([T0 + 4000], { infoBytes: 6000 })]
    ]);
    const heavyFake = await startFakeAnkiConnect(fakeCollection(heavy));
    const heavyDetail = await createAnkiConnect({ port: heavyFake.port, maxBytes: 3000 }).ankiSessionReviews(T0, T0 + 60000);
    assert.equal(heavyDetail.available, true, "an oversized card batch no longer fails the whole capture");
    assert.deepEqual(heavyDetail.cards.map((card) => card.cardId).sort(), [1, 2, 3]);
    assert.deepEqual(heavyDetail.reviews.map((review) => review.cardId), [1, 2, 3, 4]);
    await heavyFake.close();
  }

  ankiConnectTestsFinished = true;
  process.stdout.write("AnkiConnect client tests passed (oversized, cut-off and endless replies, change-only polling, paging)\n");
})().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});

// Navigation: the app entry file is allowed; web, sibling-file, and app-protocol jumps are blocked.
class FakeWebContents extends EventEmitter {
  setWindowOpenHandler(handler) { this.openHandler = handler; }
}
const webContents = new FakeWebContents();
const entryPath = path.resolve(__dirname, "../src/index.html");
attachNavigationGuards(webContents, entryPath);
assert.deepEqual(webContents.openHandler({ url: "https://example.com" }), { action: "deny" });
function navigationPrevented(url) {
  let blocked = false;
  webContents.emit("will-navigate", { preventDefault: () => { blocked = true; } }, url);
  return blocked;
}
assert.equal(navigationPrevented(pathToFileURL(entryPath).href), false);
assert.equal(navigationPrevented(`${pathToFileURL(entryPath).href}?view=anki-stats`), false);
assert.equal(navigationPrevented(pathToFileURL(path.resolve(__dirname, "unit.js")).href), true);
assert.equal(navigationPrevented("https://example.com"), true);
assert.equal(navigationPrevented("skoura://settings"), true);

// Single instance: a second launch hands off to the running app and does no
// startup work of its own. main.js is loaded against a stand-in electron
// module so the test sees exactly what each launch registers and starts.
function loadMainProcess({ hasLock }) {
  const calls = { quit: 0, whenReady: 0, appEvents: [], ipcChannels: [], schemes: [] };
  const app = {
    setPath() {},
    getPath: () => os.tmpdir(),
    disableHardwareAcceleration() {},
    setName() {},
    setAppUserModelId() {},
    requestSingleInstanceLock: () => hasLock,
    quit: () => { calls.quit += 1; },
    on: (name) => { calls.appEvents.push(name); },
    whenReady: () => {
      calls.whenReady += 1;
      return new Promise(() => {});
    }
  };
  const ipcMain = {
    handle: (channel) => calls.ipcChannels.push(channel),
    on: (channel) => calls.ipcChannels.push(channel)
  };
  const electronPath = require.resolve("electron");
  const mainPath = require.resolve("../src/main/main.js");
  const previous = require.cache[electronPath];
  const standIn = new Module(electronPath);
  standIn.filename = electronPath;
  standIn.loaded = true;
  const protocol = { registerSchemesAsPrivileged: (schemes) => calls.schemes.push(...schemes) };
  standIn.exports = { app, ipcMain, protocol };
  require.cache[electronPath] = standIn;
  delete require.cache[mainPath];
  try {
    require(mainPath);
  } finally {
    delete require.cache[mainPath];
    if (previous) require.cache[electronPath] = previous;
    else delete require.cache[electronPath];
  }
  return calls;
}
const secondLaunch = loadMainProcess({ hasLock: false });
assert.equal(secondLaunch.quit, 1, "A second launch quits.");
assert.equal(secondLaunch.whenReady, 0, "A second launch never schedules startup (database worker, tray, window).");
assert.deepEqual(secondLaunch.appEvents, [], "A second launch registers no app lifecycle handlers.");
assert.deepEqual(secondLaunch.ipcChannels, [], "A second launch registers no IPC handlers.");
const firstLaunch = loadMainProcess({ hasLock: true });
assert.equal(firstLaunch.quit, 0);
assert.equal(firstLaunch.whenReady, 1, "The first launch starts the app once Electron is ready.");
assert.ok(firstLaunch.appEvents.includes("second-instance"), "The first launch listens for later launches.");
assert.ok(firstLaunch.ipcChannels.includes("store-hydrate-sync"), "Hydration is registered before any page loads.");
assert.ok(firstLaunch.ipcChannels.includes("picture-files-sync"), "The picture list is registered before any page loads.");
// The pictures' own protocols get their privileges before "ready": the
// lesson pictures (picture-store.js) and the learner's own in notes
// (notes-pictures.js).
assert.deepEqual(firstLaunch.schemes, [
  { scheme: "skoura-picture", privileges: { standard: true, secure: true } },
  { scheme: "skoura-note-file", privileges: { standard: true, secure: true } }
], "The picture protocols are registered before Electron is ready.");

// Persistence: a complete file replaces the temporary file atomically and survives reread.
(async () => {
  await gracefulQuitTest;
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "skoura-main-process-"));
  const target = path.join(directory, "study-desk-data.json");
  const record = { schema: 1, savedAt: "2026-08-02T12:00:00.000Z", data: { theme: "dark" } };
  const written = await writeAtomicJsonFile(target, record, 4096);
  assert.equal(written.ok, true);
  assert.deepEqual(JSON.parse(await fs.readFile(target, "utf8")), record);
  await assert.rejects(fs.stat(`${target}.tmp`));
  const rejected = await writeAtomicJsonFile(target, { value: "x".repeat(5000) }, 128);
  assert.deepEqual(rejected, { ok: false, error: "too large" });
  assert.deepEqual(JSON.parse(await fs.readFile(target, "utf8")), record, "Rejected writes do not replace good data.");

  // Overlapping writes never share a temporary file.
  const temporaryNames = [];
  const namingIo = {
    writeFile: async (file) => { temporaryNames.push(file); },
    rename: async () => {},
    unlink: async () => {}
  };
  await Promise.all([
    writeAtomicJsonFile(target, record, 4096, namingIo),
    writeAtomicJsonFile(target, record, 4096, namingIo)
  ]);
  assert.equal(new Set(temporaryNames).size, 2, "Each write gets its own temporary file.");

  // A scanner briefly holding the file (EPERM, EBUSY) is retried; a lock that
  // never clears gives up and removes the temporary file; other errors fail fast.
  function renameIo(failures) {
    const io = { renames: 0, unlinks: 0 };
    io.writeFile = async () => {};
    io.unlink = async () => { io.unlinks += 1; };
    io.rename = async () => {
      const code = failures[io.renames];
      io.renames += 1;
      if (code) throw Object.assign(new Error(`rename failed: ${code}`), { code });
    };
    return io;
  }
  const scanned = renameIo(["EPERM", "EBUSY"]);
  assert.equal((await writeAtomicJsonFile(target, record, 4096, scanned, [0, 0, 0])).ok, true);
  assert.equal(scanned.renames, 3, "EPERM and EBUSY renames are retried.");
  const stuck = renameIo(["EBUSY", "EBUSY", "EBUSY", "EBUSY"]);
  assert.equal((await writeAtomicJsonFile(target, record, 4096, stuck, [0, 0])).ok, false);
  assert.equal(stuck.renames, 3, "Retries stop after the configured delays.");
  assert.equal(stuck.unlinks, 1, "A write that gives up removes its temporary file.");
  const missing = renameIo(["ENOENT"]);
  assert.equal((await writeAtomicJsonFile(target, record, 4096, missing, [0, 0])).ok, false);
  assert.equal(missing.renames, 1, "Errors a retry cannot fix are not retried.");

  // The save queue runs one write at a time and keeps only the newest waiting
  // snapshot; a caller whose snapshot was superseded gets the newer result.
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  const gates = [];
  const writtenValues = [];
  let running = 0;
  let mostRunning = 0;
  const writer = createSnapshotWriter(async (value) => {
    running += 1;
    mostRunning = Math.max(mostRunning, running);
    await new Promise((resolve) => gates.push(resolve));
    writtenValues.push(value);
    running -= 1;
    return { ok: true, value };
  });
  const firstSave = writer.write("a");
  const supersededSave = writer.write("b");
  const newestSave = writer.write("c");
  await settle();
  assert.equal(gates.length, 1, "Only one write runs at a time.");
  gates.shift()();
  assert.deepEqual(await firstSave, { ok: true, value: "a" });
  await settle();
  gates.shift()();
  assert.deepEqual(await supersededSave, { ok: true, value: "c" }, "A superseded snapshot reports the write that covered it.");
  assert.deepEqual(await newestSave, { ok: true, value: "c" });
  assert.deepEqual(writtenValues, ["a", "c"]);
  assert.equal(mostRunning, 1);

  // Deleting local data: pause() waits for the write already running, cancels
  // the waiting one, and refuses new writes until resume().
  const runningSave = writer.write("d");
  const waitingSave = writer.write("e");
  await settle();
  let paused = false;
  const pausing = writer.pause().then(() => { paused = true; });
  assert.equal((await waitingSave).ok, false, "A queued save is cancelled by pause.");
  await settle();
  assert.equal(paused, false, "pause waits for the write in progress.");
  gates.shift()();
  await pausing;
  assert.equal((await runningSave).ok, true);
  assert.equal((await writer.write("f")).ok, false, "No save starts while paused.");
  await settle();
  assert.equal(gates.length, 0);
  assert.deepEqual(writtenValues, ["a", "c", "d"]);
  writer.resume();
  const resumedSave = writer.write("g");
  await settle();
  gates.shift()();
  assert.deepEqual(await resumedSave, { ok: true, value: "g" });
  const throwing = createSnapshotWriter(async () => { throw new Error("disk full"); });
  assert.deepEqual(await throwing.write("x"), { ok: false, error: "disk full" });

  // On disk: twenty overlapping saves leave the newest complete snapshot and no
  // temporary files, and a save in progress when deletion starts cannot
  // recreate the file afterwards.
  const fileWriter = createSnapshotWriter((value) => writeAtomicJsonFile(target, value, 4096));
  const burst = await Promise.all(Array.from({ length: 20 }, (_, index) => (
    fileWriter.write({ schema: 1, data: { index: String(index) } })
  )));
  assert.ok(burst.every((result) => result.ok));
  assert.deepEqual(JSON.parse(await fs.readFile(target, "utf8")).data, { index: "19" });
  assert.deepEqual((await fs.readdir(directory)).filter((name) => name.endsWith(".tmp")), []);
  const lateSave = fileWriter.write({ schema: 1, data: { index: "late" } });
  await fileWriter.pause();
  await fs.rm(target, { force: true });
  assert.equal((await lateSave).ok, true);
  assert.equal((await fileWriter.write({ schema: 1, data: {} })).ok, false);
  await settle();
  await assert.rejects(fs.stat(target), "Deleted data stays deleted.");

  // Crash leftovers, including the old fixed ".tmp" name, are removed; other
  // files are left alone.
  await fs.writeFile(`${target}.tmp`, "old fixed name");
  await fs.writeFile(`${target}.123-456-7.tmp`, "crash leftover");
  await fs.writeFile(path.join(directory, "other.json.tmp"), "not ours");
  await removeTemporaryFiles(target);
  assert.deepEqual((await fs.readdir(directory)).filter((name) => name.endsWith(".tmp")), ["other.json.tmp"]);

  const preferencesFile = path.join(directory, "app-preferences.json");
  assert.deepEqual(normaliseAppPreferences(null), { keepRunningInTray: true });
  assert.deepEqual(readAppPreferences(preferencesFile), { keepRunningInTray: true });
  assert.deepEqual(writeAppPreferences(preferencesFile, { keepRunningInTray: false }), { keepRunningInTray: false });
  assert.deepEqual(readAppPreferences(preferencesFile), { keepRunningInTray: false });

  // The window reopens as it was left: size, place and maximized.
  const screens = [{ x: 0, y: 0, width: 1920, height: 1040 }, { x: 1920, y: 0, width: 1280, height: 984 }];
  const windowFile = path.join(directory, "window-state.json");
  assert.equal(readWindowState(windowFile), null, "no saved state on the first start");
  assert.deepEqual(windowOptionsFor(null, screens), { width: 1180, height: 760, maximized: false }, "the first start uses the default size");
  assert.deepEqual(writeWindowState(windowFile, { x: 120, y: 80, width: 1400, height: 900, maximized: false }),
    { x: 120, y: 80, width: 1400, height: 900, maximized: false });
  assert.deepEqual(windowOptionsFor(readWindowState(windowFile), screens), { x: 120, y: 80, width: 1400, height: 900, maximized: false }, "the saved place and size come back");
  assert.deepEqual(windowOptionsFor({ x: 2000, y: 50, width: 1100, height: 700, maximized: true }, screens),
    { x: 2000, y: 50, width: 1100, height: 700, maximized: true }, "a window on the second screen reopens there, maximized");
  assert.deepEqual(windowOptionsFor({ x: 2000, y: 50, width: 1100, height: 700 }, [screens[0]]),
    { width: 1100, height: 700, maximized: false }, "with that screen gone, it's centred on the main screen");
  assert.deepEqual(windowOptionsFor({ x: 0, y: 0, width: 3000, height: 2000 }, screens),
    { x: 0, y: 0, width: 1920, height: 1040, maximized: false }, "a size bigger than its screen is trimmed to it");
  assert.equal(windowOptionsFor({ x: 10, y: 10, width: 500, height: 300 }, screens).width, 1000, "never below the minimum size");
  assert.equal(normaliseWindowState({ width: "x" }), null, "a broken file is ignored");
  await fs.writeFile(windowFile, "{not json");
  assert.equal(readWindowState(windowFile), null);
  // Saved after a move or resize, and at once on close; the normal size is kept while maximized.
  const watched = new EventEmitter();
  let maximized = false;
  Object.assign(watched, {
    isDestroyed: () => false, isMinimized: () => false, isMaximized: () => maximized,
    getNormalBounds: () => ({ x: 300, y: 200, width: 1250, height: 820 })
  });
  const timers = [];
  rememberWindowState(watched, windowFile, { setTimer: (callback) => { timers.push(callback); return timers.length; }, clearTimer: () => {} });
  watched.emit("resize");
  timers.at(-1)();
  assert.deepEqual(readWindowState(windowFile), { x: 300, y: 200, width: 1250, height: 820, maximized: false }, "a resize is saved");
  maximized = true;
  watched.emit("close");
  assert.deepEqual(readWindowState(windowFile), { x: 300, y: 200, width: 1250, height: 820, maximized: true }, "closing saves at once, maximized with the normal size");
  // Notes' window: its own smallest size, and the size it was opened at kept
  // when Windows' scaling rounds it a few pixels, so it never creeps.
  const small = { width: 420, height: 520 };
  assert.equal(windowOptionsFor({ x: 10, y: 10, width: 300, height: 300 }, screens, { minSize: small }).width, 420, "a second window has its own smallest size");
  assert.deepEqual(windowOptionsFor(null, screens, { minSize: small, defaultSize: { width: 760, height: 860 } }).width, 760, "and its own first size");
  const rounded = new EventEmitter();
  let roundedBounds = { x: 40, y: 30, width: 640, height: 706 };
  Object.assign(rounded, { isDestroyed: () => false, isMinimized: () => false, isMaximized: () => false, getNormalBounds: () => roundedBounds });
  rememberWindowState(rounded, windowFile, { minSize: small, placed: { x: 40, y: 30, width: 640, height: 700 } });
  rounded.emit("close");
  assert.equal(readWindowState(windowFile, undefined, small).height, 700, "a few pixels of rounding keep the size it was opened at");
  roundedBounds = { x: 40, y: 30, width: 640, height: 760 };
  rounded.emit("close");
  assert.equal(readWindowState(windowFile, undefined, small).height, 760, "a real resize is kept");
  roundedBounds = { x: 40, y: 30, width: 640, height: 703 };
  rounded.emit("close");
  assert.equal(readWindowState(windowFile, undefined, small).height, 703, "after a real resize, every size is its own");
  await fs.rm(directory, { recursive: true, force: true });

  // Skoura Books carry いらすとや pictures, which may not be exported: no EPUB,
  // even with the file present and the catalogue asking for one.
  const { createReadingLibrary } = require("../src/main/reading-library");
  const shelf = await fs.mkdtemp(path.join(os.tmpdir(), "skoura-shelf-"));
  await fs.writeFile(path.join(shelf, "catalogue.json"), JSON.stringify([
    { id: 300001, title: "コンビニで あさごはん", level: "S", pages: 2, epub: true },
    { id: 100002, title: "動物たちを見てごらん", level: "beginner", pages: 2, epub: true }
  ]));
  for (const id of [300001, 100002]) {
    await fs.mkdir(path.join(shelf, String(id)));
    await fs.writeFile(path.join(shelf, String(id), "book.epub"), "epub");
  }
  const library = createReadingLibrary(shelf);
  const listed = await library.list();
  assert.equal(listed.find((book) => book.id === 300001)?.epub, undefined, "a Skoura Book is not offered as an EPUB");
  assert.equal(listed.find((book) => book.id === 100002)?.epub, true, "other books keep their EPUB");
  assert.equal(await library.epub(300001), null, "a Skoura Book's EPUB cannot be saved");
  assert.ok(await library.epub(100002), "another book's EPUB can be saved");
  await fs.rm(shelf, { recursive: true, force: true });

  // NPO Tadoku's books (ids under 100000) are not allowed inside the app: a
  // stale library never lists them, and the build check names them and any
  // folder the catalogue doesn't list.
  const { libraryProblems } = require("../src/main/reading-library");
  const staleShelf = await fs.mkdtemp(path.join(os.tmpdir(), "skoura-shelf-"));
  assert.deepEqual(libraryProblems(staleShelf), [], "an empty folder has nothing wrong");
  await fs.writeFile(path.join(staleShelf, "catalogue.json"), JSON.stringify([
    { id: 6447, title: "古い本", level: "S", pages: 2 },
    { id: 300001, title: "コンビニで あさごはん", level: "S", pages: 2 }
  ]));
  for (const id of [6447, 300001, 4155]) await fs.mkdir(path.join(staleShelf, String(id)));
  assert.deepEqual((await createReadingLibrary(staleShelf).list()).map((book) => book.id), [300001],
    "a book id under 100000 is never listed");
  assert.deepEqual(libraryProblems(staleShelf), [
    "book ids outside 100000–399999: 6447",
    "folders the catalogue doesn't list: 4155"
  ]);
  await fs.writeFile(path.join(staleShelf, "catalogue.json"), JSON.stringify([
    { id: 300001, title: "コンビニで あさごはん", level: "S", pages: 2 }
  ]));
  await fs.rm(path.join(staleShelf, "6447"), { recursive: true });
  await fs.rm(path.join(staleShelf, "4155"), { recursive: true });
  assert.deepEqual(libraryProblems(staleShelf), [], "a clean shelf passes");
  await fs.rm(staleShelf, { recursive: true, force: true });

  // Narration is made ahead of time: Ogg Opus for Skoura Books, WAV for older
  // ones, the learner's voice when the book has it, and none past the
  // narrated pages. The reader never says a page live.
  const voicedShelf = await fs.mkdtemp(path.join(os.tmpdir(), "skoura-shelf-"));
  await fs.writeFile(path.join(voicedShelf, "catalogue.json"), JSON.stringify([
    { id: 300011, title: "はじめまして", level: "S", pages: 3, narrationPages: 2, titlePage: true,
      narrationCredits: { female: "VOICEVOX:四国めたん, VOICEVOX:雨晴はう", male: "VOICEVOX:玄野武宏, VOICEVOX:雨晴はう" } },
    { id: 300001, title: "コンビニで あさごはん", level: "S", pages: 3, narrationPages: 2,
      narrationCredits: { female: "VOICEVOX:四国めたん" } }
  ]));
  await fs.mkdir(path.join(voicedShelf, "300011"));
  await fs.mkdir(path.join(voicedShelf, "300001"));
  for (const name of ["1.ogg", "1-male.ogg", "2.ogg", "3.ogg", "1.wav"]) await fs.writeFile(path.join(voicedShelf, "300011", name), name);
  await fs.writeFile(path.join(voicedShelf, "300001", "1.wav"), "old");
  const voiced = createReadingLibrary(voicedShelf);
  const voicedBooks = await voiced.list();
  assert.equal(voicedBooks.find((book) => book.id === 300011).titlePage, true, "a book with a title page says so");
  assert.equal("titlePage" in voicedBooks.find((book) => book.id === 300001), false);
  const said = async (id, page, voice) => {
    const clip = await voiced.audio(id, page, voice);
    return clip && [clip.source.slice(0, clip.source.indexOf(";")), Buffer.from(clip.source.split(",")[1], "base64").toString(), clip.credit];
  };
  assert.deepEqual(await said(300011, 1, "female"), ["data:audio/ogg", "1.ogg", "VOICEVOX:四国めたん, VOICEVOX:雨晴はう"], "Ogg before WAV");
  assert.deepEqual(await said(300011, 1, "male"), ["data:audio/ogg", "1-male.ogg", "VOICEVOX:玄野武宏, VOICEVOX:雨晴はう"]);
  assert.deepEqual(await said(300011, 2, "male"), ["data:audio/ogg", "2.ogg", "VOICEVOX:四国めたん, VOICEVOX:雨晴はう"], "a missing male clip falls back to the default narrator");
  assert.equal(await voiced.audio(300011, 3, "female"), null, "no narration past the narrated pages");
  assert.deepEqual(await said(300001, 1, "male"), ["data:audio/wav", "old", "VOICEVOX:四国めたん"], "an older book's WAV still plays");
  assert.equal("narrationText" in voiced, false, "there is no page text to say live");
  await fs.rm(voicedShelf, { recursive: true, force: true });
  process.stdout.write("Main-process integration tests passed (tray preference, startup, notifications, power, persistence, navigation)\n");
})().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});
