(function initAnkiStatsStore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AnkiStatsStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // A new session is named after the part of the day it started in:
  // "Morning review", "Evening review", and "Evening review 2" for a second
  // one that same evening. Sequences count per day and part of the day.
  const DAY_PARTS = [
    { id: "late", until: 4, name: "Late-night review" },
    { id: "morning", until: 12, name: "Morning review" },
    { id: "afternoon", until: 17, name: "Afternoon review" },
    { id: "evening", until: 22, name: "Evening review" },
    { id: "late", until: 24, name: "Late-night review" }
  ];

  function dayPartOf(startedAt) {
    const hour = new Date(Number(startedAt)).getHours();
    return DAY_PARTS.find((part) => hour < part.until) || DAY_PARTS.at(-1);
  }

  function formatSessionTitle(startedAt, sequence = 1) {
    const { name } = dayPartOf(startedAt);
    return Number(sequence) > 1 ? `${name} ${Number(sequence)}` : name;
  }

  // Sessions saved before 28 Nov 2026 were named "Anki Session 01 / 20/11/2026"
  // (or just "Anki review"). They show the newer name instead; a title the
  // learner typed is always kept.
  const OLD_DEFAULT_TITLE = /^(Anki Session \d+ \/ \d{2}\/\d{2}\/\d{4}|Anki review)$/;

  function displaySessionTitle(session) {
    const title = String(session?.title || "").trim();
    if (title && !OLD_DEFAULT_TITLE.test(title)) return title;
    const startedAt = Number(session?.startedAt);
    return Number.isFinite(startedAt) && startedAt > 0 ? formatSessionTitle(startedAt) : "Anki review";
  }

  // The single writer for the loaded Anki history (`ankiStats`): the session
  // summaries on screen, the lifetime session count, the database data version
  // and whether older pages remain. The record stays in a plain renderer global
  // so every reader keeps working unchanged. Hydration replaces the whole
  // object, so `read` and `assign`, supplied by state.js, are the only code that
  // touches the binding, and every method reads the current record when it
  // runs. Saving stays with the caller (saveAnkiStats), exactly as before.
  function createAnkiStatsStore({ read, assign }) {
    function sessions() {
      return read().sessions;
    }

    // Swaps in the first page of the SQLite history.
    function replaceFromHistory(stored) {
      const record = {
        sessions: Array.isArray(stored?.sessions) ? stored.sessions : [],
        totalSessions: Math.max(0, Number(stored?.total) || 0),
        dataVersion: Math.max(0, Number(stored?.dataVersion) || 0),
        hasMore: Boolean(stored?.hasMore)
      };
      assign(record);
    }

    // Adds an older page below the loaded sessions, skipping any already shown.
    // A page that adds nothing ends paging, so a stale `hasMore` cannot loop.
    function appendHistoryPage(page) {
      const record = read();
      const known = new Set(record.sessions.map((session) => session.id));
      const additions = (Array.isArray(page?.sessions) ? page.sessions : [])
        .filter((session) => !known.has(session.id));
      record.sessions.push(...additions);
      record.totalSessions = Math.max(record.sessions.length, Number(page?.total) || 0);
      record.dataVersion = Math.max(record.dataVersion, Number(page?.dataVersion) || 0);
      record.hasMore = Boolean(page?.hasMore) && additions.length > 0;
    }

    function addSession(session) {
      sessions().unshift(session);
    }

    // Background capture rewrites its open session as more reviews arrive.
    function upsertSession(session) {
      const list = sessions();
      const index = list.findIndex((saved) => saved.id === session.id);
      if (index >= 0) {
        session.title ??= list[index].title;
        list.splice(index, 1, session);
      } else {
        list.unshift(session);
      }
    }

    // A renderer without the desktop database keeps the same counters with
    // its local history. SQLite assigns the title on desktop.
    function nameLocalSession(session, dateKey) {
      const record = read();
      record.sessionSequences ??= {};
      const key = `${dateKey}:${dayPartOf(session.startedAt).id}`;
      const sequence = (Number(record.sessionSequences[key]) || 0) + 1;
      record.sessionSequences[key] = sequence;
      session.title = formatSessionTitle(session.startedAt, sequence);
    }

    function renameSession(id, title) {
      const session = sessions().find((saved) => saved.id === id) || null;
      if (session) session.title = title;
      return session;
    }

    // Returns the index the session held, or -1, so the caller can select a
    // neighbour. The lifetime count drops by one until the database confirms.
    function deleteSession(id) {
      const record = read();
      const index = record.sessions.findIndex((saved) => saved.id === id);
      if (index < 0) return -1;
      record.sessions.splice(index, 1);
      record.totalSessions = Math.max(0, (record.totalSessions || 1) - 1);
      return index;
    }

    // Card rows load on demand for the selected session. The flag stops a
    // second request while one is in flight. Both take the summary object the
    // request started from, which may no longer be in the current record if
    // hydration replaced it meanwhile.
    function markDetailLoading(summary, loading) {
      if (loading) summary.loadingCards = true;
      else delete summary.loadingCards;
    }

    function mergeSessionDetail(summary, detail) {
      if (!detail) return;
      // Card details can arrive after the user has renamed the summary.
      const title = summary.title ?? detail.title;
      Object.assign(summary, detail, { title });
    }

    // Newest first, and the lifetime count never falls below what is loaded.
    function prepareForSave() {
      const record = read();
      record.sessions.sort((left, right) => Number(right.startedAt) - Number(left.startedAt));
      record.totalSessions = Math.max(record.totalSessions || 0, record.sessions.length);
    }

    // The database replies to each write with its new counts. These return the
    // data version the caller should treat as current.
    function confirmDataVersion(value) {
      const record = read();
      record.dataVersion = Number(value) || record.dataVersion;
      return record.dataVersion;
    }

    function confirmSessionSaved(result) {
      const record = read();
      record.totalSessions = Number(result?.sessions) || record.totalSessions;
      if (result?.session) {
        const saved = record.sessions.find((session) => session.id === result.session.id);
        // A later update may have replaced the row, and an explicit rename
        // may have supplied a title while the first save was in flight.
        if (saved && !saved.title) saved.title = result.session.title;
      }
      return confirmDataVersion(result?.dataVersion);
    }

    function confirmSessionDeleted(result) {
      read().totalSessions = Number(result?.sessions) || 0;
      return confirmDataVersion(result?.dataVersion);
    }

    // The lifetime analysis reports the version it was computed from.
    function setDataVersion(version) {
      read().dataVersion = version;
    }

    return Object.freeze({
      replaceFromHistory,
      appendHistoryPage,
      addSession,
      upsertSession,
      nameLocalSession,
      renameSession,
      deleteSession,
      markDetailLoading,
      mergeSessionDetail,
      prepareForSave,
      confirmDataVersion,
      confirmSessionSaved,
      confirmSessionDeleted,
      setDataVersion
    });
  }

  return { createAnkiStatsStore, formatSessionTitle, displaySessionTitle, dayPartOf };
});
