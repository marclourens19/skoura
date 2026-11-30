"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { ankiEmptyHistoryFixture, ankiStatsFixture, ankiRecoveryHistoryFixture } = require("./support/anki-stats-fixture");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "anki-stats-baseline");

async function run() {
  const window = new BrowserWindow({
    show: false, width: 1180, height: 790,
    webPreferences: { contextIsolation: true, backgroundThrottling: false }
  });
  await window.loadFile(path.resolve(__dirname, "../src/index.html"));
  const observed = await window.webContents.executeJavaScript(`(async () => {
    const visible = (element) => !element.hidden;
    const box = (element) => element.getBoundingClientRect();
    const newestRow = () => elements.ankiSessionList.querySelector(".anki-history-item");
    const loadHistory = async (sessions) => {
      ankiStatsStore.replaceFromHistory({ sessions, total: sessions.length });
      await refreshLifetimeAnkiPerformance(true);
      renderAnkiStats();
    };

    await new Promise(requestAnimationFrame);
    elements.routineSetupDialog.close();
    let reachable = false;
    let probe = async () => ({ available: reachable, version: 6 });
    let copiedCode;
    window.desktop = {
      ankiConnectProbe: () => probe(),
      copyText: async (code) => { copiedCode = code; return { ok: true }; }
    };
    await showView("anki-stats");
    await loadHistory(${JSON.stringify(ankiEmptyHistoryFixture().sessions)});
    await refreshAnkiStatsConnection();
    const title = box(elements.ankiStatsHeading);
    const scroll = box(elements.ankiStatsScroll);
    const edge = scroll.right - parseFloat(getComputedStyle(elements.ankiStatsScroll).paddingRight);
    const setupBox = box(elements.ankiStatsSetup);
    const disconnectedBadge = box(elements.ankiConnectionPill);
    elements.ankiStatsCopyCode.click();
    await Promise.resolve();
    const setup = {
      status: elements.ankiConnectionPillText.textContent,
      steps: visible(elements.ankiStatsSetup),
      troubleshooting: visible(elements.ankiStatsTroubleshoot),
      chart: visible(elements.ankiActivity),
      centred: Math.abs((setupBox.left - scroll.left) - (edge - setupBox.right)) < 2,
      topRight: disconnectedBadge.right <= edge + 2 && disconnectedBadge.left > title.right
        && elements.ankiStatsView.querySelector(".anki-stats-header").contains(elements.ankiConnectionPill),
      copiedCode
    };

    let finishProbe;
    probe = () => new Promise((resolve) => { finishProbe = resolve; });
    elements.ankiStatsCheckConnection.focus();
    elements.ankiStatsCheckConnection.click();
    const checkingSetup = visible(elements.ankiStatsSetup)
      && !visible(elements.ankiStatsEmpty)
      && elements.ankiStatsCheckConnection.disabled
      && elements.ankiStatsCheckResult.textContent === "Checking connection…";
    finishProbe({ available: true, version: 6 });
    await new Promise(requestAnimationFrame);
    const connectedBadge = box(elements.ankiConnectionPill);
    const connectedEmpty = {
      status: elements.ankiConnectionPillText.textContent,
      empty: visible(elements.ankiStatsEmpty),
      setup: visible(elements.ankiStatsSetup),
      inHeader: connectedBadge.left > title.right && Math.abs(connectedBadge.right - disconnectedBadge.right) < 2,
      focusReturned: document.activeElement === elements.ankiStatsHeading
    };

    probe = async () => ({ available: reachable, version: 6 });
    await loadHistory(${JSON.stringify(ankiStatsFixture().sessions)});
    await refreshAnkiStatsConnection();
    const offlineBadge = box(elements.ankiConnectionPill);
    const offlineHistory = {
      status: elements.ankiConnectionPillText.textContent,
      notice: visible(elements.ankiStatsConnection),
      chart: visible(elements.ankiActivity),
      session: visible(elements.ankiSessionsSection),
      inHeader: Math.abs(offlineBadge.right - disconnectedBadge.right) < 2,
      lastCaptured: /Last review saved/.test(elements.ankiStatsConnectionBody.textContent)
    };
    const activity = {
      sharesPageWithHistory: box(elements.ankiActivity).bottom <= box(elements.ankiSessionsSection).top,
      explainsRecall: elements.ankiActivity.querySelector(".anki-activity-definition").textContent.includes("Hard, Good and Easy"),
      weekCells: elements.ankiActivityStrip.children.length
    };
    const weeklyReviews = elements.ankiActivityReviews.textContent;
    elements.ankiActivityRangeButtons[1].click();
    activity.rangeChangesTotals = elements.ankiActivityStrip.children.length === 30
      && elements.ankiActivityReviews.textContent !== weeklyReviews
      && !elements.ankiSessionsSection.hidden;
    const countsByDate = new Map();
    for (const session of ankiStats.sessions) {
      const date = localDateKey(new Date(session.startedAt));
      countsByDate.set(date, (countsByDate.get(date) || 0) + session.attempts);
    }
    const tiles = [...elements.ankiActivityStrip.querySelectorAll("time")];
    activity.reviewsInTiles = tiles.length === 30
      && tiles.every((tile) => tile.querySelector(".anki-activity-day").textContent
        === String(countsByDate.get(tile.dateTime) || 0))
      && elements.ankiActivityReviews.textContent === String(ankiStats.sessions.reduce((sum, session) => sum + session.attempts, 0))
      && elements.ankiActivityStrip.getAttribute("aria-label").startsWith("Reviews by day.");
    elements.ankiActivityRangeButtons[0].click();
    probe = () => new Promise((resolve) => { finishProbe = resolve; });
    elements.ankiStatsRetry.click();
    const checkingHistory = visible(elements.ankiStatsConnection) && visible(elements.ankiActivity)
      && elements.ankiStatsRetry.disabled && elements.ankiStatsRetryResult.textContent === "Checking connection…";
    finishProbe({ available: false });
    await new Promise(requestAnimationFrame);
    const failedRetry = /reach Anki · checked/.test(elements.ankiStatsRetryResult.textContent)
      && visible(elements.ankiStatsConnection) && !elements.ankiStatsRetry.disabled;

    reachable = true;
    probe = async () => ({ available: reachable, version: 6 });
    await refreshAnkiStatsConnection();
    const onlineBadge = box(elements.ankiConnectionPill);
    const reconnected = {
      status: elements.ankiConnectionPillText.textContent,
      notice: visible(elements.ankiStatsConnection),
      sessions: ankiStats.sessions.length,
      stableBadge: Math.abs(offlineBadge.right - onlineBadge.right) < 2
        && Math.abs(offlineBadge.top - onlineBadge.top) < 2
    };
    showAnkiPersistenceError("Anki could not save a test session.");
    await refreshAnkiStatsConnection();
    const persistenceErrorRemains = visible(elements.ankiStatsConnection)
      && elements.ankiStatsConnectionBody.textContent === "Anki could not save a test session.";

    const fixture = ${JSON.stringify(ankiRecoveryHistoryFixture())};
    const summaryOnly = { ...fixture.sameDay[0], tracked: false, cards: [] };
    const tracked = { ...fixture.twoLaterDays[0], id: "details-required" };
    await loadHistory([summaryOnly]);
    const noTrackedRecall = elements.ankiActivityStrip.hidden
      && elements.ankiActivityRecall.textContent === "–"
      && !elements.ankiActivityEmpty.hidden
      && !elements.ankiSessionsSection.hidden;
    await loadHistory([{ ...tracked, cards: undefined }, summaryOnly]);
    let finishDetail;
    window.desktop.loadAnkiSession = () => new Promise((resolve) => { finishDetail = resolve; });
    newestRow().click();
    const loading = elements.ankiSessionRecapStatus.textContent === "Loading the cards from this session…"
      && elements.ankiSessionFirstAnswers.hidden
      && visible(elements.ankiStatsDetail) && !visible(elements.ankiSessionsSection) && !visible(elements.ankiActivity);
    elements.ankiSessionBack.click();
    elements.ankiSessionList.querySelector('[data-anki-session-id="' + summaryOnly.id + '"]').click();
    finishDetail(tracked);
    await new Promise(requestAnimationFrame);
    const summaryVisible = visible(elements.ankiStatsDetail)
      && selectedAnkiStatsSessionId === summaryOnly.id
      && elements.ankiSessionFirstAnswers.hidden
      && elements.ankiSessionRecapStatus.textContent.includes("only its totals were saved");
    elements.ankiSessionBack.click();
    const backToList = visible(elements.ankiSessionsSection) && !visible(elements.ankiStatsDetail)
      && document.activeElement?.dataset.ankiSessionId === summaryOnly.id;
    elements.ankiSessionList.querySelector('[data-anki-session-id="' + tracked.id + '"]').click();
    const firstAnswerBadges = [...elements.ankiSessionFirstAnswerCounts.children].map((item) => item.textContent);
    const singleRecap = elements.ankiDetailTitle.textContent === AnkiStatsStore.displaySessionTitle(tracked)
      && document.activeElement === elements.ankiDetailTitle
      && visible(elements.ankiSessionFirstAnswers)
      && visible(elements.ankiSessionTrouble) && visible(elements.ankiSessionEasy) && visible(elements.ankiSessionNext)
      && elements.ankiSessionTips.children.length > 0
      && !elements.ankiSessionRecapStatus.textContent && backToList;
    elements.ankiStatsDetail.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    const escapeReturns = !visible(elements.ankiStatsDetail) && visible(elements.ankiSessionsSection);
    const failedDetails = { ...tracked, id: "retry-details", cards: undefined };
    await loadHistory([failedDetails]);
    window.desktop.loadAnkiSession = async () => { throw new Error("Test read failed"); };
    newestRow().click();
    await new Promise(requestAnimationFrame);
    const detailsCanRetry = visible(elements.ankiSessionRetryDetails)
      && elements.ankiSessionRecapStatus.textContent.includes("couldn’t be loaded");
    window.desktop.loadAnkiSession = async () => ({ ...tracked, id: failedDetails.id });
    elements.ankiSessionRetryDetails.click();
    await new Promise(requestAnimationFrame);
    const retryShowsRecap = visible(elements.ankiSessionFirstAnswers) && elements.ankiSessionRetryDetails.hidden;

    const recent = Array.from({ length: 12 }, (_, index) => ({
      ...tracked, id: "recent-" + index, startedAt: tracked.startedAt - index * 60000
    }));
    await loadHistory(recent);
    const shownIds = () => [...elements.ankiSessionList.querySelectorAll(".anki-history-item")]
      .map((row) => row.dataset.ankiSessionId);
    const historyCapped = shownIds().join() === recent.slice(0, 10).map((session) => session.id).join()
      && ankiStats.sessions.length === 12 && elements.ankiHistoryCount.textContent === "Latest 10 of 12 sessions";
    ankiStatsStore.addSession({ ...tracked, id: "newest-review", startedAt: tracked.startedAt + 60000 });
    renderAnkiStats();
    const newerSessionDisplacesTenth = shownIds()[0] === "newest-review"
      && shownIds().length === 10 && !shownIds().includes("recent-9")
      && ankiStats.sessions.some((session) => session.id === "recent-9")
      && visible(elements.ankiHistoryMore);
    newestRow().click();
    deleteSelectedAnkiSession();
    const deleteRevealsNext = shownIds().length === 10 && shownIds().at(-1) === "recent-9"
      && visible(elements.ankiSessionsSection);
    elements.ankiHistoryMore.click();
    await new Promise(requestAnimationFrame);
    const showMore = shownIds().length === 12 && !visible(elements.ankiHistoryMore)
      && elements.ankiHistoryCount.textContent === "12 sessions";

    await showView("vocab");
    setVocabMode("review");
    vocabDataStore.addRepairSession(fixture.recordedPractice);
    const recovery = {};
    for (const state of ["sameDay", "firstLaterDay", "twoLaterDays", "laterMiss"]) {
      await loadHistory(fixture[state]);
      const record = window.VocabEngine.buildRecoveryRecords(
        lifetimeAnkiPerformance(), vocabData.settings, vocabData.sessions
      ).find((item) => item.cardId === fixture.cardId);
      recovery[state] = [record?.recovery.state, record?.recovery.confirmationPasses];
    }
    await showView("anki-stats");
    await loadHistory([]);
    await showView("anki-stats");
    ankiCaptureState.current = null;
    const evening = new Date(2026, 10, 20, 23, 40).getTime();
    const morning = new Date(2026, 10, 21, 0, 5).getTime();
    const capture = (reviewId) => processAutomaticAnkiReviews(
      { cards: [] }, [{ reviewId, cardId: 42, ease: 3 }]
    );
    const titleOnScreen = () => newestRow().querySelector("strong").textContent;
    capture(evening);
    const firstTitle = titleOnScreen();
    newestRow().click();
    renameSelectedAnkiSession("Evening review");
    closeAnkiSession({ focus: false });
    capture(evening + 60000);
    const updatedSession = [titleOnScreen(), ankiStats.sessions[0].attempts];

    activeSessionStore.start("anki", {
      taskId: "review-vocab", dateKey: "2026-11-19", title: "Review vocabulary",
      startedAt: evening + 120000, activeElapsedMs: 60000, reviewedCards: 1
    });
    await completeAnkiSession("cancel");
    const taskSession = [titleOnScreen(), ankiStats.sessions[0].taskId];

    capture(morning);
    const midnightTitle = titleOnScreen();
    newestRow().click();
    deleteSelectedAnkiSession();
    capture(morning + 60000);
    const afterDeleteTitle = titleOnScreen();
    const savedTitles = JSON.parse(localStorage.getItem(ANKI_STATS_KEY)).sessions.map(({ title }) => title);
    return {
      setup, checkingSetup, connectedEmpty, offlineHistory, checkingHistory, failedRetry, reconnected,
      persistenceErrorRemains, summaryVisible, recovery,
      activity: { ...activity, noTrackedRecall },
      names: { firstTitle, updatedSession, taskSession, midnightTitle, afterDeleteTitle, savedTitles },
      history: { historyCapped, newerSessionDisplacesTenth, deleteRevealsNext, showMore },
      recap: { loading, firstAnswerBadges, singleRecap, escapeReturns, detailsCanRetry, retryShowsRecap }
    };
  })()`);

  assert.deepEqual(observed.setup, {
    status: "Anki disconnected", steps: true, troubleshooting: true, chart: false,
    centred: true, topRight: true, copiedCode: "2055492159"
  });
  assert.equal(observed.checkingSetup, true);
  assert.deepEqual(observed.connectedEmpty, {
    status: "Anki connected", empty: true, setup: false, inHeader: true, focusReturned: true
  });
  assert.deepEqual(observed.offlineHistory, {
    status: "Anki disconnected", notice: true, chart: true, session: true,
    inHeader: true, lastCaptured: true
  });
  assert.equal(observed.checkingHistory, true);
  assert.equal(observed.failedRetry, true);
  assert.deepEqual(observed.reconnected, { status: "Anki connected", notice: false, sessions: 9, stableBadge: true });
  assert.equal(observed.persistenceErrorRemains, true);
  assert.equal(observed.summaryVisible, true);
  assert.equal(observed.recap.loading, true);
  assert.equal(observed.recap.singleRecap, true);
  assert.equal(observed.recap.escapeReturns, true);
  assert.equal(observed.recap.detailsCanRetry, true);
  assert.equal(observed.recap.retryShowsRecap, true);
  assert.deepEqual(observed.history, { historyCapped: true, newerSessionDisplacesTenth: true, deleteRevealsNext: true, showMore: true });
  assert.equal(observed.recap.firstAnswerBadges.reduce((total, badge) => total + Number.parseInt(badge, 10), 0), 1);
  assert.deepEqual(observed.recovery, {
    sameDay: ["awaiting-confirmation", 0],
    firstLaterDay: ["awaiting-confirmation", 1],
    twoLaterDays: ["confirmed-recovered", 2],
    laterMiss: ["needs-repair", 0]
  });
  assert.deepEqual(observed.activity, {
    sharesPageWithHistory: true, explainsRecall: true, weekCells: 7, rangeChangesTotals: true, reviewsInTiles: true, noTrackedRecall: true
  });
  assert.deepEqual(observed.names, {
    firstTitle: "Late-night review",
    updatedSession: ["Evening review", 2],
    taskSession: ["Late-night review 2", "review-vocab"],
    midnightTitle: "Late-night review",
    afterDeleteTitle: "Late-night review 2",
    savedTitles: ["Late-night review 2", "Late-night review 2", "Evening review"]
  });
  console.log("Anki Stats passed (connection states, reviews by day, sessions by day with Show older, the session page, retry, and session names).");
  window.destroy();
}

app.whenReady().then(run).then(() => app.exit(0)).catch((error) => {
  console.error(error.stack || error);
  app.exit(1);
});
setTimeout(() => app.exit(2), 45000).unref();
