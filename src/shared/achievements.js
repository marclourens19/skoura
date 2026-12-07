(function initAchievements(root, factory) {
  const common = typeof module === "object" && module.exports;
  const api = factory(
    common ? require("./milestone-catalogue") : root.MilestoneCatalogue,
    common ? require("./kana-data") : root.KanaData,
    common ? require("./kana-mastery") : root.KanaMastery
  );
  if (common) module.exports = api;
  if (root) root.Achievements = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (milestones, kanaData, kanaMastery) => {
  "use strict";

  // Milestones are earned, permanent markers of a real capability the learner
  // has actually reached, never points or currency. Each one resolves to a
  // { current, target } against facts gathered from the app's own data, so a
  // milestone can never be faked by grinding a proxy score: either you can read
  // all of hiragana quickly, or you have 360 words genuinely retained, or you
  // do not. They are permanent (a missed day never revokes one) which is what
  // keeps them free of streak-panic psychology.

  const GROUPS = Object.freeze([
    { id: "consistency", label: "Study consistency" },
    { id: "kana", label: "Kana" },
    { id: "vocab", label: "N5 Vocabulary" },
    { id: "kanji", label: "N5 Kanji Foundation" },
    { id: "grammar", label: "N5 Grammar" },
    { id: "reading", label: "Reading" },
    { id: "journey", label: "SJP-5 Journey" },
    { id: "anki", label: "Anki discipline" }
  ]);

  // The JLPT level each group's milestones belong to. Study consistency and
  // Anki discipline are account-wide, so they have none. A milestone, once
  // earned, stays earned for its level (milestone-ledger.js keeps the date).
  const GROUP_LEVELS = Object.freeze({
    consistency: null,
    kana: "N5",
    vocab: "N5",
    kanji: "N5",
    grammar: "N5",
    reading: "N5",
    journey: "N5",
    anki: null
  });

  const bool = (condition) => (condition ? 1 : 0);

  function kanaKeys(script, include = () => true) {
    return [...new Set(kanaData.ALL_KANA
      .filter((kana) => kana.script === script && include(kana))
      .map(kanaData.kanaKey))];
  }

  const hiraganaKeys = kanaKeys("hiragana");
  const katakanaKeys = kanaKeys("katakana");
  const allKanaKeys = [...hiraganaKeys, ...katakanaKeys];
  const hiraganaVowels = new Set("あいうえお");
  const katakanaVowels = new Set("アイウエオ");
  const kanaCohorts = {
    hiraganaVowels: kanaKeys("hiragana", (kana) => kana.category === "basic" && hiraganaVowels.has(kana.character)),
    hiraganaBasic: kanaKeys("hiragana", (kana) => kana.category === "basic"),
    hiraganaFull: hiraganaKeys,
    katakanaVowels: kanaKeys("katakana", (kana) => kana.category === "basic" && katakanaVowels.has(kana.character)),
    katakanaBasic: kanaKeys("katakana", (kana) => kana.category === "basic"),
    katakanaFull: katakanaKeys,
    bothScripts: hiraganaKeys.length && katakanaKeys.length ? allKanaKeys : []
  };

  function kanaAchievementProgress(progress) {
    const mastered = new Set(allKanaKeys.filter((id) => progress && Object.hasOwn(progress, id)
      && kanaMastery.isMastered(progress[id])));
    return Object.fromEntries(Object.entries(kanaCohorts).map(([cohort, keys]) => [
      cohort, { current: keys.filter((id) => mastered.has(id)).length, target: keys.length }
    ]));
  }

  // Retired with the old Vocab lessons: kept, without a rule, so
  // an award already earned still shows in the learner's history.
  function vocabRetentionMilestone(id, threshold, title = `${threshold.toLocaleString("en")} words retained`) {
    return {
      id,
      group: "vocab",
      title,
      description: `Retain ${threshold.toLocaleString("en")} vocabulary words with at least five correct answers and 80% accuracy per word.`
    };
  }

  // The Skoura N5 deck: words reach Mature at 21 days between reviews.
  function vocabMatureMilestone(threshold) {
    return {
      id: `vocab-mature-${threshold}`,
      group: "vocab",
      description: `Bring ${threshold.toLocaleString("en")} words to Mature in the Skoura N5 deck: 21 days or more between reviews.`,
      resolve: ({ vocab }) => ({ current: vocab.mature, target: vocab.total >= threshold ? threshold : 0 })
    };
  }

  function kanjiLevelMilestone(level) {
    return {
      id: `kanji-level-${level}-passed`,
      group: "kanji",
      description: `Reach stage V at least once with 90% of the kanji in level ${level}.`,
      resolve: ({ kanji }) => kanji.levels[level - 1] || {}
    };
  }

  function grammarSecureMilestone(id, threshold) {
    return {
      id,
      group: "grammar",
      description: `Make ${threshold === 1 ? "one grammar point" : `${threshold} grammar points`} Secure through practice on at least two days.`,
      resolve: ({ grammar }) => ({
        current: grammar.secure,
        target: grammar.total >= threshold ? threshold : 0
      })
    };
  }

  // A Reading milestone needs enough books on the shelf (of one level, when
  // given). Once the shelf is known and too small, the target is 0: the
  // milestone is unavailable and never recorded, as with Grammar above; an
  // award already earned stays. Until the shelf has loaded, the plain goal.
  function readingGoal(reading, current, target, level) {
    const shelf = reading.shelf;
    const onShelf = !shelf ? target : level === undefined ? shelf.total : shelf.byLevel?.[level];
    return { current, target: Number(onShelf) >= target ? target : 0 };
  }

  function recoveryProgress(evidence, target) {
    const recovered = Array.isArray(evidence?.recovered) ? evidence.recovered : [];
    const proof = recovered[target - 1];
    return {
      current: recovered.length, target, collecting: evidence?.collecting !== false,
      proof: proof && {
        at: proof.at,
        estimated: recovered.slice(0, target).some((entry) => entry.estimated)
      }
    };
  }

  // Order within a group is deliberate: easier, earlier milestones first, so the
  // list reads as a path rather than a random pile.
  const DEFINITIONS = Object.freeze([
    // -- Study consistency --------------------------------------------------
    {
      id: "consistency-first-five",
      group: "consistency",
      title: "Five Study Days",
      description: "Record Japanese study on five different days. Task evidence and completed practice sessions both count.",
      resolve: (f) => ({ current: f.consistency.studyDays, target: 5 })
    },
    {
      id: "consistency-seven-day-rhythm",
      group: "consistency",
      title: "Seven-Day Rhythm",
      description: "Study for seven consecutive days. Today or yesterday may be the most recent day in the active run.",
      resolve: (f) => ({ current: f.consistency.streakDays, target: 7 })
    },
    {
      id: "consistency-thirty-days",
      group: "consistency",
      title: "Thirty Study Days",
      description: "Build a record across thirty different study days. They do not need to be consecutive.",
      resolve: (f) => ({ current: f.consistency.studyDays, target: 30 })
    },
    {
      id: "consistency-hundred-sessions",
      group: "consistency",
      title: "One Hundred Sessions",
      description: "Complete one hundred recorded Kana, Vocabulary, Kanji, Grammar, or Anki sessions.",
      resolve: (f) => ({ current: f.consistency.totalSessions, target: 100 })
    },

    // -- Kana ----------------------------------------------------------------
    {
      id: "vowel-foundation",
      group: "kana",
      title: "Vowel Foundation",
      description: "Master あ・い・う・え・お. Each vowel needs at least 90% overall accuracy and an average response under two seconds.",
      resolve: (f) => f.kana.hiraganaVowels
    },
    {
      id: "hiragana-core",
      group: "kana",
      title: "Hiragana Core",
      description: `Master all ${kanaCohorts.hiraganaBasic.length} basic hiragana.`,
      resolve: (f) => f.kana.hiraganaBasic
    },
    {
      id: "hiragana-complete",
      group: "kana",
      title: "Hiragana Complete",
      description: "Master the full hiragana set, including voiced sounds and combinations.",
      resolve: (f) => f.kana.hiraganaFull
    },
    {
      id: "kana-katakana-vowels",
      group: "kana",
      description: "Master the five katakana vowels ア・イ・ウ・エ・オ.",
      resolve: (f) => f.kana.katakanaVowels
    },
    {
      id: "kana-katakana-core",
      group: "kana",
      description: `Master all ${kanaCohorts.katakanaBasic.length} basic katakana.`,
      resolve: (f) => f.kana.katakanaBasic
    },
    {
      id: "katakana-complete",
      group: "kana",
      title: "Katakana Complete",
      description: "Master the full katakana set, including voiced sounds and combinations.",
      resolve: (f) => f.kana.katakanaFull
    },
    {
      id: "kana-both-scripts",
      group: "kana",
      description: "Master both the complete hiragana set and the complete katakana set.",
      resolve: (f) => f.kana.bothScripts
    },
    {
      id: "under-two-seconds",
      group: "kana",
      title: "Under Two Seconds",
      description: "Finish a full 20-answer session averaging under two seconds a card. Proof of fluency, not just correctness."
    },

    {
      id: "kana-focus-recovery",
      group: "kana",
      description: "Master five kana that Skoura previously marked Needs focus.",
      resolve: ({ recovery }) => recoveryProgress(recovery.kana, 5)
    },

    // -- Vocabulary: the Skoura N5 deck --------------------------------------
    {
      id: "vocab-deck-first-card",
      group: "vocab",
      description: "Study your first card in the Skoura N5 deck.",
      resolve: ({ vocab }) => ({ current: Math.min(1, vocab.studied), target: vocab.total ? 1 : 0 })
    },
    {
      id: "vocab-deck-week",
      group: "vocab",
      description: "Study the Skoura N5 deck seven days in a row.",
      resolve: ({ vocab }) => ({ current: Math.min(7, vocab.bestRun), target: vocab.total ? 7 : 0 })
    },
    vocabMatureMilestone(50),
    vocabMatureMilestone(100),
    vocabMatureMilestone(250),
    vocabMatureMilestone(500),
    vocabMatureMilestone(1000),
    {
      id: "vocab-deck-known-all",
      group: "vocab",
      description: "Bring every word in the Skoura N5 deck to Known: 60 days or more between reviews.",
      resolve: ({ vocab }) => ({ current: vocab.known, target: vocab.total })
    },

    // -- Vocabulary: retired with the old lessons (history only) ------------
    vocabRetentionMilestone("vocab-retained-10", 10),
    vocabRetentionMilestone("vocab-first-50", 50, "First Fifty"),
    vocabRetentionMilestone("vocab-retained-100", 100),
    vocabRetentionMilestone("vocab-retained-250", 250),
    vocabRetentionMilestone("vocab-retained-500", 500),
    vocabRetentionMilestone("vocab-retained-750", 750),
    vocabRetentionMilestone("vocab-retained-1000", 1000),
    {
      id: "vocab-quarter",
      group: "vocab",
      title: "180 Words",
      description: "Master 180 words in the vocabulary collection."
    },
    {
      id: "vocab-half",
      group: "vocab",
      title: "360 Words",
      description: "Master 360 words in the vocabulary collection."
    },
    {
      id: "vocab-complete",
      group: "vocab",
      title: "Vocabulary Complete",
      description: "Retain every word in the N5 vocabulary collection."
    },
    {
      id: "vocab-first-lesson-completed",
      group: "vocab",
      title: "First lesson completed",
      description: "Finish a playable vocabulary lesson."
    },
    {
      id: "vocab-unit-1-completed",
      group: "vocab",
      title: "Unit 1 Meeting people completed",
      description: "Finish every lesson in Meeting people and pass the Unit 1 test."
    },
    {
      id: "vocab-kitchen",
      group: "vocab",
      title: "Fluent in the Kitchen",
      description: "Master every Food and drink word. A whole topic you can now actually talk about."
    },
    {
      id: "vocab-genki",
      group: "vocab",
      title: "Genki I Graduate",
      description: "Master every word across all twelve Genki I lessons."
    },

    {
      id: "vocab-delayed-recall",
      group: "vocab",
      title: "Returned words retained",
      description: "Recheck 25 Strong words after at least seven days away from each word. Get at least 23 right on the first try."
    },

    // -- N5 Kanji Foundation ------------------------------------------------
    {
      id: "kanji-first-five",
      group: "kanji",
      title: "First Five Known",
      description: "Bring five kanji to stage V in the Kanji course.",
      resolve: (f) => ({ current: f.kanji.known, target: 5 })
    },
    {
      id: "kanji-first-twenty-five",
      group: "kanji",
      title: "Twenty-Five Known",
      description: "Bring twenty-five N5 kanji to stage V.",
      resolve: (f) => ({ current: f.kanji.known, target: 25 })
    },
    {
      id: "kanji-first-fifty",
      group: "kanji",
      title: "Fifty Known",
      description: "Bring fifty N5 kanji to stage V, about half the course.",
      resolve: (f) => ({ current: f.kanji.known, target: 50 })
    },
    {
      id: "kanji-first-seventy-five",
      group: "kanji",
      description: "Bring 75 kanji in the course to Known (stage V) or higher.",
      resolve: (f) => ({ current: f.kanji.known, target: f.kanji.total >= 75 ? 75 : 0 })
    },
    {
      id: "kanji-foundation-complete",
      group: "kanji",
      title: "Every N5 Kanji Known",
      description: "Bring every N5 kanji in the course to stage V.",
      resolve: (f) => ({ current: f.kanji.known, target: f.kanji.total })
    },
    {
      id: "kanji-course-finished",
      group: "kanji",
      title: "N5 Kanji Finished",
      description: "Bring every radical, kanji and word reading in the course to Finished (stage IX).",
      resolve: (f) => ({ current: f.kanji.finished, target: f.kanji.items })
    },
    {
      id: "kanji-first-finished",
      group: "kanji",
      description: "Bring a kanji to Finished (stage IX).",
      resolve: (f) => ({ current: f.kanji.finishedKanji, target: f.kanji.total > 0 ? 1 : 0 })
    },
    ...[1, 2, 3, 4, 5].map(kanjiLevelMilestone),
    {
      id: "kanji-first-review-session",
      group: "kanji",
      description: "Finish every item in a scheduled Kanji review session.",
      resolve: (f) => ({ current: bool(f.kanji.reviewCompleted), target: f.kanji.items > 0 ? 1 : 0 })
    },

    {
      id: "kanji-lapse-recovery",
      group: "kanji",
      description: "Bring a kanji back to Known (stage V) after a scheduled review dropped it below Known.",
      resolve: ({ recovery }) => recoveryProgress(recovery.kanji, 1)
    },

    // -- N5 Grammar ----------------------------------------------------------
    {
      id: "grammar-first-round",
      group: "grammar",
      title: "Grammar in Context",
      description: "Finish the practice in your first grammar lesson and make choices from real sentence context."
    },
    {
      id: "grammar-first-repair",
      group: "grammar",
      title: "Recalled After a Mistake",
      description: "Answer a missed lesson question correctly when you practice it again."
    },
    {
      id: "grammar-first-lesson-passed",
      group: "grammar",
      description: "Pass the first lesson quiz on the topic particle は with at least 80%.",
      resolve: ({ grammar }) => grammar.firstLesson
    },
    grammarSecureMilestone("grammar-one-secure", 1),
    {
      id: "grammar-ten-secure",
      group: "grammar",
      title: "Ten Secure Patterns",
      description: "Build reliable first-pass evidence for ten grammar points across at least two study days.",
      resolve: (f) => ({ current: f.grammar.secure, target: 10 })
    },
    grammarSecureMilestone("grammar-twenty-five-secure", 25),
    grammarSecureMilestone("grammar-fifty-secure", 50),
    grammarSecureMilestone("grammar-hundred-secure", 100),
    {
      id: "grammar-foundation-secure",
      group: "grammar",
      title: "N5 Grammar Foundation",
      description: "Make every point in Skoura's N5 Grammar Foundation Secure through repeated practice in context.",
      resolve: (f) => ({ current: f.grammar.secure, target: f.grammar.total })
    },
    ...Array.from({ length: 18 }, (_, index) => ({
      id: `grammar-unit-${index + 1}-passed`,
      group: "grammar",
      description: `Pass the Unit ${index + 1} test with at least 60%.`,
      resolve: ({ grammar }) => grammar.units[index] || {}
    })),
    {
      id: "grammar-all-lessons-completed",
      group: "grammar",
      description: "Pass the quiz at the end of every N5 Grammar lesson.",
      resolve: ({ grammar }) => grammar.everyLesson
    },
    {
      id: "grammar-three-fixed-papers",
      group: "grammar",
      description: "Pass three different fixed papers in Exam Practice with at least 70% each.",
      resolve: ({ grammar }) => grammar.fixedPapers
    },
    {
      id: "grammar-first-point",
      group: "grammar",
      title: "First Grammar Point",
      description: "Capture your first grammar pattern in the notebook with a source you can return to."
    },
    {
      id: "grammar-five-examples",
      group: "grammar",
      title: "Five Written Examples",
      description: "Attach your own example sentence to five different grammar points."
    },
    {
      id: "grammar-solid-ten",
      group: "grammar",
      title: "Ten Solid Patterns",
      description: "Keep ten grammar points with your own example and mark them Solid after review."
    },
    {
      id: "grammar-notebook-twenty-five",
      group: "grammar",
      title: "Grammar Notebook",
      description: "Build a searchable notebook of twenty-five grammar points from your real study."
    },

    {
      id: "grammar-weak-points-rebuilt",
      group: "grammar",
      description: "Make five grammar points Secure after Skoura previously marked them Needs review.",
      resolve: ({ recovery }) => recoveryProgress(recovery.grammar, 5)
    },

    // -- Reading ------------------------------------------------------------
    {
      id: "reading-first-book",
      group: "reading",
      description: "Finish any book in Reading.",
      resolve: ({ reading }) => readingGoal(reading, reading.finished, 1)
    },
    {
      id: "reading-five-books",
      group: "reading",
      description: "Finish five different books in Reading.",
      resolve: ({ reading }) => readingGoal(reading, reading.finished, 5)
    },
    {
      id: "reading-ten-books",
      group: "reading",
      description: "Finish ten different books in Reading.",
      resolve: ({ reading }) => readingGoal(reading, reading.finished, 10)
    },
    {
      id: "reading-twenty-five-books",
      group: "reading",
      description: "Finish twenty-five different books in Reading.",
      resolve: ({ reading }) => readingGoal(reading, reading.finished, 25)
    },
    {
      id: "reading-five-level-s",
      group: "reading",
      description: "Finish five different Starter books.",
      resolve: ({ reading }) => readingGoal(reading, reading.finishedByLevel?.S, 5, "S")
    },
    {
      id: "reading-first-level-zero",
      group: "reading",
      description: "Finish a Level 1 book.",
      resolve: ({ reading }) => readingGoal(reading, reading.finishedByLevel?.["0"], 1, "0")
    },
    {
      id: "reading-five-level-zero",
      group: "reading",
      description: "Finish five different Level 1 books.",
      resolve: ({ reading }) => readingGoal(reading, reading.finishedByLevel?.["0"], 5, "0")
    },
    {
      id: "reading-first-level-one",
      group: "reading",
      description: "Finish a Level 2 book.",
      resolve: ({ reading }) => readingGoal(reading, reading.finishedByLevel?.["1"], 1, "1")
    },

    // -- SJP-5 Journey (ids keep n5-, the saved key) ---------------------------------------------------------
    ...[["kana", "Kana"], ["vocab", "Vocabulary"], ["kanji", "Kanji"], ["grammar", "Grammar"]].map(([id, label]) => ({
      id: `n5-first-${id}-session`,
      group: "journey",
      description: `Complete a nonempty SJP-5 ${label} session.`,
      resolve: ({ journey }) => ({ current: bool(journey.firstDates[id]), target: 1 })
    })),
    {
      id: "n5-four-sections-started",
      group: "journey",
      description: "Complete an SJP-5 session in each section: Kana, Vocabulary, Kanji and Grammar.",
      resolve: ({ journey }) => ({ current: Object.keys(journey.firstDates).length, target: 4 })
    },
    ...[5, 15, 30, 60, 100].map((days) => ({
      id: `n5-study-days-${days}`,
      group: "journey",
      description: `Complete an SJP-5 session on ${days} different days. The days can be spread out.`,
      resolve: ({ journey }) => ({ current: journey.dates.length, target: days })
    })),
    {
      id: "n5-balanced-week",
      group: "journey",
      description: "Study SJP-5 on at least three days in one Monday-to-Sunday week and practice all four sections during that week.",
      resolve: ({ journey }) => ({ current: bool(journey.balancedOn), target: 1 })
    },

    {
      id: "n5-returned-to-study",
      group: "journey",
      description: "Complete an SJP-5 session at least 14 days after your previous completed SJP-5 session.",
      resolve: ({ recovery }) => {
        const journey = recovery.journey;
        return {
          current: bool(journey?.returnedOn),
          target: 1,
          collecting: journey?.collecting !== false,
          proof: journey?.returnedOn ? { dateKey: journey.returnedOn } : null
        };
      }
    },

    // -- Anki discipline -----------------------------------------------------
    {
      id: "anki-clean-slate",
      group: "anki",
      title: "Clean Slate",
      description: "Reach a point where no tracked Anki card is sitting in a weak state. Hard to fake: it means you actually caught up.",
      resolve: (f) => ({ current: bool(f.anki.hasData && f.anki.weakCards === 0), target: 1 })
    },
    {
      id: "anki-confirmed-recovery",
      group: "anki",
      title: "Confirmed Recovery",
      description: "Have a struggling card confirmed recovered by a later real Anki review, not just self-report. Proof it stuck.",
      resolve: (f) => ({ current: bool(f.anki.verifiedRecovered >= 1), target: 1 })
    },
    {
      id: "anki-streak-30",
      group: "anki",
      title: "Thirty-Day Anki Streak",
      description: "Thirty consecutive days with a captured Anki session. The habit, made visible.",
      resolve: (f) => ({ current: f.anki.streakDays, target: 30 })
    }
  ]);

  const CATALOG = Object.freeze(DEFINITIONS.flatMap((definition) => {
    const entry = milestones.find(definition.id);
    const level = GROUP_LEVELS[definition.group];
    if (level && entry?.status !== "released") return [];
    return [Object.freeze({
      ...definition,
      ...(entry || { level, status: "released", ruleVersion: 1, contentVersion: "account-1", readiness: "existing" })
    })];
  }));

  // Only an actual saved award can appear in retired history. Unknown IDs
  // remain in storage for newer builds but have no display metadata here.
  function retiredHistory(earned, level) {
    return DEFINITIONS.filter((item) => GROUP_LEVELS[item.group] === level
      && !item.resolve && earned && Object.hasOwn(earned, item.id))
      .map((item) => ({ ...item, stamp: earned[item.id] }))
      .sort((left, right) => right.stamp.at - left.stamp.at);
  }

  function clampRatio(current, target) {
    if (!(target > 0)) return 0;
    return Math.max(0, Math.min(1, current / target));
  }

  // The current run of consecutive days ending today (or yesterday, so the
  // streak is not considered broken until a whole day has been missed). Takes a
  // set/array of yyyy-mm-dd keys and a reference "today" key.
  function currentStreak(dateKeys, todayKey) {
    const days = new Set(Array.isArray(dateKeys) ? dateKeys : [...(dateKeys || [])]);
    if (!days.size || !/^\d{4}-\d{2}-\d{2}$/.test(String(todayKey))) return 0;
    const dayMs = 86400000;
    // Anchor and step in UTC so the derived date keys always match the calendar
    // date strings the caller passed in, independent of the local timezone.
    const startOfToday = Date.parse(`${todayKey}T00:00:00Z`);
    // Anchor on today if present, otherwise yesterday (the one grace day before
    // a streak is broken); if neither is present the streak is already zero.
    let cursor = days.has(todayKey) ? startOfToday : startOfToday - dayMs;
    const keyFor = (ms) => new Date(ms).toISOString().slice(0, 10);
    if (!days.has(keyFor(cursor))) return 0;
    let streak = 0;
    while (days.has(keyFor(cursor))) {
      streak += 1;
      cursor -= dayMs;
    }
    return streak;
  }

  // Evaluates the whole catalog against the gathered facts. Every entry becomes
  // { id, group, title, description, current, target, unlocked, ratio }.
  function evaluateAchievements(facts) {
    const safe = facts && typeof facts === "object" ? facts : {};
    const kana = kanaAchievementProgress(safe.kanaProgress);
    const withDefaults = {
      consistency: safe.consistency || {},
      vocab: safe.vocab || {},
      kanji: safe.kanji || {},
      grammar: safe.grammar || {},
      reading: safe.reading || {},
      journey: safe.journey || {},
      recovery: safe.recovery || {},
      anki: safe.anki || {}
    };
    return CATALOG.map((milestone, order) => {
      const resolved = milestone.resolve({
        consistency: {
          studyDays: Number(withDefaults.consistency.studyDays) || 0,
          streakDays: Number(withDefaults.consistency.streakDays) || 0,
          totalSessions: Number(withDefaults.consistency.totalSessions) || 0
        },
        kana,
        reading: withDefaults.reading,
        recovery: withDefaults.recovery,
        vocab: {
          studied: Number(withDefaults.vocab.studied) || 0,
          mature: Number(withDefaults.vocab.mature) || 0,
          known: Number(withDefaults.vocab.known) || 0,
          total: Number(withDefaults.vocab.total) || 0,
          bestRun: Number(withDefaults.vocab.bestRun) || 0
        },
        kanji: {
          known: Number(withDefaults.kanji.known) || 0,
          total: Number(withDefaults.kanji.total) || 0,
          finished: Number(withDefaults.kanji.finished) || 0,
          items: Number(withDefaults.kanji.items) || 0,
          finishedKanji: Number(withDefaults.kanji.finishedKanji) || 0,
          levels: withDefaults.kanji.levels || [],
          reviewCompleted: withDefaults.kanji.reviewCompleted === true
        },
        grammar: {
          secure: Number(withDefaults.grammar.secure) || 0,
          total: Number(withDefaults.grammar.total) || 0,
          firstLesson: withDefaults.grammar.firstLesson || {},
          units: withDefaults.grammar.units || [],
          everyLesson: withDefaults.grammar.everyLesson || {},
          fixedPapers: withDefaults.grammar.fixedPapers || {}
        },
        journey: {
          firstDates: withDefaults.journey.firstDates || {},
          dates: withDefaults.journey.dates || [],
          balancedOn: withDefaults.journey.balancedOn
        },
        anki: {
          hasData: Boolean(withDefaults.anki.hasData),
          weakCards: Number(withDefaults.anki.weakCards) || 0,
          verifiedRecovered: Number(withDefaults.anki.verifiedRecovered) || 0,
          streakDays: Number(withDefaults.anki.streakDays) || 0
        }
      });
      const count = (value) => Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0;
      const current = count(resolved.current);
      const target = count(resolved.target);
      const requiresProof = milestone.readiness === "track";
      return {
        id: milestone.id,
        group: milestone.group,
        family: milestone.family,
        tier: milestone.tier,
        level: milestone.level,
        status: milestone.status,
        ruleVersion: milestone.ruleVersion,
        contentVersion: milestone.contentVersion,
        // Only original rules were covered by the v1 group-wide first check.
        legacy: milestone.readiness === "existing" && milestone.ruleVersion === 1
          && ["account-1", milestones.INITIAL_CONTENT_VERSION].includes(milestone.contentVersion),
        // The catalogue order: easier milestones first within a group.
        order,
        title: milestone.title,
        description: milestone.description,
        current,
        target,
        unlocked: target > 0 && current >= target && (!requiresProof || Boolean(resolved.proof)),
        ...(requiresProof ? {
          requiresProof,
          proof: resolved.proof || null,
          collecting: resolved.collecting === true,
          bestCorrect: resolved.bestCorrect
        } : {}),
        ratio: clampRatio(current, target)
      };
    });
  }

  // A milestone's JLPT level, or null for an account-wide one.
  function levelOf(id) {
    const entry = milestones.find(id);
    const legacy = DEFINITIONS.find((item) => item.id === id);
    return entry?.level ?? GROUP_LEVELS[legacy?.group] ?? null;
  }

  function summariseAchievements(evaluated) {
    const list = Array.isArray(evaluated) ? evaluated : [];
    return { unlocked: list.filter((item) => item.unlocked).length, total: list.length };
  }

  return {
    GROUPS,
    GROUP_LEVELS,
    CATALOG,
    levelOf,
    currentStreak,
    evaluateAchievements,
    retiredHistory,
    summariseAchievements
  };
});
