(function exposeVocabEngine(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VocabEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabEngine() {
  const DEFAULT_SETTINGS = Object.freeze({
    queueSize: 10,
    direction: "mixed",
    includedDecks: [],
    includedModels: [],
    includeTags: [],
    excludeTags: [],
    fieldMappings: {}
  });

  const FIELD_ALIASES = Object.freeze({
    term: [
      "word", "expression", "vocabulary", "vocab", "japanese", "kanji",
      "term", "target", "front", "spelling"
    ],
    reading: [
      "reading", "wordreading", "kana", "pronunciation", "yomikata",
      "furigana"
    ],
    meaning: [
      "meaning", "wordmeaning", "english", "definition", "gloss",
      "translation", "answer", "back"
    ],
    example: [
      "example", "examplesentence", "sentence", "context", "usage",
      "japanesesentence"
    ]
  });

  const NON_VOCAB_HINTS = [
    "grammar", "cloze", "sentence", "kanji writing", "listening comprehension"
  ];

  const RECOVERY_STATES = Object.freeze({
    NEEDS_REPAIR: "needs-repair",
    PRACTISED_TODAY: "practised-today",
    AWAITING_CONFIRMATION: "awaiting-confirmation",
    CONFIRMED_RECOVERED: "confirmed-recovered"
  });

  const OUTCOME_SEVERITY = Object.freeze({
    confident: 0,
    slow: 1,
    forgot: 2
  });

  function cleanText(value, limit = 300) {
    return String(value || "").replace(/\s+/g, " ").trim().slice(0, limit);
  }

  function normaliseFieldName(value) {
    return cleanText(value, 120).toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function localDateKey(value = Date.now()) {
    const date = value instanceof Date ? value : new Date(Number(value) || Date.now());
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function normaliseOutcome(value) {
    if (value === "confident") return "confident";
    if (value === "slow") return "slow";
    if (value === "forgot" || value === "shaky") return "forgot";
    return "";
  }

  function normaliseStringList(value, limit = 200) {
    const seen = new Set();
    const result = [];
    const values = value instanceof Set
      ? [...value]
      : Array.isArray(value)
        ? value
        : [];
    values.forEach((item) => {
      const clean = cleanText(item, 160);
      const key = clean.toLowerCase();
      if (!clean || seen.has(key)) return;
      seen.add(key);
      result.push(clean);
    });
    return result.slice(0, limit);
  }

  function normaliseMappings(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const result = {};
    Object.entries(value).slice(0, 100).forEach(([model, mapping]) => {
      const cleanModel = cleanText(model, 120);
      if (!cleanModel || !mapping || typeof mapping !== "object") return;
      result[cleanModel] = {};
      ["term", "reading", "meaning", "example"].forEach((role) => {
        const field = cleanText(mapping[role], 120);
        if (field) result[cleanModel][role] = field;
      });
    });
    return result;
  }

  function normaliseSettings(value) {
    const source = value && typeof value === "object" ? value : {};
    const queueSize = [5, 10, 20].includes(Number(source.queueSize))
      ? Number(source.queueSize)
      : DEFAULT_SETTINGS.queueSize;
    const direction = ["meaning", "reading", "mixed", "production"].includes(source.direction)
      ? source.direction
      : DEFAULT_SETTINGS.direction;
    return {
      queueSize,
      direction,
      includedDecks: normaliseStringList(source.includedDecks),
      includedModels: normaliseStringList(source.includedModels),
      includeTags: normaliseStringList(source.includeTags, 50),
      excludeTags: normaliseStringList(source.excludeTags, 50),
      fieldMappings: normaliseMappings(source.fieldMappings)
    };
  }

  function cardFields(card) {
    if (!card?.fields || typeof card.fields !== "object" || Array.isArray(card.fields)) return {};
    const result = {};
    Object.entries(card.fields).slice(0, 30).forEach(([name, value]) => {
      const cleanName = cleanText(name, 120);
      const cleanValue = cleanText(value, 500);
      if (cleanName && cleanValue) result[cleanName] = cleanValue;
    });
    return result;
  }

  function mappedField(fields, requestedName) {
    const wanted = normaliseFieldName(requestedName);
    if (!wanted) return "";
    const match = Object.entries(fields).find(([name]) => normaliseFieldName(name) === wanted);
    return match?.[1] || "";
  }

  function automaticField(fields, role) {
    const aliases = FIELD_ALIASES[role] || [];
    const entries = Object.entries(fields);
    for (const alias of aliases) {
      const exact = entries.find(([name]) => normaliseFieldName(name) === alias);
      if (exact?.[1]) return exact[1];
    }
    for (const alias of aliases) {
      const partial = entries.find(([name]) => normaliseFieldName(name).includes(alias));
      if (partial?.[1]) return partial[1];
    }
    return "";
  }

  function extractStudyFields(card, fieldMappings = {}) {
    const fields = cardFields(card);
    const modelName = cleanText(card?.modelName, 120);
    const mapping = fieldMappings?.[modelName] || {};
    const fromRole = (role) => (
      mappedField(fields, mapping[role])
      || automaticField(fields, role)
    );
    const term = fromRole("term") || cleanText(card?.display, 300);
    const reading = fromRole("reading");
    const meaning = fromRole("meaning") || cleanText(card?.answer, 300);
    const example = fromRole("example");
    const media = (Array.isArray(card?.media) ? card.media : [])
      .filter((item) => item && ["audio", "image"].includes(item.type) && cleanText(item.filename, 240))
      .slice(0, 8)
      .map((item) => ({ type: item.type, filename: cleanText(item.filename, 240) }));
    return { term, reading, meaning, example, fields, media };
  }

  function includesCaseInsensitive(values, target) {
    const wanted = cleanText(target, 160).toLowerCase();
    return values.some((value) => value.toLowerCase() === wanted);
  }

  function tagsPass(card, settings) {
    const tags = normaliseStringList(card?.tags, 50).map((tag) => tag.toLowerCase());
    const included = settings.includeTags.map((tag) => tag.toLowerCase());
    const excluded = settings.excludeTags.map((tag) => tag.toLowerCase());
    if (excluded.some((filter) => tags.some((tag) => tag === filter || tag.startsWith(`${filter}::`)))) {
      return false;
    }
    if (!included.length) return true;
    return included.some((filter) => tags.some((tag) => tag === filter || tag.startsWith(`${filter}::`)));
  }

  function hasExplicitVocabularyShape(card, study) {
    const fieldNames = Object.keys(study.fields).map(normaliseFieldName);
    // Generic Front/Back pairs appear on every kind of Anki note and are not
    // evidence that a card is vocabulary. Only vocabulary-specific field names
    // (or a vocabulary-flavoured deck/model/tag below) override a non-vocab hint.
    const hasTermField = FIELD_ALIASES.term
      .filter((alias) => alias !== "front" && alias !== "target")
      .some((alias) => fieldNames.some((name) => name.includes(alias)));
    const hasMeaningField = FIELD_ALIASES.meaning
      .filter((alias) => alias !== "back" && alias !== "answer")
      .some((alias) => fieldNames.some((name) => name.includes(alias)));
    const namedSource = `${card?.deckName || ""} ${card?.modelName || ""}`.toLowerCase();
    const tagSource = normaliseStringList(card?.tags, 50).join(" ").toLowerCase();
    const sourceLooksVocab = ["vocab", "vocabulary", "kaishi", "tango", "core 2k", "core 6k"]
      .some((hint) => namedSource.includes(hint))
      || ["vocab", "vocabulary"].some((hint) => tagSource.includes(hint));
    return (hasTermField && hasMeaningField) || sourceLooksVocab;
  }

  function eligibilityForCard(card, rawSettings) {
    const settings = normaliseSettings(rawSettings);
    const study = extractStudyFields(card, settings.fieldMappings);
    const deckName = cleanText(card?.deckName, 160) || "Unknown deck";
    const modelName = cleanText(card?.modelName, 120) || "Unknown note type";

    if (settings.includedDecks.length && !includesCaseInsensitive(settings.includedDecks, deckName)) {
      return { eligible: false, reason: "Deck excluded", study };
    }
    if (settings.includedModels.length && !includesCaseInsensitive(settings.includedModels, modelName)) {
      return { eligible: false, reason: "Note type excluded", study };
    }
    if (!tagsPass(card, settings)) {
      return { eligible: false, reason: "Tag filter", study };
    }
    if (!study.term) return { eligible: false, reason: "No term field", study };
    if (!study.meaning && !study.reading) {
      return { eligible: false, reason: "No answer field", study };
    }
    if (study.term.length > 100) {
      return { eligible: false, reason: "Cue looks like a sentence", study };
    }

    const deckSource = deckName.toLowerCase();
    const modelSource = modelName.toLowerCase();
    const explicitVocabularyShape = hasExplicitVocabularyShape(card, study);
    const modelLooksNonVocab = NON_VOCAB_HINTS.some((hint) => modelSource.includes(hint));
    const deckLooksNonVocab = NON_VOCAB_HINTS.some((hint) => deckSource.includes(hint));
    const looksNonVocab = modelLooksNonVocab || (deckLooksNonVocab && !explicitVocabularyShape);
    // A deck filter only narrows the source. It must not silently convert
    // grammar or cloze note types into vocabulary; that override requires the
    // learner to explicitly select the note type in Practice settings.
    const explicitlyIncluded = settings.includedModels.length > 0
      && includesCaseInsensitive(settings.includedModels, modelName);
    if (looksNonVocab && !explicitlyIncluded) {
      return { eligible: false, reason: "Likely non-vocabulary card", study };
    }
    return { eligible: true, reason: "Compatible vocabulary card", study };
  }

  function cardKey(card) {
    const id = Number(card?.cardId);
    if (Number.isFinite(id)) return `card:${id}`;
    return `${cleanText(card?.deckName, 160)}:${cleanText(card?.display, 300)}`;
  }

  function troubleDateCount(card) {
    if (card?.troubleDates instanceof Set) return card.troubleDates.size;
    if (Array.isArray(card?.troubleDates)) return new Set(card.troubleDates).size;
    return 0;
  }

  function troubleDateValues(card) {
    if (card?.troubleDates instanceof Set) return [...card.troubleDates];
    if (Array.isArray(card?.troubleDates)) return [...new Set(card.troubleDates)];
    return [];
  }

  function explainWeakness(card) {
    const reasons = [];
    const dates = troubleDateValues(card).sort();
    const lapses = Math.max(0, Number(card?.lapses) || 0);
    const misses = Math.max(0, Number(card?.misses) || 0);
    const hard = Math.max(0, Number(card?.hard) || 0);
    const slow = Math.max(0, Number(card?.slow) || 0);
    if (dates.length >= 2) reasons.push(`Trouble on ${dates.length} different days`);
    if (lapses) reasons.push(`${lapses} review lapse${lapses === 1 ? "" : "s"}`);
    if (misses) reasons.push(`${misses} first-answer miss${misses === 1 ? "" : "es"}`);
    if (hard) reasons.push(`${hard} Hard rating${hard === 1 ? "" : "s"}`);
    if (slow) reasons.push(`${slow} slow recall${slow === 1 ? "" : "s"}`);
    return reasons.slice(0, 2).join(" · ") || "Fragile recall";
  }

  function localCardOutcomes(sessions) {
    const result = new Map();
    (Array.isArray(sessions) ? sessions : []).forEach((session) => {
      (Array.isArray(session?.cards) ? session.cards : []).forEach((card) => {
        const key = cleanText(card?.key, 240);
        if (!key) return;
        if (!result.has(key)) {
          result.set(key, {
            forgot: 0,
            slow: 0,
            confident: 0,
            lastOutcome: "",
            lastPractisedAt: 0,
            lastPractisedDate: "",
            sessions: 0,
            totalAttempts: 0
          });
        }
        const summary = result.get(key);
        const outcome = normaliseOutcome(card.outcome);
        if (outcome) summary[outcome] += 1;
        summary.sessions += 1;
        summary.totalAttempts += Math.max(1, Number(card.attempts) || 1);
        const timestamp = Number(session.endedAt) || Number(session.startedAt) || 0;
        if (outcome && timestamp >= summary.lastPractisedAt) {
          summary.lastOutcome = outcome;
          summary.lastPractisedAt = timestamp;
          summary.lastPractisedDate = localDateKey(timestamp);
        }
      });
    });
    return result;
  }

  function dailyResultEntries(card) {
    if (card?.dailyResults instanceof Map) return [...card.dailyResults.entries()];
    if (card?.dailyResults && typeof card.dailyResults === "object" && !Array.isArray(card.dailyResults)) {
      return Object.entries(card.dailyResults);
    }
    return [];
  }

  function recoveryStateForCard(card, localResult, now = Date.now()) {
    const lastReviewedAt = Math.max(0, Number(card?.lastReviewedAt) || 0);
    const recoveryProofIsCurrent = !localResult?.lastPractisedAt
      || lastReviewedAt > localResult.lastPractisedAt;
    if ((card?.verifiedRecovered || card?.classification === "recovered") && recoveryProofIsCurrent) {
      return {
        state: RECOVERY_STATES.CONFIRMED_RECOVERED,
        confirmationPasses: 2,
        label: "Confirmed recovered"
      };
    }
    if (!localResult?.lastPractisedAt) {
      return {
        state: RECOVERY_STATES.NEEDS_REPAIR,
        confirmationPasses: 0,
        label: "Needs repair"
      };
    }

    const practiceDate = localResult.lastPractisedDate || localDateKey(localResult.lastPractisedAt);
    const laterReviews = (Array.isArray(card?.reviewHistory) ? card.reviewHistory : [])
      .filter((review) => Number(review?.reviewedAt) > localResult.lastPractisedAt);
    if (laterReviews.some((review) => Boolean(review.troubled))) {
      return {
        state: RECOVERY_STATES.NEEDS_REPAIR,
        confirmationPasses: 0,
        label: "Needs repair"
      };
    }
    const laterDailyResults = dailyResultEntries(card)
      .filter(([date]) => date > practiceDate)
      .sort(([left], [right]) => left.localeCompare(right));
    if (laterDailyResults.some(([, troubled]) => Boolean(troubled))) {
      return {
        state: RECOVERY_STATES.NEEDS_REPAIR,
        confirmationPasses: 0,
        label: "Needs repair"
      };
    }
    const confirmationPasses = laterDailyResults.filter(([, troubled]) => !troubled).length;
    if (localResult.lastOutcome === "confident" || confirmationPasses > 0) {
      return {
        state: RECOVERY_STATES.AWAITING_CONFIRMATION,
        confirmationPasses: Math.min(1, confirmationPasses),
        label: confirmationPasses
          ? "One Anki confirmation"
          : "Awaiting Anki confirmation"
      };
    }
    if (practiceDate === localDateKey(now)) {
      return {
        state: RECOVERY_STATES.PRACTISED_TODAY,
        confirmationPasses: 0,
        label: "Practised today"
      };
    }
    return {
      state: RECOVERY_STATES.NEEDS_REPAIR,
      confirmationPasses: 0,
      label: "Needs repair"
    };
  }

  function prescriptionForCard(card, direction, recovery) {
    const recurring = troubleDateCount(card) >= 2 || card?.classification === "recurring-weakness";
    const matureGap = Math.max(0, Number(card?.matureLapses) || 0) > 0
      || card?.classification === "long-term-memory-gap";
    const slowOnly = Math.max(0, Number(card?.slow) || 0) > 0
      && !Math.max(0, Number(card?.misses) || 0)
      && !Math.max(0, Number(card?.lapses) || 0);
    if (recurring) {
      return {
        id: "deep-repair",
        title: "Deep repair",
        summary: "This word has caused trouble on more than one day, so simple repetition is unlikely to be enough.",
        steps: [
          "Recall the meaning and reading without looking.",
          "Read the saved example and explain how the word is being used.",
          "Create one short original sentence or personal association.",
          "Let the next scheduled Anki review test whether the repair lasted."
        ]
      };
    }
    if (matureGap) {
      return {
        id: "memory-rebuild",
        title: "Rebuild the memory",
        summary: "This failed after a meaningful interval. Reconnect the form, meaning and context before reviewing again.",
        steps: [
          "Say the reading and meaning from memory.",
          "Connect the word to a concrete situation or image.",
          "Use the word in one original sentence.",
          "Wait for the scheduled Anki review to confirm recovery."
        ]
      };
    }
    if (slowOnly) {
      return {
        id: "fluency-pass",
        title: "Fluency pass",
        summary: "You remembered this word, but retrieval was slow. The goal is quicker access, not more memorisation.",
        steps: [
          "Answer once without hints.",
          "Say the word, reading and meaning together.",
          "Avoid repeated drilling after a confident response."
        ]
      };
    }
    if (direction === "reading") {
      return {
        id: "reading-repair",
        title: "Reading repair",
        summary: "Strengthen the link between the written word and its pronunciation.",
        steps: [
          "Say or type the reading before revealing it.",
          "Read the complete word aloud once.",
          "Use the example sentence for pronunciation context."
        ]
      };
    }
    if (direction === "production") {
      return {
        id: "context-repair",
        title: "Context repair",
        summary: "Producing a personal example makes the word easier to retrieve outside a flashcard.",
        steps: [
          "Write one short original Japanese sentence.",
          "Compare it with the saved example.",
          "Save a useful sentence or memory aid if needed."
        ]
      };
    }
    return {
      id: "meaning-repair",
      title: "Meaning repair",
      summary: recovery?.state === RECOVERY_STATES.AWAITING_CONFIRMATION
        ? "You have repaired this once. A later Anki review now needs to confirm it."
        : "Reconnect the Japanese form with a precise, usable meaning.",
      steps: [
        "Recall the meaning before revealing it.",
        "Explain the meaning in simple words.",
        "Check the reading and saved example once."
      ]
    };
  }

  function comparableJapanese(value) {
    return cleanText(value, 120).replace(/[\s〜~・･\-ー]/g, "");
  }

  function meaningTokens(value) {
    return new Set(cleanText(value, 240).toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length >= 4 && !["with", "from", "that", "this"].includes(token)));
  }

  function confusionReason(left, right) {
    const leftReading = comparableJapanese(left.study?.reading);
    const rightReading = comparableJapanese(right.study?.reading);
    if (leftReading && rightReading && leftReading === rightReading && left.study.term !== right.study.term) {
      return "Same reading";
    }
    const leftTerm = comparableJapanese(left.study?.term);
    const rightTerm = comparableJapanese(right.study?.term);
    if (
      leftTerm && rightTerm && leftTerm !== rightTerm
      && (leftTerm.includes(rightTerm) || rightTerm.includes(leftTerm))
    ) return "Similar written form";
    const leftTokens = meaningTokens(left.study?.meaning);
    const rightTokens = meaningTokens(right.study?.meaning);
    if ([...leftTokens].some((token) => rightTokens.has(token))) return "Overlapping meaning";
    return "";
  }

  function addConfusionGroups(records, memoryAids = {}) {
    const byKey = new Map(records.map((record) => [record.key, record]));
    const byReading = new Map();
    const byMeaningToken = new Map();
    records.forEach((record) => {
      const reading = comparableJapanese(record.study?.reading);
      if (reading) {
        if (!byReading.has(reading)) byReading.set(reading, []);
        byReading.get(reading).push(record);
      }
      meaningTokens(record.study?.meaning).forEach((token) => {
        if (!byMeaningToken.has(token)) byMeaningToken.set(token, []);
        byMeaningToken.get(token).push(record);
      });
    });
    records.forEach((record) => {
      const automatic = [];
      const candidates = new Map();
      const reading = comparableJapanese(record.study?.reading);
      (byReading.get(reading) || []).forEach((candidate) => candidates.set(candidate.key, candidate));
      meaningTokens(record.study?.meaning).forEach((token) => {
        (byMeaningToken.get(token) || []).forEach((candidate) => candidates.set(candidate.key, candidate));
      });
      // Similar spelling is useful but expensive to compare globally. The
      // highest-priority 250 records cover realistic repair queues without an
      // O(n²) slowdown on very large histories.
      records.slice(0, 250).forEach((candidate) => candidates.set(candidate.key, candidate));
      candidates.forEach((candidate) => {
        if (candidate.key === record.key || automatic.length >= 3) return;
        const reason = confusionReason(record, candidate);
        if (reason) automatic.push({
          key: candidate.key,
          term: candidate.study.term,
          reading: candidate.study.reading,
          meaning: candidate.study.meaning,
          reason,
          source: "automatic"
        });
      });
      const manual = normaliseStringList(memoryAids?.[record.key]?.confusionKeys, 20)
        .map((key) => byKey.get(key))
        .filter(Boolean)
        .map((candidate) => ({
          key: candidate.key,
          term: candidate.study.term,
          reading: candidate.study.reading,
          meaning: candidate.study.meaning,
          reason: "Added by you",
          source: "manual"
        }));
      const seen = new Set();
      record.confusions = [...manual, ...automatic].filter((item) => {
        if (seen.has(item.key)) return false;
        seen.add(item.key);
        return true;
      }).slice(0, 5);
    });
    return records;
  }

  function* recoveryEvidence(lifetimeAnalysis, settings, practiceSessions, now) {
    const local = localCardOutcomes(practiceSessions);
    const sourceCards = [
      ...(lifetimeAnalysis?.rankedCards || []),
      ...(lifetimeAnalysis?.recurringCards || [])
    ];
    const seen = new Set();
    for (const card of sourceCards) {
      const key = cardKey(card);
      if (seen.has(key)) continue;
      seen.add(key);
      const eligibility = eligibilityForCard(card, settings);
      if (!eligibility.eligible) continue;
      const localResult = local.get(key) || null;
      const recovery = recoveryStateForCard(card, localResult, now);
      yield { card, key, study: eligibility.study, localResult, recovery };
    }
  }

  function buildRecoveryRecords(lifetimeAnalysis, rawSettings, practiceSessions, memoryAids = {}, now = Date.now()) {
    const settings = normaliseSettings(rawSettings);
    const records = Array.from(recoveryEvidence(lifetimeAnalysis, settings, practiceSessions, now),
      ({ card, key, study, localResult, recovery }) => ({
        key,
        cardId: Number.isFinite(Number(card.cardId)) ? Number(card.cardId) : null,
        deckName: cleanText(card.deckName, 160),
        modelName: cleanText(card.modelName, 120),
        classification: cleanText(card.classification, 80),
        reason: explainWeakness(card),
        score: Math.max(0, Number(card.score) || 0),
        study,
        source: card,
        localResult,
        recovery,
        prescription: prescriptionForCard(card, settings.direction, recovery),
        memoryAid: memoryAids?.[key] || null
      }));
    addConfusionGroups(records, memoryAids);
    const order = {
      [RECOVERY_STATES.NEEDS_REPAIR]: 0,
      [RECOVERY_STATES.PRACTISED_TODAY]: 1,
      [RECOVERY_STATES.AWAITING_CONFIRMATION]: 2,
      [RECOVERY_STATES.CONFIRMED_RECOVERED]: 3
    };
    return records.sort((left, right) => (
      order[left.recovery.state] - order[right.recovery.state]
      || right.score - left.score
      || left.study.term.localeCompare(right.study.term)
    ));
  }

  function resolveDirection(direction, study, index) {
    if (direction === "production") return "production";
    if (direction === "reading") return study.reading ? "reading" : "meaning";
    if (direction === "meaning") return study.meaning ? "meaning" : "reading";
    if (study.reading && study.meaning) return index % 3 === 1 ? "reading" : "meaning";
    return study.meaning ? "meaning" : "reading";
  }

  function practiceCopy(study, direction) {
    if (direction === "reading") {
      return {
        cue: study.term,
        prompt: "Say or type the reading from memory, then reveal it.",
        answerLabel: "Reading",
        answer: study.reading || study.meaning,
        supporting: study.meaning
      };
    }
    if (direction === "production") {
      return {
        cue: study.meaning ? `${study.term} — ${study.meaning}` : study.term,
        prompt: "Write one short original sentence. Judge the attempt honestly after checking the saved example.",
        answerLabel: study.example ? "Saved example" : "Self-check",
        answer: study.example || "No example sentence was saved on this card.",
        supporting: study.reading
      };
    }
    return {
      cue: study.term,
      prompt: "Recall the meaning before revealing it.",
      answerLabel: "Meaning",
      answer: study.meaning || study.reading,
      supporting: study.reading
    };
  }

  function buildPracticeQueue(lifetimeAnalysis, rawSettings, practiceSessions, memoryAids = {}, now = Date.now()) {
    const settings = normaliseSettings(rawSettings);
    const records = buildRecoveryRecords(
      lifetimeAnalysis,
      settings,
      practiceSessions,
      memoryAids,
      now
    );
    const candidates = records
      .filter((record) => record.recovery.state === RECOVERY_STATES.NEEDS_REPAIR)
      .map((record) => {
        const localBoost = record.localResult?.lastOutcome === "forgot"
          ? 12
          : record.localResult?.lastOutcome === "slow"
            ? 6
            : 0;
        const recurringBoost = troubleDateCount(record.source) >= 2 ? 20 : 0;
        return {
          ...record,
          score: record.score + localBoost + recurringBoost
        };
      });

    candidates.sort((left, right) => (
      right.score - left.score
      || troubleDateCount(right.source) - troubleDateCount(left.source)
      || left.study.term.localeCompare(right.study.term)
    ));

    return candidates.slice(0, settings.queueSize).map((candidate, index) => {
      const direction = resolveDirection(settings.direction, candidate.study, index);
      const prescription = prescriptionForCard(candidate.source, direction, candidate.recovery);
      return {
        key: candidate.key,
        cardId: candidate.cardId,
        deckName: candidate.deckName,
        modelName: candidate.modelName,
        classification: candidate.classification,
        reason: candidate.reason,
        score: candidate.score,
        direction,
        study: candidate.study,
        recovery: candidate.recovery,
        prescription,
        confusions: candidate.confusions,
        memoryAid: candidate.memoryAid,
        ...practiceCopy(candidate.study, direction)
      };
    });
  }

  function summarisePracticeResults(results) {
    const summaries = new Map();
    (Array.isArray(results) ? results : []).forEach((result) => {
      const key = cleanText(result?.key, 240);
      const outcome = normaliseOutcome(result?.outcome);
      if (!key || !outcome) return;
      if (!summaries.has(key)) {
        summaries.set(key, {
          ...result,
          key,
          attempts: 0,
          outcome,
          worstOutcome: outcome,
          finalOutcome: outcome
        });
      }
      const summary = summaries.get(key);
      summary.attempts += 1;
      if (OUTCOME_SEVERITY[outcome] > OUTCOME_SEVERITY[summary.worstOutcome]) {
        summary.worstOutcome = outcome;
      }
      summary.finalOutcome = outcome;
      // The same-session retry is practice, not durable evidence. Preserve the
      // least successful result so a confident retry cannot erase a miss.
      summary.outcome = summary.worstOutcome;
    });
    return [...summaries.values()].map((summary) => ({
      ...summary,
      improvedOnRetry: summary.attempts > 1
        && OUTCOME_SEVERITY[summary.finalOutcome] < OUTCOME_SEVERITY[summary.worstOutcome],
      recoveredOnRetry: summary.attempts > 1
        && summary.worstOutcome === "forgot"
        && summary.finalOutcome === "confident"
    }));
  }

  function collectSourceOptions(sessions) {
    const decks = new Set();
    const models = new Set();
    const tags = new Set();
    const fieldsByModel = {};
    (Array.isArray(sessions) ? sessions : []).forEach((session) => {
      (Array.isArray(session?.cards) ? session.cards : []).forEach((card) => {
        const deck = cleanText(card?.deckName, 160);
        const model = cleanText(card?.modelName, 120) || "Unknown note type";
        if (deck) decks.add(deck);
        models.add(model);
        normaliseStringList(card?.tags, 50).forEach((tag) => tags.add(tag));
        if (!fieldsByModel[model]) fieldsByModel[model] = new Set();
        Object.keys(cardFields(card)).forEach((field) => fieldsByModel[model].add(field));
      });
    });
    return {
      decks: [...decks].sort((left, right) => left.localeCompare(right)),
      models: [...models].sort((left, right) => left.localeCompare(right)),
      tags: [...tags].sort((left, right) => left.localeCompare(right)).slice(0, 200),
      fieldsByModel: Object.fromEntries(Object.entries(fieldsByModel).map(([model, fields]) => [
        model,
        [...fields].sort((left, right) => left.localeCompare(right))
      ]))
    };
  }

  return {
    DEFAULT_SETTINGS,
    FIELD_ALIASES,
    RECOVERY_STATES,
    cleanText,
    normaliseFieldName,
    normaliseOutcome,
    normaliseSettings,
    extractStudyFields,
    eligibilityForCard,
    cardKey,
    explainWeakness,
    localCardOutcomes,
    recoveryStateForCard,
    prescriptionForCard,
    buildRecoveryRecords,
    resolveDirection,
    practiceCopy,
    buildPracticeQueue,
    summarisePracticeResults,
    collectSourceOptions
  };
});
