// Anki Stats: review activity, the sessions list, one session's own page
// (what was hard, what came easily, what to try next time), and connection
// setup.
const ANKI_SESSION_PAGE_SIZE = 10;
const ANKI_RECAP_LIST_LIMIT = 8;
const { displaySessionTitle } = window.AnkiStatsStore;
let ankiSessionRecapOpen = false;
let ankiSessionDetailError = null;
let ankiVisibleSessions = ANKI_SESSION_PAGE_SIZE;
let ankiRecapExpanded = { trouble: false, easy: false };

function selectedAnkiSession() {
  return ankiStats.sessions.find((session) => session.id === selectedAnkiStatsSessionId) || null;
}

function openAnkiSessionEditor() {
  const selected = selectedAnkiSession();
  if (!selected) return;
  elements.ankiSessionTitleInput.value = displaySessionTitle(selected);
  elements.ankiSessionTitleInput.classList.remove("is-invalid");
  elements.ankiSessionTitleError.hidden = true;
  elements.ankiSessionEditor.showModal();
  elements.ankiSessionTitleInput.select();
}

function closeAnkiSessionEditor() {
  if (elements.ankiSessionEditor.open) elements.ankiSessionEditor.close();
}

function openDeleteAnkiSessionDialog() {
  if (!selectedAnkiSession()) return;
  elements.deleteAnkiSessionDialog.showModal();
}

function closeDeleteAnkiSessionDialog() {
  if (elements.deleteAnkiSessionDialog.open) elements.deleteAnkiSessionDialog.close();
}

function renameSelectedAnkiSession(title) {
  const selected = selectedAnkiSession();
  const cleanTitle = String(title || "").trim().replace(/\s+/g, " ").slice(0, 80);
  if (!selected || !cleanTitle) return false;
  ankiStatsStore.renameSession(selected.id, cleanTitle);
  if (window.desktop?.renameAnkiSession) {
    window.desktop.renameAnkiSession(selected.id, cleanTitle).then(async (result) => {
      if (!result?.ok) return showAnkiPersistenceError(result?.error || "The session could not be renamed.");
      ankiStatsVersion = ankiStatsStore.confirmDataVersion(result.dataVersion);
      await refreshLifetimeAnkiPerformance();
    }).catch(() => showAnkiPersistenceError("The session could not be renamed."));
  } else {
    saveAnkiStats();
  }
  renderAnkiStats();
  return true;
}

// Deleting a session returns to the list.
function deleteSelectedAnkiSession() {
  const removedId = selectedAnkiStatsSessionId;
  const index = ankiStatsStore.deleteSession(removedId);
  if (index < 0) return false;
  if (ankiCaptureState.current?.id === removedId) {
    ankiCaptureState.current = null;
    saveAnkiCaptureState();
  }
  if (window.desktop?.deleteAnkiSession) {
    window.desktop.deleteAnkiSession(removedId).then(async (result) => {
      if (!result?.ok) return showAnkiPersistenceError(result?.error || "The session could not be deleted.");
      ankiStatsVersion = ankiStatsStore.confirmSessionDeleted(result);
      if (ankiStats.sessions.length < ankiVisibleSessions) await loadMoreAnkiHistory();
      await refreshLifetimeAnkiPerformance();
    }).catch(() => showAnkiPersistenceError("The session could not be deleted."));
  } else {
    saveAnkiStats();
  }
  closeAnkiSession({ focus: false });
  return true;
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------
const ANKI_RATING_COLOURS = { 1: "terracotta", 2: "amber", 3: "green", 4: "indigo" };
const JAPANESE_TEXT = /[぀-ヿ㐀-鿿]/u;

function formatLongDuration(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  if (safe < 60) return `${safe}s`;
  const minutes = Math.round(safe / 60);
  return `${minutes} min`;
}

function ankiClock(date) {
  return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function ankiDayLabel(dateKey) {
  const today = localDateKey();
  if (dateKey === today) return "Today";
  if (dateKey === window.AnkiTimeline.shiftDateKey(today, -1)) return "Yesterday";
  return new Date(`${dateKey}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
}

function ankiSessionFirstPassRate(session) {
  if (Number.isFinite(session?.firstPassRate)) return Math.round(session.firstPassRate);
  const cards = Array.isArray(session?.cards) ? session.cards.filter((card) => firstCardRating(card)) : [];
  if (!cards.length) return null;
  return Math.round(cards.filter((card) => firstCardRating(card) > 1).length / cards.length * 100);
}

function ankiSessionDeck(session) {
  const cards = Array.isArray(session.cards) ? session.cards : [];
  const decks = new Set(cards.map((card) => card.deckName).filter(Boolean));
  return decks.size === 1 ? [...decks][0] : decks.size > 1 ? `${decks.size} decks` : "";
}

function ankiSessionStart(session) {
  const startedAt = Number(session?.startedAt);
  return Number.isFinite(startedAt) && startedAt > 0 ? new Date(startedAt) : null;
}

function ankiSessionRowMeta(session) {
  const cards = Number(session.uniqueCards) || 0;
  const answers = Number(session.attempts) || 0;
  const count = session.tracked
    ? `${cards.toLocaleString("en-GB")} card${cards === 1 ? "" : "s"}`
    : answers ? `${answers.toLocaleString("en-GB")} answer${answers === 1 ? "" : "s"}` : "";
  const date = ankiSessionStart(session);
  const duration = Number(session.durationSeconds) >= 60 ? formatLongDuration(session.durationSeconds) : "";
  return [date ? ankiClock(date) : "", ankiSessionDeck(session), count, duration]
    .filter(Boolean).join(" · ");
}

const SVG_NS = "http://www.w3.org/2000/svg";
const svgEl = (name, attributes = {}) => {
  const node = document.createElementNS(SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
  return node;
};
const ankiNode = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};

// ---------------------------------------------------------------------------
// Review activity
// ---------------------------------------------------------------------------
let ankiActivityRange = 7;
let ankiTroubleshootOpen = false;
let ankiConnection = { status: "checking", version: null, checkedAt: 0, failedChecks: 0 };

function renderAnkiActivity(analysis) {
  const timeline = window.AnkiTimeline;
  const today = localDateKey();
  const span = timeline.rollingComparison(analysis.evidenceTimeline, ankiActivityRange, today).current;
  const days = Array.from({ length: ankiActivityRange }, (_, index) => {
    const date = timeline.shiftDateKey(span.startDate, index);
    return { date, count: analysis.dailyReviewCounts[date] || 0 };
  });
  const reviews = days.reduce((sum, day) => sum + day.count, 0);
  const activeDays = days.filter((day) => day.count > 0).length;
  const recall = Number.isFinite(span.firstPassRate) ? `${span.firstPassRate}%` : "–";
  const recallSummary = span.reviewed ? ` ${span.passed.toLocaleString("en-GB")} of ${span.reviewed.toLocaleString("en-GB")} first answers recalled.` : "";
  const result = reviews
    ? `${reviews.toLocaleString("en-GB")} reviews on ${activeDays} of ${ankiActivityRange} days.${recallSummary}`
    : "No reviews saved in this period.";
  const format = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });
  const toDate = (key) => new Date(`${key}T12:00:00`);
  const { ankiActivityStrip: strip, ankiActivityResult: status } = elements;
  elements.ankiActivityDates.textContent = format.formatRange(toDate(span.startDate), toDate(span.endDate));
  elements.ankiActivityReviews.textContent = reviews.toLocaleString("en-GB");
  elements.ankiActivityRecall.textContent = recall;
  elements.ankiActivityDays.textContent = `${activeDays} / ${ankiActivityRange}`;
  if (status.textContent !== result) status.textContent = result;
  strip.hidden = !reviews;
  elements.ankiActivityEmpty.hidden = Boolean(reviews);
  if (!reviews) {
    strip.replaceChildren();
    return;
  }

  const max = Math.max(...days.map((day) => day.count));
  const captions = [];
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: "short" });
  strip.dataset.range = String(ankiActivityRange);
  strip.toggleAttribute("data-wide-counts", max >= 1000);
  strip.replaceChildren(...days.map(({ date, count }) => {
    const day = toDate(date);
    const cell = ankiNode("span", "anki-activity-day", count.toLocaleString("en-GB"));
    cell.dataset.level = String(Math.ceil(count / max * 3));
    const caption = `${format.format(day)}: ${count ? `${count.toLocaleString("en-GB")} review${count === 1 ? "" : "s"}` : "no reviews"}`;
    captions.push(caption);
    const column = document.createElement("time");
    column.dateTime = date;
    column.className = "anki-activity-column";
    column.title = caption;
    column.append(cell);
    if (ankiActivityRange === 7) column.append(ankiNode("span", "", date === today ? "Today" : weekday.format(day)));
    return column;
  }));
  strip.setAttribute("aria-label", `Reviews by day. ${captions.join("; ")}.`);
}

// ---------------------------------------------------------------------------
// Sessions list: grouped by day, newest first, ten at a time
// ---------------------------------------------------------------------------
function createAnkiSessionRow(session) {
  const button = ankiNode("button", "anki-history-item");
  button.type = "button";
  button.dataset.ankiSessionId = session.id;
  const copy = ankiNode("span", "anki-history-copy");
  copy.append(ankiNode("strong", "", displaySessionTitle(session)), ankiNode("small", "", ankiSessionRowMeta(session)));
  const recall = ankiNode("span", "anki-session-recall");
  const rate = session.tracked ? ankiSessionFirstPassRate(session) : null;
  if (!session.tracked) {
    recall.textContent = "Summary only";
    recall.classList.add("is-summary");
  } else if (Number.isFinite(rate)) {
    recall.append(ankiNode("strong", "", `${rate}%`), ankiNode("small", "", "recalled"));
  }
  const chevron = svgEl("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: "anki-chevron" });
  chevron.append(svgEl("path", { d: "M9 6l6 6-6 6" }));
  button.append(copy, recall, chevron);
  return button;
}

function renderAnkiSessionList(sessions, total) {
  const shown = sessions.slice(0, ankiVisibleSessions);
  elements.ankiHistoryCount.textContent = total > shown.length
    ? `Latest ${shown.length.toLocaleString("en-GB")} of ${total.toLocaleString("en-GB")} sessions`
    : `${shown.length.toLocaleString("en-GB")} session${shown.length === 1 ? "" : "s"}`;
  const focusedId = document.activeElement?.dataset?.ankiSessionId;
  const groups = new Map();
  shown.forEach((session) => {
    const date = ankiSessionStart(session);
    const key = date ? localDateKey(date) : "saved";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(session);
  });
  elements.ankiSessionList.replaceChildren(...[...groups.entries()].map(([key, items]) => {
    const group = ankiNode("section", "anki-day-group");
    const heading = ankiNode("h3", "anki-day-heading", key === "saved" ? "Saved sessions" : ankiDayLabel(key));
    const list = ankiNode("ul", "anki-day-sessions");
    list.append(...items.map((session) => {
      const item = ankiNode("li");
      item.append(createAnkiSessionRow(session));
      return item;
    }));
    group.append(heading, list);
    return group;
  }));
  elements.ankiHistoryMore.hidden = shown.length >= total && !ankiStats.hasMore;
  if (focusedId && document.activeElement === document.body) {
    elements.ankiSessionList.querySelector(`[data-anki-session-id="${CSS.escape(focusedId)}"]`)?.focus({ preventScroll: true });
  }
}

// ---------------------------------------------------------------------------
// One session's page
// ---------------------------------------------------------------------------
function loadAnkiRecapDetails(session) {
  if (!session?.tracked || !session.uniqueCards || Array.isArray(session.cards)
    || session.loadingCards || !window.desktop?.loadAnkiSession) return;
  ankiSessionDetailError = null;
  const id = session.id;
  loadAnkiSessionDetail(id).then((loaded) => {
    if (selectedAnkiStatsSessionId === id && !Array.isArray(loaded?.cards)) ankiSessionDetailError = id;
  }).catch(() => {
    if (selectedAnkiStatsSessionId === id) ankiSessionDetailError = id;
  }).finally(() => {
    if (selectedAnkiStatsSessionId !== id || !ankiSessionRecapOpen) return;
    renderAnkiStats();
    if (document.activeElement === elements.ankiSessionRecapStatus) {
      const next = ankiSessionDetailError === id ? elements.ankiSessionRetryDetails : elements.ankiDetailTitle;
      next?.focus({ preventScroll: true });
    }
  });
}

function openAnkiSession(id) {
  if (id !== selectedAnkiStatsSessionId) ankiSessionDetailError = null;
  selectedAnkiStatsSessionId = id;
  ankiSessionRecapOpen = Boolean(id);
  ankiRecapExpanded = { trouble: false, easy: false };
  setAnkiSessionMenuOpen(false);
  loadAnkiRecapDetails(selectedAnkiSession());
  renderAnkiStats();
  elements.ankiStatsScroll.scrollTop = 0;
  elements.ankiDetailTitle.focus({ preventScroll: true });
}

// Back to the list, with focus on the session that was open.
function closeAnkiSession({ focus = true } = {}) {
  const id = selectedAnkiStatsSessionId;
  ankiSessionRecapOpen = false;
  setAnkiSessionMenuOpen(false);
  renderAnkiStats();
  if (!focus) {
    elements.ankiStatsHeading.focus({ preventScroll: true });
    return;
  }
  const row = id && elements.ankiSessionList.querySelector(`[data-anki-session-id="${CSS.escape(id)}"]`);
  if (row) {
    row.focus({ preventScroll: true });
    row.scrollIntoView({ block: "center" });
  } else {
    elements.ankiStatsHeading.focus({ preventScroll: true });
  }
}

function setAnkiSessionMenuOpen(open, { restoreFocus = false } = {}) {
  elements.ankiSessionMenu.hidden = !open;
  elements.ankiSessionMenuButton.setAttribute("aria-expanded", String(open));
  if (open) requestAnimationFrame(() => elements.renameAnkiSession.focus());
  else if (restoreFocus) elements.ankiSessionMenuButton.focus();
}

function ratingChip(rating) {
  const chip = ankiNode("span", "anki-rating-chip", ANKI_RATING_NAMES[rating]);
  chip.dataset.colour = ANKI_RATING_COLOURS[rating];
  return chip;
}

function recapCardRow(card, detail, answers) {
  const row = ankiNode("li", "anki-recap-card");
  const copy = ankiNode("div", "anki-recap-copy");
  const term = ankiNode("strong", "anki-recap-term", card.display);
  if (JAPANESE_TEXT.test(card.display)) term.lang = "ja";
  copy.append(term);
  if (card.answer) copy.append(ankiNode("span", "anki-recap-meaning", card.answer));
  copy.append(ankiNode("small", "anki-recap-reason", detail));
  const chips = ankiNode("span", "anki-recap-answers");
  chips.setAttribute("aria-label", `Answers: ${answers.map((rating) => ANKI_RATING_NAMES[rating]).join(", ")}`);
  answers.forEach((rating, index) => {
    if (index) chips.append(ankiNode("span", "anki-recap-arrow", "→"));
    chips.append(ratingChip(rating));
  });
  row.append(copy, chips);
  return row;
}

function renderRecapList({ section, count, list, more, items, key, describe, emptyText, countText }) {
  section.hidden = false;
  count.textContent = countText(items.length);
  const expanded = ankiRecapExpanded[key];
  const shown = expanded ? items : items.slice(0, ANKI_RECAP_LIST_LIMIT);
  list.replaceChildren(...(shown.length ? shown.map(describe) : [ankiNode("li", "anki-recap-empty", emptyText)]));
  more.hidden = items.length <= ANKI_RECAP_LIST_LIMIT;
  more.textContent = expanded ? "Show fewer" : `Show all ${items.length.toLocaleString("en-GB")}`;
  more.setAttribute("aria-expanded", String(expanded));
}

function renderAnkiSessionDetail(selected) {
  const started = ankiSessionStart(selected);
  const ended = new Date(Number(selected.endedAt));
  elements.ankiDetailDate.textContent = started
    ? [started.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }),
      !Number.isNaN(ended.getTime()) && ended > started ? `${ankiClock(started)}–${ankiClock(ended)}` : ankiClock(started)].join(" · ")
    : "Saved session";
  elements.ankiDetailTitle.textContent = displaySessionTitle(selected);
  const reason = selected.completionReason === "automatic" ? "Saved automatically"
    : selected.taskId ? "From a task on Today" : "";
  elements.ankiDetailMeta.textContent = [
    ankiSessionDeck(selected),
    formatLongDuration(selected.durationSeconds),
    reason,
    selected.tracked ? "" : "Summary only"
  ].filter(Boolean).join(" · ");
  elements.ankiDetailAttempts.textContent = selected.tracked || selected.attempts
    ? (selected.attempts || 0).toLocaleString("en-GB") : "–";
  elements.ankiDetailUnique.textContent = selected.tracked ? (selected.uniqueCards || 0).toLocaleString("en-GB") : "–";
  const rate = selected.tracked ? ankiSessionFirstPassRate(selected) : null;
  elements.ankiDetailSuccess.textContent = Number.isFinite(rate) ? `${rate}%` : "–";
  elements.ankiDetailResponse.textContent = selected.tracked && Number(selected.averageResponseMs) > 0
    ? window.AnkiSessionReview.seconds(selected.averageResponseMs)
    : "–";

  const cards = selected.tracked && Array.isArray(selected.cards) ? selected.cards : [];
  const failed = ankiSessionDetailError === selected.id;
  const status = selected.loadingCards ? "Loading the cards from this session…"
    : failed ? "The cards from this session couldn’t be loaded."
      : !selected.tracked ? "Anki couldn’t be reached during this session, so only its totals were saved."
        : !cards.length ? "There are no saved cards for this session." : "";
  if (elements.ankiSessionRecapStatus.textContent !== status) elements.ankiSessionRecapStatus.textContent = status;
  elements.ankiSessionRecapStatus.hidden = !status;
  elements.ankiSessionRetryDetails.hidden = !failed;

  const review = window.AnkiSessionReview.review({ ...selected, cards }, { recentSessions: ankiStats.sessions });
  const hasCards = review.cards > 0;
  elements.ankiSessionFirstAnswers.hidden = !hasCards;
  elements.ankiSessionFirstAnswerCounts.replaceChildren(...[1, 2, 3, 4].map((rating) => {
    const key = ["", "again", "hard", "good", "easy"][rating];
    const tile = ankiNode("span", `anki-first-answer rating-${key}`);
    tile.dataset.colour = ANKI_RATING_COLOURS[rating];
    tile.append(ankiNode("strong", "", review.firstAnswers[key].toLocaleString("en-GB")), ankiNode("span", "", ANKI_RATING_NAMES[rating]));
    return tile;
  }));

  if (!hasCards) {
    elements.ankiSessionTrouble.hidden = true;
    elements.ankiSessionEasy.hidden = true;
    elements.ankiSessionNext.hidden = true;
    return;
  }
  renderRecapList({
    section: elements.ankiSessionTrouble,
    count: elements.ankiSessionTroubleCount,
    list: elements.ankiSessionTroubleCards,
    more: elements.ankiSessionTroubleMore,
    items: review.struggled,
    key: "trouble",
    describe: ({ card, reasons, ratings }) => recapCardRow(card, reasons.join(" · "), ratings),
    emptyText: "Nothing. Every card came back on the first try.",
    countText: (count) => count ? `${count.toLocaleString("en-GB")} of ${review.cards.toLocaleString("en-GB")} cards` : "None this time"
  });
  renderRecapList({
    section: elements.ankiSessionEasy,
    count: elements.ankiSessionEasyCount,
    list: elements.ankiSessionEasyCards,
    more: elements.ankiSessionEasyMore,
    items: review.easy,
    key: "easy",
    describe: ({ card, reason, ratings }) => recapCardRow(card, reason, ratings),
    emptyText: "No card was marked Easy or answered quickly this time.",
    countText: (count) => count ? `${count.toLocaleString("en-GB")} of ${review.cards.toLocaleString("en-GB")} cards` : "None this time"
  });
  elements.ankiSessionNext.hidden = !review.tips.length;
  elements.ankiSessionTips.replaceChildren(...review.tips.map((tip) => ankiNode("li", "", tip)));
}

// ---------------------------------------------------------------------------
// Connection
// ---------------------------------------------------------------------------
function ankiLastSavedText(sessions) {
  const latest = sessions.reduce((max, session) => Math.max(max, Number(session.endedAt) || Number(session.startedAt) || 0), 0);
  if (!latest) return "";
  const date = new Date(latest);
  const dayKey = localDateKey(date);
  const todayKey = localDateKey();
  const day = dayKey === todayKey ? "today"
    : dayKey === window.AnkiTimeline.shiftDateKey(todayKey, -1) ? "yesterday"
      : date.toLocaleDateString(undefined, { day: "numeric", month: "long" });
  return ` Last review saved ${day}, ${ankiClock(date)}.`;
}

// Which of the page's states is showing follows from two facts: whether any
// session is saved, and what the last AnkiConnect check found.
function renderAnkiConnection() {
  const sessions = ankiStats.sessions;
  const hasHistory = sessions.length > 0;
  const { status, checking, checkedAt, failedChecks } = ankiConnection;
  elements.ankiStatsView.toggleAttribute("data-has-history", hasHistory);
  elements.ankiConnectionPill.dataset.state = status;
  const label = status === "connected" ? "Anki connected"
    : status === "disconnected" ? "Anki disconnected" : "Checking Anki…";
  if (elements.ankiConnectionPillText.textContent !== label) {
    elements.ankiConnectionPillText.textContent = label;
  }
  elements.ankiConnectionPill.title = status === "connected" && ankiConnection.version
    ? `AnkiConnect API v${ankiConnection.version}`
    : "";

  const showingError = elements.ankiStatsConnection.dataset.tone === "error";
  const unreachable = status === "disconnected" && hasHistory;
  if (!showingError) {
    elements.ankiStatsConnection.hidden = !unreachable;
    if (unreachable) {
      elements.ankiStatsConnectionTitle.textContent = "Open Anki to save new reviews";
      elements.ankiStatsConnectionBody.textContent =
        `Your saved sessions are still here.${ankiLastSavedText(sessions)}`;
    }
  }

  const needsSetup = status === "disconnected" && !hasHistory;
  elements.ankiStatsSetup.hidden = !needsSetup;
  const showOfflineHelp = unreachable && !showingError && ankiTroubleshootOpen;
  elements.ankiStatsTroubleshoot.hidden = !(needsSetup || showOfflineHelp);
  elements.ankiStatsNotWorking.setAttribute("aria-expanded", String(showOfflineHelp));
  elements.ankiStatsEmpty.hidden = hasHistory || status !== "connected";

  const resultText = checking ? "Checking connection…" : status === "disconnected"
    ? `${failedChecks > 1 ? "Still can't" : "Can't"} reach Anki · checked ${ankiClock(new Date(checkedAt))}`
    : "";
  updateAnkiConnectionResult(elements.ankiStatsCheckResult, needsSetup ? resultText : "", checking);
  // Saved history already has an offline explanation. Show feedback there
  // once a learner has asked Skoura to check again.
  const showRetryResult = unreachable && !showingError && ankiConnection.showRetryResult;
  updateAnkiConnectionResult(elements.ankiStatsRetryResult, showRetryResult ? resultText : "", checking);
}

function updateAnkiConnectionResult(element, text, checking) {
  element.dataset.state = checking ? "checking" : "disconnected";
  if (element.textContent !== text) element.textContent = text;
}

function renderAnkiStats() {
  const sessions = ankiStats.sessions;
  const hasHistory = sessions.length > 0;
  renderAnkiConnection();
  const selected = hasHistory && ankiSessionRecapOpen ? selectedAnkiSession() : null;
  if (!selected) {
    ankiSessionRecapOpen = false;
    if (!hasHistory) selectedAnkiStatsSessionId = null;
  }
  // The list and one session's page take turns.
  elements.ankiStatsView.toggleAttribute("data-session-open", Boolean(selected));
  elements.ankiActivity.hidden = !hasHistory || Boolean(selected);
  elements.ankiSessionsSection.hidden = !hasHistory || Boolean(selected);
  elements.ankiStatsDetail.hidden = !selected;
  elements.ankiSessionBack.hidden = !selected;
  if (selected) {
    renderAnkiSessionDetail(selected);
  } else if (hasHistory) {
    renderAnkiActivity(lifetimeAnkiPerformance());
    renderAnkiSessionList(sessions, Math.max(ankiStats.totalSessions || 0, sessions.length));
  }
  requestAnimationFrame(updateAnkiStatsScrollbar);
}

async function refreshAnkiStatsConnection(event) {
  const button = event?.currentTarget;
  const hadFocus = button && document.activeElement === button;
  const showRetryResult = button === elements.ankiStatsRetry;
  const check = ++ankiConnectionCheck;
  // Keep showing the last known state until the probe returns.
  ankiConnection = { ...ankiConnection, checking: true, showRetryResult };
  elements.ankiStatsRetry.disabled = true;
  elements.ankiStatsCheckConnection.disabled = true;
  if (button) delete elements.ankiStatsConnection.dataset.tone;
  renderAnkiConnection();

  let probe = { available: false };
  if (window.desktop?.ankiConnectProbe) {
    try {
      probe = await window.desktop.ankiConnectProbe();
    } catch {}
  }
  if (check !== ankiConnectionCheck) return;

  const connected = Boolean(probe?.available);
  ankiConnection = {
    status: connected ? "connected" : "disconnected",
    version: connected ? probe.version : null,
    checkedAt: Date.now(),
    failedChecks: connected ? 0 : ankiConnection.failedChecks + 1,
    showRetryResult
  };
  if (connected) ankiTroubleshootOpen = false;
  elements.ankiStatsRetry.disabled = false;
  elements.ankiStatsCheckConnection.disabled = false;
  renderAnkiConnection();
  const focused = document.activeElement;
  if (hadFocus && !elements.ankiStatsView.hidden && (focused === document.body || focused === button)) {
    const target = button.closest("[hidden]") ? elements.ankiStatsHeading : button;
    target.focus({ preventScroll: true });
  }
  requestAnimationFrame(updateAnkiStatsScrollbar);
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
elements.ankiStatsRetry.addEventListener("click", refreshAnkiStatsConnection);
elements.ankiStatsCheckConnection.addEventListener("click", refreshAnkiStatsConnection);
elements.ankiStatsNotWorking.addEventListener("click", () => {
  ankiTroubleshootOpen = !ankiTroubleshootOpen;
  // Asking for help opens the checklist, not just its folded heading.
  if (ankiTroubleshootOpen) elements.ankiStatsTroubleshootFold.open = true;
  renderAnkiConnection();
  requestAnimationFrame(updateAnkiStatsScrollbar);
});
elements.ankiStatsGetAnki.addEventListener("click", async () => {
  let result;
  try {
    result = await window.desktop?.openExternal?.("https://apps.ankiweb.net/");
  } catch {}
  if (!result?.ok) {
    updateAnkiConnectionResult(elements.ankiStatsCheckResult,
      result?.error || "The Anki website couldn't be opened. Visit apps.ankiweb.net in your browser.", false);
  }
});
elements.ankiStatsCopyCode.addEventListener("click", async () => {
  const code = elements.ankiStatsAddonCode.textContent.trim();
  let copied = false;
  try {
    copied = Boolean((await window.desktop?.copyText?.(code))?.ok);
  } catch {}
  elements.ankiStatsCopyCode.textContent = copied ? "Copied" : "Copy failed";
  window.setTimeout(() => { elements.ankiStatsCopyCode.textContent = "Copy code"; }, 2000);
});

elements.ankiActivityRangeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    ankiActivityRange = Number(button.dataset.ankiRange);
    for (const option of elements.ankiActivityRangeButtons) {
      const active = option === button;
      option.classList.toggle("active", active);
      option.setAttribute("aria-pressed", String(active));
    }
    renderAnkiActivity(lifetimeAnkiPerformance());
    requestAnimationFrame(updateAnkiStatsScrollbar);
  });
});

elements.ankiSessionList.addEventListener("click", (event) => {
  const button = event.target.closest(".anki-history-item");
  if (button) openAnkiSession(button.dataset.ankiSessionId);
});
elements.ankiHistoryMore.addEventListener("click", async () => {
  ankiVisibleSessions += ANKI_SESSION_PAGE_SIZE;
  if (ankiVisibleSessions > ankiStats.sessions.length) await loadMoreAnkiHistory();
  renderAnkiStats();
});
elements.ankiSessionBack.addEventListener("click", () => closeAnkiSession());
elements.ankiStatsView.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !ankiSessionRecapOpen || elements.ankiStatsDetail.hidden) return;
  if (!elements.ankiSessionMenu.hidden || event.target.closest?.("dialog")) return;
  event.preventDefault();
  closeAnkiSession();
});
[["trouble", elements.ankiSessionTroubleMore], ["easy", elements.ankiSessionEasyMore]].forEach(([key, button]) => {
  button.addEventListener("click", () => {
    ankiRecapExpanded[key] = !ankiRecapExpanded[key];
    renderAnkiStats();
    button.focus({ preventScroll: true });
  });
});
elements.ankiSessionRetryDetails.addEventListener("click", () => {
  loadAnkiRecapDetails(selectedAnkiSession());
  renderAnkiStats();
  elements.ankiSessionRecapStatus.focus({ preventScroll: true });
});
elements.ankiSessionMenuButton.addEventListener("click", () => {
  setAnkiSessionMenuOpen(elements.ankiSessionMenu.hidden);
});
elements.ankiSessionMenu.addEventListener("keydown", (event) => {
  const items = [elements.renameAnkiSession, elements.deleteAnkiSession];
  const index = items.indexOf(document.activeElement);
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    setAnkiSessionMenuOpen(false, { restoreFocus: true });
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus();
  }
});
document.addEventListener("click", (event) => {
  if (elements.ankiSessionMenu.hidden) return;
  if (!event.target.closest?.(".anki-session-menu")) setAnkiSessionMenuOpen(false);
});
elements.ankiSessionMenu.addEventListener("focusout", (event) => {
  if (!event.relatedTarget || !elements.ankiSessionMenu.parentElement.contains(event.relatedTarget)) {
    setAnkiSessionMenuOpen(false);
  }
});

elements.renameAnkiSession.addEventListener("click", () => {
  setAnkiSessionMenuOpen(false);
  openAnkiSessionEditor();
});
elements.deleteAnkiSession.addEventListener("click", () => {
  setAnkiSessionMenuOpen(false);
  openDeleteAnkiSessionDialog();
});
elements.closeAnkiSessionEditor.addEventListener("click", closeAnkiSessionEditor);
elements.cancelAnkiSessionEditor.addEventListener("click", closeAnkiSessionEditor);
elements.ankiSessionEditor.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeAnkiSessionEditor();
});
elements.ankiSessionEditorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (renameSelectedAnkiSession(elements.ankiSessionTitleInput.value)) {
    elements.ankiSessionTitleInput.classList.remove("is-invalid");
    elements.ankiSessionTitleError.hidden = true;
    closeAnkiSessionEditor();
  } else {
    elements.ankiSessionTitleInput.classList.add("is-invalid");
    elements.ankiSessionTitleInput.setAttribute("aria-invalid", "true");
    elements.ankiSessionTitleError.hidden = false;
    elements.ankiSessionTitleInput.focus();
  }
});
elements.ankiSessionTitleInput.addEventListener("input", () => {
  elements.ankiSessionTitleInput.classList.remove("is-invalid");
  elements.ankiSessionTitleInput.setAttribute("aria-invalid", "false");
  elements.ankiSessionTitleError.hidden = true;
});
elements.closeDeleteAnkiSession.addEventListener("click", closeDeleteAnkiSessionDialog);
elements.cancelDeleteAnkiSession.addEventListener("click", closeDeleteAnkiSessionDialog);
elements.deleteAnkiSessionDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeDeleteAnkiSessionDialog();
});
elements.confirmDeleteAnkiSession.addEventListener("click", () => {
  closeDeleteAnkiSessionDialog();
  deleteSelectedAnkiSession();
});

registerRendererController("anki-stats", {
  elements: ownRendererElements({ prefixes: ["ankiStats", "ankiActivity", "ankiHistory", "ankiDetail", "ankiSession", "ankiConnection", "deleteAnkiSession", "renameAnkiSession"] }),
  render: renderAnkiStats,
  activate: refreshAnkiStatsConnection,
  deactivate: () => setAnkiSessionMenuOpen(false)
});
