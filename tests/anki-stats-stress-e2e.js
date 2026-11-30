"use strict";
// Tries to break Anki Stats: odd data (no cards, summary only, no date,
// very long names, junk ratings, card HTML, a 300-card session, 250
// sessions), odd orders of actions (delete or rename while a session is open,
// a capture arriving, rapid open and close, keyboard) and small windows with
// large text. Fails on any problem or renderer error.
const fs = require("fs");
const assert = require("node:assert/strict");
const path = require("path");
const { app, BrowserWindow } = require("electron");
const appDir = path.resolve(__dirname, "..");
const { useIsolatedProfile } = require("./support/electron-profile");
const { ankiStatsFixture, ankiLargeHistoryFixture } = require(path.join(appDir, "tests/support/anki-stats-fixture.js"));
useIsolatedProfile(app, "anki-stress");
app.disableHardwareAcceleration();

const report = { problems: [], notes: [], consoleErrors: [] };
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1280, height: 860, webPreferences: { contextIsolation: true, backgroundThrottling: false } });
  win.webContents.on("console-message", (e) => { if (e.level === "error" || e.level === 3) report.consoleErrors.push(String(e.message).slice(0, 300)); });
  await win.loadFile(path.join(appDir, "src/index.html"));
  const js = (code) => win.webContents.executeJavaScript(`Promise.resolve().then(async () => { ${code} }).then((v) => ({ v }), (e) => ({ e: String(e && e.stack || e) }))`)
    .then((r) => { if (r.e) throw new Error(r.e); return r.v; });
  const step = async (name, code) => {
    try {
      const out = await js(code);
      if (out && out.problems) out.problems.forEach((p) => report.problems.push(`${name}: ${p}`));
      if (out && out.note) report.notes.push(`${name}: ${out.note}`);
    } catch (error) {
      report.problems.push(`${name}: THREW ${String(error.message).slice(0, 400)}`);
    }
  };
  const fixture = ankiStatsFixture().sessions;
  const large = ankiLargeHistoryFixture();

  // Shared helpers in the page.
  await js(`
        document.querySelectorAll("dialog[open]").forEach((d) => d.close());
    document.documentElement.classList.remove("welcome-pending"); document.querySelector(".desktop-shell").inert = false;
    window.desktop = { ankiConnectProbe: async () => ({ available: true, version: 6 }), copyText: async () => ({ ok: true }) };
    window.__load = async (sessions, extra = {}) => {
      ankiStatsStore.replaceFromHistory({ sessions, total: extra.total ?? sessions.length, hasMore: extra.hasMore });
      await refreshLifetimeAnkiPerformance(true);
      renderAnkiStats();
      await new Promise(requestAnimationFrame);
    };
    window.__overflow = () => {
      const view = document.querySelector("#ankiStatsView");
      const out = [];
      view.querySelectorAll("*").forEach((node) => {
        if (node.closest("[hidden]") || !node.getClientRects().length) return;
        const style = getComputedStyle(node);
        if (["auto", "scroll"].includes(style.overflowX) || node.id === "ankiStatsScroll") return;
        if (style.textOverflow === "ellipsis") return;
        if (node.scrollWidth > node.clientWidth + 1 && node.clientWidth > 1) {
          out.push((node.id ? "#" + node.id : node.className || node.tagName) + " " + node.scrollWidth + ">" + node.clientWidth);
        }
      });
      const scroll = document.querySelector("#ankiStatsScroll");
      if (scroll.scrollWidth > scroll.clientWidth + 1) out.push("page scrolls sideways " + scroll.scrollWidth + ">" + scroll.clientWidth);
      return out.slice(0, 6);
    };
    window.__visible = (sel) => { const n = document.querySelector(sel); return Boolean(n && !n.closest("[hidden]") && n.getClientRects().length); };
    await showView("anki-stats");
    await refreshAnkiStatsConnection();
    return true;
  `);

  await step("large history", `
    const t0 = performance.now();
    await __load(${JSON.stringify(large.sessions)}, { total: ${large.totalSessions} });
    const listMs = Math.round(performance.now() - t0);
    const problems = [];
    if (document.querySelectorAll(".anki-history-item").length !== 10) problems.push("rows " + document.querySelectorAll(".anki-history-item").length);
    const t1 = performance.now();
    document.querySelector(".anki-history-item").click();
    await new Promise(requestAnimationFrame);
    const pageMs = Math.round(performance.now() - t1);
    document.querySelector("#ankiSessionTroubleMore:not([hidden])")?.click();
    document.querySelector("#ankiSessionEasyMore:not([hidden])")?.click();
    await new Promise(requestAnimationFrame);
    problems.push(...__overflow());
        for (let i = 0; i < 30; i += 1) { document.querySelector("#ankiSessionBack").click(); document.querySelector(".anki-history-item").click(); }
    if (!__visible("#ankiStatsDetail")) problems.push("rapid open/close left the page closed");
    document.querySelector("#ankiSessionBack").click();
    for (let i = 0; i < 30; i += 1) document.querySelector("#ankiHistoryMore").click();
    await new Promise((r) => setTimeout(r, 50));
    const shown = document.querySelectorAll(".anki-history-item").length;
    if (shown !== Math.min(310, ankiStats.sessions.length)) problems.push("Show older showed " + shown + " of " + ankiStats.sessions.length);
    return { problems, note: "list " + listMs + "ms, 300-card page " + pageMs + "ms, rows after Show older " + shown };
  `);

  await step("odd sessions", `
    const base = ${JSON.stringify(fixture[0])};
    const longWord = "あ".repeat(120) + "W".repeat(120);
    const sessions = [
      { ...base, id: "no-cards", tracked: true, uniqueCards: 0, attempts: 0, cards: [], firstPassRate: null },
      { ...base, id: "summary", tracked: false, cards: [], attempts: 14, uniqueCards: 0, firstPassRate: null },
      { ...base, id: "bad-date", startedAt: NaN, endedAt: NaN, title: "" },
      { ...base, id: "zero-date", startedAt: 0, endedAt: 0, title: "Anki review" },
      { ...base, id: "future", startedAt: Date.now() + 86400000 * 3, endedAt: Date.now() + 86400000 * 3 + 60000 },
      { ...base, id: "long", title: "L".repeat(80), cards: base.cards.map((card, i) => ({ ...card, display: i ? card.display : longWord, answer: i ? card.answer : "M".repeat(180), deckName: "D".repeat(160), tags: ["x".repeat(100)] })) },
      { ...base, id: "junk", cards: [{ cardId: 1, display: "<img src=x onerror=alert(1)>", answer: "<b>bold</b>", ratings: [0, 5, "3", null, 4], responseTimes: [-5, "x"] }, { cardId: 2 }, null].filter(Boolean) },
      { ...base, id: "dupes", cards: [...base.cards, ...base.cards] }
    ];
    await __load(sessions);
    const problems = [...__overflow()];
    const rowCount = document.querySelectorAll(".anki-history-item").length;
    if (rowCount !== sessions.length) problems.push("rows " + rowCount + " for " + sessions.length + " sessions");
    const labels = [...document.querySelectorAll(".anki-day-heading")].map((n) => n.textContent);
    for (const s of sessions) {
      const row = document.querySelector('[data-anki-session-id="' + s.id + '"]');
      if (!row) { problems.push(s.id + " has no row"); continue; }
      row.click();
      await new Promise(requestAnimationFrame);
      if (!__visible("#ankiStatsDetail")) problems.push(s.id + " page did not open");
      const title = document.querySelector("#ankiDetailTitle").textContent;
      const date = document.querySelector("#ankiDetailDate").textContent;
      const meta = document.querySelector("#ankiDetailMeta").textContent;
      if (!title.trim()) problems.push(s.id + " has an empty title");
      if (/NaN|undefined|null|Invalid/.test(title + date + meta + document.querySelector("#ankiStatsDetail").textContent)) problems.push(s.id + " shows NaN/undefined: " + (title + " | " + date + " | " + meta).slice(0, 160));
      if (document.querySelector("#ankiStatsDetail img")) problems.push(s.id + " rendered card HTML as markup");
      problems.push(...__overflow().map((o) => s.id + " " + o));
      document.querySelector("#ankiSessionBack").click();
    }
    return { problems, note: "day headings: " + labels.join(" / ") };
  `);

  await step("delete and rename while open", `
    await __load(${JSON.stringify(fixture.slice(0, 2))});
    const problems = [];
    document.querySelector(".anki-history-item").click();
    renameSelectedAnkiSession("   ");
    if (document.querySelector("#ankiDetailTitle").textContent.trim() === "") problems.push("blank rename emptied the title");
    renameSelectedAnkiSession("Renamed   session  ");
    if (document.querySelector("#ankiDetailTitle").textContent !== "Renamed session") problems.push("rename shows " + document.querySelector("#ankiDetailTitle").textContent);
    deleteSelectedAnkiSession();
    if (__visible("#ankiStatsDetail") || !__visible("#ankiSessionsSection")) problems.push("delete did not return to the list");
    document.querySelector(".anki-history-item").click();
    deleteSelectedAnkiSession();
    await new Promise(requestAnimationFrame);
    if (__visible("#ankiSessionBack")) problems.push("All sessions still showing with no sessions left");
    if (!__visible("#ankiStatsEmpty")) problems.push("empty state missing after deleting the last session");
    if (__visible("#ankiSessionsSection") || __visible("#ankiActivity")) problems.push("list or activity still showing with no sessions");
    return { problems };
  `);

  await step("capture while a session is open", `
    await __load(${JSON.stringify(fixture.slice(0, 3))});
    const problems = [];
    const openId = ankiStats.sessions[1].id;
    document.querySelector('[data-anki-session-id="' + openId + '"]').click();
    ankiCaptureState.current = null;
    processAutomaticAnkiReviews({ cards: [{ cardId: 77, display: "みず", answer: "water", deckName: "Core" }] }, [{ reviewId: Date.now() - 1000, cardId: 77, ease: 3, answerTimeMs: 2000 }]);
    await new Promise(requestAnimationFrame);
    if (selectedAnkiStatsSessionId !== openId || !__visible("#ankiStatsDetail")) problems.push("a new capture closed or changed the open session");
    document.querySelector("#ankiSessionBack").click();
    const first = document.querySelector(".anki-history-item strong").textContent;
    if (!/review/.test(first)) problems.push("new capture's row title is " + first);
    if (document.activeElement?.dataset.ankiSessionId !== openId) problems.push("focus did not return to the session that was open");
    return { problems, note: "captured title: " + first };
  `);

  await step("keyboard", `
    await __load(${JSON.stringify(fixture.slice(0, 3))});
    const problems = [];
    const row = document.querySelector(".anki-history-item");
    row.focus();
    row.click();
    if (document.activeElement !== document.querySelector("#ankiDetailTitle")) problems.push("focus not on the title after opening");
    document.querySelector("#ankiSessionMenuButton").click();
    await new Promise(requestAnimationFrame);
    document.querySelector("#ankiSessionMenu").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    if (!__visible("#ankiStatsDetail")) problems.push("Escape in the menu also closed the session page");
    document.querySelector("#ankiDetailTitle").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    if (__visible("#ankiStatsDetail")) problems.push("Escape did not close the session page");
    // Escape from the header's All sessions button (outside the page section)
    document.querySelector(".anki-history-item").click();
    document.querySelector("#ankiSessionBack").focus();
    document.querySelector("#ankiSessionBack").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    if (__visible("#ankiStatsDetail")) problems.push("Escape on the All sessions button did not go back");
    document.querySelector("#ankiSessionBack").click();
    return { problems };
  `);

  await step("leave and come back", `
    await __load(${JSON.stringify(fixture.slice(0, 3))});
    const problems = [];
    document.querySelector(".anki-history-item").click();
    await showView("dashboard");
    await showView("anki-stats");
    await new Promise(requestAnimationFrame);
    if (__visible("#ankiStatsDetail") && !__visible("#ankiSessionBack")) problems.push("session page without its All sessions button");
    return { problems, note: "after leaving: " + (__visible("#ankiStatsDetail") ? "session page" : "list") };
  `);

  await step("scroll keeps All sessions", `
    await __load(${JSON.stringify(large.sessions.slice(0, 3))});
    document.querySelector(".anki-history-item").click();
    document.querySelector("#ankiSessionTroubleMore:not([hidden])")?.click();
    await new Promise(requestAnimationFrame);
    const scroll = document.querySelector("#ankiStatsScroll");
    scroll.scrollTop = scroll.scrollHeight;
    await new Promise(requestAnimationFrame);
    const back = document.querySelector("#ankiSessionBack").getBoundingClientRect();
    const problems = back.top >= 0 && back.bottom <= innerHeight ? [] : ["All sessions scrolled out of view"];
    document.querySelector("#ankiSessionBack").click();
    return { problems };
  `);

  for (const [w, h, zoom] of [[1000, 640, 1], [1000, 640, 1.5], [1600, 1000, 1]]) {
    win.setSize(w, h);
    win.webContents.setZoomFactor(zoom);
    await new Promise((r) => setTimeout(r, 300));
    await step(`layout ${w}x${h} at ${zoom * 100}%`, `
      await __load(${JSON.stringify(fixture)});
      const problems = [...__overflow()];
      document.querySelector(".anki-history-item").click();
      await new Promise(requestAnimationFrame);
      problems.push(...__overflow().map((o) => "session page " + o));
      const header = document.querySelector(".anki-stats-header").getBoundingClientRect();
      const back = document.querySelector("#ankiSessionBack").getBoundingClientRect();
      const pill = document.querySelector("#ankiConnectionPill").getBoundingClientRect();
      if (back.right > header.right + 1 || pill.right > header.right + 1) problems.push("header buttons outside the header");
      if (Math.abs(back.top + back.height / 2 - (pill.top + pill.height / 2)) > 2 && back.top < pill.bottom - 4) problems.push("All sessions and the status are not lined up");
      document.querySelector("#ankiSessionBack").click();
      await __load([]);
      problems.push(...__overflow().map((o) => "empty " + o));
      window.desktop.ankiConnectProbe = async () => ({ available: false });
      await refreshAnkiStatsConnection();
      problems.push(...__overflow().map((o) => "setup " + o));
      window.desktop.ankiConnectProbe = async () => ({ available: true, version: 6 });
      await refreshAnkiStatsConnection();
      return { problems };
    `);
  }

  win.destroy();
  assert.deepEqual(report.problems, [], `Anki Stats problems:\n${report.problems.join("\n")}`);
  assert.deepEqual(report.consoleErrors, [], `Renderer errors:\n${report.consoleErrors.join("\n")}`);
  console.log("Anki Stats stress test passed (" + report.notes.length + " scenarios with notes, no problems).");
  app.exit(0);
}).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => { console.error("Anki Stats stress test timed out"); app.exit(2); }, 200000).unref();
