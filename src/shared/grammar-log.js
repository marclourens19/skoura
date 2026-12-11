(function initGrammarLog(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GrammarLog = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // The personal grammar log holds the learner's OWN captured grammar points:
  // a pattern name, an example sentence they wrote, an optional note, where they
  // learned it, and a plain confidence flag. Everything here is user-authored,
  // so the app never asserts a grammar rule itself, and confidence is a two-way
  // flag ("fuzzy" or "solid"), never a fake mastery percentage the app has no
  // way to actually verify.
  //
  // Since 0.3.0 the log is only read: its entries move into Notes, one page
  // each (src/shared/notes-grammar-log.js), and the stored log is kept as it
  // was, so an older backup still restores and an older Skoura still has it.

  const CONFIDENCE = Object.freeze(["fuzzy", "solid"]);

  // The curated resources a captured point can be attributed to. "other" covers
  // anything off this list without forcing a taxonomy on the learner.
  const SOURCES = Object.freeze([
    { id: "skoura-lesson", label: "Skoura lesson" },
    { id: "skoura-library", label: "Dictionary" },
    { id: "cure-dolly", label: "Cure Dolly" },
    { id: "tae-kim", label: "Tae Kim's Guide" },
    { id: "tokini-andy", label: "ToKini Andy" },
    { id: "genki", label: "Genki" },
    { id: "immersion", label: "Immersion" },
    { id: "other", label: "Somewhere else" }
  ]);
  const SOURCE_IDS = new Set(SOURCES.map((source) => source.id));

  function cleanText(value, max) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, max);
  }

  function cleanMultiline(value, max) {
    return String(value == null ? "" : value).replace(/[ \t]+/g, " ").trim().slice(0, max);
  }

  function normaliseConfidence(value) {
    return CONFIDENCE.includes(value) ? value : "fuzzy";
  }

  function normaliseSource(value) {
    return SOURCE_IDS.has(value) ? value : "other";
  }

  // Reads a stored (or hand-edited) entry into a known shape, or null if it has
  // no pattern name, which is the one field an entry cannot be useful without.
  function normaliseEntry(value) {
    if (!value || typeof value !== "object") return null;
    const pattern = cleanText(value.pattern, 120);
    if (!pattern) return null;
    const createdAt = Number.isFinite(Number(value.createdAt)) ? Number(value.createdAt) : Date.now();
    const updatedAt = Number.isFinite(Number(value.updatedAt)) ? Number(value.updatedAt) : createdAt;
    return {
      id: cleanText(value.id, 60) || `g-${createdAt}-${Math.random().toString(36).slice(2, 8)}`,
      pattern,
      example: cleanMultiline(value.example, 500),
      note: cleanMultiline(value.note, 1000),
      source: normaliseSource(value.source),
      confidence: normaliseConfidence(value.confidence),
      createdAt,
      updatedAt
    };
  }

  // Newest first (by last update), so the log always opens on what the learner
  // touched most recently.
  function normaliseLog(value) {
    const list = Array.isArray(value) ? value : Array.isArray(value?.entries) ? value.entries : [];
    return list
      .map(normaliseEntry)
      .filter(Boolean)
      .sort((left, right) => right.updatedAt - left.updatedAt);
  }

  function makeEntry(input, now = Date.now()) {
    return normaliseEntry({
      id: `g-${now}-${Math.random().toString(36).slice(2, 8)}`,
      pattern: input?.pattern,
      example: input?.example,
      note: input?.note,
      source: input?.source,
      confidence: input?.confidence,
      createdAt: now,
      updatedAt: now
    });
  }

  // Adds a new entry or replaces an existing one by id, always returning a fresh
  // newest-first list. A replaced entry keeps its createdAt but bumps updatedAt.
  function upsertEntry(list, entry, now = Date.now()) {
    const clean = normaliseEntry(entry);
    if (!clean) return normaliseLog(list);
    const existing = normaliseLog(list);
    const index = existing.findIndex((item) => item.id === clean.id);
    if (index === -1) return normaliseLog([clean, ...existing]);
    const merged = { ...clean, createdAt: existing[index].createdAt, updatedAt: now };
    const next = existing.slice();
    next[index] = merged;
    return normaliseLog(next);
  }

  function removeEntry(list, id) {
    const target = cleanText(id, 60);
    return normaliseLog(list).filter((item) => item.id !== target);
  }

  // Case-insensitive search across the pattern, example and note. An empty query
  // returns everything, so the search box is a filter, not a gate.
  function searchEntries(list, query) {
    const needle = cleanText(query, 120).toLowerCase();
    const entries = normaliseLog(list);
    if (!needle) return entries;
    return entries.filter((entry) => (
      entry.pattern.toLowerCase().includes(needle)
      || entry.example.toLowerCase().includes(needle)
      || entry.note.toLowerCase().includes(needle)
    ));
  }

  function sourceLabel(id) {
    return SOURCES.find((source) => source.id === id)?.label || "Somewhere else";
  }

  return {
    CONFIDENCE,
    SOURCES,
    normaliseEntry,
    normaliseLog,
    makeEntry,
    upsertEntry,
    removeEntry,
    searchEntries,
    sourceLabel
  };
});
