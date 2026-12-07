"use strict";
// A learner coming from Skoura 0.2.2: the backup in fixtures/backup-0.2.2.json
// was exported by 0.2.2's own code (kana progress, four N5 journey milestones
// and an "SK-N5" certificate). Restored into this version, everything is
// still there under the SJP names: the saved keys stay N5, learners see SJP-5.
const assert = require("assert"), fs = require("fs"), path = require("path");
const { app, BrowserWindow } = require("electron");
require("./support/electron-profile").useIsolatedProfile(app, "backup-0.2.2");
app.disableHardwareAcceleration();

const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "backup-0.2.2.json"), "utf8"));
const JOURNEY = {
  "n5-first-kana-session": "First SJP-5 kana session",
  "n5-first-vocab-session": "First SJP-5 vocabulary session",
  "n5-study-days-5": "5 SJP-5 study days",
  "n5-balanced-week": "A balanced SJP-5 week"
};

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1366, height: 900, webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error" || event.level === 3) errors.push(event.message); });
  const url = `file://${path.resolve(__dirname, "../src/index.html").replace(/\\/g, "/")}?view=dashboard`;
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  const helpers = `
    window.tick = () => new Promise((resolve) => setTimeout(resolve, 0));
    window.waitFor = async (test) => { for (let i = 0; i < 600; i += 1) { if (test()) return true; await new Promise((r) => setTimeout(r, 10)); } return false; };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    return true;`;
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };

  // Restore it as Settings › Restore does, then reload as the app does.
  await win.loadURL(url);
  await js(helpers);
  check(await js(`
    const { restore, error } = readBackup(${JSON.stringify(JSON.stringify(fixture.backup))});
    if (error) throw new Error(error);
    return (await applyBackupRestore(restore)).ok;`), "the 0.2.2 backup is read and restored");
  await win.loadURL(url);
  await js(helpers);

  // The saved data is exactly as 0.2.2 wrote it: keys and ids stay N5.
  const data = fixture.backup.data;
  check(await js(`return JSON.stringify(loadJson(PROGRESS_KEY, null)) === ${JSON.stringify(JSON.stringify(data["kana-game-progress-v1"]))};`), "kana progress is intact");
  check(await js(`const earned = loadJson(MILESTONES_EARNED_KEY, null)?.earned || {};
    const want = ${JSON.stringify(data["skoura-milestones-earned-v1"].earned)};
    return Object.entries(want).every(([id, stamp]) => earned[id]?.at === stamp.at);`), "each journey milestone keeps its id and earned date");
  check(await js(`return loadJson(CERTIFICATES_KEY, null)?.certificates?.[0]?.credential?.id === "SK-N5-4D7W-K2MP-9QXA-3HTB";`), "the certificate is kept as saved");

  // The level reads SJP-5 everywhere a learner sees it.
  check(await js(`return document.querySelector("#levelTriggerValue").textContent.trim() === "SJP-5 Japanese";`), "the level picker reads SJP-5 Japanese");

  // Profile's milestones: the same four, earned on the same day, newly named.
  check(await js(`
    await showView("profile");
    await waitFor(() => typeof profileMilestoneState === "function");
    const state = profileMilestoneState("N5");
    const want = ${JSON.stringify(JOURNEY)};
    const stamps = ${JSON.stringify(Object.fromEntries(Object.entries(data["skoura-milestones-earned-v1"].earned).map(([id, stamp]) => [id, stamp.at])))};
    return Object.entries(want).every(([id, title]) => {
      const item = state.earned.find((entry) => entry.id === id);
      return item && item.title === title && item.stamp?.at === stamps[id];
    });`), "Profile shows the four journey milestones earned, on their dates, with SJP-5 names");
  check(await js(`
    openProfileMilestones(); await tick();
    const text = document.querySelector("#profileStats").textContent;
    const shown = ${JSON.stringify(Object.values(JOURNEY))}.every((title) => text.includes(title)) && text.includes("SJP-5 Journey") && !/\\bN5 Journey\\b/.test(text);
    closeProfileMilestones(); await tick();
    return shown && document.querySelector("#profileLevelName").textContent === "SJP-5 Japanese";`), "the milestones page names them and the SJP-5 Journey");

  // Settings first, before the Exam page was ever opened: the certificate
  // code loads with Settings, and the list opens.
  check(await js(`
    document.querySelector("#openSettings").click(); await tick();
    document.querySelector("#viewSjpCertificates").click();
    return waitFor(() => document.querySelector("#sjpCertificatesDialog").open && document.querySelectorAll("#sjpCertificatesList > .settings-link-row").length === 5);`), "View SJP certificates opens from Settings before Exam was visited");
  // With the throwaway key the fixture was signed with (never Skoura's real
  // key), the earlier certificate is listed and opens.
  check(await js(`
    document.querySelector("#sjpCertificatesClose").click();
    const controller = rendererControllers.get("certification");
    controller.setKeysForTests([${JSON.stringify(fixture.certificateKey)}]);
    await controller.prepareSettings();
    document.querySelector("#viewSjpCertificates").click();
    await waitFor(() => document.querySelector("#sjpCertificatesDialog").open && document.querySelector("#sjpCertificatesList .is-achieved"));
    const rows = [...document.querySelectorAll("#sjpCertificatesList > .settings-link-row")];
    const older = rows.find((row) => row.dataset.certificateId === "SK-N5-4D7W-K2MP-9QXA-3HTB");
    const ok = document.querySelector("#sjpCertificatesSummary").textContent === "You have an earlier Skoura N5 certificate. SJP-5 is next."
      && rows[0].querySelector("strong").textContent === "SJP-5 · Beginner" && rows[0].classList.contains("is-not-achieved")
      && older?.querySelector("strong").textContent === "Skoura N5 certificate";
    older.click();
    const drawn = await waitFor(() => document.querySelector("#certificationSignature")?.dataset.valid === "true");
    const words = [...document.querySelectorAll(".certification-certificate text")].map((n) => n.textContent).join(" | ");
    return ok && drawn && words.includes("Ken Sato") && words.includes("SK-N5-4D7W-K2MP-9QXA-3HTB") && !words.includes("SJP-5");`), "Settings lists the earlier Skoura N5 certificate, which opens in its own words");

  assert.deepEqual(errors.filter((message) => !/favicon|Autofill/.test(message)), [], "no console errors");
  console.log(`0.2.2 backup e2e passed (${checks} checks).`);
  app.exit(0);
}).catch((error) => {
  console.error(error);
  app.exit(1);
});
