(function initMilestoneLedger(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.MilestoneLedger = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // When each milestone was first earned. Milestones (achievements.js) are
  // worked out live from the learner's data, so before this record nothing
  // said when one was reached. A milestone, once in here, stays earned for its
  // level: nothing is ever removed, even if the skill later lapses.
  //
  // Saved under skoura-milestones-earned-v1:
  //   { version: 2,
  //     checked: { "<group>": legacyFirstCheckedAt },
  //     checkedRules: { "<id>": { at, ruleVersion, contentVersion } },
  //     earned: { "<milestone id>": { at, estimated, basis } } }
  //
  // Check each released rule version only when its data is loaded. If a rule
  // is already satisfied on its first check, the date is an estimate or an
  // "on or before" bound. A legacy group check covers only its original rules.
  //
  // Pure: the renderer passes in the evaluated milestones and the time.

  const VERSION = 2;
  const BASES = Object.freeze(["recorded", "first-check", "study-dates", "session-dates", "kana-sessions",
    "kanji-known-dates", "kanji-review-completed", "grammar-sessions", "grammar-notebook", "grammar-pass-dates",
    "n5-study-dates", "recovery-evidence", "anki-dates", "vocab-deck-dates"]);
  const MILESTONE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const GROUP_ID = /^[a-z]+$/;
  const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

  const isPlainObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
  const stamp = (value) => {
    if (typeof value !== "number" && typeof value !== "string") return 0;
    const number = Number(value);
    return Number.isFinite(number) && number > 0 && number <= 8.64e15 ? Math.round(number) : 0;
  };
  const hasRuleVersion = (value) => Number.isSafeInteger(value?.ruleVersion) && value.ruleVersion > 0
    && typeof value.contentVersion === "string" && MILESTONE_ID.test(value.contentVersion);

  function emptyRecord() {
    return { version: VERSION, checked: {}, checkedRules: {}, earned: {} };
  }

  function normalise(value) {
    const record = emptyRecord();
    const source = isPlainObject(value) ? value : {};
    Object.entries(isPlainObject(source.checked) ? source.checked : {}).forEach(([group, at]) => {
      if (GROUP_ID.test(group) && stamp(at)) record.checked[group] = stamp(at);
    });
    Object.entries(isPlainObject(source.checkedRules) ? source.checkedRules : {}).forEach(([id, row]) => {
      if (!MILESTONE_ID.test(id) || !hasRuleVersion(row) || !stamp(row.at)) return;
      record.checkedRules[id] = { at: stamp(row.at), ruleVersion: row.ruleVersion, contentVersion: row.contentVersion };
    });
    Object.entries(isPlainObject(source.earned) ? source.earned : {}).forEach(([id, row]) => {
      if (!MILESTONE_ID.test(id) || !isPlainObject(row) || !stamp(row.at)) return;
      record.earned[id] = {
        at: stamp(row.at),
        estimated: row.estimated === true,
        basis: BASES.includes(row.basis) ? row.basis : row.estimated === true ? "first-check" : "recorded"
      };
      if (row.basis === "recovery-evidence" && validEvidenceDate(row.dateKey)) record.earned[id].dateKey = row.dateKey;
    });
    return record;
  }

  // Adds every milestone newly found earned. `evaluated` is
  // Achievements.evaluateAchievements' list; `available` names the groups
  // whose data was loaded for that evaluation; `estimate` returns
  // { id: { at, basis } } and runs only for the first observation of an
  // already satisfied rule. Returns { record, added } with the ids in catalogue
  // order. The record passed in is not changed.
  function record(recordValue, evaluated, { now = Date.now(), available = [], estimate = () => ({}) } = {}) {
    const next = normalise(recordValue);
    const at = stamp(now);
    const added = [];
    if (!at) return { record: next, added };
    const groups = new Set((Array.isArray(available) ? available : []).filter((group) => GROUP_ID.test(group)));
    let estimates = null;
    (Array.isArray(evaluated) ? evaluated : []).forEach((item) => {
      if (item?.status !== "released" || !hasRuleVersion(item) || typeof item.id !== "string" || !MILESTONE_ID.test(item.id)
        || !groups.has(item.group) || Object.hasOwn(next.earned, item.id)) return;
      const previous = Object.hasOwn(next.checkedRules, item.id) ? next.checkedRules[item.id] : null;
      const sameRule = previous?.ruleVersion === item.ruleVersion && previous.contentVersion === item.contentVersion;
      const legacyAt = !previous && item.legacy === true && Object.hasOwn(next.checked, item.group)
        ? next.checked[item.group] : 0;
      const checkedAt = sameRule ? previous.at : legacyAt;
      const firstCheck = !checkedAt || checkedAt > at;
      next.checkedRules[item.id] = {
        at: firstCheck ? at : checkedAt, ruleVersion: item.ruleVersion, contentVersion: item.contentVersion
      };
      if (!item.unlocked) return;
      if (item.requiresProof) {
        const proof = storedRecoveryStamp(item.proof, at);
        if (!proof) return;
        next.earned[item.id] = proof;
      } else if (firstCheck) {
        if (!estimates) {
          const worked = estimate();
          estimates = isPlainObject(worked) ? worked : {};
        }
        const guess = Object.hasOwn(estimates, item.id) ? estimates[item.id] : null;
        const guessAt = Math.min(stamp(guess?.at), at);
        next.earned[item.id] = guessAt && BASES.includes(guess.basis)
          ? { at: guessAt, estimated: true, basis: guess.basis }
          : { at, estimated: true, basis: "first-check" };
      } else {
        next.earned[item.id] = { at, estimated: false, basis: "recorded" };
      }
      added.push(item.id);
    });
    return { record: next, added };
  }

  function earnedOf(recordValue, id) {
    const { earned } = normalise(recordValue);
    return Object.hasOwn(earned, id) ? earned[id] : null;
  }

  // ---- Estimates for milestones earned before the record existed -------------
  // Each takes dates the app already keeps. A date key counts as noon that day.

  function noonOf(dateKey) {
    if (!DATE_KEY.test(String(dateKey || ""))) return 0;
    const [year, month, day] = dateKey.split("-").map(Number);
    return new Date(year, month - 1, day, 12).getTime();
  }

  function validEvidenceDate(dateKey) {
    if (typeof dateKey !== "string" || !DATE_KEY.test(dateKey)) return false;
    const date = new Date(`${dateKey}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === dateKey;
  }

  function storedRecoveryStamp(proof, now) {
    const basis = "recovery-evidence";
    if (validEvidenceDate(proof?.dateKey)) {
      const dateKey = proof.dateKey;
      if (Date.parse(`${dateKey}T00:00:00`) > now) return null;
      return { at: Math.min(noonOf(dateKey), now), estimated: false, basis, dateKey };
    }
    const at = stamp(proof?.at);
    return at && at <= now ? { at, estimated: proof.estimated === true, basis } : null;
  }

  function uniqueSortedDates(dates) {
    return [...new Set((Array.isArray(dates) ? dates : []).filter((key) => DATE_KEY.test(String(key))))].sort();
  }

  function shift(dateKey, days) {
    const [year, month, day] = dateKey.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day + days));
    return date.toISOString().slice(0, 10);
  }

  // The date the nth different day was reached.
  function nthDate(dates, n) {
    const sorted = uniqueSortedDates(dates);
    return sorted.length >= n ? sorted[n - 1] : null;
  }

  // The last day of the first run of `length` consecutive days.
  function firstRunEnd(dates, length) {
    const sorted = uniqueSortedDates(dates);
    let run = 0;
    for (let index = 0; index < sorted.length; index += 1) {
      run = index > 0 && shift(sorted[index - 1], 1) === sorted[index] ? run + 1 : 1;
      if (run >= length) return sorted[index];
    }
    return null;
  }

  // The nth smallest time.
  function nthTime(times, n) {
    const sorted = (Array.isArray(times) ? times : []).map(stamp).filter(Boolean).sort((left, right) => left - right);
    return sorted.length >= n ? sorted[n - 1] : 0;
  }

  // The estimates the app's saved dates allow:
  //   studyDates: every date with study evidence (Profile's study days)
  //   sessionTimes: the end time of every recorded session (all sections)
  //   kanjiKnownAt: the first time each N5 kanji reached Known
  //   kanjiTotal: how many kanji the course has
  //   ankiDates: dates with an Anki session
  // Milestones these cannot date are left out (the record then uses the
  // first check).
  function estimates({
    studyDates = [], sessionTimes = [], kanjiKnownAt = [], kanjiTotal = 0, kanjiReviewCompletedAt = 0, grammar, journey, ankiDates = [], vocabDeck
  } = {}) {
    const result = {};
    const fromDate = (id, dateKey, basis) => { if (dateKey) result[id] = { at: noonOf(dateKey), basis }; };
    const fromTime = (id, at, basis) => { if (stamp(at)) result[id] = { at: stamp(at), basis }; };

    fromDate("consistency-first-five", nthDate(studyDates, 5), "study-dates");
    fromDate("consistency-seven-day-rhythm", firstRunEnd(studyDates, 7), "study-dates");
    fromDate("consistency-thirty-days", nthDate(studyDates, 30), "study-dates");
    fromTime("consistency-hundred-sessions", nthTime(sessionTimes, 100), "session-dates");

    // The Skoura N5 deck's log dates each of its milestones (vocab-srs.js milestoneFacts).
    if (vocabDeck) {
      fromTime("vocab-deck-first-card", vocabDeck.firstAt, "vocab-deck-dates");
      fromTime("vocab-deck-week", vocabDeck.weekAt, "vocab-deck-dates");
      Object.entries(vocabDeck.matureAt || {}).forEach(([step, at]) => fromTime(`vocab-mature-${step}`, at, "vocab-deck-dates"));
      fromTime("vocab-deck-known-all", vocabDeck.knownAllAt, "vocab-deck-dates");
    }

    fromTime("kanji-first-five", nthTime(kanjiKnownAt, 5), "kanji-known-dates");
    fromTime("kanji-first-twenty-five", nthTime(kanjiKnownAt, 25), "kanji-known-dates");
    fromTime("kanji-first-fifty", nthTime(kanjiKnownAt, 50), "kanji-known-dates");
    fromTime("kanji-first-seventy-five", nthTime(kanjiKnownAt, 75), "kanji-known-dates");
    fromTime("kanji-first-review-session", kanjiReviewCompletedAt, "kanji-review-completed");
    if (kanjiTotal > 0) fromTime("kanji-foundation-complete", nthTime(kanjiKnownAt, kanjiTotal), "kanji-known-dates");

    fromTime("grammar-first-lesson-passed", grammar?.firstLesson?.completedAt, "grammar-pass-dates");
    fromTime("grammar-all-lessons-completed", grammar?.everyLesson?.completedAt, "grammar-pass-dates");
    fromTime("grammar-three-fixed-papers", grammar?.fixedPapers?.completedAt, "grammar-pass-dates");
    grammar?.units?.forEach((unit, index) => {
      fromTime(`grammar-unit-${index + 1}-passed`, unit.completedAt, "grammar-pass-dates");
    });
    const firstDates = ["kana", "vocab", "kanji", "grammar"].map((section) => {
      const date = journey?.firstDates?.[section];
      fromDate(`n5-first-${section}-session`, date, "n5-study-dates");
      return date;
    });
    if (firstDates.every(Boolean)) fromDate("n5-four-sections-started", firstDates.sort().at(-1), "n5-study-dates");
    for (const days of [5, 15, 30, 60, 100]) {
      fromDate(`n5-study-days-${days}`, nthDate(journey?.dates, days), "n5-study-dates");
    }
    fromDate("n5-balanced-week", journey?.balancedOn, "n5-study-dates");
    fromDate("anki-streak-30", firstRunEnd(ankiDates, 30), "anki-dates");
    return result;
  }

  return Object.freeze({
    VERSION,
    BASES,
    emptyRecord,
    normalise,
    record,
    earnedOf,
    estimates
  });
});
