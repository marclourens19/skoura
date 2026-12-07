"use strict";
// Trying to break the exam's leave rule, against a stand-in for Skoura's server that answers as its /leave does
// and keeps its record across reloads. After every attempt, the server's
// record, the screen and the guard must agree:
// - leaving during the listening audio (the audio keeps going behind the
//   warning, and stops when the sitting ends);
// - leaving while the answers are being handed in, and between sections;
// - a hand-in racing a second leave, both ways round;
// - sleep, the lock screen and minimising on one trip away;
// - a reload behind the warning (the warning isn't given twice);
// - the computer's clock moved while sitting;
// - the second leave while the server can't be reached.
// (A second Skoura window can't happen: the app holds a single-instance lock,
// tests/launch-guard-unit.js. The tray menu and reminders during a sitting:
// tests/tray-menu-unit.js and tests/notification-hold-unit.js.)
const assert = require("assert"), path = require("path");
const { app, BrowserWindow } = require("electron");
require("./support/electron-profile").useIsolatedProfile(app, "exam-leave-break");
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1366, height: 900, webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error" || event.level === 3) errors.push(event.message); });
  const page = `file://${path.resolve(__dirname, "../src/index.html").replace(/\\/g, "/")}?view=dashboard`;
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };

  // The page, the stand-in server (its record kept in localStorage, so a
  // reload finds it as Skoura's real server would), and the finished course.
  const boot = async () => {
    await win.loadURL(page);
    await js(`
      window.tick = () => new Promise((resolve) => setTimeout(resolve, 0));
      window.pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      window.waitFor = async (test, tries = 600) => { for (let i = 0; i < tries; i += 1) { if (test()) return true; await pause(10); } return false; };
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      const DAY = 24 * 60 * 60;
      const strip = (value) => JSON.parse(JSON.stringify(value, (key, child) => ["answer", "explain", "words", "points", "order", "full", "reading"].includes(key) ? undefined : child));
      const stored = JSON.parse(localStorage.getItem("__fakeServer") || "null");
      const fake = window.fakeServer = Object.assign({ leaves: 0, status: "none", sectionsDone: 0, inSection: false, reports: [], handedIn: [], guard: [] }, stored || {}, { offline: 0, gate: null });
      const save = () => localStorage.setItem("__fakeServer", JSON.stringify({ leaves: fake.leaves, status: fake.status, sectionsDone: fake.sectionsDone, inSection: fake.inSection, reports: fake.reports, handedIn: fake.handedIn }));
      window.saveFake = save;
      const view = () => ({ status: fake.status, sectionsDone: fake.sectionsDone, inSection: fake.inSection, leaves: fake.leaves, retryAfter: fake.status === "failed" ? DAY : null,
        result: fake.status === "failed" ? { complete: false, passed: false, distinction: false, scores: null, reference: null } : null });
      window.desktop = {
        examGuard: async (on) => { fake.guard.push(on); return { ok: true, on }; },
        onSystemSuspend: (callback) => { window.sleepPc = () => callback(Date.now()); },
        certification: {
          local: async () => ({ ok: true, enabled: true, inProgress: fake.status === "open", claimWaiting: false, nextTry: null }),
          status: async () => ({ ok: true, open: true, termsVersion: "certificate-2", inProgress: fake.status === "open", claimWaiting: false }),
          start: async () => { Object.assign(fake, { leaves: 0, status: "open", sectionsDone: 0, inSection: false }); save(); return { ok: true }; },
          state: async () => ({ ok: true, sitting: view() }),
          startSection: async (id) => {
            const engine = window.N5ExamEngine;
            const paper = window.N5ExamData.PAPERS[0];
            if (fake.status !== "open") return { ok: false, error: "sitting-over", sitting: view() };
            if (!fake.inSection) { fake.inSection = true; fake.deadline = Date.now() + engine.sectionById(id).seconds * 1000 + 60000; }
            save();
            return { ok: true, section: id, seconds: engine.sectionById(id).seconds, deadline: fake.deadline || Date.now() + 1e7, serverTime: Date.now(), clips: {},
              mondai: engine.mondaiOf(id).map((mondai) => ({ id: mondai.id, entries: strip(paper.sections[id][mondai.id]) })) };
          },
          clips: async () => ({ ok: true, audio: {} }),
          leave: async (n) => {
            fake.reports.push(n); save();
            if (fake.offline > 0) { fake.offline -= 1; return { ok: false, error: "offline", retry: true }; }
            if (fake.leaves >= n) return { ok: true, warning: fake.leaves === 1, ended: fake.leaves === 2, sitting: view() };
            if (fake.status !== "open") return { ok: false, error: "sitting-over", sitting: view() };
            if (!fake.inSection) return { ok: false, error: "not-in-section" };
            if (fake.leaves !== n - 1) return { ok: false, error: "wrong-leave" };
            fake.leaves = n;
            if (n === 2) { fake.status = "failed"; fake.inSection = false; }
            save();
            return { ok: true, warning: n === 1, ended: n === 2, sitting: view() };
          },
          handIn: async (id) => {
            if (fake.gate) await fake.gate;
            if (fake.status !== "open" || !fake.inSection) return { ok: false, error: "too-late", sitting: view() };
            fake.handedIn.push(id);
            fake.inSection = false;
            fake.sectionsDone += 1;
            if (fake.sectionsDone === 3) fake.status = "failed";
            save();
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
      document.querySelector("#examNav").click();
      await waitFor(() => rendererControllers.has("certification"));
      rendererControllers.get("certification").setLeaveRetryForTests(30);
      const exam = rendererControllers.get("exam");
      exam.setPaceForTests(0.001);
      // Each line of the listening takes 40 ms, so the audio can be left mid-way.
      exam.setClipPlayerForTests((step, done) => setTimeout(done, 40));
      const ids = [...CertificationEligibility.KANA, ...CertificationEligibility.KANJI, ...CertificationEligibility.GRAMMAR_UNITS, CertificationEligibility.GRAMMAR_LESSONS];
      const earned = Object.fromEntries(ids.map((id) => [id, { at: Date.now(), estimated: false, basis: "recorded" }]));
      saveJson(MILESTONES_EARNED_KEY, { ...(loadJson(MILESTONES_EARNED_KEY, null) || {}), earned: { ...(loadJson(MILESTONES_EARNED_KEY, null)?.earned || {}), ...earned } });
      const log = VocabDeckCards.CARDS.map((card, index) => ({ id: card.wordId, rating: 3, interval: 25, at: 1700000000000 + index }));
      saveJson(VOCAB_SRS_KEY, { version: 1, cards: {}, log });
      await rendererControllers.get("certification").refresh();
      exam.refreshHome();
      return waitFor(() => document.querySelector("#examCertificationAction"));`);
  };

  // What the screen shows, and whether it agrees with the server and the guard.
  const screen = () => js(`
    const sitting = document.querySelector(".n5-exam-sitting");
    const report = document.querySelector(".n5-exam-report-page");
    return {
      paper: Boolean(!sitting.hidden && sitting.querySelector(".n5-exam-question")),
      cover: Boolean(!sitting.hidden && sitting.querySelector("#n5ExamBegin")),
      handing: Boolean(!sitting.hidden && sitting.querySelector(".n5-exam-stop")),
      warning: Boolean(!sitting.hidden && sitting.querySelector(".n5-exam-overlay.is-leave-warning")),
      ended: Boolean(!report.hidden && report.querySelector("#certificationPageTitle")?.textContent === "The exam has ended"),
      guarded: document.documentElement.classList.contains("is-exam-guarded"),
      mainGuard: fakeServer.guard.at(-1) === true,
      onSitting: !sitting.hidden,
      server: { leaves: fakeServer.leaves, status: fakeServer.status, reports: fakeServer.reports.join(), handedIn: fakeServer.handedIn.join() }
    };`);
  const agree = async (label) => {
    const now = await screen();
    const problems = [];
    if (now.guarded !== now.onSitting) problems.push("the guard doesn't match the screen");
    if (now.mainGuard !== now.guarded) problems.push("the main process's guard doesn't match the page's");
    if (now.warning && now.server.leaves !== 1) problems.push("a warning without one leave on the server");
    if (now.server.status === "failed" && now.onSitting) problems.push("questions on screen for a failed sitting");
    if (now.ended && now.server.status !== "failed" && now.server.leaves !== 2) problems.push("the ended page for a sitting the server hasn't ended");
    if (now.server.leaves > 2) problems.push("more than two leaves");
    check(problems.length === 0, `${label}: ${problems.join("; ") || "agree"} ${JSON.stringify(now)}`);
    return now;
  };
  // A new sitting, opened on its first section's cover (no Turnstile: the
  // stand-in starts it directly, then the card's Continue picks it up).
  const newSitting = async ({ sectionsDone = 0 } = {}) => {
    await js(`
      rendererControllers.get("exam").leave();
      Object.assign(fakeServer, { leaves: 0, status: "open", sectionsDone: ${sectionsDone}, inSection: false, reports: [], handedIn: [], offline: 0, gate: null }); saveFake();
      await rendererControllers.get("certification").refresh(); rendererControllers.get("exam").refreshHome(); await tick();
      document.querySelector("#examCertificationAction").click();
      return waitFor(() => document.querySelector("#n5ExamBegin"));`);
  };
  const begin = () => js(`document.querySelector("#n5ExamBegin").click(); return waitFor(() => document.querySelectorAll(".n5-exam-question").length);`);
  const cont = () => js(`focusWindow(); document.querySelector("#n5ExamLeftContinue").click(); await tick(); return true;`);
  const leaveOnce = () => js(`blurWindow(); await tick(); return true;`);

  await win.loadURL(page);
  await js(`localStorage.clear(); localStorage.setItem("japanese-accountability-v1", JSON.stringify({ onboarded: true, tasks: [], completions: {}, routine: { level: "N5", tier: "light", knowsKana: true, usesAnki: false } })); return true;`);
  await boot();

  // 1. The listening: leaving mid-audio warns; the audio carries on behind
  //    the warning (the server sets the pace); a second leave stops it.
  await newSitting({ sectionsDone: 2 });
  check(await js(`return document.querySelector(".n5-exam-cover-where").textContent.includes("Section 3 of 3");`), "the listening section's cover");
  await begin();
  await js(`await waitFor(() => /\\d/.test(document.querySelector("#n5ExamListenProgress")?.textContent || "")); return true;`);
  await leaveOnce();
  let now = await agree("leaving during the listening");
  check(now.warning && now.server.leaves === 1, "leaving during the listening warns");
  check(await js(`const before = document.querySelector("#n5ExamListenProgress").textContent; await pause(400); return document.querySelector("#n5ExamListenProgress").textContent !== before;`), "the audio carries on behind the warning");
  await cont();
  await js(`blurWindow(); return waitFor(() => !document.querySelector(".n5-exam-report-page").hidden);`);
  now = await agree("the second leave during the listening");
  check(now.ended && now.server.status === "failed" && now.server.handedIn === "", "the second leave ends it; nothing is handed in");
  check(await js(`const spoken = []; const stop = (step, done) => { spoken.push(step); setTimeout(done, 40); }; rendererControllers.get("exam").setClipPlayerForTests(stop); await pause(300); rendererControllers.get("exam").setClipPlayerForTests((step, done) => setTimeout(done, 40)); return spoken.length === 0;`), "the audio stops when the sitting ends");
  await js(`focusWindow(); return true;`);

  // 2. Leaving while the answers are being handed in, and between sections:
  //    neither counts.
  await newSitting();
  await begin();
  await js(`
    fakeServer.gate = new Promise((resolve) => { window.openGate = resolve; });
    document.querySelector("#n5ExamFinish").click(); await tick(); document.querySelector("#n5ExamConfirmFinish").click(); await tick();
    return waitFor(() => document.querySelector(".n5-exam-stop"));`);
  await js(`blurWindow(); minimiseWindow(); sleepPc(); focusWindow(); await tick(); return true;`);
  now = await agree("leaving during the hand-in");
  check(now.handing && now.server.reports === "" && !now.warning, "leaving while the answers are on their way doesn't count");
  await js(`fakeServer.gate = null; openGate(); return waitFor(() => document.querySelector("#n5ExamNext"));`);
  await js(`blurWindow(); minimiseWindow(); focusWindow(); document.querySelector("#n5ExamNext").click(); await waitFor(() => document.querySelector("#n5ExamBegin")); blurWindow(); sleepPc(); focusWindow(); await tick(); return true;`);
  now = await agree("leaving between sections");
  check(now.cover && now.server.reports === "" && now.server.handedIn === "vocabulary", "leaving between sections doesn't count");

  // 3. A hand-in racing a leave: Finish then leave in the same moment hands in
  //    and counts nothing; a second leave then Finish ends the sitting and
  //    hands nothing in.
  await begin();
  await js(`document.querySelector("#n5ExamFinish").click(); await tick(); document.querySelector("#n5ExamConfirmFinish").click(); blurWindow(); return waitFor(() => document.querySelector("#n5ExamNext"));`);
  now = await agree("Finish, then leave at once");
  check(now.server.reports === "" && now.server.handedIn === "vocabulary,grammar-reading", "Finish first: handed in, the leave doesn't count");
  await js(`focusWindow(); return true;`);
  // A fresh sitting for the other way round.
  await newSitting();
  await begin();
  await leaveOnce();
  await cont();
  await js(`blurWindow(); document.querySelector("#n5ExamFinish")?.click(); await tick(); document.querySelector("#n5ExamConfirmFinish")?.click(); return waitFor(() => !document.querySelector(".n5-exam-report-page").hidden);`);
  await js(`await pause(100); return true;`);
  now = await agree("leave, then Finish at once");
  check(now.ended && now.server.handedIn === "" && now.server.status === "failed", "the second leave first: ended, nothing handed in");
  await js(`focusWindow(); return true;`);

  // 4. Sleep, the lock screen and minimising on one trip away: one leave.
  await newSitting();
  await begin();
  await js(`blurWindow(); minimiseWindow(); sleepPc(); await tick(); return true;`);
  now = await agree("blur, minimise and sleep on one trip");
  check(now.warning && now.server.reports === "1" && now.server.leaves === 1, "one trip away is one leave");

  // 5. A reload behind the warning (as a crash or closing Skoura would): the
  //    sitting picks up, the warning isn't given again, and the next leave ends it.
  await boot();
  now = await agree("after the reload");
  check(!now.onSitting && now.server.leaves === 1 && now.server.status === "open", "after a reload, the Exam page (the sitting waits on the server)");
  await js(`document.querySelector("#examCertificationAction").click(); return waitFor(() => document.querySelector("#n5ExamBegin"));`);
  await begin();
  now = await agree("back in the section after the reload");
  check(now.paper && !now.warning, "the questions, with no second warning");
  await js(`blurWindow(); return waitFor(() => !document.querySelector(".n5-exam-report-page").hidden);`);
  now = await agree("the next leave after the reload");
  check(now.ended && now.server.reports === "1,2", "the leave before the reload still counted: the next one ends the sitting");
  await js(`focusWindow(); return true;`);

  // 6. The computer's clock moved, forwards and back: the count doesn't move.
  await newSitting();
  await begin();
  await js(`window.realNow = Date.now; Date.now = () => realNow() + 3 * 24 * 60 * 60 * 1000; blurWindow(); await tick(); return true;`);
  now = await agree("leaving with the clock three days ahead");
  check(now.warning && now.server.leaves === 1, "a clock moved forward: still only the warning");
  await cont();
  await js(`Date.now = () => realNow() - 3 * 24 * 60 * 60 * 1000; blurWindow(); return waitFor(() => !document.querySelector(".n5-exam-report-page").hidden);`);
  await js(`Date.now = realNow; return true;`);
  now = await agree("leaving with the clock three days behind");
  check(now.ended && now.server.reports === "1,2", "a clock moved back: the second leave still ends it");
  await js(`focusWindow(); return true;`);

  // 7. The second leave while the server can't be reached: the sitting ends on
  //    screen at once, and the report goes through when the server is back.
  await newSitting();
  await begin();
  await leaveOnce();
  await cont();
  await js(`fakeServer.offline = 1000000; blurWindow(); return waitFor(() => !document.querySelector(".n5-exam-report-page").hidden);`);
  now = await screen();
  check(now.ended && !now.onSitting && !now.guarded && now.server.status === "open", "offline: the sitting ends on screen at once, before the server knows");
  check(await js(`const before = fakeServer.reports.length; await pause(200); return fakeServer.reports.length > before + 1;`), "the report is sent again and again");
  await js(`fakeServer.offline = 0; return waitFor(() => fakeServer.status === "failed");`);
  now = await agree("the second leave reported late");
  check(now.ended && now.server.leaves === 2, "once the server is back it ends the sitting too");
  check(await js(`const count = fakeServer.reports.length; await pause(200); return fakeServer.reports.length === count;`), "and nothing more is sent");
  await js(`focusWindow(); return true;`);

  check(errors.length === 0, `no errors in the page: ${errors.join(" | ")}`);
  console.log(`Exam leave break-it passed (${checks} checks: the listening, the hand-in, between sections, the races, one trip, a reload, the clock, offline; everything agrees after each).`);
  app.exit(0);
}).catch((error) => {
  console.error(error);
  app.exit(1);
});
