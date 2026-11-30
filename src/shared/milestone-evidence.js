(function exposeMilestoneEvidence(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MilestoneEvidence = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  const VERSION = 1;
  const CHECK_SIZE = 25;
  const PASS_MARK = Math.ceil(CHECK_SIZE * 0.9);
  const DELAY_MS = 7 * 86400000;
  const ITEM_LIMITS = { kana: 208, grammar: 149, vocab: 2000 };
  const KANA_KEY = /^(hiragana|katakana):[ぁ-ゖァ-ヺ]{1,4}$/u;
  const CONTENT_ID = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;
  const stamp = (at) => Number.isSafeInteger(at) && at > 0 && at <= 8.64e15 ? at : 0;
  const object = (value) => value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const valid = (section, id) => typeof id === "string" && id.length <= 100
    && (section === "kana" ? KANA_KEY : CONTENT_ID).test(id)
    && !Object.hasOwn(Object.prototype, id) && id !== "prototype";

  function itemRows(value, section, read) {
    const rows = {};
    let size = 0;
    for (const [id, row] of Object.entries(object(value))) {
      if (!valid(section, id)) continue;
      const clean = read(object(row));
      if (!clean) continue;
      rows[id] = clean;
      size += 1;
      if (size >= ITEM_LIMITS[section]) break;
    }
    return rows;
  }

  function normalise(value) {
    const source = value?.version === VERSION ? value : {};
    const recovery = (section) => itemRows(source[section], section, (row) => {
      const flaggedAt = stamp(row.flaggedAt);
      if (!flaggedAt) return null;
      const recoveredAt = stamp(row.recoveredAt);
      return recoveredAt >= flaggedAt ? { flaggedAt, recoveredAt, estimated: row.estimated === true } : { flaggedAt };
    });
    const lastSeen = itemRows(source.vocab?.lastSeen, "vocab", (row) => (
      stamp(row.at) && typeof row.strong === "boolean" ? { at: row.at, strong: row.strong } : null
    ));
    const readChecks = (value, limit) => Object.fromEntries(Object.entries(object(value))
      .filter(([id, correct]) => Object.hasOwn(lastSeen, id) && typeof correct === "boolean").slice(0, limit));
    const best = source.vocab?.best;
    const checkedAt = stamp(best?.at);
    const bestChecks = readChecks(best?.checks, CHECK_SIZE);
    const validBest = checkedAt && Object.keys(bestChecks).length === CHECK_SIZE;
    return {
      version: VERSION,
      kana: recovery("kana"),
      grammar: recovery("grammar"),
      vocab: {
        lastSeen,
        checks: readChecks(source.vocab?.checks, CHECK_SIZE - 1),
        best: validBest ? { correct: Object.values(bestChecks).filter(Boolean).length, at: checkedAt, checks: bestChecks } : null
      }
    };
  }

  // Update a normalised draft. Imported current classifications can start a
  // cohort today. Only a cohort already observed weak can be marked rebuilt.
  function observeRecovery(record, section, id, { flagged, recovered, at, estimated = false } = {}) {
    if (!["kana", "grammar"].includes(section) || !valid(section, id) || !stamp(at)) return false;
    const rows = record[section];
    const entry = rows[id];
    if (!entry && flagged === true && Object.keys(rows).length < ITEM_LIMITS[section]) {
      rows[id] = { flaggedAt: at };
      return true;
    }
    if (!entry || entry.recoveredAt || flagged === true || recovered !== true || at < entry.flaggedAt) return false;
    rows[id] = { ...entry, recoveredAt: at, estimated: estimated === true };
    return true;
  }

  function seedStrongWords(record, ids, at) {
    if (!stamp(at)) return false;
    let changed = false;
    const seen = record.vocab.lastSeen;
    let size = Object.keys(seen).length;
    for (const id of ids) {
      if (size >= ITEM_LIMITS.vocab) break;
      if (!valid("vocab", id) || Object.hasOwn(seen, id)) continue;
      seen[id] = { at, strong: true };
      size += 1;
      changed = true;
    }
    return changed;
  }

  function observeWord(record, { id, at, previousPracticeAt, beforeStrong, afterStrong, firstPass, correct } = {}) {
    if (!valid("vocab", id) || !stamp(at) || typeof correct !== "boolean") return false;
    const vocab = record.vocab;
    const previous = vocab.lastSeen[id];
    if (previous?.at >= at || (!previous && !afterStrong && !beforeStrong)) return false;
    if (!previous && Object.keys(vocab.lastSeen).length >= ITEM_LIMITS.vocab) return false;
    // Every scored encounter resets the delay, including retries. Only the
    // first eligible first-pass result for each distinct word enters a set.
    vocab.lastSeen[id] = { at, strong: afterStrong === true };
    const lastPractice = Math.max(previous?.at || 0, stamp(previousPracticeAt));
    if (previous?.strong && beforeStrong === true && firstPass === true && at - lastPractice >= DELAY_MS
      && !Object.hasOwn(vocab.checks, id) && !(vocab.best?.correct >= PASS_MARK)) {
      vocab.checks[id] = correct;
      const results = Object.values(vocab.checks);
      if (results.length === CHECK_SIZE) {
        const correctCount = results.filter(Boolean).length;
        if (!vocab.best || correctCount > vocab.best.correct) vocab.best = { correct: correctCount, at, checks: vocab.checks };
        vocab.checks = {};
      }
    }
    return true;
  }

  function measure(value, { kanji = [], activity } = {}) {
    const record = normalise(value);
    const recovery = (rows) => {
      const recovered = rows.filter((row) => row.recoveredAt)
        .map(({ recoveredAt, estimated }) => ({ at: recoveredAt, estimated: estimated === true }))
        .sort((a, b) => a.at - b.at);
      return { collecting: rows.length === 0, flagged: rows.length, recovered };
    };
    return {
      kana: recovery(Object.values(record.kana)),
      grammar: recovery(Object.values(record.grammar)),
      kanji: recovery(kanji),
      vocab: {
        collecting: Object.keys(record.vocab.lastSeen).length === 0,
        checked: Object.keys(record.vocab.checks).length,
        correct: Object.values(record.vocab.checks).filter(Boolean).length,
        best: record.vocab.best ? { correct: record.vocab.best.correct, at: record.vocab.best.at } : null,
        qualifiedAt: record.vocab.best?.correct >= PASS_MARK ? record.vocab.best.at : 0
      },
      journey: {
        collecting: !activity?.lastDate,
        lastDate: activity?.lastDate || "",
        returnFrom: activity?.returnFrom || "",
        returnedOn: activity?.returnedOn || ""
      }
    };
  }

  return Object.freeze({ VERSION, CHECK_SIZE, DELAY_MS, normalise, observeRecovery, seedStrongWords, observeWord, measure });
});
