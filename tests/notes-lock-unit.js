"use strict";

// The Notes lock in the main process (src/main/notes-lock.js): one lock with
// a name per test, Notes' window hidden at once and then saved and closed,
// and a page that has just loaded letting go of every name except a test
// still running elsewhere (a certification sitting).

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { NOTES_LOCK_OWNERS, createNotesLock } = require("../src/main/notes-lock");

const tick = () => new Promise((resolve) => setImmediate(resolve));

async function run() {
  const log = [];
  let closeDone = null;
  const lock = createNotesLock({
    hideNotes: () => log.push("hide"),
    closeNotes: () => new Promise((resolve) => { log.push("close"); closeDone = resolve; }),
    onChange: (locked) => log.push(locked ? "on" : "off"),
    stillRunning: async (owner) => owner === "exam"
  });

  assert.deepEqual([...NOTES_LOCK_OWNERS].sort(), ["exam", "grammar-exam", "grammar-quiz", "kana-test", "kanji-quiz"]);
  assert.deepEqual(await lock.set("notes", true), { ok: false, locked: false }, "only a test's own name turns it on");
  assert.equal(lock.isLocked(), false);

  // On: hidden at once, then saved and closed; the answer waits for that.
  let answered = false;
  const turning = lock.set("kana-test", true).then((reply) => { answered = true; return reply; });
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(log, ["on", "hide", "close"], "Notes' window is hidden before it is asked to save");
  assert.equal(lock.isLocked(), true);
  assert.equal(answered, false, "the test waits until the window is gone");
  closeDone();
  assert.deepEqual(await turning, { ok: true, locked: true });

  // Two tests: on until both are off.
  log.length = 0;
  const second = lock.set("exam", true);
  await tick();
  closeDone();
  await second;
  assert.deepEqual(log, ["hide", "close"], "already on: no change heard, but the window is closed again");
  assert.deepEqual((await lock.set("kana-test", false)), { ok: true, locked: true }, "on while any test wants it");
  assert.deepEqual(lock.owners(), ["exam"]);

  // A page that has just loaded: the exam is still running elsewhere.
  log.length = 0;
  const third = lock.set("grammar-quiz", true);
  await tick();
  closeDone();
  await third;
  assert.deepEqual(await lock.settle(), { ok: true, locked: true });
  assert.deepEqual(lock.owners(), ["exam"], "settling lets go of the tests that ended with the page");
  assert.deepEqual(log, ["hide", "close"]);
  assert.deepEqual(await lock.set("exam", false), { ok: true, locked: false });
  assert.deepEqual(log, ["hide", "close", "off"]);

  // If whether it still runs can't be told, Notes stays closed.
  const unsure = createNotesLock({
    hideNotes: () => { throw new Error("gone"); },
    closeNotes: async () => { throw new Error("gone"); },
    stillRunning: async () => { throw new Error("offline"); }
  });
  await unsure.set("exam", true);
  assert.deepEqual(await unsure.settle(), { ok: true, locked: true }, "a failed check keeps the lock");
  const done = createNotesLock({ hideNotes() {}, closeNotes: async () => {}, stillRunning: async () => false });
  await done.set("exam", true);
  assert.deepEqual(await done.settle(), { ok: true, locked: false });

  // The wiring in the main process.
  const main = fs.readFileSync(path.join(__dirname, "..", "src", "main", "main.js"), "utf8");
  assert.match(main, /handleTrusted\("notes-window-open", \(\) => \{\s*if \(notesLock\.isLocked\(\)\) return NOTES_LOCKED;/, "the window can't be opened while it is on");
  assert.match(main, /if \(notesLock\.isLocked\(\)\) return NOTES_LOCKED;\s*let clean = null;/, "a section's Notes button can't open it either");
  assert.match(main, /handleTrusted\("notes-lock", /, "only Skoura's page sets the lock");
  assert.match(main, /handleTrusted\("exam-guard", async \(event, enabled\) => \{\s*if \(enabled === true\) \{\s*notesWindow\.window\(\)\?\.hide\(\);\s*await notesWindow\.close\(\)/, "the screen shield starts only once Notes' window is gone");
  assert.match(main, /if \(certificationOn && certification\.local\(\)\.inProgress\) void notesLock\.set\("exam", true\);/, "a sitting left open keeps Notes closed from start-up");

  // Each marked test turns it on; practice runs don't.
  const read = (file) => fs.readFileSync(path.join(__dirname, "..", "src", "renderer", file), "utf8");
  assert.match(read("exam-controller.js"), /const closeNotes = Boolean\(sitting && state === "practice"\);/);
  assert.match(read("kana-test-controller.js"), /NotesLock\.set\("kana-test", state === "practice"\)/);
  assert.match(read("grammar-exam-controller.js"), /NotesLock\?\.set\("grammar-exam", state === "practice" && Boolean\(exam\) && exam\.paper\.id !== engine\.RANDOM_ID\)/);
  assert.match(read("grammar-lessons-controller.js"), /NotesLock\?\.set\("grammar-quiz", state === "practice" && Boolean\(quiz\) && !isPracticeRun\(quiz\.kind\)\)/);
  assert.match(read("kanji-home-controller.js"), /const closeNotes = quizzing && view\.kind === "lesson";/);

  process.stdout.write("Notes lock tests passed.\n");
}

// A promise that never settles would end the run quietly: that is a failure.
let finished = false;
process.on("exit", (code) => {
  if (finished || code !== 0) return;
  process.stderr.write("Notes lock tests stopped part way.\n");
  process.exitCode = 1;
});
run().then(() => { finished = true; }, (error) => {
  finished = true;
  process.stderr.write(`${error.stack || error.message}\n`);
  process.exitCode = 1;
});
