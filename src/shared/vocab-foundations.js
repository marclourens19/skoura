(function exposeVocabFoundations(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const data = isNode ? require("./n5-vocabulary-data.js") : root.N5VocabularyData;
  const matching = isNode ? require("./answer-matching.js") : root.AnswerMatching;
  const course = isNode ? require("./vocab-course.js") : root.VocabCourse;
  const api = factory(data, matching, course);
  if (isNode) module.exports = api;
  else root.VocabFoundations = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabFoundations(data, matching, course) {
  if (!data?.WORDS?.length) throw new Error("N5 vocabulary data did not load.");
  if (!matching?.readingVerdict) throw new Error("Answer matching did not load.");
  const { normaliseAnswer } = matching;

  if (!course?.LESSONS) throw new Error("Vocabulary course did not load.");
  const ALL_WORDS = Object.freeze(course.LESSONS.flatMap((lesson) => lesson.words).map((id) => {
    const word = course.wordById(id);
    return Object.freeze({ ...word, genkiLessons: Object.freeze([...new Set([
      ...(word.genkiLessons || []), ...(course.GENKI_LESSONS[id] || [])
    ])].sort((a, b) => a - b)) });
  }));
  const WORDS_BY_ID = new Map(ALL_WORDS.map((word) => [word.id, word]));

  const COMPLETE_SOURCE = Object.freeze({
    id: "category:complete-n5",
    sourceType: "category",
    group: "Topics",
    label: "Complete vocabulary",
    description: "Every word in the app's vocabulary course."
  });

  const TOPIC_SOURCES = Object.freeze(data.THEMES.map((theme) => Object.freeze({
    ...theme,
    id: `category:${theme.id}`,
    categoryId: theme.id,
    sourceType: "category",
    group: "Topics"
  })));

  const GENKI_SOURCES = Object.freeze(data.GENKI_SETS.map((set, index) => Object.freeze({
    ...set,
    description: `Course vocabulary associated with Genki I Lesson ${index + 1}.`,
    lesson: index + 1,
    sourceType: "genki",
    group: "Genki I"
  })));

  const BUILT_IN_SOURCES = Object.freeze([
    COMPLETE_SOURCE,
    ...TOPIC_SOURCES,
    ...GENKI_SOURCES
  ]);
  const SOURCES_BY_ID = new Map(BUILT_IN_SOURCES.map((source) => [source.id, source]));
  const CORE_BEGINNER_WORDS = Object.freeze(ALL_WORDS.filter((word) => (
    word.categoryIds.includes("core-beginner")
  )));

  // These are deliberately word-specific. A global synonym such as
  // fall = autumn would incorrectly accept "autumn" for 降る, the verb used
  // for rain or snow falling.
  const MEANING_ALIASES_BY_WORD_ID = Object.freeze({
    "n5-aki": Object.freeze(["autumn"]),
    "n5-ame-2": Object.freeze(["sweet"]),
    "n5-apaato": Object.freeze(["flat"]),
    "n5-chikatetsu": Object.freeze(["metro"]),
    "n5-erebeetaa": Object.freeze(["lift"]),
    "n5-kusuri": Object.freeze(["medication"]),
    "n5-natsuyasumi": Object.freeze(["summer holiday"]),
    "n5-niwa": Object.freeze(["yard"]),
    "n5-saifu": Object.freeze(["purse"]),
    "n5-seetaa": Object.freeze(["jumper"]),
    "n5-zubon": Object.freeze(["pants"])
  });

  const DEFAULT_SETTINGS = Object.freeze({
    newWords: 5,
    direction: "mixed",
    autoAdvance: true,
    instantCheck: true,
    font: "mincho",
    selectedSources: Object.freeze(["category:core-beginner"]),
    hasChosenSet: false
  });

  function isKnownSourceId(id) {
    return SOURCES_BY_ID.has(id) || /^custom:[a-z0-9-]{3,80}$/i.test(String(id));
  }

  function normaliseSettings(value) {
    const source = value && typeof value === "object" ? value : {};
    const hasSelectedSources = Array.isArray(source.selectedSources);
    const selectedSources = [...new Set(
      (hasSelectedSources ? source.selectedSources : [])
        .map(String)
        .filter(isKnownSourceId)
    )];
    return {
      newWords: [5, 10, 15, 20].includes(Number(source.newWords))
        ? Number(source.newWords)
        : DEFAULT_SETTINGS.newWords,
      direction: ["meaning", "reading", "mixed", "flexible"].includes(source.direction)
        ? source.direction
        : DEFAULT_SETTINGS.direction,
      autoAdvance: source.autoAdvance !== false,
      instantCheck: source.instantCheck !== false,
      font: ["mincho", "gothic", "rounded", "serif"].includes(source.font)
        ? source.font
        : DEFAULT_SETTINGS.font,
      selectedSources: hasSelectedSources
        ? selectedSources
        : [...DEFAULT_SETTINGS.selectedSources],
      hasChosenSet: source.hasChosenSet === true || selectedSources.length > 0
    };
  }

  function normaliseMeaning(value) {
    return normaliseAnswer(
      String(value || "").replace(/\s*\([^)]*\)\s*/g, " ")
    )
      .replace(/^(?:a|an|the|to)\s+/, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function meaningVariants(meaning) {
    const value = String(meaning || "");
    const variants = [
      value,
      ...value.split(/\s*\/\s*/)
    ];
    // Some source meanings use attached parentheses for an optional ending:
    // health(y), child(ren), word(s). Accept both forms while continuing to
    // treat spaced parentheses as clarification only.
    const expandedOptionalEnding = value.replace(
      /([a-z])\(([^()\s]+)\)/gi,
      "$1$2"
    );
    if (expandedOptionalEnding !== value) variants.push(expandedOptionalEnding);
    return variants;
  }

  function meaningOptions(word) {
    const meanings = [
      ...(word?.meanings || []),
      ...(MEANING_ALIASES_BY_WORD_ID[word?.id] || [])
    ];
    return [...new Set(meanings
      .flatMap(meaningVariants)
      .map(normaliseMeaning)
      .filter(Boolean))];
  }

  // Readings may be typed in romaji (with or without long-vowel marks) or in
  // kana. See answer-matching.js for the accepted spellings.
  function answerMatches(word, direction, value) {
    if (!word) return false;
    const meaningMatch = meaningOptions(word).includes(normaliseMeaning(value));
    const readingMatch = matching.readingMatches(word, value);
    if (direction === "meaning") return meaningMatch;
    if (direction === "reading") return readingMatch;
    if (direction === "flexible") return meaningMatch || readingMatch;
    return false;
  }

  function answerVerdict(word, direction, value) {
    if (!word) return "wrong";
    const meaning = normaliseMeaning(value);
    const reading = matching.readingVerdict(word, value);
    if (!meaning && reading === "empty") return "empty";

    const meaningAnswers = meaningOptions(word);
    const meaningCorrect = meaningAnswers.includes(meaning);
    const readingCorrect = reading === "correct";
    const meaningPartial = Boolean(meaning)
      && meaningAnswers.some((answer) => answer.startsWith(meaning));
    const readingPartial = reading === "partial";

    if (direction === "meaning") {
      if (meaningCorrect) return "correct";
      return meaningPartial ? "partial" : "wrong";
    }
    if (direction === "reading") {
      if (readingCorrect) return "correct";
      return readingPartial ? "partial" : "wrong";
    }
    if (direction === "flexible") {
      if (meaningCorrect || readingCorrect) return "correct";
      return meaningPartial || readingPartial ? "partial" : "wrong";
    }
    return "wrong";
  }

  function normaliseWordStats(value) {
    const source = value && typeof value === "object" ? value : {};
    return {
      shown: Math.max(0, Number(source.shown) || 0),
      correct: Math.max(0, Number(source.correct) || 0),
      incorrect: Math.max(0, Number(source.incorrect) || 0),
      totalResponseMs: Math.max(0, Number(source.totalResponseMs) || 0),
      // When the word was first pulled into a daily set (drives set selection).
      introducedAt: Math.max(0, Number(source.introducedAt) || 0),
      // When the learner actually studied the word in the introduce step. This
      // is what distinguishes a "new" word (never met) from one in "learning".
      metAt: Math.max(0, Number(source.metAt) || 0),
      lastSeenAt: Math.max(0, Number(source.lastSeenAt) || 0)
    };
  }

  function isStrong(stats) {
    const clean = normaliseWordStats(stats);
    const answers = clean.correct + clean.incorrect;
    return clean.correct >= 5 && answers > 0 && clean.correct / answers >= 0.8;
  }

  function wordById(id) {
    return WORDS_BY_ID.get(String(id));
  }

  function sourceById(id) {
    return SOURCES_BY_ID.get(String(id));
  }

  function wordsForSource(sourceId) {
    const source = sourceById(sourceId);
    if (!source) return [];
    if (source.id === COMPLETE_SOURCE.id) return [...ALL_WORDS];
    if (source.sourceType === "category") {
      return ALL_WORDS.filter((word) => word.categoryIds.includes(source.categoryId));
    }
    if (source.sourceType === "genki") {
      return ALL_WORDS.filter((word) => word.genkiLessons.includes(source.lesson));
    }
    return [];
  }

  function wordsForSources(sourceIds) {
    const selected = [...new Set((Array.isArray(sourceIds) ? sourceIds : []).map(String))];
    const ids = new Set(selected.flatMap((sourceId) => (
      wordsForSource(sourceId).map((word) => word.id)
    )));
    return ALL_WORDS.filter((word) => ids.has(word.id));
  }

  function vocabularyCategories() {
    return BUILT_IN_SOURCES.map((source) => ({
      ...source,
      count: wordsForSource(source.id).length
    }));
  }

  function wordsInCategory(sourceId) {
    if (sourceId === "all") return [...ALL_WORDS];
    if (sourceId && !String(sourceId).includes(":")) {
      return wordsForSource(`category:${sourceId}`);
    }
    return wordsForSource(sourceId);
  }

  return Object.freeze({
    ALL_WORDS,
    BUILT_IN_SOURCES,
    COMPLETE_SOURCE,
    CORE_BEGINNER_WORDS,
    DEFAULT_SETTINGS,
    GENKI_SOURCES,
    SOURCE_INFO: Object.freeze({ ...data.SOURCE, title: "Skoura vocabulary collection", wordCount: ALL_WORDS.length,
      note: "Includes the N5 study reference and reviewed beginner additions. Genki associations include phrases and counter forms; this is not an official publisher vocabulary list." }),
    TOPIC_SOURCES,
    answerMatches,
    answerVerdict,
    isKnownSourceId,
    isStrong,
    meaningOptions,
    normaliseAnswer,
    normaliseMeaning,
    normaliseSettings,
    normaliseWordStats,
    readingOptions: matching.romajiReadings,
    sourceById,
    vocabularyCategories,
    wordById,
    wordsForSource,
    wordsForSources,
    wordsInCategory
  });
});
