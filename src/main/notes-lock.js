"use strict";

// Notes is closed while a marked test or quiz is running: the SJP exam, the
// Kana Test, a Grammar unit test, a Grammar or Kanji lesson quiz. Practice
// rounds and reviews don't close it.
//
// The main process holds the lock, so a crashed or reloaded page doesn't
// open Notes again. Each test turns it on and off under its own name, and it
// stays on while any of them wants it. Turning it on hides Notes' own
// window at once (nothing in it can be seen from then on), then saves and
// closes it; while it is on the window can't be opened.
//
// settle(): Skoura's page has just loaded, so no test is on screen. Every
// name is let go except one still running somewhere else (a certification
// sitting is kept on Skoura's server); stillRunning(owner) says which.

const NOTES_LOCK_OWNERS = Object.freeze(["exam", "kana-test", "grammar-exam", "grammar-quiz", "kanji-quiz"]);

function createNotesLock({ hideNotes, closeNotes, onChange = () => {}, stillRunning = async () => false } = {}) {
  const owners = new Set();
  let closing = Promise.resolve();
  const locked = () => owners.size > 0;

  function changed(was) {
    if (was !== locked()) onChange(locked());
  }

  function shut() {
    try {
      hideNotes();
    } catch {
      // Already gone.
    }
    closing = Promise.resolve().then(closeNotes).catch(() => {});
    return closing;
  }

  async function set(owner, on) {
    if (!NOTES_LOCK_OWNERS.includes(owner)) return { ok: false, locked: locked() };
    const was = locked();
    if (on) owners.add(owner);
    else owners.delete(owner);
    changed(was);
    // Each time, in case: the window can't be open while it is on.
    if (on) await shut();
    return { ok: true, locked: locked() };
  }

  async function settle() {
    const was = locked();
    for (const owner of [...owners]) {
      let keep = true;
      try {
        keep = await stillRunning(owner);
      } catch {
        keep = true;
      }
      if (!keep) owners.delete(owner);
    }
    changed(was);
    return { ok: true, locked: locked() };
  }

  return {
    set,
    settle,
    isLocked: locked,
    owners: () => [...owners],
    // Waits for the window to be gone after the lock went on.
    closed: () => closing
  };
}

module.exports = { NOTES_LOCK_OWNERS, createNotesLock };
