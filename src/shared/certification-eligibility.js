(function exposeCertificationEligibility(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CertificationEligibility = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCertificationEligibility() {
  "use strict";

  // When the certification exam unlocks: the whole Skoura N5 course, each part reached at least once.
  // One lapse never takes it away again.
  //
  //   Kana     for each script, Hiragana / Katakana Complete (milestones) or
  //            the Kana Test passed for it (kana-test.js). The pass is kept in
  //            the test's own record, not as a milestone, so learners who
  //            finish kana by practice never see an award they can't earn.
  //   Vocab    every card of the Skoura N5 deck Mature (21 days or more) at
  //            least once, from the deck's own review log
  //   Kanji    Every N5 Kanji Known (milestone)
  //   Grammar  all 18 units passed and every lesson completed (milestones)
  //
  // Milestones are kept once earned (milestone-ledger.js), which is exactly
  // "at least once". This is checked on the learner's computer, so it can't
  // be proved to anyone: the server-marked exam is the real gate.

  const MATURE_DAYS = 21;
  const KANA = Object.freeze(["hiragana-complete", "katakana-complete"]);
  const KANJI = Object.freeze(["kanji-foundation-complete"]);
  const GRAMMAR_UNITS = Object.freeze(Array.from({ length: 18 }, (_, index) => `grammar-unit-${index + 1}-passed`));
  const GRAMMAR_LESSONS = "grammar-all-lessons-completed";

  // The deck cards that have been Mature at least once.
  function everMature(store, cardIds) {
    const ids = new Set(cardIds);
    const reached = new Set();
    (Array.isArray(store?.log) ? store.log : []).forEach((entry) => {
      if (ids.has(entry?.id) && Number(entry.interval) >= MATURE_DAYS) reached.add(entry.id);
    });
    Object.entries(store?.cards && typeof store.cards === "object" ? store.cards : {}).forEach(([id, card]) => {
      if (ids.has(id) && card?.state === "review" && Number(card.interval) >= MATURE_DAYS) reached.add(id);
    });
    return reached;
  }

  // earned(id) -> true if the milestone has been earned.
  // testedOut: { hiragana, katakana }, true for a script whose Kana Test was
  // passed. Returns { eligible, parts: [{ id, name, done, have, need, detail }] };
  // the kana part also has how: { hiragana, katakana }, each "complete",
  // "tested" or null.
  function check({ earned, vocabStore, cardIds, testedOut }) {
    const has = (id) => Boolean(earned(id));
    const tested = testedOut && typeof testedOut === "object" ? testedOut : {};
    const way = (milestone, script) => (has(milestone) ? "complete" : tested[script] === true ? "tested" : null);
    const how = { hiragana: way(KANA[0], "hiragana"), katakana: way(KANA[1], "katakana") };
    const kanaHave = Object.values(how).filter(Boolean).length;
    const ids = Array.isArray(cardIds) ? cardIds : [];
    const mature = everMature(vocabStore, ids).size;
    const unitsHave = GRAMMAR_UNITS.filter(has).length;
    const lessons = has(GRAMMAR_LESSONS);
    const parts = [
      {
        id: "kana",
        name: "Kana",
        have: kanaHave,
        need: KANA.length,
        done: kanaHave === KANA.length,
        detail: "Hiragana Complete and Katakana Complete, or the Kana Test passed",
        how
      },
      {
        id: "vocab",
        name: "Vocab",
        have: mature,
        need: ids.length,
        done: ids.length > 0 && mature === ids.length,
        detail: "Every card in the Skoura N5 deck Mature at least once"
      },
      {
        id: "kanji",
        name: "Kanji",
        have: KANJI.filter(has).length,
        need: KANJI.length,
        done: KANJI.every(has),
        detail: "Every N5 kanji Known"
      },
      {
        id: "grammar",
        name: "Grammar",
        have: unitsHave + Number(lessons),
        need: GRAMMAR_UNITS.length + 1,
        done: unitsHave === GRAMMAR_UNITS.length && lessons,
        detail: "All 18 units passed, and every lesson completed"
      }
    ];
    return { eligible: parts.every((part) => part.done), parts };
  }

  return Object.freeze({ MATURE_DAYS, KANA, KANJI, GRAMMAR_UNITS, GRAMMAR_LESSONS, everMature, check });
});
