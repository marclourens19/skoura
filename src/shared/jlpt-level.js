(function initJlptLevel(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.JlptLevel = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // The JLPT level each record belongs to. A record's level comes from the
  // content it was made from, never from the sidebar's level switcher, which
  // could change halfway through a session. Every course Skoura teaches today
  // is N5, so every section answers "N5"; a section gains a row here when it
  // teaches a later level.
  //
  // Kana is N5 only: it has no content, rows or milestones at N4 and above.
  // Anki and Today are account-wide (the learner's own decks and tasks), so
  // they have no level.

  const LEVELS = Object.freeze(["N5", "N4", "N3", "N2", "N1"]);
  const DEFAULT_LEVEL = "N5";

  // The levels each levelled section teaches content for.
  const SECTION_LEVELS = Object.freeze({
    kana: Object.freeze(["N5"]),
    vocab: Object.freeze(["N5"]),
    kanji: Object.freeze(["N5"]),
    grammar: Object.freeze(["N5"])
  });
  const LEVELLED_SECTIONS = Object.freeze(Object.keys(SECTION_LEVELS));

  function isLevel(value) {
    return LEVELS.includes(value);
  }

  // A saved level, or the fallback. Records saved before levels existed were
  // all N5, so N5 is the fallback.
  function normaliseLevel(value, fallback = DEFAULT_LEVEL) {
    return isLevel(value) ? value : fallback;
  }

  // The level a section's current course teaches, or null for a section with
  // no level (Anki, Today) or one this version does not know.
  function sectionLevel(section) {
    return SECTION_LEVELS[section]?.[0] || null;
  }

  // The level a saved session or row belongs to.
  function levelOfRecord(record) {
    return normaliseLevel(record?.level);
  }

  // The levelled sections that teach content at a level.
  function sectionsAt(level) {
    return LEVELLED_SECTIONS.filter((section) => SECTION_LEVELS[section].includes(level));
  }

  // Whether a section can ever hold a record at a level, in this version or a
  // later one that teaches more. Kana is the one section bound to a level.
  function sectionAllowsLevel(section, level) {
    if (!isLevel(level)) return false;
    return section !== "kana" || level === "N5";
  }

  // The levels with any content in this version, easiest first.
  function taughtLevels() {
    return LEVELS.filter((level) => sectionsAt(level).length > 0);
  }

  // What learners see. The saved key stays "N5" everywhere (records,
  // milestones, storage, the server); Skoura's own level is Skoura Japanese
  // Proficiency, counting down like the JLPT: N5 → SJP-5 … N1 → SJP-1. Each
  // SJP level prepares learners for the matching JLPT level. Only SJP-5 is
  // taught now; SJP-4 to SJP-1 are planned.
  const SJP_NAMES = Object.freeze({ N5: "SJP-5", N4: "SJP-4", N3: "SJP-3", N2: "SJP-2", N1: "SJP-1" });

  function sjpName(level) {
    return SJP_NAMES[normaliseLevel(level)];
  }

  function isPlanned(level) {
    return isLevel(level) && sectionsAt(level).length === 0;
  }

  return Object.freeze({
    LEVELS,
    DEFAULT_LEVEL,
    SECTION_LEVELS,
    LEVELLED_SECTIONS,
    isLevel,
    normaliseLevel,
    sectionLevel,
    levelOfRecord,
    sectionsAt,
    sectionAllowsLevel,
    taughtLevels,
    SJP_NAMES,
    sjpName,
    isPlanned
  });
});
