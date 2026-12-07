"use strict";
// The exam's leave rule in the app, against a stand-in for Skoura's server that answers as its /leave does
// (the real one is tested in skoura-certify, test/leave.test.js; the main
// process's client in tests/certification-client.js):
// - the rules page says so;
// - covers and breaks are free, and an in-page dialog isn't leaving;
// - the first leave warns (questions hidden, one "I understand" button), the second ends
//   the sitting with the next-try time;
// - nothing counts while the warning is up;
// - sleep counts as a leave;
// - a report that can't get through is retried, with a line saying so;
// - a restart keeps the count;
// - practice papers aren't watched;
// - the Kana Test and the exam each have a count of their own.
const assert = require("assert"), path = require("path");
const { app, BrowserWindow } = require("electron");
require("./support/electron-profile").useIsolatedProfile(app, "exam-leave");
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1366, height: 900, webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error" || event.level === 3) errors.push(event.message); });
  const page = `file://${path.resolve(__dirname, "../src/index.html").replace(/\\/g, "/")}?view=dashboard`;
  await win.loadURL(page);
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };

  // A learner who already knows kana (for the Kana Test part), then a reload.
  await js(`
    localStorage.clear();
    localStorage.setItem("japanese-accountability-v1", JSON.stringify({ onboarded: true, tasks: [], completions: {}, routine: { level: "N5", tier: "light", knowsKana: true, usesAnki: false } }));
    localStorage.setItem("skoura-kana-test-v1", JSON.stringify({ version: 1, testMode: true }));
    return true;`);
  await win.loadURL(page);

  // The stand-in server. Leaves: 1 warns, 2 ends the sitting; a repeat is
  // answered the same. fake.offline = n: the next n reports can't get through.
  await js(`
    window.tick = () => new Promise((resolve) => setTimeout(resolve, 0));
    window.waitFor = async (test, tries = 600) => { for (let i = 0; i < tries; i += 1) { if (test()) return true; await new Promise((r) => setTimeout(r, 10)); } return false; };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    const DAY = 24 * 60 * 60;
    const strip = (value) => JSON.parse(JSON.stringify(value, (key, child) => ["answer", "explain", "words", "points", "order", "full", "reading"].includes(key) ? undefined : child));
    const fake = window.fakeServer = { open: true, inProgress: false, leaves: 0, status: "open", sectionsDone: 0, inSection: false, reports: [], handedIn: [], offline: 0, guard: [] };
    const view = () => ({ status: fake.status, sectionsDone: fake.sectionsDone, inSection: fake.inSection, leaves: fake.leaves, retryAfter: fake.status === "failed" ? DAY : null, result: fake.status === "failed" ? { complete: false, passed: false, distinction: false, scores: null, reference: null } : null });
    window.newSitting = (leaves = 0) => Object.assign(fake, { leaves, status: "open", sectionsDone: 0, inSection: false, reports: [], handedIn: [], offline: 0 });
    window.desktop = {
      examGuard: async (on) => { fake.guard.push(on); return { ok: true, on }; },
      // The PC going to sleep, as the main process reports it.
      onSystemSuspend: (callback) => { window.sleepPc = () => callback(Date.now()); },
      certification: {
        local: async () => ({ ok: true, enabled: true, inProgress: fake.inProgress, claimWaiting: false, nextTry: null }),
        status: async () => ({ ok: true, open: true, termsVersion: "certificate-2", inProgress: fake.inProgress, claimWaiting: false }),
        start: async () => { fake.inProgress = true; return { ok: true }; },
        state: async () => ({ ok: true, sitting: view() }),
        startSection: async (id) => {
          const engine = window.N5ExamEngine;
          const paper = window.N5ExamData.PAPERS[0];
          fake.inSection = true;
          const now = Date.now();
          return { ok: true, section: id, seconds: engine.sectionById(id).seconds, deadline: now + engine.sectionById(id).seconds * 1000 + 60000, serverTime: now, clips: {},
            mondai: engine.mondaiOf(id).map((mondai) => ({ id: mondai.id, entries: strip(paper.sections[id][mondai.id]) })) };
        },
        clips: async () => ({ ok: true, audio: {} }),
        leave: async (n) => {
          fake.reports.push(n);
          if (fake.offline > 0) { fake.offline -= 1; return { ok: false, error: "offline", retry: true }; }
          if (fake.leaves >= n) return { ok: true, warning: fake.leaves === 1, ended: fake.leaves === 2, sitting: view() };
          if (fake.status !== "open") return { ok: false, error: "sitting-over", sitting: view() };
          if (!fake.inSection) return { ok: false, error: "not-in-section" };
          fake.leaves = n;
          if (n === 2) { fake.status = "failed"; fake.inSection = false; fake.inProgress = false; }
          return { ok: true, warning: n === 1, ended: n === 2, sitting: view() };
        },
        handIn: async (id, answers) => {
          fake.handedIn.push(id);
          fake.inSection = false;
          fake.sectionsDone += 1;
          return { ok: true, sitting: view() };
        },
        abandon: async () => ({ ok: true }),
        claim: async () => ({ ok: false, error: "claim-invalid" }),
        publicKeys: async () => ({ ok: true, keys: [] }),
        savePdf: async () => ({ ok: true }),
        print: async () => ({ ok: true })
      }
    };
    window.blurWindow = () => window.dispatchEvent(new Event("blur"));
    window.focusWindow = () => window.dispatchEvent(new Event("focus"));
    window.minimiseWindow = () => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
      document.dispatchEvent(new Event("visibilitychange"));
      delete document.visibilityState;
    };
    return true;`);

  // ---- The Kana Test first: its warning used, then ended -------------------------------
  await js(`await showView("kana"); elements.kanaTestCards.querySelector('[data-kana-test-start="hiragana"]').click(); return waitFor(() => document.getElementById("kanaTestPrompt")?.textContent);`);
  await js(`blurWindow(); await tick(); return true;`);
  check(await js(`return document.querySelector(".kana-test-overlay")?.textContent.includes("You left Skoura");`), "the Kana Test gives its warning");
  await js(`focusWindow(); document.getElementById("kanaTestContinue").click(); await tick(); return true;`);
  await js(`document.getElementById("kanaTestEnd")?.click(); await tick(); document.getElementById("kanaTestConfirmEnd")?.click(); await tick(); return true;`);
  check(await js(`return !document.querySelector(".kana-test-overlay");`), "the Kana Test is over");

  // ---- Into the exam ------------------------------------------------------------------
  await js(`
    document.querySelector("#examNav").click();
    await waitFor(() => rendererControllers.has("certification"));
    rendererControllers.get("certification").setLeaveRetryForTests(40);
    const exam = rendererControllers.get("exam");
    exam.setPaceForTests(0.001);
    exam.setClipPlayerForTests((step, done) => setTimeout(done, 0));
    const ids = [...CertificationEligibility.KANA, ...CertificationEligibility.KANJI, ...CertificationEligibility.GRAMMAR_UNITS, CertificationEligibility.GRAMMAR_LESSONS];
    const earned = Object.fromEntries(ids.map((id) => [id, { at: Date.now(), estimated: false, basis: "recorded" }]));
    saveJson(MILESTONES_EARNED_KEY, { ...(loadJson(MILESTONES_EARNED_KEY, null) || {}), earned: { ...(loadJson(MILESTONES_EARNED_KEY, null)?.earned || {}), ...earned } });
    const log = VocabDeckCards.CARDS.map((card, index) => ({ id: card.wordId, rating: 3, interval: 25, at: 1700000000000 + index }));
    saveJson(VOCAB_SRS_KEY, { version: 1, cards: {}, log });
    await rendererControllers.get("certification").refresh();
    exam.refreshHome();
    return waitFor(() => document.querySelector("#examCertificationAction"));`);

  // The rules say it, in E1's words.
  await js(`document.querySelector("#examCertificationAction").click(); await tick(); return true;`);
  check(await js(`const text = document.querySelector("#examView").textContent;
    return text.includes("Skoura goes black whenever you're away from it.")
      && text.includes("Stay in Skoura while a section is on screen. Leaving it (another window, a notification, the tray icon, minimising, the lock screen or sleep) once gives a warning; a second time ends the exam as not passed. The breaks between sections are free. Turn on Do not disturb before you start.");`), "the rules page sets out the leave rule");

  // Start: the cover is free.
  await js(`document.querySelector("#certificationStart").click(); return waitFor(() => document.querySelector("#n5ExamBegin"));`);
  await js(`blurWindow(); minimiseWindow(); focusWindow(); await tick(); return true;`);
  check(await js(`return fakeServer.reports.length === 0 && !document.querySelector(".n5-exam-overlay");`), "leaving on a section's cover doesn't count");

  // The first section: the Kana Test's used warning doesn't carry over.
  await js(`document.querySelector("#n5ExamBegin").click(); return waitFor(() => document.querySelectorAll(".n5-exam-question").length);`);
  // An in-page dialog isn't leaving.
  check(await js(`let blurs = 0; window.addEventListener("blur", () => { blurs += 1; }, { once: true });
    document.querySelector("#n5ExamFinish").click(); await tick();
    const open = Boolean(document.querySelector("#n5ExamKeepGoing"));
    document.querySelector("#n5ExamKeepGoing").click(); await tick();
    return open && blurs === 0 && fakeServer.reports.length === 0;`), "the Finish section dialog is in the page, and isn't leaving");

  // The first leave: the warning, at once, with the questions hidden.
  await js(`blurWindow(); await tick(); return true;`);
  check(await js(`return fakeServer.reports.join() === "1" && fakeServer.leaves === 1;`), "the first leave is reported to the server at once");
  check(await js(`const box = document.querySelector(".n5-exam-overlay.is-leave-warning .n5-exam-confirm");
    return box?.getAttribute("role") === "alertdialog" && document.querySelector("#n5ExamLeftTitle").textContent === "You left Skoura"
      && document.querySelector("#n5ExamLeftText").textContent === "This is your one warning. If you leave Skoura again during the exam, it ends and counts as not passed. The section's time kept running while you were away."
      && [...box.querySelectorAll("button")].map((b) => b.textContent).join() === "I understand, continue the exam";`), "the Kana Test's warning didn't use up the exam's: the exam warns, with one button");
  check(await js(`const box = document.querySelector(".n5-exam-overlay.is-leave-warning .n5-exam-confirm"); const style = getComputedStyle(box);
    const inner = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    return Math.abs(document.querySelector("#n5ExamLeftContinue").getBoundingClientRect().width - inner) < 1;`), "the button is as wide as the box");
  check(await js(`const overlay = document.querySelector(".n5-exam-overlay.is-leave-warning");
    const bg = getComputedStyle(overlay).backgroundColor; const alpha = bg.startsWith("rgba") ? Number(bg.split(",")[3]) : 1;
    const box = overlay.getBoundingClientRect(); const sitting = document.querySelector(".n5-exam-sitting").getBoundingClientRect();
    return alpha === 1 && box.width >= sitting.width - 1 && box.height >= sitting.height - 1;`), "the warning hides the questions completely");
  check(await js(`return document.querySelector("#n5ExamLeaveStatus").hidden;`), "no waiting line when the report got through");
  // Escape and the answer keys do nothing; leaving again while it's up doesn't count.
  check(await js(`focusWindow();
    document.querySelector(".n5-exam-confirm").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "1", bubbles: true, cancelable: true }));
    await tick();
    const still = Boolean(document.querySelector(".n5-exam-overlay.is-leave-warning"));
    const marked = Object.keys(JSON.parse(localStorage.getItem("skoura-certification-answers-v1") || "{}")).length;
    blurWindow(); minimiseWindow(); focusWindow(); await tick();
    return still && marked === 0 && fakeServer.reports.join() === "1";`), "only its button closes the warning, and leaving while it's up doesn't count");
  await js(`document.querySelector("#n5ExamLeftContinue").click(); await tick(); return true;`);
  check(await js(`return !document.querySelector(".n5-exam-overlay") && Boolean(document.activeElement?.closest(".n5-exam-sitting"));`), "Continue brings the questions back, with focus on the paper");
  // Answering works again; finishing hands in as normal.
  await js(`document.querySelector(".n5-exam-question .n5-exam-choice").click(); await tick(); document.querySelector("#n5ExamFinish").click(); await tick(); document.querySelector("#n5ExamConfirmFinish").click(); return waitFor(() => document.querySelector("#n5ExamNext"));`);
  check(await js(`return fakeServer.handedIn.join() === "vocabulary";`), "after the warning, the section is handed in as normal");
  // The break is free.
  await js(`blurWindow(); minimiseWindow(); focusWindow(); await tick(); document.querySelector("#n5ExamNext").click(); await waitFor(() => document.querySelector("#n5ExamBegin")); blurWindow(); focusWindow(); await tick(); return true;`);
  check(await js(`return fakeServer.reports.join() === "1";`), "leaving between sections doesn't count");

  // The second leave (sleep counts): the sitting ends at once.
  await js(`document.querySelector("#n5ExamBegin").click(); return waitFor(() => document.querySelectorAll(".n5-exam-question").length);`);
  await js(`blurWindow(); minimiseWindow(); await waitFor(() => document.querySelector("#certificationPageTitle")); return true;`);
  check(await js(`return fakeServer.reports.join() === "1,2" && fakeServer.status === "failed";`), "the second leave is reported, and blur then minimise is one leave");
  check(await js(`return document.querySelector("#certificationPageTitle").textContent === "The exam has ended"
    && /^You left Skoura a second time, so this sitting counts as not passed\\. You can sit the exam again after .+\\.$/.test(document.querySelector(".n5-exam-report-page .certification-text").textContent)
    && document.querySelector(".n5-exam-report-page #certificationBack").textContent === "Back to Exam";`), "the ended page says why, and when the next sitting opens");
  check(await js(`const sitting = document.querySelector(".n5-exam-sitting");
    return (sitting.hidden || !sitting.querySelector(".n5-exam-question") || sitting.getBoundingClientRect().height === 0) && fakeServer.guard.at(-1) === false && !document.documentElement.classList.contains("is-exam-guarded");`), "the questions are gone and the guard is off");
  check(await js(`return JSON.stringify(JSON.parse(localStorage.getItem("skoura-certification-answers-v1") || "{}")) === "{}";`), "the sitting's kept answers are cleared");
  await js(`focusWindow(); document.querySelector(".n5-exam-report-page #certificationBack").click(); await tick(); return true;`);
  check(await js(`return !document.querySelector("#examSubpageTitle") && Boolean(document.querySelector(".exam-certification")) && document.querySelector("#examHeaderBack").hidden;`), "Back to Exam goes to Exam's own tab, not the rules page");

  // ---- Sleep is a leave; a report that can't get through is retried --------------------
  await js(`newSitting(0); fakeServer.inProgress = true; await rendererControllers.get("certification").refresh(); rendererControllers.get("exam").refreshHome(); await tick();
    document.querySelector("#examCertificationAction").click(); return waitFor(() => document.querySelector("#n5ExamBegin"));`);
  check(await js(`return document.querySelector(".n5-exam-cover-where").textContent.includes("Section 1 of 3");`), "a sitting in progress picks up where the server says");
  await js(`document.querySelector("#n5ExamBegin").click(); await waitFor(() => document.querySelectorAll(".n5-exam-question").length); fakeServer.offline = 1000000; return true;`);
  // Sleep, as the main process reports it, is a leave.
  await js(`sleepPc(); await tick(); return true;`);
  check(await js(`return Boolean(document.querySelector(".n5-exam-overlay.is-leave-warning")) && fakeServer.reports[0] === 1;`), "the PC going to sleep is a leave: the warning, not the end");
  check(await js(`return waitFor(() => !document.querySelector("#n5ExamLeaveStatus").hidden);`), "offline, the warning says Skoura is telling its server");
  check(await js(`return document.querySelector("#n5ExamLeaveStatus").textContent === "Skoura is telling its server you left. Your answers will be sent once it gets through.";`), "in E1's words");
  // Continue while it still can't get through: the bar says so.
  await js(`focusWindow(); document.querySelector("#n5ExamLeftContinue").click(); await tick(); return true;`);
  check(await js(`const note = document.querySelector("#n5ExamLeaveNote"); return !note.hidden && note.textContent === "Telling Skoura's server you left…" && note.closest(".n5-exam-bar-tools");`), "after Continue, the bar says the report is still on its way");
  check(await js(`const before = fakeServer.reports.length; await new Promise((r) => setTimeout(r, 200)); return fakeServer.reports.length > before + 1 && fakeServer.leaves === 0;`), "the report is sent again and again while the server can't be reached");
  await js(`fakeServer.offline = 0; return true;`);
  check(await js(`return waitFor(() => fakeServer.leaves === 1 && document.querySelector("#n5ExamLeaveNote").hidden);`), "once it gets through, the note goes");
  check(await js(`const count = fakeServer.reports.length; await new Promise((r) => setTimeout(r, 200)); return fakeServer.reports.length === count;`), "and nothing more is sent");
  // The leave was counted: the next one ends the sitting.
  await js(`blurWindow(); return waitFor(() => document.querySelector("#certificationPageTitle")?.textContent === "The exam has ended");`);
  check(await js(`return fakeServer.reports.at(-1) === 2 && fakeServer.status === "failed";`), "a leave reported late still counts: the next one ends the sitting");
  await js(`focusWindow(); document.querySelector(".n5-exam-report-page #certificationBack").click(); await tick(); return true;`);

  // ---- A restart keeps the count --------------------------------------------------------
  // The server already has one leave: the next one ends the sitting.
  await win.loadURL(page);
  await js(`
    window.tick = () => new Promise((resolve) => setTimeout(resolve, 0));
    window.waitFor = async (test, tries = 600) => { for (let i = 0; i < tries; i += 1) { if (test()) return true; await new Promise((r) => setTimeout(r, 10)); } return false; };
    window.blurWindow = () => window.dispatchEvent(new Event("blur"));
    window.focusWindow = () => window.dispatchEvent(new Event("focus"));
    window.minimiseWindow = () => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
      document.dispatchEvent(new Event("visibilitychange"));
      delete document.visibilityState;
    };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    const DAY = 24 * 60 * 60;
    const strip = (value) => JSON.parse(JSON.stringify(value, (key, child) => ["answer", "explain", "words", "points", "order", "full", "reading"].includes(key) ? undefined : child));
    const fake = window.fakeServer = { leaves: 1, status: "open", sectionsDone: 1, inSection: false, reports: [], guard: [] };
    const view = () => ({ status: fake.status, sectionsDone: fake.sectionsDone, inSection: fake.inSection, leaves: fake.leaves, retryAfter: fake.status === "failed" ? DAY : null, result: null });
    window.desktop = {
      examGuard: async (on) => { fake.guard.push(on); return { ok: true, on }; },
      certification: {
        local: async () => ({ ok: true, enabled: true, inProgress: fake.status === "open", claimWaiting: false, nextTry: null }),
        status: async () => ({ ok: true, open: true, termsVersion: "certificate-2" }),
        state: async () => ({ ok: true, sitting: view() }),
        startSection: async (id) => {
          const engine = window.N5ExamEngine; const paper = window.N5ExamData.PAPERS[0]; fake.inSection = true; const now = Date.now();
          return { ok: true, section: id, seconds: engine.sectionById(id).seconds, deadline: now + engine.sectionById(id).seconds * 1000 + 60000, serverTime: now, clips: {},
            mondai: engine.mondaiOf(id).map((mondai) => ({ id: mondai.id, entries: strip(paper.sections[id][mondai.id]) })) };
        },
        clips: async () => ({ ok: true, audio: {} }),
        leave: async (n) => { fake.reports.push(n); if (fake.leaves >= n) return { ok: true, ended: fake.leaves === 2, sitting: view() }; fake.leaves = n; if (n === 2) { fake.status = "failed"; fake.inSection = false; } return { ok: true, ended: n === 2, warning: n === 1, sitting: view() }; },
        handIn: async () => ({ ok: true, sitting: view() }),
        abandon: async () => ({ ok: true }), publicKeys: async () => ({ ok: true, keys: [] })
      }
    };
    document.querySelector("#examNav").click();
    await waitFor(() => rendererControllers.has("certification"));
    rendererControllers.get("exam").setPaceForTests(0.001);
    rendererControllers.get("exam").setClipPlayerForTests((step, done) => setTimeout(done, 0));
    await rendererControllers.get("certification").refresh(); rendererControllers.get("exam").refreshHome();
    return waitFor(() => document.querySelector("#examCertificationAction"));`);
  await js(`document.querySelector("#examCertificationAction").click(); return waitFor(() => document.querySelector("#n5ExamBegin"));`);
  check(await js(`return document.querySelector(".n5-exam-cover-where").textContent.includes("Section 2 of 3");`), "after a restart, the sitting carries on at its second section");
  await js(`document.querySelector("#n5ExamBegin").click(); return waitFor(() => document.querySelectorAll(".n5-exam-question").length);`);
  await js(`blurWindow(); await waitFor(() => document.querySelector("#certificationPageTitle")); return true;`);
  check(await js(`return fakeServer.reports.join() === "2" && document.querySelector("#certificationPageTitle").textContent === "The exam has ended" && !document.querySelector(".n5-exam-overlay");`), "after a restart the warning isn't given twice: the next leave ends the sitting");
  await js(`focusWindow(); document.querySelector(".n5-exam-report-page #certificationBack").click(); await tick(); return true;`);

  // ---- Practice papers aren't watched ---------------------------------------------------
  await js(`const exam = rendererControllers.get("exam"); exam.start(N5ExamData.PAPERS[0].id, "full"); await waitFor(() => document.querySelector("#n5ExamBegin"));
    document.querySelector("#n5ExamBegin").click(); return waitFor(() => document.querySelectorAll(".n5-exam-question").length);`);
  await js(`blurWindow(); minimiseWindow(); focusWindow(); blurWindow(); focusWindow(); await tick(); return true;`);
  check(await js(`return !document.querySelector(".n5-exam-overlay") && document.querySelectorAll(".n5-exam-question").length > 0 && fakeServer.reports.join() === "2";`), "a practice paper isn't watched: no warning, no end, nothing sent");
  await js(`rendererControllers.get("exam").leave(); return true;`);

  check(errors.length === 0, `no errors in the page: ${errors.join(" | ")}`);
  console.log(`Exam leave e2e passed (${checks} checks).`);
  app.exit(0);
}).catch((error) => {
  console.error(error);
  app.exit(1);
});
