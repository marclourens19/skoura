// Anki Repair controller: evidence-backed repair queue, recovery, settings, and lifecycle events.
// Vocab Repair deliberately remains separate from Anki scheduling. It reads
// evidence from Anki, stores only self-check outcomes locally, and never calls
// answerCards/ease APIs. A later real Anki review remains the proof of recovery.
let vocabQueue = [];
let vocabMode = "decks";
let vocabIndex = 0;
let vocabResults = [];
let vocabRevealed = false;
let vocabSettingsDraft = null;
let vocabSourceOptions = vocabEngine.collectSourceOptions(ankiStats.sessions);
let vocabRecoveryRecords = [];
let vocabRecoveryFilter = "all";
let activeVocabWordKey = "";
const vocabMediaCache = new Map();
let vocabConnectionAvailable = null;
let vocabConnectionCheck = 0;
let vocabStatusActionMode = "refresh";
let vocabHistoryHydrated = Boolean(window.__SKOURA_PREVIEW_ANKI_STATS)
  || !window.desktop?.loadAnkiHistory;

const VOCAB_DIRECTION_NAMES = {
  meaning: "Meaning recall",
  reading: "Reading recall",
  mixed: "Mixed recall",
  production: "Sentence production"
};

const VOCAB_RECOVERY_COPY = {
  "needs-repair": { label: "Needs repair", note: "Action recommended", tone: "needs" },
  "practised-today": { label: "Practiced today", note: "Pause until another day", tone: "practised" },
  "awaiting-confirmation": { label: "Waiting for Anki", note: "Scheduled review must confirm it", tone: "waiting" },
  "confirmed-recovered": { label: "Recovered", note: "Later reviews confirmed it", tone: "recovered" }
};

function setVocabStage(stage) {
  const changed = (
    elements.vocabIntro.hidden !== (stage !== "intro")
    || elements.vocabDrill.hidden !== (stage !== "drill")
    || elements.vocabComplete.hidden !== (stage !== "complete")
  );
  elements.vocabIntro.hidden = stage !== "intro";
  elements.vocabDrill.hidden = stage !== "drill";
  elements.vocabComplete.hidden = stage !== "complete";
  if (changed) elements.vocabBody.scrollTop = 0;
  requestAnimationFrame(updateVocabScrollbar);
}

function focusVocabHeading(element) {
  requestAnimationFrame(() => element?.focus({ preventScroll: true }));
}

function uniqueSessionCards(sessions) {
  const cards = new Map();
  sessions.forEach((session) => {
    (Array.isArray(session?.cards) ? session.cards : []).forEach((card) => {
      const key = vocabEngine.cardKey(card);
      if (!cards.has(key)) cards.set(key, card);
    });
  });
  return [...cards.values()];
}

function eligibleCardCount(cards, settings) {
  return cards.filter((card) => vocabEngine.eligibilityForCard(card, settings).eligible).length;
}

function setVocabStatus({ eyebrow, title, body, action = "", actionMode = "refresh", state = "neutral" }) {
  elements.vocabStatusEyebrow.textContent = eyebrow;
  elements.vocabStatusTitle.textContent = title;
  elements.vocabStatusBody.textContent = body;
  elements.vocabStatusAction.textContent = action;
  elements.vocabStatusAction.hidden = !action;
  elements.vocabStatusCard.dataset.state = state;
  vocabStatusActionMode = actionMode;
}

function renderVocabRecentSessions() {
  const sessions = vocabData.sessions.slice(0, 5);
  elements.vocabRecentCard.hidden = sessions.length === 0;
  elements.vocabRecentList.replaceChildren(...sessions.map((session) => {
    const latest = new Map();
    (session.cards || []).forEach((card) => latest.set(card.key, card));
    const cards = [...latest.values()];
    const confident = cards.filter((card) => vocabEngine.normaliseOutcome(card.outcome) === "confident").length;
    const slow = cards.filter((card) => vocabEngine.normaliseOutcome(card.outcome) === "slow").length;
    const forgot = cards.filter((card) => vocabEngine.normaliseOutcome(card.outcome) === "forgot").length;
    const row = document.createElement("div");
    row.className = "vocab-recent-row";
    const copy = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = session.completed ? "Repair practice" : "Partial repair practice";
    const date = document.createElement("span");
    date.textContent = new Date(Number(session.endedAt) || Number(session.startedAt)).toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    });
    copy.append(title, date);
    const result = document.createElement("span");
    result.className = "vocab-recent-result";
    result.textContent = `${confident} confident · ${slow} slow · ${forgot} forgot`;
    row.append(copy, result);
    return row;
  }));
}

function renderVocabQueueRows(queue) {
  elements.vocabCardList.replaceChildren(...queue.map((item, index) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "vocab-card-row";
    row.dataset.vocabWordKey = item.key;
    row.setAttribute("aria-label", `Open details for ${item.study.term}`);
    const position = document.createElement("span");
    position.className = "vocab-card-position";
    position.textContent = String(index + 1).padStart(2, "0");
    const copy = document.createElement("div");
    copy.className = "vocab-card-copy";
    const heading = document.createElement("div");
    heading.className = "vocab-card-term";
    const term = document.createElement("strong");
    term.textContent = item.study.term;
    const mode = document.createElement("span");
    mode.textContent = VOCAB_DIRECTION_NAMES[item.direction] || "Recall";
    heading.append(term, mode);
    const evidence = document.createElement("p");
    evidence.className = "vocab-card-prompt";
    evidence.textContent = item.reason;
    const source = document.createElement("span");
    source.className = "vocab-card-source";
    source.textContent = `${item.prescription?.title || "Focused repair"} · ${item.deckName || "Unknown deck"}`;
    const disclosure = document.createElement("span");
    disclosure.className = "vocab-card-disclosure";
    disclosure.textContent = "View plan";
    copy.append(heading, evidence, source);
    row.append(position, copy, disclosure);
    return row;
  }));
}

function recoveryRecordsForFilter() {
  if (vocabRecoveryFilter === "all") {
    return vocabRecoveryRecords.filter((record) => record.recovery.state !== "needs-repair");
  }
  return vocabRecoveryRecords.filter((record) => record.recovery.state === vocabRecoveryFilter);
}

function renderVocabRecoveryRows() {
  document.querySelectorAll("[data-vocab-recovery-filter]").forEach((button) => {
    const active = button.dataset.vocabRecoveryFilter === vocabRecoveryFilter;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  const records = recoveryRecordsForFilter();
  elements.vocabRecoveryCard.hidden = vocabRecoveryRecords.every((record) => (
    record.recovery.state === "needs-repair"
  ));
  elements.vocabRecoveryList.replaceChildren();
  if (!records.length && !elements.vocabRecoveryCard.hidden) {
    const empty = document.createElement("p");
    empty.className = "vocab-recovery-empty";
    empty.textContent = "No words are in this recovery stage.";
    elements.vocabRecoveryList.append(empty);
    return;
  }
  records.slice(0, 30).forEach((record) => {
    const copy = VOCAB_RECOVERY_COPY[record.recovery.state] || VOCAB_RECOVERY_COPY["needs-repair"];
    const row = document.createElement("button");
    row.type = "button";
    row.className = "vocab-recovery-row";
    row.dataset.vocabWordKey = record.key;
    const word = document.createElement("span");
    word.className = "vocab-recovery-word";
    const term = document.createElement("strong");
    term.textContent = record.study.term;
    const reading = document.createElement("small");
    reading.textContent = record.study.reading || record.study.meaning;
    word.append(term, reading);
    const state = document.createElement("span");
    state.className = `vocab-state-badge is-${copy.tone}`;
    state.textContent = copy.label;
    const note = document.createElement("span");
    note.className = "vocab-recovery-note";
    note.textContent = record.recovery.label || copy.note;
    row.append(word, state, note);
    elements.vocabRecoveryList.append(row);
  });
}

function renderVocabIntro() {
  const analysis = lifetimeAnkiPerformance();
  const settings = vocabEngine.normaliseSettings(vocabData.settings);
  const trackedCards = Array.isArray(analysis.trackedCards)
    ? analysis.trackedCards
    : uniqueSessionCards(analysis.trackedSessions);
  const weakCards = analysis.rankedCards.filter((card) => card.classification !== "recovered");
  const compatibleCount = eligibleCardCount(trackedCards, settings);
  vocabRecoveryRecords = vocabEngine.buildRecoveryRecords(
    analysis,
    settings,
    vocabData.sessions,
    vocabData.memoryAids
  );
  const stateCount = (state) => vocabRecoveryRecords.filter((record) => record.recovery.state === state).length;
  const needsRepairCount = stateCount("needs-repair");
  vocabQueue = vocabEngine.buildPracticeQueue(
    analysis,
    settings,
    vocabData.sessions,
    vocabData.memoryAids
  )
    .map((item) => ({ ...item, retry: false }));
  vocabSourceOptions = vocabEngine.collectSourceOptions([{ cards: trackedCards }]);
  setVocabStage("intro");

  elements.vocabWeakCount.textContent = needsRepairCount;
  elements.vocabPractisedCount.textContent = stateCount("practised-today");
  elements.vocabAwaitingCount.textContent = stateCount("awaiting-confirmation");
  elements.vocabRecoveredCount.textContent = stateCount("confirmed-recovered");
  elements.vocabDirectionSummary.textContent = VOCAB_DIRECTION_NAMES[settings.direction];
  const sourceCount = settings.includedDecks.length;
  elements.vocabSourceSummary.textContent = sourceCount
    ? `${sourceCount} selected deck${sourceCount === 1 ? "" : "s"}`
    : "All compatible sources";
  const excludedWeakCount = Math.max(0, weakCards.length - vocabRecoveryRecords.filter((record) => (
    record.recovery.state !== "confirmed-recovered"
  )).length);
  elements.vocabExcludedSummary.textContent = excludedWeakCount
    ? excludedWeakCount === 1
      ? "1 weak card was excluded because it did not look like vocabulary or match your filters."
      : `${excludedWeakCount} weak cards were excluded because they did not look like vocabulary or match your filters.`
    : "Only compatible vocabulary cards are included. Your Anki schedule is never changed.";
  elements.vocabStartDrill.textContent = `Start ${vocabQueue.length}-card repair`;
  elements.vocabReadyContent.hidden = vocabQueue.length === 0;
  renderVocabQueueRows(vocabQueue);
  renderVocabRecoveryRows();
  renderVocabRecentSessions();

  if (!vocabHistoryHydrated) {
    setVocabStatus({
      eyebrow: "Loading",
      title: "Checking your saved review history…",
      body: "Your repair queue will appear as soon as the local Anki history file is ready.",
      state: "loading"
    });
    return;
  }
  if (!analysis.trackedSessions.length) {
    if (vocabConnectionAvailable === false) {
      setVocabStatus({
        eyebrow: "Anki connection",
        title: "Connect Anki to build a repair queue",
        body: "Install AnkiConnect, keep Anki open while reviewing, and this page will identify fragile vocabulary automatically.",
        action: "Open Anki setup",
        actionMode: "anki",
        state: "setup"
      });
    } else {
      setVocabStatus({
        eyebrow: "Waiting for evidence",
        title: "Complete a tracked Anki review first",
        body: "The app needs real card results before it can distinguish a one-off mistake from vocabulary that genuinely needs repair.",
        action: "Check for reviews",
        actionMode: "refresh",
        state: "waiting"
      });
    }
    return;
  }
  if (!compatibleCount) {
    setVocabStatus({
      eyebrow: "Source setup",
      title: "No compatible vocabulary cards were found",
      body: "Your review history exists, but its note fields or filters do not currently identify any cards as vocabulary.",
      action: "Adjust settings",
      actionMode: "settings",
      state: "setup"
    });
    return;
  }
  if (!needsRepairCount) {
    setVocabStatus({
      eyebrow: "Queue clear",
      title: "Nothing needs repair right now",
      body: stateCount("awaiting-confirmation")
        ? "Your repaired words are waiting for scheduled Anki reviews to prove the improvement lasted."
        : "Your compatible vocabulary cards do not show a current weakness. Continue reviewing normally in Anki.",
      state: "healthy"
    });
    return;
  }
  if (!vocabQueue.length) {
    setVocabStatus({
      eyebrow: "Queue paused",
      title: "Today’s repair work is complete",
      body: "Words practiced today are deliberately paused. Another day or a scheduled Anki review will provide better evidence than immediate repetition.",
      state: "healthy"
    });
    return;
  }
  setVocabStatus({
    eyebrow: "Repair queue ready",
    title: `${vocabQueue.length} focused card${vocabQueue.length === 1 ? "" : "s"} selected`,
    body: "Recurring weaknesses come first, and each word has a concrete repair plan. Answers remain hidden until you reveal them.",
    state: "ready"
  });
}

function serialisableVocabQueue(queue) {
  return queue.map((item) => ({
    key: item.key,
    cardId: item.cardId,
    deckName: item.deckName,
    modelName: item.modelName,
    classification: item.classification,
    reason: item.reason,
    score: item.score,
    direction: item.direction,
    study: item.study,
    recovery: item.recovery,
    prescription: item.prescription,
    confusions: item.confusions,
    memoryAid: item.memoryAid,
    cue: item.cue,
    prompt: item.prompt,
    answerLabel: item.answerLabel,
    answer: item.answer,
    supporting: item.supporting,
    retry: Boolean(item.retry)
  }));
}

function persistActiveVocabDrill() {
  if (!vocabData.active) return;
  vocabDataStore.recordRepairProgress({
    queue: serialisableVocabQueue(vocabQueue),
    index: vocabIndex,
    results: vocabResults,
    revealed: vocabRevealed
  });
  saveVocabData();
}

async function fetchVocabMedia(filename) {
  if (vocabMediaCache.has(filename)) return vocabMediaCache.get(filename);
  if (!window.desktop?.ankiConnectMedia) return null;
  try {
    const result = await window.desktop.ankiConnectMedia(filename);
    const media = result?.available ? result : null;
    vocabMediaCache.set(filename, media);
    return media;
  } catch {
    vocabMediaCache.set(filename, null);
    return null;
  }
}

async function renderVocabMedia(container, mediaItems) {
  const token = String(Date.now()) + Math.random();
  container.dataset.renderToken = token;
  container.replaceChildren();
  const items = Array.isArray(mediaItems) ? mediaItems.slice(0, 4) : [];
  container.hidden = items.length === 0;
  if (!items.length) return;
  const loading = document.createElement("span");
  loading.className = "vocab-media-loading";
  loading.textContent = "Loading Anki media…";
  container.append(loading);
  const nodes = [];
  for (const item of items) {
    const media = await fetchVocabMedia(item.filename);
    if (container.dataset.renderToken !== token) return;
    if (!media?.dataUrl) continue;
    if (item.type === "audio") {
      const audio = document.createElement("audio");
      audio.controls = true;
      audio.preload = "none";
      audio.src = media.dataUrl;
      audio.setAttribute("aria-label", `Pronunciation audio: ${item.filename}`);
      nodes.push(audio);
    } else if (item.type === "image") {
      const image = document.createElement("img");
      image.src = media.dataUrl;
      image.alt = "Image from the Anki card";
      nodes.push(image);
    }
  }
  if (container.dataset.renderToken !== token) return;
  if (nodes.length) container.replaceChildren(...nodes);
  else {
    loading.textContent = window.desktop?.ankiConnectMedia
      ? "Open Anki to load this card’s media."
      : "Anki media is available in the desktop app.";
    container.replaceChildren(loading);
  }
}

function createVocabEvidence(label, value) {
  const block = document.createElement("div");
  const caption = document.createElement("span");
  caption.textContent = label;
  const content = document.createElement("strong");
  content.textContent = value;
  block.append(caption, content);
  return block;
}

function renderVocabWordConfusions(record) {
  const memory = vocabData.memoryAids[record.key] || {};
  const manual = new Set(Array.isArray(memory.confusionKeys) ? memory.confusionKeys : []);
  elements.vocabWordConfusions.replaceChildren();
  if (!record.confusions?.length) {
    const empty = document.createElement("p");
    empty.className = "vocab-settings-empty";
    empty.textContent = "No likely confusion pair was found.";
    elements.vocabWordConfusions.append(empty);
  } else {
    record.confusions.forEach((confusion) => {
      const row = document.createElement("div");
      row.className = "vocab-confusion-row";
      const copy = document.createElement("span");
      const term = document.createElement("strong");
      term.textContent = confusion.term;
      const reason = document.createElement("small");
      reason.textContent = `${confusion.reading || confusion.meaning} · ${confusion.reason}`;
      copy.append(term, reason);
      row.append(copy);
      if (manual.has(confusion.key)) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "text-button";
        remove.textContent = "Remove";
        remove.addEventListener("click", () => {
          // Read the saved aid again: saving a mnemonic since this render
          // stores a new object, and `memory` would bring the old one back.
          const current = vocabData.memoryAids[record.key] || {};
          vocabDataStore.updateMemoryAid(record.key, current, {
            confusionKeys: (Array.isArray(current.confusionKeys) ? current.confusionKeys : [])
              .filter((key) => key !== confusion.key),
            updatedAt: Date.now()
          });
          saveVocabData();
          renderVocabIntro();
          openVocabWord(record.key);
        });
        row.append(remove);
      }
      elements.vocabWordConfusions.append(row);
    });
  }
  const existing = new Set(record.confusions?.map((item) => item.key) || []);
  const options = vocabRecoveryRecords.filter((candidate) => (
    candidate.key !== record.key && !existing.has(candidate.key)
  ));
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = options.length ? "Choose a vocabulary word" : "No other captured words";
  elements.vocabWordConfusionSelect.replaceChildren(placeholder, ...options.map((candidate) => {
    const option = document.createElement("option");
    option.value = candidate.key;
    option.textContent = `${candidate.study.term}${candidate.study.reading ? ` · ${candidate.study.reading}` : ""}`;
    return option;
  }));
  elements.vocabAddConfusion.disabled = options.length === 0;
}

function openVocabWord(key) {
  const record = vocabRecoveryRecords.find((item) => item.key === key);
  if (!record) return;
  activeVocabWordKey = key;
  const stateCopy = VOCAB_RECOVERY_COPY[record.recovery.state] || VOCAB_RECOVERY_COPY["needs-repair"];
  elements.vocabWordState.className = `vocab-state-badge is-${stateCopy.tone}`;
  elements.vocabWordState.textContent = stateCopy.label;
  elements.vocabWordTerm.textContent = record.study.term;
  elements.vocabWordReading.textContent = record.study.reading || "No separate reading was captured";
  elements.vocabWordMeaning.textContent = record.study.meaning || "No meaning was captured";
  elements.vocabWordExample.textContent = record.study.example || "";
  elements.vocabWordExample.hidden = !record.study.example;
  renderVocabMedia(elements.vocabWordMedia, record.study.media);
  elements.vocabWordReason.textContent = record.reason;
  const source = record.source || {};
  const days = source.troubleDates instanceof Set ? source.troubleDates.size : (source.troubleDates || []).length;
  elements.vocabWordEvidence.replaceChildren(
    createVocabEvidence("Trouble days", String(days)),
    createVocabEvidence("First misses", String(Math.max(0, Number(source.misses) || 0))),
    createVocabEvidence("Hard recalls", String(Math.max(0, Number(source.hard) || 0))),
    createVocabEvidence("Slow recalls", String(Math.max(0, Number(source.slow) || 0))),
    createVocabEvidence("Lapses", String(Math.max(0, Number(source.lapses) || 0))),
    createVocabEvidence("Anki reviews", String(Math.max(0, Number(source.lifetimeReps) || source.encounters || 0)))
  );
  const history = Array.isArray(source.reviewHistory) ? source.reviewHistory.slice(-8).reverse() : [];
  elements.vocabWordTimeline.replaceChildren();
  if (history.length) {
    const title = document.createElement("h4");
    title.textContent = "Recent evidence";
    elements.vocabWordTimeline.append(title);
    history.forEach((review) => {
      const row = document.createElement("div");
      row.className = `vocab-timeline-row ${review.troubled ? "is-trouble" : "is-success"}`;
      const date = document.createElement("strong");
      date.textContent = new Date(review.reviewedAt).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short"
      });
      const result = document.createElement("span");
      const rating = ANKI_RATING_NAMES[review.firstRating] || "Review";
      result.textContent = `${rating} · ${formatResponse(review.firstResponseMs)}`;
      row.append(date, result);
      elements.vocabWordTimeline.append(row);
    });
  }
  const plan = record.prescription;
  elements.vocabWordPlanTitle.textContent = plan.title;
  elements.vocabWordPlanSummary.textContent = plan.summary;
  elements.vocabWordPlanSteps.replaceChildren(...plan.steps.map((step) => {
    const item = document.createElement("li");
    item.textContent = step;
    return item;
  }));
  const memory = vocabData.memoryAids[key] || {};
  elements.vocabWordMnemonic.value = memory.mnemonic || "";
  elements.vocabWordSentence.value = memory.sentence || "";
  elements.vocabMemoryAidStatus.textContent = "";
  renderVocabWordConfusions(record);
  if (!elements.vocabWordDialog.open) elements.vocabWordDialog.showModal();
}

function renderVocabDrillCard({ restoreReveal = false } = {}) {
  const item = vocabQueue[vocabIndex];
  if (!item) {
    finishVocabDrill("complete");
    return;
  }
  vocabRevealed = Boolean(restoreReveal);
  const retryLabel = item.retry ? " · retry" : "";
  elements.vocabDrillProgress.textContent = `Card ${vocabIndex + 1} of ${vocabQueue.length}${retryLabel}`;
  elements.vocabDrillMode.textContent = VOCAB_DIRECTION_NAMES[item.direction] || "Recall";
  elements.vocabDrillTerm.textContent = item.cue;
  elements.vocabDrillPrompt.textContent = item.prompt;
  elements.vocabDrillSource.textContent = item.deckName || "Unknown deck";
  elements.vocabDrillReason.textContent = item.reason;
  elements.vocabDrillAnswerLabel.textContent = item.answerLabel || "Answer";
  elements.vocabDrillAnswerText.textContent = item.answer || "No checkable answer was saved.";
  const supporting = item.supporting
    ? item.direction === "reading"
      ? `Meaning: ${item.supporting}`
      : `Reading: ${item.supporting}`
    : "";
  elements.vocabDrillSupporting.textContent = supporting;
  elements.vocabDrillSupporting.hidden = !supporting;
  elements.vocabDrillWhy.textContent = "Your self-check is saved locally. It never changes the card’s Anki interval.";
  const plan = item.prescription || {
    title: "Focused repair",
    summary: "Make one honest retrieval attempt, then let Anki test it later.",
    steps: []
  };
  elements.vocabDrillPrescriptionTitle.textContent = plan.title;
  elements.vocabDrillPrescriptionSummary.textContent = plan.summary;
  elements.vocabDrillPrescriptionSteps.replaceChildren(...plan.steps.map((step) => {
    const node = document.createElement("li");
    node.textContent = step;
    return node;
  }));
  elements.vocabDrillAnswer.hidden = !vocabRevealed;
  elements.vocabDrillReveal.hidden = vocabRevealed;
  elements.vocabDrillJudge.hidden = !vocabRevealed;
  if (vocabRevealed) renderVocabMedia(elements.vocabDrillMedia, item.study.media);
  else {
    elements.vocabDrillMedia.replaceChildren();
    elements.vocabDrillMedia.hidden = true;
  }
  setVocabStage("drill");
  focusVocabHeading(elements.vocabDrillTerm);
}

function startVocabDrill() {
  if (!vocabQueue.length) return;
  vocabIndex = 0;
  vocabResults = [];
  vocabRevealed = false;
  vocabDataStore.startRepairRound({
    id: `vocab-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    startedAt: Date.now(),
    direction: vocabData.settings.direction,
    queue: serialisableVocabQueue(vocabQueue),
    index: 0,
    results: [],
    revealed: false
  });
  saveVocabData();
  renderVocabDrillCard();
}

function resumeVocabDrill() {
  const active = vocabData.active;
  if (!active || !Array.isArray(active.queue) || !active.queue.length) return false;
  vocabQueue = active.queue.map((item) => ({ ...item, retry: Boolean(item.retry) }));
  vocabIndex = Math.min(Math.max(0, Number(active.index) || 0), vocabQueue.length - 1);
  vocabResults = Array.isArray(active.results) ? active.results : [];
  renderVocabDrillCard({ restoreReveal: Boolean(active.revealed) });
  return true;
}

function revealVocabDrillAnswer() {
  if (!vocabQueue[vocabIndex]) return;
  vocabRevealed = true;
  elements.vocabDrillAnswer.hidden = false;
  elements.vocabDrillReveal.hidden = true;
  elements.vocabDrillJudge.hidden = false;
  renderVocabMedia(elements.vocabDrillMedia, vocabQueue[vocabIndex]?.study?.media);
  persistActiveVocabDrill();
  requestAnimationFrame(() => elements.vocabDrillConfident.focus({ preventScroll: true }));
}

function summariseVocabResults() {
  return vocabEngine.summarisePracticeResults(vocabResults);
}

function finishVocabDrill(reason = "ended") {
  const active = vocabData.active;
  const summaries = summariseVocabResults();
  if (active && summaries.length) {
    vocabDataStore.addRepairSession({
      id: active.id,
      startedAt: Number(active.startedAt) || Date.now(),
      endedAt: Date.now(),
      completed: reason === "complete",
      direction: active.direction,
      cards: summaries.map((result) => ({
        key: result.key,
        cardId: result.cardId,
        display: result.display,
        direction: result.direction,
        outcome: result.outcome,
        attempts: result.attempts,
        improvedOnRetry: result.improvedOnRetry,
        recoveredOnRetry: result.recoveredOnRetry
      }))
    });
  }
  vocabDataStore.clearRepairRound();
  saveVocabData();
  setVocabStage("complete");
  const confident = summaries.filter((item) => item.outcome === "confident").length;
  const slow = summaries.filter((item) => item.outcome === "slow").length;
  const forgot = summaries.filter((item) => item.outcome === "forgot").length;
  const improvedOnRetry = summaries.filter((item) => item.improvedOnRetry).length;
  elements.vocabCompleteCount.textContent = summaries.length;
  elements.vocabCompleteConfident.textContent = confident;
  elements.vocabCompleteSlow.textContent = slow;
  elements.vocabCompleteForgot.textContent = forgot;
  elements.vocabCompleteHeadline.textContent = summaries.length
    ? reason === "complete"
      ? "Repair practice complete"
      : "Repair practice saved"
    : "No answers recorded";
  elements.vocabCompleteSummary.textContent = summaries.length
    ? forgot || slow
      ? `${forgot} forgotten and ${slow} slow. They are marked practiced for today instead of being drilled endlessly.${improvedOnRetry
        ? ` ${improvedOnRetry} improved on a retry, but that does not count as recovery.`
        : ""} A later scheduled Anki review provides the real evidence.`
      : "Every word was recalled confidently. They now wait for later scheduled Anki reviews to confirm the repair lasted."
    : "Ending before the first self-check creates no session. Your Anki schedule was not touched.";
  focusVocabHeading(elements.vocabCompleteHeadline);
}

function judgeVocabDrillCard(outcome) {
  if (!vocabRevealed) return;
  const item = vocabQueue[vocabIndex];
  vocabResults.push({
    key: item.key,
    cardId: item.cardId,
    display: item.study.term,
    direction: item.direction,
    outcome,
    attemptedAt: Date.now(),
    retry: Boolean(item.retry)
  });
  if ((outcome === "forgot" || outcome === "slow") && !item.retry) {
    const retryAlreadyQueued = vocabQueue.slice(vocabIndex + 1).some((queued) => (
      queued.key === item.key && queued.retry
    ));
    if (!retryAlreadyQueued) vocabQueue.push({ ...item, retry: true });
  }
  vocabIndex += 1;
  vocabRevealed = false;
  if (vocabIndex < vocabQueue.length) {
    persistActiveVocabDrill();
    renderVocabDrillCard();
  } else {
    finishVocabDrill("complete");
  }
}

function renderVocabView() {
  if (resumeVocabDrill()) return;
  renderVocabIntro();
}

function refreshVocabFromAnki() {
  vocabHistoryHydrated = ankiHistoryHydrated;
  const trackedCards = lifetimeAnkiPerformance().trackedCards || [];
  vocabSourceOptions = vocabEngine.collectSourceOptions([{ cards: trackedCards }]);
  if (!elements.vocabView.hidden && !vocabData.active && elements.vocabComplete.hidden) {
    renderVocabIntro();
  }
}

async function refreshVocabConnection() {
  const check = ++vocabConnectionCheck;
  try {
    const result = await window.desktop?.ankiConnectProbe?.();
    if (check !== vocabConnectionCheck) return;
    vocabConnectionAvailable = Boolean(result?.available);
  } catch {
    if (check !== vocabConnectionCheck) return;
    vocabConnectionAvailable = false;
  }
  if (!elements.vocabView.hidden && !vocabData.active && !elements.vocabIntro.hidden) {
    renderVocabIntro();
  }
}

function cloneVocabSettings(settings) {
  return JSON.parse(JSON.stringify(vocabEngine.normaliseSettings(settings)));
}

function updateVocabSettingButtons() {
  document.querySelectorAll("[data-vocab-queue-size]").forEach((button) => {
    const active = Number(button.dataset.vocabQueueSize) === vocabSettingsDraft.queueSize;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  document.querySelectorAll("[data-vocab-direction]").forEach((button) => {
    const active = button.dataset.vocabDirection === vocabSettingsDraft.direction;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function renderVocabFilterList(container, options, selected, property) {
  if (!options.length) {
    const empty = document.createElement("p");
    empty.className = "vocab-settings-empty";
    empty.textContent = "No options have been captured from Anki yet.";
    container.replaceChildren(empty);
    return;
  }
  container.replaceChildren(...options.map((option) => {
    const label = document.createElement("label");
    label.className = "vocab-filter-option";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = selected.some((saved) => saved.toLowerCase() === option.toLowerCase());
    const text = document.createElement("span");
    text.textContent = option;
    input.addEventListener("change", () => {
      const current = new Map(vocabSettingsDraft[property].map((saved) => [saved.toLowerCase(), saved]));
      if (input.checked) current.set(option.toLowerCase(), option);
      else current.delete(option.toLowerCase());
      vocabSettingsDraft[property] = [...current.values()];
    });
    label.append(input, text);
    return label;
  }));
}

function createVocabFieldSelect(model, role, fields) {
  const label = document.createElement("label");
  label.className = "field";
  const caption = document.createElement("span");
  caption.textContent = role[0].toUpperCase() + role.slice(1);
  const select = document.createElement("select");
  const automatic = document.createElement("option");
  automatic.value = "";
  automatic.textContent = "Auto detect";
  select.append(automatic, ...fields.map((field) => {
    const option = document.createElement("option");
    option.value = field;
    option.textContent = field;
    return option;
  }));
  select.value = vocabSettingsDraft.fieldMappings?.[model]?.[role] || "";
  select.addEventListener("change", () => {
    if (!vocabSettingsDraft.fieldMappings[model]) vocabSettingsDraft.fieldMappings[model] = {};
    if (select.value) vocabSettingsDraft.fieldMappings[model][role] = select.value;
    else delete vocabSettingsDraft.fieldMappings[model][role];
    if (!Object.keys(vocabSettingsDraft.fieldMappings[model]).length) {
      delete vocabSettingsDraft.fieldMappings[model];
    }
  });
  label.append(caption, select);
  return label;
}

function renderVocabFieldMappings() {
  const entries = Object.entries(vocabSourceOptions.fieldsByModel)
    .filter(([, fields]) => fields.length);
  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "vocab-settings-empty";
    empty.textContent = "Field names will appear after a new tracked Anki review.";
    elements.vocabFieldMappings.replaceChildren(empty);
    return;
  }
  elements.vocabFieldMappings.replaceChildren(...entries.map(([model, fields]) => {
    const details = document.createElement("details");
    details.className = "vocab-mapping-card";
    const summary = document.createElement("summary");
    const name = document.createElement("strong");
    name.textContent = model;
    const hint = document.createElement("span");
    hint.textContent = vocabSettingsDraft.fieldMappings[model] ? "Custom mapping" : "Automatic";
    summary.append(name, hint);
    const grid = document.createElement("div");
    grid.className = "vocab-mapping-grid";
    ["term", "reading", "meaning", "example"].forEach((role) => {
      grid.append(createVocabFieldSelect(model, role, fields));
    });
    details.append(summary, grid);
    return details;
  }));
}

function renderVocabSettingsDraft() {
  updateVocabSettingButtons();
  renderVocabFilterList(
    elements.vocabDeckFilters,
    vocabSourceOptions.decks,
    vocabSettingsDraft.includedDecks,
    "includedDecks"
  );
  renderVocabFilterList(
    elements.vocabModelFilters,
    vocabSourceOptions.models,
    vocabSettingsDraft.includedModels,
    "includedModels"
  );
  elements.vocabIncludeTags.value = vocabSettingsDraft.includeTags.join(", ");
  elements.vocabExcludeTags.value = vocabSettingsDraft.excludeTags.join(", ");
  renderVocabFieldMappings();
}

function openVocabSettings() {
  vocabSourceOptions = vocabEngine.collectSourceOptions(ankiStats.sessions);
  vocabSettingsDraft = cloneVocabSettings(vocabData.settings);
  renderVocabSettingsDraft();
  elements.vocabSettingsDialog.showModal();
  requestAnimationFrame(updateVocabSettingsScrollbar);
}

function closeVocabSettings() {
  if (elements.vocabSettingsDialog.open) elements.vocabSettingsDialog.close();
  vocabSettingsDraft = null;
  updateVocabSettingsScrollbar();
}

function tagListFromInput(value) {
  return String(value || "").split(",").map((tag) => tag.trim()).filter(Boolean);
}

elements.vocabFoundationSizeOptions.addEventListener("click", (event) => {
  const button = event.target.closest("[data-foundation-size]");
  if (!button) return;
  vocabDataStore.setFoundationSettings(vocabFoundations.normaliseSettings({
    ...foundationSettings(),
    newWords: Number(button.dataset.foundationSize)
  }));
  saveVocabData();
  renderFoundationSettingsUi();
});
elements.vocabFoundationQuickToggle.addEventListener("click", () => {
  setFoundationQuickMenu(elements.vocabFoundationQuickMenu.hidden);
});
elements.vocabFoundationQuickToggle.addEventListener("keydown", (event) => {
  if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
  event.preventDefault();
  setFoundationQuickMenu(true);
  const target = event.key === "ArrowUp"
    ? elements.vocabFoundationQuickAdvanced
    : elements.vocabFoundationQuickSource;
  target.focus();
});
elements.vocabFoundationQuickSource.addEventListener("change", (event) => {
  if (!event.currentTarget.value) return;
  applyFoundationQuickSettings({
    selectedSources: [event.currentTarget.value]
  });
});
elements.vocabFoundationQuickSize.addEventListener("change", (event) => {
  applyFoundationQuickSettings({
    newWords: Number(event.currentTarget.value)
  });
});
elements.vocabFoundationQuickAdvanced.addEventListener("click", () => {
  closeFoundationQuickMenu();
  openFoundationPicker();
});
document.addEventListener("pointerdown", (event) => {
  if (elements.vocabFoundationQuickMenu.hidden) return;
  if (elements.vocabFoundationQuickPicker.contains(event.target)) return;
  closeFoundationQuickMenu();
});
document.addEventListener("focusin", (event) => {
  if (elements.vocabFoundationQuickMenu.hidden) return;
  if (elements.vocabFoundationQuickPicker.contains(event.target)) return;
  closeFoundationQuickMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || elements.vocabFoundationQuickMenu.hidden) return;
  event.preventDefault();
  closeFoundationQuickMenu();
  elements.vocabFoundationQuickToggle.focus();
});
elements.vocabStartDrill.addEventListener("click", startVocabDrill);
elements.vocabDrillReveal.addEventListener("click", revealVocabDrillAnswer);
elements.vocabDrillForgot.addEventListener("click", () => judgeVocabDrillCard("forgot"));
elements.vocabDrillSlow.addEventListener("click", () => judgeVocabDrillCard("slow"));
elements.vocabDrillConfident.addEventListener("click", () => judgeVocabDrillCard("confident"));
elements.vocabDrillEnd.addEventListener("click", () => finishVocabDrill("ended"));
elements.vocabBackToList.addEventListener("click", renderVocabIntro);
elements.vocabPracticeAgain.addEventListener("click", () => {
  renderVocabIntro();
  startVocabDrill();
});
elements.vocabCardList.addEventListener("click", (event) => {
  const row = event.target.closest("[data-vocab-word-key]");
  if (row) openVocabWord(row.dataset.vocabWordKey);
});
elements.vocabRecoveryList.addEventListener("click", (event) => {
  const row = event.target.closest("[data-vocab-word-key]");
  if (row) openVocabWord(row.dataset.vocabWordKey);
});
elements.vocabRecoveryFilters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-vocab-recovery-filter]");
  if (!button) return;
  vocabRecoveryFilter = button.dataset.vocabRecoveryFilter;
  renderVocabRecoveryRows();
});
elements.vocabCloseWord.addEventListener("click", () => elements.vocabWordDialog.close());
elements.vocabWordDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  elements.vocabWordDialog.close();
});
elements.vocabSaveMemoryAid.addEventListener("click", () => {
  if (!activeVocabWordKey) return;
  const current = vocabData.memoryAids[activeVocabWordKey] || {};
  const mnemonic = elements.vocabWordMnemonic.value.trim().slice(0, 600);
  const sentence = elements.vocabWordSentence.value.trim().slice(0, 600);
  vocabDataStore.setMemoryAid(activeVocabWordKey, {
    ...current,
    mnemonic,
    sentence,
    confusionKeys: Array.isArray(current.confusionKeys) ? current.confusionKeys : [],
    updatedAt: Date.now()
  });
  saveVocabData();
  elements.vocabMemoryAidStatus.textContent = "Saved on this computer.";
});
elements.vocabAddConfusion.addEventListener("click", () => {
  const confusionKey = elements.vocabWordConfusionSelect.value;
  if (!activeVocabWordKey || !confusionKey) return;
  const current = vocabData.memoryAids[activeVocabWordKey] || {};
  vocabDataStore.updateMemoryAid(activeVocabWordKey, current, {
    confusionKeys: [...new Set([...(current.confusionKeys || []), confusionKey])].slice(0, 20),
    updatedAt: Date.now()
  });
  saveVocabData();
  renderVocabIntro();
  openVocabWord(activeVocabWordKey);
});
elements.vocabOpenSettings.addEventListener("click", openVocabSettings);
elements.vocabCloseSettings.addEventListener("click", closeVocabSettings);
elements.vocabCancelSettings.addEventListener("click", closeVocabSettings);
elements.vocabSettingsDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeVocabSettings();
});
elements.vocabQueueSizeOptions.addEventListener("click", (event) => {
  const button = event.target.closest("[data-vocab-queue-size]");
  if (!button || !vocabSettingsDraft) return;
  vocabSettingsDraft.queueSize = Number(button.dataset.vocabQueueSize);
  updateVocabSettingButtons();
});
elements.vocabDirectionOptions.addEventListener("click", (event) => {
  const button = event.target.closest("[data-vocab-direction]");
  if (!button || !vocabSettingsDraft) return;
  vocabSettingsDraft.direction = button.dataset.vocabDirection;
  updateVocabSettingButtons();
});
elements.vocabResetSettings.addEventListener("click", () => {
  vocabSettingsDraft = cloneVocabSettings(vocabEngine.DEFAULT_SETTINGS);
  renderVocabSettingsDraft();
});
elements.vocabSaveSettings.addEventListener("click", () => {
  if (!vocabSettingsDraft) return;
  vocabSettingsDraft.includeTags = tagListFromInput(elements.vocabIncludeTags.value);
  vocabSettingsDraft.excludeTags = tagListFromInput(elements.vocabExcludeTags.value);
  vocabDataStore.setRepairSettings(vocabEngine.normaliseSettings(vocabSettingsDraft));
  saveVocabData();
  closeVocabSettings();
  if (!vocabData.active) renderVocabIntro();
});
elements.vocabStatusAction.addEventListener("click", async () => {
  if (vocabStatusActionMode === "settings") {
    openVocabSettings();
    return;
  }
  if (vocabStatusActionMode === "anki") {
    showView("anki-stats");
    return;
  }
  elements.vocabStatusAction.disabled = true;
  await pollAutomaticAnkiReviews();
  await refreshVocabConnection();
  elements.vocabStatusAction.disabled = false;
  if (!vocabData.active) renderVocabIntro();
});

document.addEventListener("keydown", (event) => {
  if (
    elements.vocabView.hidden
    || elements.vocabDrill.hidden
    || elements.vocabSettingsDialog.open
    || elements.vocabWordDialog.open
    || event.altKey
    || event.ctrlKey
    || event.metaKey
    || ["INPUT", "SELECT", "TEXTAREA"].includes(event.target?.tagName)
  ) return;
  if (event.code === "Space" && !vocabRevealed) {
    event.preventDefault();
    revealVocabDrillAnswer();
  } else if ((event.key === "1" || event.code === "Numpad1") && vocabRevealed) {
    event.preventDefault();
    judgeVocabDrillCard("forgot");
  } else if ((event.key === "2" || event.code === "Numpad2") && vocabRevealed) {
    event.preventDefault();
    judgeVocabDrillCard("slow");
  } else if ((event.key === "3" || event.code === "Numpad3") && vocabRevealed) {
    event.preventDefault();
    judgeVocabDrillCard("confident");
  }
});

registerRendererController("anki-repair", {
  elements: ownRendererElements({
    prefixes: ["vocabStatus", "vocabWeak", "vocabPractised", "vocabAwaiting", "vocabRecovered", "vocabReady", "vocabDirection", "vocabSource", "vocabExcluded", "vocabCard", "vocabRecovery", "vocabRecent", "vocabIntro", "vocabDrill", "vocabComplete", "vocabSettings", "vocabWord"],
    names: ["vocabReviewTab", "vocabReviewPage", "vocabBody", "vocabOpenSettings", "vocabStartDrill"]
  }),
  render: renderVocabView,
  activate: refreshVocabConnection,
  deactivate: persistActiveVocabDrill,
  refresh: refreshVocabFromAnki
});
