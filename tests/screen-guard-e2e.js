"use strict";

// The shared screen guard (src/renderer/screen-guard.js) on its own, in
// Skoura's real page: the exam's guard moved there so the
// Kana Test could use it too. Checked: off at the start; on, it blacks out
// screenshots (desktop.examGuard), clears and refuses selecting, copying,
// cutting, dragging and the page's menu, and covers the page while Skoura
// isn't the active window; with the exam and the Kana Test both holding it,
// it stays on until the last lets go, and the main process hears one on and
// one off; it can't be replaced or switched off by a stranger name. A real
// certification sitting with the guard is in certification-e2e.js, and the
// Kana Test's in kana-test-guard-e2e.js.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "screen-guard");

async function run() {
  const root = path.resolve(__dirname, "..");
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const win = new BrowserWindow({ show: false, width: 1180, height: 800, webPreferences: { contextIsolation: true, backgroundThrottling: false } });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error") errors.push(event.message); });
  const js = (code) => win.webContents.executeJavaScript(code);
  await win.loadFile(path.join(root, "src", "index.html"));
  await js(`new Promise((resolve) => setTimeout(resolve, 300))`);
  // The main process's side, recorded (no preload in this window).
  await js(`window.guardCalls = []; window.desktop = { examGuard: async (on) => { guardCalls.push(on); return { ok: true, on }; } }; true`);

  // Which of the page's refusals fire, the cover, and what the main process heard.
  const state = () => js(`(() => {
    const refused = {};
    for (const type of ["copy", "cut", "contextmenu", "dragstart", "selectstart"]) {
      const event = new Event(type, { bubbles: true, cancelable: true });
      document.body.dispatchEvent(event);
      refused[type] = event.defaultPrevented;
    }
    const cover = document.querySelector(".exam-guard-cover");
    return {
      on: ScreenGuard.active,
      marked: document.documentElement.classList.contains("is-exam-guarded"),
      refused: Object.values(refused).every(Boolean),
      // Off, copying, cutting and selecting work. Dragging and the page's
      // menu are refused all the time anyway (Skoura's no-dragging rule).
      refusedNone: !refused.copy && !refused.cut && !refused.selectstart,
      each: refused,
      coverHidden: cover.hidden,
      coverText: cover.textContent,
      covers: document.querySelectorAll(".exam-guard-cover").length,
      calls: guardCalls.join()
    };
  })()`);
  const blur = () => js(`window.dispatchEvent(new Event("blur")); document.querySelector(".exam-guard-cover").hidden`);
  const focus = () => js(`window.dispatchEvent(new Event("focus")); document.querySelector(".exam-guard-cover").hidden`);
  const set = (owner, on, text) => js(`ScreenGuard.set(${JSON.stringify(owner)}, ${on}${text ? `, { text: ${JSON.stringify(text)} }` : ""})`);
  const EXAM = "The exam is hidden while Skoura isn't the active window.";
  const KANA = "The test is hidden while Skoura isn't the active window.";

  // 1. Off at the start: nothing refused, no cover, the main process told nothing.
  let now = await state();
  check(!now.on && !now.marked && now.refusedNone && now.coverHidden && now.calls === "", `off at the start: nothing refused, no cover, nothing sent (${JSON.stringify(now)})`);
  check(now.covers === 1, "the page has exactly one guard cover (the exam's own is gone)");
  check((await blur()) === true, "off: leaving the window shows no cover");
  await focus();

  // 2. The exam alone.
  await js(`(() => { const range = document.createRange(); range.selectNodeContents(document.body); getSelection().removeAllRanges(); getSelection().addRange(range); return true; })()`);
  check((await set("exam", true, EXAM)) === true, "set() says the guard is on");
  now = await state();
  check(now.on && now.marked && now.calls === "true", `the exam turns it on, and the main process blacks out screenshots (${now.calls})`);
  check(now.refused, "copy, cut, the page's menu, dragging and selecting are all refused");
  check(await js(`getSelection().rangeCount === 0 || getSelection().isCollapsed`), "what was selected is cleared");
  check((await blur()) === false && (await state()).coverText === EXAM, "leaving the window covers the page with the exam's words");
  check((await focus()) === true, "coming back lifts the cover");
  await set("exam", true, EXAM);
  check((await state()).calls === "true", "turning it on again sends nothing more");

  // 3. The Kana Test joins: still one "on" for the main process; its words show.
  await set("kana-test", true, KANA);
  now = await state();
  check(now.on && now.calls === "true", "a second holder sends nothing more");
  check(now.coverText === KANA, "the cover shows the latest holder's words");
  check(await js(`ScreenGuard.owns("exam") && ScreenGuard.owns("kana-test")`), "both hold it");

  // 4. The exam lets go first: the Kana Test still has it fully on.
  await set("exam", false);
  now = await state();
  check(now.on && now.marked && now.refused && now.calls === "true", "with the Kana Test still holding it, everything stays on and nothing is sent");
  check((await blur()) === false && (await state()).coverText === KANA, "leaving still covers the page");
  await focus();

  // 5. A name that doesn't hold it can't switch it off.
  await set("someone-else", false);
  check((await state()).on, "a stranger name can't switch it off");

  // 6. The last holder lets go: off everywhere, and one "off" for the main process.
  check((await set("kana-test", false)) === false, "set() says the guard is off");
  now = await state();
  check(!now.on && !now.marked && now.refusedNone && now.coverHidden && now.calls === "true,false", `off again: nothing refused, and the main process heard one off (${now.calls})`);
  check((await blur()) === true, "off: leaving the window shows no cover");
  await focus();
  await set("kana-test", false);
  check((await state()).calls === "true,false", "turning it off again sends nothing more");

  // 7. The other order: the Kana Test first, then the exam, the Kana Test lets go first.
  await set("kana-test", true, KANA);
  await set("exam", true, EXAM);
  await set("kana-test", false);
  now = await state();
  check(now.on && now.coverText === EXAM && now.calls === "true,false,true", "the other way round: the exam keeps it on, with its own words");
  await set("exam", false);
  check((await state()).calls === "true,false,true,false", "and it goes off once, when the exam lets go");

  // 8. Covered while away when it comes on: turning it on while Skoura isn't
  //    the active window covers at once (hidden windows never have focus).
  check(await js(`!document.hasFocus()`), "this hidden test window doesn't have focus");
  await set("exam", true, EXAM);
  check((await state()).coverHidden === false, "turned on while Skoura isn't active: covered at once");
  await set("exam", false);

  // 9. Nothing on the page can replace it or its parts.
  check(await js(`(() => {
    const before = ScreenGuard.set;
    try { ScreenGuard.set = () => false; } catch {}
    try { delete window.ScreenGuard.set; } catch {}
    return Object.isFrozen(ScreenGuard) && ScreenGuard.set === before;
  })()`), "ScreenGuard is frozen: its switch can't be swapped");

  // 10. The main process failing doesn't break the page's own guard.
  await js(`window.desktop = { examGuard: async () => { throw new Error("main process gone"); } }; true`);
  await set("exam", true, EXAM);
  now = await state();
  check(now.on && now.marked && now.refused, "if the main process can't be told, the page still refuses everything");
  await set("exam", false);
  await js(`window.desktop = {}; true`);
  await set("exam", true, EXAM);
  check((await state()).refused, "and with no main process at all (a plain page), the page still refuses");
  await set("exam", false);

  // 11. The two users really use different names, and the exam the
  //     certification-only rule.
  const exam = fs.readFileSync(path.join(root, "src/renderer/exam-controller.js"), "utf8");
  const kana = fs.readFileSync(path.join(root, "src/renderer/kana-test-controller.js"), "utf8");
  check(/ScreenGuard\.set\("exam", want/.test(exam) && /sitting\.mode === "certification"/.test(exam), "the exam holds it as \"exam\", for certification sittings only");
  check(/ScreenGuard\.set\("kana-test", /.test(kana), "the Kana Test holds it as \"kana-test\"");
  const html = fs.readFileSync(path.join(root, "src/index.html"), "utf8");
  const loader = fs.readFileSync(path.join(root, "src/renderer/feature-loader.js"), "utf8");
  const guardTag = html.indexOf('<script src="renderer/screen-guard.js"></script>');
  check(guardTag > 0 && guardTag < html.indexOf('<script src="renderer/kana-test-controller.js"></script>')
    && loader.includes('"renderer/exam-controller.js"') && !html.includes('src="renderer/exam-controller.js"'),
    "the guard loads with the page, before the Kana Test, and the exam (loaded later, on demand) finds it there");

  check(errors.length === 0, `no page errors (${errors.join(" | ")})`);
  win.destroy();
  console.log(`Screen guard e2e passed (${checks} checks: on and off, refusals, the cover, the exam and the Kana Test together).`);
}

app.whenReady().then(run).then(() => app.exit(0)).catch((error) => {
  console.error(error);
  app.exit(1);
});
