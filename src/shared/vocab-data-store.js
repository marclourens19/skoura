(function initVocabDataStore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VocabDataStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  const MAX_REPAIR_SESSIONS = 200;

  function isValidSession(saved) {
    return saved && typeof saved === "object" && Number.isFinite(Number(saved.startedAt));
  }

  function isPlainObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  // The single writer for the saved Vocab record (`vocabData`): the Anki repair
  // round, its settings, history and memory aids, and the word progress and
  // sessions under `foundation` that Vocab Practice keeps. The record stays in a
  // plain renderer global so every reader keeps working unchanged. It is null
  // until the Vocab feature first loads, so `read` and `assign`, supplied by
  // state.js, are the only code that touches the binding. The two normalisers
  // come from the Vocab engine and persistence.js and only run once the record
  // is loaded. Saving stays with the caller (saveVocabData), exactly as before.
  function createVocabDataStore({ read, assign, normaliseSettings, normaliseFoundation }) {
    function foundation() {
      return read().foundation;
    }

    // Builds the record from its local storage copy on the first Vocab load.
    function load(saved) {
      assign(isPlainObject(saved) ? saved : {});
      const record = read();
      record.settings = normaliseSettings(record.settings);
      record.foundation = normaliseFoundation(record.foundation);
      record.sessions = (Array.isArray(record.sessions) ? record.sessions : [])
        .filter(isValidSession)
        .slice(0, MAX_REPAIR_SESSIONS);
      if (!isPlainObject(record.memoryAids)) record.memoryAids = {};
      if (!record.active || typeof record.active !== "object") record.active = null;
    }

    // Every save rebuilds the foundation data and keeps the newest repair
    // sessions.
    function prepareForSave() {
      const record = read();
      record.settings = normaliseSettings(record.settings);
      record.foundation = normaliseFoundation(record.foundation);
      if (!isPlainObject(record.memoryAids)) record.memoryAids = {};
      record.sessions = (Array.isArray(record.sessions) ? record.sessions : [])
        .filter(isValidSession)
        .sort((left, right) => Number(right.startedAt) - Number(left.startedAt))
        .slice(0, MAX_REPAIR_SESSIONS);
    }

    function setRepairSettings(settings) {
      read().settings = settings;
    }

    function startRepairRound(round) {
      read().active = round;
    }

    // Keeps the running repair round resumable after a relaunch. Returns false
    // when no round is running.
    function recordRepairProgress({ queue, index, results, revealed }, now = Date.now()) {
      const active = read().active;
      if (!active) return false;
      active.queue = queue;
      active.index = index;
      active.results = results;
      active.revealed = revealed;
      active.updatedAt = now;
      return true;
    }

    function addRepairSession(session) {
      read().sessions.unshift(session);
    }

    function clearRepairRound() {
      read().active = null;
    }

    function setMemoryAid(key, aid) {
      read().memoryAids[key] = aid;
    }

    // Applies changes to the word's saved memory aid, which is new when the
    // word had none, and stores it under the word's key.
    function updateMemoryAid(key, aid, changes) {
      Object.assign(aid, changes);
      read().memoryAids[key] = aid;
    }

    function setFoundationWord(id, stats) {
      foundation().words[id] = stats;
    }

    function addFoundationSession(summary) {
      foundation().sessions.unshift(summary);
    }

    // Vocab Practice's set up: the words chosen and how a round runs
    // (vocab-practice.js normaliseSettings).
    function setWordPractice(settings) {
      read().wordPractice = settings;
    }

    return Object.freeze({
      load,
      prepareForSave,
      setRepairSettings,
      startRepairRound,
      recordRepairProgress,
      addRepairSession,
      clearRepairRound,
      setMemoryAid,
      updateMemoryAid,
      setFoundationWord,
      addFoundationSession,
      setWordPractice
    });
  }

  return { createVocabDataStore };
});
