// Vocab Drill controller: foundation practice, library, custom sets, render, and lifecycle events.
const VocabVirtualCollection = window.VirtualCollection.VirtualCollection;
let vocabLibraryVirtualCollection = null;
let vocabCustomSetVirtualCollection = null;

// N5 Foundations uses the same direct drill contract as Kana Practice. A card
// is scored once, missed cards return, and the learner decides when to stop.
let foundationSession = vocabData.foundation.active;
let foundationCurrentWord = null;
let foundationAnswered = false;
let foundationInstantCardWrong = false;
let foundationQuestionStartedAt = 0;
let foundationQuestionElapsedMs = 0;
let foundationQuestionTimingActive = false;
let foundationAdvanceTimer = null;
let foundationTimerInterval = null;

function foundationSettings() {
  vocabDataStore.setFoundationSettings(vocabFoundations.normaliseSettings(vocabData.foundation.settings));
  const validCustomSources = new Set(vocabData.foundation.customSets.map(customSetSourceId));
  vocabDataStore.setFoundationSelectedSources(
    vocabData.foundation.settings.selectedSources.filter((sourceId) => (
      vocabFoundations.sourceById(sourceId) || validCustomSources.has(sourceId)
    ))
  );
  return vocabData.foundation.settings;
}

function foundationCustomSetFromSource(sourceId) {
  if (!String(sourceId).startsWith("custom:")) return null;
  const id = String(sourceId).slice("custom:".length);
  return vocabData.foundation.customSets.find((set) => set.id === id) || null;
}

function foundationWordsForSources(sourceIds) {
  const wordIds = new Set();
  (Array.isArray(sourceIds) ? sourceIds : []).forEach((sourceId) => {
    const customSet = foundationCustomSetFromSource(sourceId);
    if (customSet) {
      customSet.wordIds.forEach((wordId) => wordIds.add(wordId));
      return;
    }
    vocabFoundations.wordsForSource(sourceId).forEach((word) => wordIds.add(word.id));
  });
  return vocabFoundations.ALL_WORDS.filter((word) => wordIds.has(word.id));
}

function foundationSourceLabel(sourceId) {
  const builtIn = vocabFoundations.sourceById(sourceId);
  if (builtIn) return builtIn.label;
  return foundationCustomSetFromSource(sourceId)?.name || "Custom set";
}

const FOUNDATION_QUICK_LABELS = Object.freeze({
  "category:complete-n5": "Complete N5",
  "category:core-beginner": "Core beginner",
  "category:numbers-counters": "Numbers & counters",
  "category:time-dates": "Time & dates",
  "category:people-family": "People & family",
  "category:food-drink": "Food & drink",
  "category:places-transport": "Places & transport",
  "category:common-nouns": "Common nouns",
  "category:i-adjectives": "い-adjectives",
  "category:na-adjectives": "な-adjectives",
  "category:common-verbs": "Common verbs",
  "category:other-essentials": "Other essentials"
});

function foundationQuickSourceLabel(sourceId) {
  return FOUNDATION_QUICK_LABELS[sourceId] || foundationSourceLabel(sourceId);
}

function closeFoundationQuickMenu() {
  elements.vocabFoundationQuickMenu.hidden = true;
  elements.vocabFoundationQuickToggle.setAttribute("aria-expanded", "false");
}

function setFoundationQuickMenu(open) {
  const shouldOpen = Boolean(open);
  elements.vocabFoundationQuickMenu.hidden = !shouldOpen;
  elements.vocabFoundationQuickToggle.setAttribute("aria-expanded", String(shouldOpen));
}

function createFoundationQuickOption(source, count) {
  const option = document.createElement("option");
  option.value = source.id;
  option.textContent = `${source.label} (${count})`;
  return option;
}

function createFoundationQuickGroup(label, sources) {
  const group = document.createElement("optgroup");
  group.label = label;
  sources.forEach(({ source, count }) => {
    group.append(createFoundationQuickOption(source, count));
  });
  return group;
}

function renderFoundationQuickPicker(settings, pool) {
  const topicSources = [
    vocabFoundations.COMPLETE_SOURCE,
    ...vocabFoundations.TOPIC_SOURCES
  ].map((source) => ({
    source,
    count: vocabFoundations.wordsForSource(source.id).length
  }));
  const genkiSources = vocabFoundations.GENKI_SOURCES.map((source) => ({
    source,
    count: vocabFoundations.wordsForSource(source.id).length
  }));
  const customSources = vocabData.foundation.customSets.map((set) => ({
    source: { id: customSetSourceId(set), label: set.name },
    count: set.wordIds.length
  }));
  const groups = [
    createFoundationQuickGroup("N5 categories", topicSources),
    createFoundationQuickGroup("Genki I lessons", genkiSources)
  ];
  if (customSources.length) {
    groups.push(createFoundationQuickGroup("Your custom sets", customSources));
  }

  elements.vocabFoundationQuickSource.replaceChildren(...groups);
  const selectedSources = settings.selectedSources;
  if (selectedSources.length === 1) {
    elements.vocabFoundationQuickSource.value = selectedSources[0];
  } else {
    const summaryOption = document.createElement("option");
    summaryOption.value = "";
    summaryOption.disabled = true;
    summaryOption.selected = true;
    summaryOption.textContent = selectedSources.length
      ? `${selectedSources.length} combined sets`
      : "Choose a category";
    elements.vocabFoundationQuickSource.prepend(summaryOption);
  }

  elements.vocabFoundationQuickSize.value = String(settings.newWords);
  const categorySummary = selectedSources.length === 1
    ? foundationQuickSourceLabel(selectedSources[0])
    : selectedSources.length
      ? `${selectedSources.length} combined sets`
      : "Choose category";
  elements.vocabFoundationQuickMeta.textContent = `${settings.newWords}-word practice`;
  elements.vocabFoundationQuickSummary.textContent = categorySummary;
  elements.vocabFoundationQuickAvailability.textContent = !pool.length
    ? "Choose a category to begin."
    : pool.length < settings.newWords
      ? `${pool.length} words are available in this selection.`
      : `${pool.length} words available. Your session will use ${settings.newWords}.`;
}

function startFoundationQuestionTiming(reset = false) {
  if (reset) foundationQuestionElapsedMs = 0;
  foundationQuestionStartedAt = performance.now();
  foundationQuestionTimingActive = true;
}

function pauseFoundationQuestionTiming() {
  if (!foundationQuestionTimingActive) return;
  foundationQuestionElapsedMs += performance.now() - foundationQuestionStartedAt;
  foundationQuestionTimingActive = false;
}

function resumeFoundationQuestionTiming() {
  if (
    !foundationSession
    || !foundationCurrentWord
    || foundationAnswered
    || foundationQuestionTimingActive
    || elements.vocabView.hidden
    || vocabMode !== "practice"
    || elements.vocabFoundationPickerDialog.open
    || elements.vocabCustomSetDialog.open
    || elements.vocabFoundationSummaryDialog.open
  ) return;
  foundationQuestionStartedAt = performance.now();
  foundationQuestionTimingActive = true;
}

function currentFoundationResponseTime() {
  pauseFoundationQuestionTiming();
  return Math.max(100, foundationQuestionElapsedMs);
}

function foundationWordStats(id) {
  const stats = vocabFoundations.normaliseWordStats(vocabData.foundation.words[id]);
  vocabDataStore.setFoundationWord(id, stats);
  return stats;
}

const renderFoundationWord = vocabPresentation.renderWord;

function foundationWeaknessScore(word) {
  const stats = foundationWordStats(word.id);
  const answers = stats.correct + stats.incorrect;
  const accuracy = answers ? stats.correct / answers : 0;
  return accuracy * 100 + Math.min(30, stats.correct * 4) + Math.min(10, stats.shown);
}

function prepareFoundationWordSet(count) {
  const today = localDateKey();
  const state = vocabData.foundation;
  const settings = foundationSettings();
  const allWords = foundationWordsForSources(settings.selectedSources);
  if (!allWords.length) return [];
  const poolIds = new Set(allWords.map((word) => word.id));
  const signature = foundationSourceSignature(settings.selectedSources);
  vocabDataStore.ensureFoundationDay(today);
  const existing = [...new Set((state.dailySets[today][signature] || [])
    .filter((id) => poolIds.has(id)))];
  const unseen = allWords.filter((word) => !foundationWordStats(word.id).introducedAt);
  const now = Date.now();

  while (existing.length < count && unseen.length) {
    const word = unseen.shift();
    existing.push(word.id);
    foundationWordStats(word.id).introducedAt = now;
  }

  vocabDataStore.setFoundationDailySet(today, signature, existing);
  const selected = existing.slice(0, count);
  if (selected.length < count) {
    allWords
      .filter((word) => !selected.includes(word.id))
      .sort((left, right) => foundationWeaknessScore(left) - foundationWeaknessScore(right))
      .slice(0, count - selected.length)
      .forEach((word) => selected.push(word.id));
  }
  saveVocabData();
  return selected;
}

function foundationSetNote() {
  const settings = foundationSettings();
  const pool = foundationWordsForSources(settings.selectedSources);
  if (!settings.selectedSources.length) return "Select at least one category or set.";
  if (!pool.length) return "The selected sets do not contain any available words.";
  const signature = foundationSourceSignature(settings.selectedSources);
  const todayIds = vocabData.foundation.dailySets[localDateKey()]?.[signature] || [];
  const remaining = pool
    .filter((word) => !foundationWordStats(word.id).introducedAt).length;
  if (!remaining) {
    return `All ${pool.length} selected words are available. Weaker words will be prioritised.`;
  }
  const existing = Math.min(settings.newWords, todayIds.length);
  const additions = Math.min(settings.newWords - existing, remaining);
  if (existing && additions) return `${existing} saved for today. ${additions} more will be introduced.`;
  if (existing) return `${existing} word${existing === 1 ? "" : "s"} already saved for today.`;
  return `${Math.min(settings.newWords, remaining)} new word${settings.newWords === 1 ? "" : "s"} will be introduced.`;
}

function createFoundationSourceOption(source, selectedSources, count) {
  const label = document.createElement("label");
  label.className = "foundation-source-option";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.value = source.id;
  input.checked = selectedSources.includes(source.id);
  input.dataset.foundationSource = source.id;

  const copy = document.createElement("span");
  const title = document.createElement("strong");
  const meta = document.createElement("small");
  title.textContent = source.label;
  meta.textContent = `${count} word${count === 1 ? "" : "s"}`;
  copy.append(title, meta);
  label.append(input, copy);
  return label;
}

function renderFoundationSourceOptions() {
  const selectedSources = foundationSettings().selectedSources;
  const topics = [
    vocabFoundations.COMPLETE_SOURCE,
    ...vocabFoundations.TOPIC_SOURCES
  ];
  elements.vocabFoundationTopicOptions.replaceChildren(...topics.map((source) => (
    createFoundationSourceOption(
      source,
      selectedSources,
      vocabFoundations.wordsForSource(source.id).length
    )
  )));
  elements.vocabFoundationGenkiOptions.replaceChildren(
    ...vocabFoundations.GENKI_SOURCES.map((source) => (
      createFoundationSourceOption(
        source,
        selectedSources,
        vocabFoundations.wordsForSource(source.id).length
      )
    ))
  );

  if (vocabData.foundation.customSets.length) {
    elements.vocabFoundationCustomOptions.replaceChildren(
      ...vocabData.foundation.customSets.map((set) => (
        createFoundationSourceOption(
          { id: customSetSourceId(set), label: set.name },
          selectedSources,
          set.wordIds.length
        )
      ))
    );
  } else {
    const empty = document.createElement("p");
    empty.className = "foundation-source-empty";
    empty.textContent = "No custom sets yet. Create one from the N5 library.";
    elements.vocabFoundationCustomOptions.replaceChildren(empty);
  }
}

function renderFoundationSettingsUi() {
  const settings = foundationSettings();
  const pool = foundationWordsForSources(settings.selectedSources);
  const selectedCount = settings.selectedSources.length;
  renderFoundationQuickPicker(settings, pool);
  elements.vocabFoundationSelectionCount.textContent = selectedCount
    ? `${selectedCount} set${selectedCount === 1 ? "" : "s"} · ${pool.length} words`
    : "Choose a practice set";
  elements.vocabFoundationInstantCheck.checked = settings.instantCheck;
  elements.vocabFoundationAutoAdvance.checked = settings.autoAdvance;
  elements.vocabFoundationSizeOptions.querySelectorAll("[data-foundation-size]").forEach((button) => {
    const active = Number(button.dataset.foundationSize) === settings.newWords;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  elements.vocabFoundationDirectionOptions.querySelectorAll("[data-foundation-direction]").forEach((button) => {
    const active = button.dataset.foundationDirection === settings.direction;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  renderFoundationSourceOptions();
  elements.vocabFoundationSetNote.textContent = foundationSetNote();
  elements.vocabFoundationStart.disabled = !pool.length;
  elements.vocabFoundationStart.textContent = foundationSession
    ? "Save practice set"
    : "Start practice";
  updateFoundationAnswerModeUi();
  updateFoundationTimer();
}

function openFoundationPicker() {
  pauseFoundationQuestionTiming();
  renderFoundationSettingsUi();
  if (!elements.vocabFoundationPickerDialog.open) {
    elements.vocabFoundationPickerDialog.showModal();
  }
  requestAnimationFrame(updateFoundationPickerScrollbar);
}

function closeFoundationPicker() {
  if (elements.vocabFoundationPickerDialog.open) {
    elements.vocabFoundationPickerDialog.close();
  }
  if (foundationPickerStartsTask && activeVocabTask && !activeVocabTask.startedAt) {
    cancelVocabAccountabilityTimer();
    showView("dashboard");
    return;
  }
  resumeFoundationQuestionTiming();
}

function foundationDirectionForQuestion() {
  const direction = foundationSession?.direction || foundationSettings().direction;
  return direction === "mixed"
    ? (Math.random() < .5 ? "meaning" : "reading")
    : direction;
}

function takeFoundationRetry() {
  const index = foundationSession.retryQueue.findIndex(
    (item) => item.due <= foundationSession.questionNumber + 1
  );
  if (index < 0) return "";
  return foundationSession.retryQueue.splice(index, 1)[0].id;
}

function chooseFoundationWordId() {
  const retryId = takeFoundationRetry();
  if (retryId) return retryId;
  const candidates = foundationSession.wordIds.filter(
    (id) => foundationSession.wordIds.length === 1 || id !== foundationSession.lastWordId
  );
  const weighted = [];
  candidates.forEach((id) => {
    const result = foundationSession.wordResults[id] || { correct: 0, incorrect: 0 };
    const stats = foundationWordStats(id);
    const answers = stats.correct + stats.incorrect;
    const globalWeak = !answers || stats.correct / answers < .75;
    const weight = 1
      + (foundationSession.coverage.includes(id) ? 0 : 4)
      + Math.min(6, result.incorrect * 2)
      + (globalWeak ? 2 : 0);
    for (let count = 0; count < weight; count += 1) weighted.push(id);
  });
  return weighted[Math.floor(Math.random() * weighted.length)] || candidates[0];
}

function persistFoundationSession() {
  vocabDataStore.setFoundationActive(foundationSession);
  saveVocabData();
}

const foundationDirectionCopy = vocabPresentation.directionCopy;
const foundationCanonicalAnswer = vocabPresentation.canonicalAnswer;

function updateFoundationLiveStats() {
  const correct = foundationSession?.correct || 0;
  const incorrect = foundationSession?.incorrect || 0;
  const total = correct + incorrect;
  elements.vocabFoundationCorrect.textContent = correct;
  elements.vocabFoundationIncorrect.textContent = incorrect;
  elements.vocabFoundationAccuracy.textContent =
    total ? `${Math.round(correct / total * 100)}%` : "—";
  elements.vocabFoundationAverage.textContent =
    total ? formatResponse(foundationSession.totalResponseMs / total) : "—";
  updateFoundationPath();
}

// Shows the selected collection as a path rather than a question bank: how many
// of its words are still new, in learning, and genuinely known. Reads stats
// without mutating the stored word map, so simply viewing progress never writes
// empty records for words the learner has not touched.
function updateFoundationPath() {
  if (!vocabLearning) return;
  const settings = foundationSettings();
  const words = foundationWordsForSources(settings.selectedSources);
  const statsFor = (id) => vocabFoundations.normaliseWordStats(vocabData.foundation.words[id]);
  const progress = vocabLearning.collectionProgress(words, statsFor);
  const { total, counts } = progress;
  elements.vocabFoundationPathCount.textContent = total
    ? `${counts.known} of ${total} known`
    : "No words selected";
  elements.vocabFoundationPathKnownBar.style.width = `${Math.round(progress.knownRatio * 100)}%`;
  elements.vocabFoundationPathLearningBar.style.width =
    `${total ? Math.round(counts.learning / total * 100) : 0}%`;
  elements.vocabFoundationPathKnownCount.textContent = counts.known;
  elements.vocabFoundationPathLearningCount.textContent = counts.learning;
  elements.vocabFoundationPathNewCount.textContent = counts.new;
}

function foundationInstantCheckActive() {
  return Boolean(foundationSession && elements.vocabFoundationInstantCheck.checked);
}

function updateFoundationAnswerModeUi() {
  const instant = foundationInstantCheckActive();
  elements.vocabFoundationInstantCheckLabel.hidden = !foundationSession;
  elements.vocabFoundationAutoAdvanceLabel.hidden = !foundationSession || instant;
  elements.vocabFoundationCheck.hidden = instant;
}

function setFoundationFeedback(kind, text) {
  elements.vocabFoundationFeedback.className = `feedback${kind ? ` ${kind}` : ""}`;
  elements.vocabFoundationFeedback.setAttribute("aria-live", kind ? "polite" : "off");
  elements.vocabFoundationFeedback.textContent = text;
}

function renderFoundationStandby() {
  setFoundationStage("drill");
  foundationCurrentWord = null;
  foundationAnswered = false;
  foundationInstantCardWrong = false;
  elements.vocabFoundationEnd.hidden = true;
  elements.vocabFoundationPromptMode.textContent = "N5 Vocabulary";
  elements.vocabFoundationPrompt.textContent = "語";
  elements.vocabFoundationPrompt.setAttribute("aria-label", "Vocabulary");
  elements.vocabFoundationInputLabel.textContent = "Choose a practice set to begin";
  elements.vocabFoundationInput.value = "";
  elements.vocabFoundationInput.disabled = true;
  elements.vocabFoundationCheck.disabled = true;
  elements.vocabFoundationCheck.textContent = "Check";
  setFoundationFeedback("", "Choose a category and 5, 10, 15 or 20 words. Practice for as long as you want.");
  updateFoundationLiveStats();
  renderFoundationSettingsUi();
}

function renderFoundationQuestion() {
  if (!foundationSession || !foundationCurrentWord) return;
  setFoundationStage("drill");
  const copy = foundationDirectionCopy(foundationSession.currentDirection);
  foundationAnswered = Boolean(foundationSession.currentAnswered);
  foundationInstantCardWrong = Boolean(foundationSession.currentCardWrong);
  elements.vocabFoundationEnd.hidden = false;
  elements.vocabFoundationPromptMode.textContent = copy.mode;
  elements.vocabFoundationInputLabel.textContent = copy.label;
  elements.vocabFoundationInput.placeholder = copy.placeholder;
  renderFoundationWord(elements.vocabFoundationPrompt, foundationCurrentWord, {
    showFurigana: foundationSession.currentDirection === "meaning"
      || foundationAnswered
      || foundationInstantCardWrong
  });
  elements.vocabFoundationInput.value = "";
  elements.vocabFoundationInput.disabled = foundationAnswered;
  elements.vocabFoundationInput.classList.remove("input-wrong");
  elements.vocabFoundationCheck.disabled = false;
  elements.vocabFoundationCheck.textContent = foundationAnswered ? "Next" : "Check";

  const answer = foundationCanonicalAnswer(
    foundationCurrentWord,
    foundationSession.currentDirection
  );
  if (foundationAnswered) {
    setFoundationFeedback(
      foundationSession.lastAnswerCorrect ? "correct" : "incorrect",
      foundationSession.lastAnswerCorrect
        ? `Correct. ${answer}.`
        : `Not quite. The answer is ${answer}. It will return soon.`
    );
  } else if (foundationInstantCardWrong) {
    setFoundationFeedback("incorrect", `The answer is ${answer}. Type it to continue.`);
  } else {
    setFoundationFeedback(
      "",
      foundationInstantCheckActive()
        ? "Checks itself as you type."
        : "Type your answer and press Enter."
    );
  }

  updateFoundationAnswerModeUi();
  updateFoundationLiveStats();
  if (!foundationAnswered) startFoundationQuestionTiming(true);
  if (!foundationAnswered) {
    const prompt = elements.vocabFoundationPrompt.getAttribute("aria-label")
      || elements.vocabFoundationPrompt.textContent;
    announceForAssistiveTechnology(`${copy.mode}. ${prompt}`);
  }
  requestAnimationFrame(() => {
    if (!elements.vocabPracticePage.hidden && !foundationAnswered) {
      elements.vocabFoundationInput.focus();
    }
  });
}

function chooseFoundationQuestion() {
  if (!foundationSession) return;
  const current = vocabFoundations.wordById(foundationSession.currentWordId);
  if (current) {
    foundationCurrentWord = current;
  } else {
    const wordId = chooseFoundationWordId();
    foundationCurrentWord = vocabFoundations.wordById(wordId);
    foundationSession.currentWordId = wordId;
    foundationSession.currentDirection = foundationDirectionForQuestion();
    foundationSession.currentCardWrong = false;
    foundationSession.currentAnswered = false;
    foundationSession.lastAnswerCorrect = false;
    foundationSession.questionNumber += 1;
    persistFoundationSession();
  }
  renderFoundationQuestion();
}

// Swaps the main column between the "meet a new word" study card and the drill
// card. The stats panel (and its collection path) stays visible in both.
function setFoundationStage(stage) {
  const introducing = stage === "introduce";
  elements.vocabFoundationIntroduce.hidden = !introducing;
  elements.vocabFoundationCard.hidden = introducing;
}

// True while the current session still has new words to meet before drilling.
function foundationIsIntroducing() {
  return Boolean(
    foundationSession
    && foundationSession.phase === "introduce"
    && Array.isArray(foundationSession.introduceIds)
    && foundationSession.introduceIndex < foundationSession.introduceIds.length
  );
}

// Computes the introduce plan for a set of chosen word ids and stores it on the
// session. New words (never met, never answered) are met first, in collection
// order; everything else drills directly.
function planFoundationSession(wordIds) {
  const plan = vocabLearning.planSession(
    wordIds,
    (id) => vocabFoundations.wordById(id),
    (id) => foundationWordStats(id)
  );
  foundationSession.introduceIds = plan.introduce;
  foundationSession.introduceIndex = 0;
  foundationSession.phase = plan.introduce.length ? "introduce" : "drill";
}

// Presents the current new word with its reading and meaning so the learner
// studies it before ever being quizzed on it.
function renderFoundationIntroduce() {
  const id = foundationSession.introduceIds[foundationSession.introduceIndex];
  const word = vocabFoundations.wordById(id);
  if (!word) {
    foundationSession.phase = "drill";
    renderFoundationDrill();
    return;
  }
  setFoundationStage("introduce");
  elements.vocabFoundationEnd.hidden = false;
  const total = foundationSession.introduceIds.length;
  const position = foundationSession.introduceIndex + 1;
  elements.vocabFoundationIntroduceStep.textContent = `New word ${position} of ${total}`;
  renderFoundationWord(elements.vocabFoundationIntroduceWord, word, { showFurigana: true });
  elements.vocabFoundationIntroduceReading.textContent = (word.romaji && word.romaji[0]) || word.kana || "";
  elements.vocabFoundationIntroduceMeaning.textContent = (word.meanings || []).join(", ");
  elements.vocabFoundationIntroduceNext.textContent = position >= total ? "Start practicing" : "Got it";
  updateFoundationLiveStats();
  requestAnimationFrame(() => {
    if (!elements.vocabPracticePage.hidden && foundationIsIntroducing()) {
      elements.vocabFoundationIntroduceNext.focus();
    }
  });
}

// Records that the current new word has been met (which moves it from "new" to
// "learning"), then advances to the next word or into the drill.
function advanceFoundationIntroduce() {
  if (!foundationIsIntroducing()) return;
  const id = foundationSession.introduceIds[foundationSession.introduceIndex];
  const stats = foundationWordStats(id);
  if (!stats.metAt) stats.metAt = Date.now();
  foundationSession.introduceIndex += 1;
  if (foundationSession.introduceIndex >= foundationSession.introduceIds.length) {
    foundationSession.phase = "drill";
  }
  persistFoundationSession();
  renderFoundationDrill();
}

function renderFoundationDrill() {
  renderFoundationSettingsUi();
  updateFoundationLiveStats();
  if (foundationIsIntroducing()) {
    renderFoundationIntroduce();
    return;
  }
  if (foundationSession) foundationSession.phase = "drill";
  setFoundationStage("drill");
  chooseFoundationQuestion();
}

function startFoundationSession() {
  clearTimeout(foundationAdvanceTimer);
  foundationAdvanceTimer = null;
  pauseFoundationTimer();
  const settings = { ...foundationSettings(), hasChosenSet: true };
  vocabDataStore.setFoundationSettings(settings);
  const selectedWordIds = prepareFoundationWordSet(settings.newWords);
  if (!selectedWordIds.length) {
    renderFoundationSettingsUi();
    return;
  }

  if (foundationSession) {
    foundationSession.wordIds = selectedWordIds;
    foundationSession.newWords = settings.newWords;
    foundationSession.direction = settings.direction;
    foundationSession.autoAdvance = settings.autoAdvance;
    foundationSession.instantCheck = settings.instantCheck;
    foundationSession.font = settings.font;
    foundationSession.selectedSources = [...settings.selectedSources];
    planFoundationSession(selectedWordIds);
    persistFoundationSession();
    const startsAccountabilityTimer = foundationPickerStartsTask;
    foundationPickerStartsTask = false;
    closeFoundationPicker();
    if (startsAccountabilityTimer) beginVocabAccountabilityTimer();
    if (foundationIsIntroducing()) {
      renderFoundationDrill();
    } else if (!foundationSession.wordIds.includes(foundationSession.currentWordId)) {
      advanceFoundationQuestion();
    } else {
      renderFoundationQuestion();
    }
    return;
  }

  foundationSession = {
    id: `foundation-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    startedAt: Date.now(),
    dateKey: localDateKey(),
    wordIds: selectedWordIds,
    newWords: settings.newWords,
    direction: settings.direction,
    autoAdvance: settings.autoAdvance,
    instantCheck: settings.instantCheck,
    font: settings.font,
    selectedSources: [...settings.selectedSources],
    elapsedSeconds: 0,
    correct: 0,
    incorrect: 0,
    totalResponseMs: 0,
    questionNumber: 0,
    coverage: [],
    retryQueue: [],
    wordResults: {},
    lastWordId: "",
    currentWordId: "",
    currentDirection: "",
    currentCardWrong: false,
    currentAnswered: false,
    lastAnswerCorrect: false,
    milestoneReached: false,
    phase: "drill",
    introduceIds: [],
    introduceIndex: 0
  };
  planFoundationSession(selectedWordIds);
  persistFoundationSession();
  const startsAccountabilityTimer = foundationPickerStartsTask;
  foundationPickerStartsTask = false;
  closeFoundationPicker();
  if (startsAccountabilityTimer) beginVocabAccountabilityTimer();
  renderFoundationDrill();
}

function applyFoundationQuickSettings(patch) {
  vocabDataStore.setFoundationSettings(vocabFoundations.normaliseSettings({
    ...foundationSettings(),
    ...patch
  }));
  saveVocabData();

  if (!foundationSession) {
    renderFoundationSettingsUi();
    return;
  }

  const settings = foundationSettings();
  const selectedWordIds = prepareFoundationWordSet(settings.newWords);
  if (!selectedWordIds.length) {
    renderFoundationSettingsUi();
    return;
  }

  foundationSession.wordIds = selectedWordIds;
  foundationSession.newWords = settings.newWords;
  foundationSession.selectedSources = [...settings.selectedSources];
  planFoundationSession(selectedWordIds);
  persistFoundationSession();
  renderFoundationSettingsUi();
  if (foundationIsIntroducing()) {
    renderFoundationDrill();
  } else if (!selectedWordIds.includes(foundationSession.currentWordId)) {
    advanceFoundationQuestion();
  } else {
    renderFoundationQuestion();
  }
}

function advanceFoundationQuestion() {
  clearTimeout(foundationAdvanceTimer);
  foundationAdvanceTimer = null;
  if (!foundationSession) return;
  pauseFoundationQuestionTiming();
  foundationSession.currentWordId = "";
  foundationSession.currentDirection = "";
  foundationSession.currentCardWrong = false;
  foundationSession.currentAnswered = false;
  foundationSession.lastAnswerCorrect = false;
  foundationAnswered = false;
  foundationInstantCardWrong = false;
  foundationCurrentWord = null;
  persistFoundationSession();
  chooseFoundationQuestion();
}

function recordFoundationAnswer(isCorrect, responseMs) {
  const id = foundationCurrentWord.id;
  const stats = foundationWordStats(id);
  const previous = { ...stats };
  const firstPass = !Object.hasOwn(foundationSession.wordResults, id);
  const result = foundationSession.wordResults[id] || { correct: 0, incorrect: 0 };
  const at = Date.now();
  stats.shown += 1;
  stats.lastSeenAt = at;
  stats.totalResponseMs += responseMs;
  stats[isCorrect ? "correct" : "incorrect"] += 1;
  recordMilestoneVocabAnswer(id, at, isCorrect, firstPass, previous, stats);
  result[isCorrect ? "correct" : "incorrect"] += 1;
  logStudyAnswer({ section: "vocab", item: id, ok: isCorrect, ms: responseMs, mode: `drill-${foundationSession.direction || "answer"}` });
  foundationSession.wordResults[id] = result;
  foundationSession[isCorrect ? "correct" : "incorrect"] += 1;
  foundationSession.totalResponseMs += responseMs;
  foundationSession.lastWordId = id;

  if (isCorrect && !foundationSession.coverage.includes(id)) {
    foundationSession.coverage.push(id);
  }
  if (!isCorrect && !foundationSession.retryQueue.some((item) => item.id === id)) {
    foundationSession.retryQueue.push({ id, due: foundationSession.questionNumber + 2 });
  }
  if (
    foundationSession.coverage.length === foundationSession.wordIds.length
    && !foundationSession.milestoneReached
  ) {
    foundationSession.milestoneReached = true;
  }
}

function judgeFoundationInstantCard(isCorrect) {
  const responseMs = currentFoundationResponseTime();
  recordFoundationAnswer(isCorrect, responseMs);
  foundationSession.lastAnswerCorrect = isCorrect;
  if (!isCorrect) {
    foundationSession.currentCardWrong = true;
    const answer = foundationCanonicalAnswer(
      foundationCurrentWord,
      foundationSession.currentDirection
    );
    setFoundationFeedback("incorrect", `The answer is ${answer}. Type it to continue.`);
  }
  persistFoundationSession();
  updateFoundationLiveStats();
}

function handleFoundationInstantInput(event) {
  if (!foundationInstantCheckActive() || !foundationCurrentWord || foundationAnswered) return;
  // A Japanese IME holds unconverted text until the learner confirms it, so
  // judge the answer on compositionend rather than mid-syllable.
  if (event?.isComposing) return;
  const verdict = vocabFoundations.answerVerdict(
    foundationCurrentWord,
    foundationSession.currentDirection,
    elements.vocabFoundationInput.value
  );

  if (verdict === "wrong") {
    elements.vocabFoundationInput.value = "";
    elements.vocabFoundationInput.classList.add("input-wrong");
    if (!foundationInstantCardWrong) {
      foundationInstantCardWrong = true;
      judgeFoundationInstantCard(false);
    }
    return;
  }

  elements.vocabFoundationInput.classList.remove("input-wrong");
  if (verdict === "correct") {
    if (!foundationInstantCardWrong) judgeFoundationInstantCard(true);
    foundationAnswered = true;
    foundationSession.currentAnswered = true;
    advanceFoundationQuestion();
    return;
  }

  if (!foundationInstantCardWrong) {
    setFoundationFeedback("", "Checks itself as you type.");
  }
}

function submitFoundationAnswer(event) {
  event.preventDefault();
  if (foundationInstantCheckActive() || !foundationSession || !foundationCurrentWord) return;
  if (foundationAnswered) {
    advanceFoundationQuestion();
    return;
  }
  const submitted = elements.vocabFoundationInput.value.trim();
  if (!submitted) {
    elements.vocabFoundationInput.focus();
    return;
  }

  const isCorrect = vocabFoundations.answerMatches(
    foundationCurrentWord,
    foundationSession.currentDirection,
    submitted
  );
  recordFoundationAnswer(isCorrect, currentFoundationResponseTime());
  foundationAnswered = true;
  foundationSession.currentAnswered = true;
  foundationSession.lastAnswerCorrect = isCorrect;
  elements.vocabFoundationInput.disabled = true;
  elements.vocabFoundationCheck.textContent = "Next";
  const answer = foundationCanonicalAnswer(
    foundationCurrentWord,
    foundationSession.currentDirection
  );
  setFoundationFeedback(
    isCorrect ? "correct" : "incorrect",
    isCorrect
      ? `Correct. ${answer}.`
      : `Not quite. The answer is ${answer}. It will return soon.`
  );
  persistFoundationSession();
  updateFoundationLiveStats();

  if (isCorrect && foundationSession.autoAdvance) {
    foundationAdvanceTimer = window.setTimeout(advanceFoundationQuestion, 850);
  } else {
    elements.vocabFoundationCheck.focus();
  }
}

function setFoundationDirection(direction) {
  if (!["meaning", "reading", "mixed", "flexible"].includes(direction)) return;
  vocabDataStore.setFoundationSettings(vocabFoundations.normaliseSettings({
    ...foundationSettings(),
    direction
  }));
  if (foundationSession) {
    foundationSession.direction = direction;
    persistFoundationSession();
    renderFoundationSettingsUi();
    advanceFoundationQuestion();
  } else {
    saveVocabData();
    renderFoundationSettingsUi();
  }
}

function setFoundationAutoAdvance(checked) {
  const enabled = Boolean(checked);
  vocabDataStore.setFoundationSettings(vocabFoundations.normaliseSettings({
    ...foundationSettings(),
    autoAdvance: enabled
  }));
  if (foundationSession) {
    foundationSession.autoAdvance = enabled;
    persistFoundationSession();
  } else {
    saveVocabData();
  }
  if (!enabled) {
    clearTimeout(foundationAdvanceTimer);
    foundationAdvanceTimer = null;
  }
  renderFoundationSettingsUi();
}

function setFoundationInstantCheck(checked) {
  const enabled = Boolean(checked);
  vocabDataStore.setFoundationSettings(vocabFoundations.normaliseSettings({
    ...foundationSettings(),
    instantCheck: enabled
  }));
  if (foundationSession) {
    foundationSession.instantCheck = enabled;
    persistFoundationSession();
  } else {
    saveVocabData();
  }
  updateFoundationAnswerModeUi();
  if (enabled) handleFoundationInstantInput();
  else if (!foundationAnswered) {
    setFoundationFeedback("", "Type your answer and press Enter.");
  }
}

function updateFoundationTimer() {
  const seconds = foundationSession?.elapsedSeconds || 0;
  elements.vocabFoundationTimerDisplay.textContent = formatTime(seconds);
  elements.vocabFoundationTimerToggle.textContent = foundationTimerInterval ? "Pause" : "Start";
  elements.vocabFoundationTimerToggle.disabled = !foundationSession;
  elements.vocabFoundationTimerReset.disabled = !foundationSession;
}

function startFoundationTimer() {
  if (!foundationSession || foundationTimerInterval) return;
  foundationTimerInterval = window.setInterval(() => {
    if (!foundationSession) return;
    foundationSession.elapsedSeconds += 1;
    updateFoundationTimer();
    if (foundationSession.elapsedSeconds % 5 === 0) persistFoundationSession();
  }, 1000);
  updateFoundationTimer();
}

function pauseFoundationTimer() {
  if (foundationTimerInterval) {
    window.clearInterval(foundationTimerInterval);
    foundationTimerInterval = null;
  }
  if (foundationSession) persistFoundationSession();
  updateFoundationTimer();
}

function resetFoundationTimer() {
  if (!foundationSession) return;
  foundationSession.elapsedSeconds = 0;
  persistFoundationSession();
  updateFoundationTimer();
}

function toggleFoundationTimer() {
  if (foundationTimerInterval) pauseFoundationTimer();
  else startFoundationTimer();
}

function foundationSummaryFromSession(session) {
  const total = session.correct + session.incorrect;
  return {
    answers: total,
    accuracy: total ? Math.round(session.correct / total * 100) : null,
    averageMs: total ? session.totalResponseMs / total : null,
    coverage: session.coverage.length,
    setSize: session.wordIds.length,
    elapsedSeconds: session.elapsedSeconds || 0
  };
}

function renderFoundationSummary(summary) {
  elements.vocabFoundationCompleteAnswers.textContent = summary.answers;
  elements.vocabFoundationCompleteAccuracy.textContent =
    summary.accuracy === null ? "—" : `${summary.accuracy}%`;
  elements.vocabFoundationCompleteAverage.textContent =
    summary.averageMs === null ? "—" : formatResponse(summary.averageMs);
  elements.vocabFoundationCompleteTime.textContent = formatTime(summary.elapsedSeconds);
  if (!elements.vocabFoundationSummaryDialog.open) {
    elements.vocabFoundationSummaryDialog.showModal();
  }
}

function endFoundationSession() {
  if (!foundationSession) return;
  pauseFoundationQuestionTiming();
  pauseFoundationTimer();
  cancelVocabAccountabilityTimer();
  clearTimeout(foundationAdvanceTimer);
  foundationAdvanceTimer = null;
  const endedAt = Date.now();
  const summary = foundationSummaryFromSession(foundationSession);
  vocabDataStore.addFoundationSession({
    id: foundationSession.id,
    level: JlptLevel.sectionLevel("vocab"),
    startedAt: foundationSession.startedAt,
    endedAt,
    dateKey: foundationSession.dateKey,
    completedOn: localDateKey(new Date(endedAt)),
    direction: foundationSession.direction,
    newWords: foundationSession.newWords,
    selectedSources: [...foundationSession.selectedSources],
    answers: summary.answers,
    correct: foundationSession.correct,
    incorrect: foundationSession.incorrect,
    totalResponseMs: foundationSession.totalResponseMs,
    elapsedSeconds: summary.elapsedSeconds,
    coverage: summary.coverage,
    setSize: summary.setSize,
    words: Object.entries(foundationSession.wordResults).map(([id, result]) => ({
      id,
      correct: Math.max(0, Number(result.correct) || 0),
      incorrect: Math.max(0, Number(result.incorrect) || 0)
    }))
  });
  vocabDataStore.clearFoundationActive();
  foundationSession = null;
  foundationCurrentWord = null;
  foundationAnswered = false;
  foundationInstantCardWrong = false;
  saveVocabData();
  recordN5StudySession("vocab", endedAt, summary.answers);
  renderFoundationStandby();
  renderFoundationSummary(summary);
}

function renderFoundationView() {
  foundationSession = vocabData.foundation.active;
  if (foundationSession) {
    foundationCurrentWord = vocabFoundations.wordById(foundationSession.currentWordId);
    renderFoundationDrill();
  } else {
    renderFoundationStandby();
    // Starting or opening the picker waits a frame, so act only if nothing has
    // taken over in the meantime. A Today task opens the picker straight after
    // this render, and auto-starting then would close it and start the task
    // timer before a set is chosen.
    requestAnimationFrame(() => {
      if (
        !elements.vocabView.hidden
        && vocabMode === "practice"
        && !foundationSession
        && !elements.vocabFoundationPickerDialog.open
        && !elements.vocabCustomSetDialog.open
        && !elements.vocabFoundationSummaryDialog.open
      ) {
        if (foundationSettings().hasChosenSet) startFoundationSession();
        else openFoundationPicker();
      }
    });
  }
}

let vocabLibraryCategory = "category:complete-n5";
let vocabLibrarySearchTerm = "";
let vocabCustomEditingId = "";
let vocabCustomDraftWordIds = new Set();
let vocabCustomVisibleWordIds = [];
let vocabCustomReturnToPicker = false;
let vocabCustomPendingDeleteId = "";

function createVocabLibraryWordCard(word) {
  const card = document.createElement("article");
  card.className = "vocab-library-word";

  const heading = document.createElement("div");
  heading.className = "vocab-library-word-heading";
  const term = document.createElement("div");
  term.className = "vocab-library-term";
  term.lang = "ja";
  renderFoundationWord(term, word);
  const type = document.createElement("span");
  type.className = "vocab-library-word-type";
  const includedLessons = word.genkiLessons.filter((lesson) => lesson <= 12);
  const lessonCopy = includedLessons.length
    ? ` · Genki ${includedLessons.join(", ")}`
    : "";
  type.textContent = `${word.partOfSpeech}${lessonCopy}`;
  heading.append(term, type);

  const reading = document.createElement("p");
  reading.className = "vocab-library-reading";
  reading.textContent = `${word.kana} · ${word.romaji.join(", ")}`;

  const meaning = document.createElement("p");
  meaning.className = "vocab-library-meaning";
  meaning.textContent = word.meanings.join("; ");

  card.append(heading, reading, meaning);
  return card;
}

function vocabLibrarySources() {
  const builtIn = vocabFoundations.vocabularyCategories();
  const custom = vocabData.foundation.customSets.map((set) => ({
    id: customSetSourceId(set),
    label: set.name,
    description: "A custom set saved on this computer.",
    group: "Your sets",
    sourceType: "custom",
    count: set.wordIds.length
  }));
  return [...builtIn, ...custom];
}

function vocabLibraryWordsForSource(sourceId) {
  const custom = foundationCustomSetFromSource(sourceId);
  if (custom) {
    const ids = new Set(custom.wordIds);
    return vocabFoundations.ALL_WORDS.filter((word) => ids.has(word.id));
  }
  return vocabFoundations.wordsForSource(sourceId);
}

function vocabWordMatchesSearch(word, query) {
  if (!query) return true;
  const haystack = [
    word.expression,
    ...word.alternatives,
    word.kana,
    ...word.alternateReadings,
    ...word.romaji,
    ...word.meanings
  ].join(" ").toLowerCase();
  return haystack.includes(query);
}

function createVocabLibraryCategoryButton(source) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "vocab-library-category";
  button.dataset.vocabLibraryCategory = source.id;
  const active = source.id === vocabLibraryCategory;
  button.classList.toggle("active", active);
  button.setAttribute("aria-pressed", String(active));

  const copy = document.createElement("span");
  const label = document.createElement("strong");
  const count = document.createElement("small");
  label.textContent = source.label;
  count.textContent = `${source.count} word${source.count === 1 ? "" : "s"}`;
  copy.append(label, count);

  const arrow = document.createElement("span");
  arrow.className = "vocab-library-category-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "›";
  button.append(copy, arrow);
  return button;
}

function renderVocabLibraryNavigation(sources) {
  const nodes = [];
  let lastGroup = "";
  sources.forEach((source) => {
    if (source.group !== lastGroup) {
      const heading = document.createElement("span");
      heading.className = "vocab-library-nav-heading";
      heading.textContent = source.group;
      nodes.push(heading);
      lastGroup = source.group;
    }
    nodes.push(createVocabLibraryCategoryButton(source));
  });
  if (!vocabData.foundation.customSets.length) {
    const heading = document.createElement("span");
    heading.className = "vocab-library-nav-heading";
    heading.textContent = "Your sets";
    const empty = document.createElement("p");
    empty.className = "vocab-library-nav-empty";
    empty.textContent = "No custom sets yet.";
    nodes.push(heading, empty);
  }
  elements.vocabLibraryCategories.replaceChildren(...nodes);
}

function renderVocabLibrary() {
  const sources = vocabLibrarySources();
  if (!sources.some((source) => source.id === vocabLibraryCategory)) {
    vocabLibraryCategory = "category:complete-n5";
  }
  const activeCategory = sources.find((source) => source.id === vocabLibraryCategory);
  const sourceWords = vocabLibraryWordsForSource(vocabLibraryCategory);
  const words = sourceWords.filter((word) => vocabWordMatchesSearch(word, vocabLibrarySearchTerm));
  const isCustom = activeCategory.sourceType === "custom";

  elements.vocabLibraryTotal.textContent = vocabFoundations.ALL_WORDS.length;
  elements.vocabLibraryCategoryTitle.textContent = activeCategory.label;
  elements.vocabLibraryCategorySummary.textContent = vocabLibrarySearchTerm
    ? `${words.length} matching word${words.length === 1 ? "" : "s"} in ${activeCategory.label}.`
    : activeCategory.description;
  elements.vocabLibraryCategoryCount.textContent =
    `${sourceWords.length} word${sourceWords.length === 1 ? "" : "s"}`;
  elements.vocabLibraryEditSet.hidden = !isCustom;
  elements.vocabLibraryDeleteSet.hidden = !isCustom;
  renderVocabLibraryNavigation(sources);

  if (words.length) {
    if (!vocabLibraryVirtualCollection) {
      vocabLibraryVirtualCollection = new VocabVirtualCollection({
        container: elements.vocabLibraryWords,
        scrollElement: elements.vocabLibraryBody,
        renderItem: createVocabLibraryWordCard,
        itemHeight: 160,
        gap: 10,
        minColumnWidth: 215,
        overscanRows: 3
      });
    }
    vocabLibraryVirtualCollection.setItems(words, { resetScroll: true });
  } else {
    vocabLibraryVirtualCollection?.destroy({ clear: true });
    vocabLibraryVirtualCollection = null;
    const empty = document.createElement("div");
    empty.className = "vocab-library-empty";
    const heading = document.createElement("h4");
    const copy = document.createElement("p");
    heading.textContent = vocabLibrarySearchTerm ? "No matching words" : "This set is empty";
    copy.textContent = vocabLibrarySearchTerm
      ? "Try a Japanese word, kana reading, romaji, or English meaning."
      : "Edit the set and add words from the N5 library.";
    empty.append(heading, copy);
    elements.vocabLibraryWords.replaceChildren(empty);
  }
  requestAnimationFrame(updateVocabLibraryScrollbar);
}

function vocabCustomSetSearchQuery() {
  return String(elements.vocabCustomSetSearch.value || "").trim().toLowerCase();
}

function vocabCustomSetFilteredWords() {
  const sourceId = elements.vocabCustomSetSourceFilter.value || "category:core-beginner";
  const query = vocabCustomSetSearchQuery();
  return vocabFoundations.wordsForSource(sourceId)
    .filter((word) => vocabWordMatchesSearch(word, query));
}

function createVocabCustomSetWordOption(word) {
  const label = document.createElement("label");
  label.className = "vocab-custom-set-word";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.value = word.id;
  input.checked = vocabCustomDraftWordIds.has(word.id);
  input.dataset.vocabCustomWord = word.id;

  const japanese = document.createElement("span");
  japanese.className = "vocab-custom-set-japanese";
  japanese.lang = "ja";
  renderFoundationWord(japanese, word);

  const copy = document.createElement("span");
  copy.className = "vocab-custom-set-word-copy";
  const reading = document.createElement("strong");
  const meaning = document.createElement("small");
  reading.textContent = `${word.kana} · ${word.romaji[0]}`;
  meaning.textContent = word.meanings.join("; ");
  copy.append(reading, meaning);

  label.append(input, japanese, copy);
  return label;
}

function renderVocabCustomSetWords() {
  const words = vocabCustomSetFilteredWords();
  vocabCustomVisibleWordIds = words.map((word) => word.id);
  if (words.length) {
    if (!vocabCustomSetVirtualCollection) {
      vocabCustomSetVirtualCollection = new VocabVirtualCollection({
        container: elements.vocabCustomSetWords,
        scrollElement: elements.vocabCustomSetWordScroll,
        renderItem: createVocabCustomSetWordOption,
        itemHeight: 74,
        gap: 8,
        minColumnWidth: 300,
        overscanRows: 4
      });
    }
    vocabCustomSetVirtualCollection.setItems(words, { resetScroll: true });
  } else {
    vocabCustomSetVirtualCollection?.destroy({ clear: true });
    vocabCustomSetVirtualCollection = null;
    const empty = document.createElement("div");
    empty.className = "vocab-custom-set-empty";
    empty.textContent = "No words match this filter.";
    elements.vocabCustomSetWords.replaceChildren(empty);
  }
  elements.vocabCustomSetCount.textContent = vocabCustomDraftWordIds.size;
  elements.vocabCustomSetSave.disabled =
    !elements.vocabCustomSetName.value.trim() || !vocabCustomDraftWordIds.size;
  requestAnimationFrame(updateVocabCustomSetScrollbar);
}

function populateVocabCustomSetFilters(preferredSource = "category:core-beginner") {
  const options = vocabFoundations.vocabularyCategories().map((source) => {
    const option = document.createElement("option");
    option.value = source.id;
    option.textContent = `${source.label} (${source.count})`;
    return option;
  });
  elements.vocabCustomSetSourceFilter.replaceChildren(...options);
  elements.vocabCustomSetSourceFilter.value =
    vocabFoundations.sourceById(preferredSource)
      ? preferredSource
      : "category:core-beginner";
}

function openVocabCustomSet(setId = "") {
  const set = vocabData.foundation.customSets.find((saved) => saved.id === setId) || null;
  vocabCustomEditingId = set?.id || "";
  vocabCustomDraftWordIds = new Set(set?.wordIds || []);
  vocabCustomReturnToPicker = elements.vocabFoundationPickerDialog.open;
  if (vocabCustomReturnToPicker) elements.vocabFoundationPickerDialog.close();

  elements.vocabCustomSetTitle.textContent = set
    ? "Edit custom set"
    : "Create a custom set";
  elements.vocabCustomSetName.value = set?.name || "";
  elements.vocabCustomSetSearch.value = "";
  const preferredSource = vocabFoundations.sourceById(vocabLibraryCategory)
    ? vocabLibraryCategory
    : "category:core-beginner";
  populateVocabCustomSetFilters(preferredSource);
  elements.vocabCustomSetWordScroll.scrollTop = 0;
  renderVocabCustomSetWords();
  if (!elements.vocabCustomSetDialog.open) elements.vocabCustomSetDialog.showModal();
  requestAnimationFrame(() => elements.vocabCustomSetName.focus());
}

function closeVocabCustomSet() {
  if (elements.vocabCustomSetDialog.open) elements.vocabCustomSetDialog.close();
  const reopenPicker = vocabCustomReturnToPicker;
  vocabCustomReturnToPicker = false;
  vocabCustomEditingId = "";
  vocabCustomDraftWordIds = new Set();
  vocabCustomVisibleWordIds = [];
  if (reopenPicker) openFoundationPicker();
  else resumeFoundationQuestionTiming();
}

function saveVocabCustomSet() {
  const name = elements.vocabCustomSetName.value.trim().slice(0, 60);
  const wordIds = vocabFoundations.ALL_WORDS
    .filter((word) => vocabCustomDraftWordIds.has(word.id))
    .map((word) => word.id);
  if (!name || !wordIds.length) {
    renderVocabCustomSetWords();
    return;
  }

  let set = vocabDataStore.updateCustomSet(vocabCustomEditingId, { name, wordIds });
  if (!set) {
    set = {
      id: `set-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      wordIds,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    vocabDataStore.addCustomSet(set);
    if (vocabCustomReturnToPicker) {
      vocabDataStore.setFoundationSelectedSources([
        ...foundationSettings().selectedSources,
        customSetSourceId(set)
      ]);
    }
  }
  vocabLibraryCategory = customSetSourceId(set);
  saveVocabData();
  renderVocabLibrary();
  closeVocabCustomSet();
}

function openDeleteVocabCustomSet(setId) {
  const set = vocabData.foundation.customSets.find((saved) => saved.id === setId);
  if (!set) return;
  vocabCustomPendingDeleteId = set.id;
  elements.vocabDeleteCustomSetCopy.textContent =
    `Delete “${set.name}”? The included N5 words and your practice progress will not be deleted.`;
  if (!elements.vocabDeleteCustomSetDialog.open) {
    elements.vocabDeleteCustomSetDialog.showModal();
  }
}

function closeDeleteVocabCustomSet() {
  if (elements.vocabDeleteCustomSetDialog.open) {
    elements.vocabDeleteCustomSetDialog.close();
  }
  vocabCustomPendingDeleteId = "";
}

function confirmDeleteVocabCustomSet() {
  const set = vocabData.foundation.customSets.find((saved) => (
    saved.id === vocabCustomPendingDeleteId
  ));
  if (!set) {
    closeDeleteVocabCustomSet();
    return;
  }
  const sourceId = customSetSourceId(set);
  vocabDataStore.deleteCustomSet(set.id);
  vocabDataStore.setFoundationSelectedSources(foundationSettings().selectedSources
    .filter((savedSourceId) => savedSourceId !== sourceId));
  if (vocabLibraryCategory === sourceId) {
    vocabLibraryCategory = "category:complete-n5";
  }
  saveVocabData();
  closeDeleteVocabCustomSet();
  renderVocabLibrary();
  renderFoundationSettingsUi();
}

function handleFoundationSourceChange(event) {
  const input = event.target.closest("[data-foundation-source]");
  if (!input) return;
  const selected = new Set(foundationSettings().selectedSources);
  if (input.checked) selected.add(input.value);
  else selected.delete(input.value);
  vocabDataStore.setFoundationSettings(vocabFoundations.normaliseSettings({
    ...foundationSettings(),
    selectedSources: [...selected]
  }));
  saveVocabData();
  renderFoundationSettingsUi();
  requestAnimationFrame(updateFoundationPickerScrollbar);
}
elements.vocabFoundationTopicOptions.addEventListener("change", handleFoundationSourceChange);
elements.vocabFoundationGenkiOptions.addEventListener("change", handleFoundationSourceChange);
elements.vocabFoundationCustomOptions.addEventListener("change", handleFoundationSourceChange);
elements.vocabFoundationSelectAllTopics.addEventListener("click", () => {
  vocabDataStore.setFoundationSettings(vocabFoundations.normaliseSettings({
    ...foundationSettings(),
    selectedSources: vocabFoundations.TOPIC_SOURCES.map((source) => source.id)
  }));
  saveVocabData();
  renderFoundationSettingsUi();
});
elements.vocabFoundationClearSources.addEventListener("click", () => {
  vocabDataStore.setFoundationSettings(vocabFoundations.normaliseSettings({
    ...foundationSettings(),
    selectedSources: []
  }));
  saveVocabData();
  renderFoundationSettingsUi();
});
elements.vocabFoundationCreateSet.addEventListener("click", () => openVocabCustomSet());
elements.vocabFoundationDirectionOptions.addEventListener("click", (event) => {
  const button = event.target.closest("[data-foundation-direction]");
  if (!button) return;
  setFoundationDirection(button.dataset.foundationDirection);
});
// The mode tabs belong to the Vocab shell and must exist as soon as the Vocab
// drill controller loads. Review-only rendering functions arrive with the
// companion Anki repair controller, and the My decks and Dictionary pages
// with the Vocab home controller, before this function is called. (The
// Lessons and Portfolio tabs were removed on 26 November 2026.)
// Modes, by tab:
//   Home         "decks": the Skoura N5 deck, laid out as Kanji's home; Vocab opens here. "review" (the Anki repair
//                queue, still opened from Anki Stats) and "library" (the word
//                lists, opened from it) keep this tab selected too.
//   Practice     "word-practice": Vocab Practice, laid out as Kanji's
//                (vocab-practice-controller.js). "practice" (this drill,
//                which Today's Vocab tasks still open) keeps this tab
//                selected.
//   Dictionary   "dictionary": the words from completed lessons.
const VOCAB_MODE_DESCRIPTIONS = Object.freeze({
  decks: "Every N5 word in one deck, Skoura N5, with short daily reviews.",
  dictionary: "Look up every word you've learned.",
  "word-practice": "Practice the words you've learned, for as long as you like.",
  practice: "Build a strong beginner vocabulary with short, focused drills.",
  review: "Repair vocabulary that your real Anki reviews identified as fragile.",
  library: "Browse every vocabulary word currently included in the app."
});

function setVocabMode(mode) {
  vocabMode = Object.hasOwn(VOCAB_MODE_DESCRIPTIONS, mode) ? mode : "decks";
  const showHome = ["decks", "dictionary"].includes(vocabMode);
  const showPractice = vocabMode === "practice";
  const showWordPractice = vocabMode === "word-practice";
  const showReview = vocabMode === "review";
  const showLibrary = vocabMode === "library";
  if (!showPractice) {
    closeFoundationQuickMenu();
    pauseFoundationQuestionTiming();
    pauseFoundationTimer();
  }
  [
    [elements.vocabReviewTab, vocabMode === "decks" || showReview || showLibrary],
    [elements.vocabPracticeTab, showPractice || showWordPractice],
    [elements.vocabDictionaryTab, vocabMode === "dictionary"]
  ].forEach(([tab, selected]) => {
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
  elements.vocabHomeFrame.hidden = !showHome;
  elements.vocabPracticePage.hidden = !showPractice;
  elements.vocabWordPracticePage.hidden = !showWordPractice;
  elements.vocabReviewPage.hidden = !showReview;
  elements.vocabLibraryPage.hidden = !showLibrary;
  // The practice set and stopwatch row belongs to Practice; the tabs sit in
  // the page header, as in Grammar.
  elements.vocabPracticeControls.hidden = !showPractice;
  elements.vocabPracticeConfiguration.hidden = !showPractice;
  elements.vocabPracticeStopwatch.hidden = !showPractice;
  elements.vocabOpenSettings.hidden = !showReview;
  elements.vocabFoundationEnd.hidden = !showPractice || !foundationSession;
  elements.vocabPageDescription.textContent = VOCAB_MODE_DESCRIPTIONS[vocabMode];
  // The deck's cog sits beside the tabs on Home, Practice and Dictionary
  // alike (it hides only while a study round is open). Anywhere else it
  // keeps its space, hidden, so the tabs don't move.
  const deckSettings = document.querySelector("#vocabHeaderSettings");
  const cogHere = ["decks", "word-practice", "dictionary"].includes(vocabMode);
  deckSettings.classList.toggle("is-placeholder", !cogHere);
  deckSettings.inert = !cogHere;
  // Vocab Home loads on demand; if it isn't ready yet it draws itself when
  // it is (vocab-home-controller.js, at the end).
  if (showHome) rendererControllers.get("vocab-home")?.show(vocabMode);
  else if (showReview) renderVocabView();
  else if (showPractice) renderFoundationView();
  else if (showLibrary) renderVocabLibrary();
  // Vocab Practice draws its set up when its tab opens, and leaves a round
  // or its results when another tab does.
  if (showWordPractice) rendererControllers.get("vocab-practice")?.render();
  else rendererControllers.get("vocab-practice")?.leave();
  requestAnimationFrame(updateVocabScrollbar);
  requestAnimationFrame(updateVocabLibraryScrollbar);
}

elements.vocabFoundationAutoAdvance.addEventListener("change", (event) => {
  setFoundationAutoAdvance(event.currentTarget.checked);
});
elements.vocabFoundationInstantCheck.addEventListener("change", (event) => {
  setFoundationInstantCheck(event.currentTarget.checked);
});
elements.vocabFoundationOpenPicker.addEventListener("click", openFoundationPicker);
elements.vocabFoundationClosePicker.addEventListener("click", closeFoundationPicker);
elements.vocabFoundationPickerDialog.addEventListener("close", resumeFoundationQuestionTiming);
elements.vocabFoundationPickerDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeFoundationPicker();
});
elements.vocabFoundationStart.addEventListener("click", startFoundationSession);
elements.vocabFoundationForm.addEventListener("submit", submitFoundationAnswer);
elements.vocabFoundationInput.addEventListener("input", handleFoundationInstantInput);
elements.vocabFoundationInput.addEventListener("compositionend", handleFoundationInstantInput);
elements.vocabFoundationIntroduceNext.addEventListener("click", advanceFoundationIntroduce);
elements.vocabFoundationEnd.addEventListener("click", endFoundationSession);
elements.vocabFoundationTimerToggle.addEventListener("click", toggleFoundationTimer);
elements.vocabFoundationTimerReset.addEventListener("click", resetFoundationTimer);
elements.vocabFoundationBackToToday.addEventListener("click", () => {
  elements.vocabFoundationSummaryDialog.close();
  showView("dashboard");
});
elements.vocabFoundationStartAgain.addEventListener("click", () => {
  elements.vocabFoundationSummaryDialog.close();
  renderFoundationStandby();
  openFoundationPicker();
});
elements.vocabDictionaryTab.addEventListener("click", () => setVocabMode("dictionary"));
elements.vocabPracticeTab.addEventListener("click", () => setVocabMode("word-practice"));
elements.vocabReviewTab.addEventListener("click", () => setVocabMode("decks"));
elements.vocabLibraryOpen.addEventListener("click", () => {
  setVocabMode("library");
  elements.vocabLibraryBack.focus();
});
elements.vocabLibraryBack.addEventListener("click", () => {
  setVocabMode("review");
  elements.vocabLibraryOpen.focus();
});
elements.vocabLibraryCategories.addEventListener("click", (event) => {
  const button = event.target.closest("[data-vocab-library-category]");
  if (!button) return;
  vocabLibraryCategory = button.dataset.vocabLibraryCategory;
  elements.vocabLibraryBody.scrollTop = 0;
  renderVocabLibrary();
});
elements.vocabLibrarySearch.addEventListener("input", () => {
  vocabLibrarySearchTerm = elements.vocabLibrarySearch.value.trim().toLowerCase();
  renderVocabLibrary();
});
elements.vocabLibraryCreateSet.addEventListener("click", () => openVocabCustomSet());
elements.vocabLibraryEditSet.addEventListener("click", () => {
  const set = foundationCustomSetFromSource(vocabLibraryCategory);
  if (set) openVocabCustomSet(set.id);
});
elements.vocabLibraryDeleteSet.addEventListener("click", () => {
  const set = foundationCustomSetFromSource(vocabLibraryCategory);
  if (set) openDeleteVocabCustomSet(set.id);
});
elements.vocabCustomSetClose.addEventListener("click", closeVocabCustomSet);
elements.vocabCustomSetCancel.addEventListener("click", closeVocabCustomSet);
elements.vocabCustomSetDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeVocabCustomSet();
});
elements.vocabCustomSetName.addEventListener("input", renderVocabCustomSetWords);
elements.vocabCustomSetSourceFilter.addEventListener("change", () => {
  elements.vocabCustomSetWordScroll.scrollTop = 0;
  renderVocabCustomSetWords();
});
elements.vocabCustomSetSearch.addEventListener("input", () => {
  elements.vocabCustomSetWordScroll.scrollTop = 0;
  renderVocabCustomSetWords();
});
elements.vocabCustomSetWords.addEventListener("change", (event) => {
  const input = event.target.closest("[data-vocab-custom-word]");
  if (!input) return;
  if (input.checked) vocabCustomDraftWordIds.add(input.value);
  else vocabCustomDraftWordIds.delete(input.value);
  elements.vocabCustomSetCount.textContent = vocabCustomDraftWordIds.size;
  elements.vocabCustomSetSave.disabled =
    !elements.vocabCustomSetName.value.trim() || !vocabCustomDraftWordIds.size;
});
elements.vocabCustomSetSelectShown.addEventListener("click", () => {
  vocabCustomVisibleWordIds.forEach((wordId) => vocabCustomDraftWordIds.add(wordId));
  renderVocabCustomSetWords();
});
elements.vocabCustomSetClear.addEventListener("click", () => {
  vocabCustomDraftWordIds.clear();
  renderVocabCustomSetWords();
});
elements.vocabCustomSetSave.addEventListener("click", saveVocabCustomSet);
elements.vocabDeleteCustomSetCancel.addEventListener("click", closeDeleteVocabCustomSet);
elements.vocabDeleteCustomSetConfirm.addEventListener("click", confirmDeleteVocabCustomSet);
elements.vocabDeleteCustomSetDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeDeleteVocabCustomSet();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseFoundationQuestionTiming();
  else resumeFoundationQuestionTiming();
});

registerRendererController("vocab-drill", {
  elements: ownRendererElements({
    prefixes: ["vocabFoundation", "vocabLibrary", "vocabCustomSet", "vocabDeleteCustomSet"],
    names: ["vocabPracticeControls", "vocabWordPracticePage", "vocabDictionaryTab", "vocabPracticeTab", "vocabPracticePage", "vocabPageDescription", "vocabTaskCountdown"]
  }),
  render: renderFoundationView,
  activate: resumeFoundationQuestionTiming,
  deactivate: pauseFoundationQuestionTiming,
  pauseTimer: pauseFoundationTimer
});
