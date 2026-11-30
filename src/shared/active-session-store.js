(function initActiveSessionStore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.ActiveSessionStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  const PRACTICE_KINDS = Object.freeze(["kana", "vocab", "kanji"]);
  const KINDS = Object.freeze([...PRACTICE_KINDS, "anki"]);

  // The single writer for the running task sessions that decide automatic task
  // completion. The sessions stay in four plain renderer globals
  // (activeKanaTask, activeVocabTask, activeKanjiTask, activeAnkiSession) so
  // every reader keeps working unchanged. `read` and `assign`, supplied by
  // state.js, are the only code that touches those bindings; everything that
  // starts, ticks, pauses, completes or drops a session goes through here.
  function createActiveSessionStore({ read, assign }) {
    function checkKind(kind) {
      if (!KINDS.includes(kind)) throw new TypeError(`Unknown active session kind: ${kind}`);
    }

    function get(kind) {
      checkKind(kind);
      return read(kind) || null;
    }

    function start(kind, session) {
      checkKind(kind);
      assign(kind, session);
      return session;
    }

    function clear(kind) {
      checkKind(kind);
      assign(kind, null);
    }

    // Any pointer or key press counts as activity for a practice timer that is
    // already running.
    function noteActivity(now = Date.now()) {
      PRACTICE_KINDS.forEach((kind) => {
        const session = get(kind);
        if (session && !session.completed && session.startedAt) session.lastActivityAt = now;
      });
    }

    // The first answer of a timed practice task starts its countdown. Returns
    // false when there is no session or it has already started.
    function beginTimer(kind, now = Date.now()) {
      const session = get(kind);
      if (!session || session.startedAt) return false;
      session.startedAt = now;
      session.activeElapsedMs = 0;
      session.lastTickAt = now;
      session.lastActivityAt = now;
      return true;
    }

    // Returning to a practice view picks the clock up from now.
    function prepareResume(kind, now = Date.now()) {
      const session = get(kind);
      if (!session) return null;
      session.activeElapsedMs = Math.max(0, Number(session.activeElapsedMs) || 0);
      session.lastTickAt = now;
      session.lastActivityAt = now;
      return session;
    }

    // Leaving a view stops the clock without ending the task.
    function markPaused(kind, now = Date.now()) {
      const session = get(kind);
      if (session) session.lastTickAt = now;
    }

    function markCompleted(kind) {
      const session = get(kind);
      if (session) session.completed = true;
      return session;
    }

    // After a relaunch a finished or malformed session is dropped. Time between
    // the final saved tick and this launch is unknown, so an app restart,
    // shutdown or sleep never counts as study time. Practice time resumes only
    // after the learner explicitly returns to practice; an Anki session keeps
    // running. Returns the session that survived, or null.
    function restore(kind, now = Date.now()) {
      const session = get(kind);
      if (session?.completed || !session?.taskId) {
        assign(kind, null);
        return null;
      }
      session.activeElapsedMs = Math.max(0, Number(session.activeElapsedMs) || 0);
      session.lastTickAt = now;
      if (kind !== "anki") session.lastActivityAt = 0;
      return session;
    }

    function markSuspended(now = Date.now()) {
      KINDS.forEach((kind) => {
        const session = get(kind);
        if (session) session.lastTickAt = now;
      });
    }

    function markResumed(now = Date.now()) {
      KINDS.forEach((kind) => {
        const session = get(kind);
        if (!session) return;
        session.lastTickAt = now;
        if (kind !== "anki") session.lastActivityAt = 0;
      });
    }

    // Normalises the running Anki session before its timer and card polling
    // (re)start.
    function prepareAnkiMount(now = Date.now()) {
      const session = get("anki");
      if (!session) return null;
      session.activeElapsedMs = Math.max(0, Number(session.activeElapsedMs) || 0);
      session.lastTickAt = now;
      session.reviewedCards = Math.max(0, Number(session.reviewedCards) || 0);
      if (session.countsNewWords) session.reviewedNewWords = Math.max(0, Number(session.reviewedNewWords) || 0);
      session.reviewAttempts = Math.max(0, Number(session.reviewAttempts) || 0);
      return session;
    }

    // Applies one AnkiConnect unique-card reading to the running Anki session.
    // Returns true when counting has just come back after being unavailable.
    function recordAnkiCardReading(reading) {
      const session = get("anki");
      if (!session) return false;
      if (!reading?.available || (session.countsNewWords && !Number.isFinite(reading.newWords))) {
        session.connectAvailable = false;
        return false;
      }
      const wasUnavailable = !session.connectAvailable;
      session.connectAvailable = true;
      session.reviewedCards = Math.max(0, Number(reading.uniqueCards) || 0);
      if (session.countsNewWords) session.reviewedNewWords = Math.max(0, reading.newWords);
      session.reviewAttempts = Math.max(0, Number(reading.attempts) || 0);
      return wasUnavailable;
    }

    return Object.freeze({
      get,
      start,
      clear,
      noteActivity,
      beginTimer,
      prepareResume,
      markPaused,
      markCompleted,
      restore,
      markSuspended,
      markResumed,
      prepareAnkiMount,
      recordAnkiCardReading
    });
  }

  return { KINDS, PRACTICE_KINDS, createActiveSessionStore };
});
