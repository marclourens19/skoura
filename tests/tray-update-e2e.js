"use strict";
// The tray's Check for Updates… in Skoura's real page (src/main/tray-menu.js,
// #updateCheckDialog in src/index.html, runTrayUpdateCheck in
// settings-controller.js). The window stays hidden and never takes focus.
// The main process's real sendWhenLoaded() asks the page, even while it is
// still loading; GitHub's answer comes from this test. Checked: Checking…,
// up to date, a newer version (Later / Open release page), an address that
// can't be opened, no answer, a failed check, double clicks, Escape, the
// answer in Settings too, Skoura's own buttons and both themes.
const assert = require("assert");
const path = require("path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { sendWhenLoaded } = require("../src/main/tray-menu.js");
require("./support/electron-profile").useIsolatedProfile(app, "tray-update");
app.disableHardwareAcceleration();

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const PAGE = "https://github.com/marclourens19/skoura/releases/tag/v0.2.4";

app.whenReady().then(async () => {
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };

  // GitHub, as the test says. Each check waits until the test answers it.
  let asked = 0, answer = null, openReply = { ok: true };
  const opened = [];
  ipcMain.handle("test-update-check", () => {
    asked += 1;
    return new Promise((resolve, reject) => { answer = { resolve, reject }; });
  });
  ipcMain.handle("test-open-external", (_event, url) => { opened.push(url); return openReply; });

  const win = new BrowserWindow({
    show: false, width: 1180, height: 800,
    webPreferences: { contextIsolation: true, sandbox: false, preload: path.join(__dirname, "support", "tray-update-preload.js"), backgroundThrottling: false }
  });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error") errors.push(event.message); });
  const js = (code) => win.webContents.executeJavaScript(code);
  const state = () => js(`(() => {
    const dialog = document.querySelector("#updateCheckDialog");
    const text = document.querySelector("#updateCheckDialogText");
    const close = document.querySelector("#updateCheckDialogClose");
    const open = document.querySelector("#updateCheckDialogOpen");
    return {
      open: dialog.open,
      title: document.querySelector("#updateCheckDialogTitle").textContent,
      text: text.textContent,
      error: text.classList.contains("is-error"),
      close: close.textContent, closeShown: !close.hidden,
      release: !open.hidden,
      settings: document.querySelector("#updateCheckStatus").textContent,
      focusInside: dialog.contains(document.activeElement)
    };
  })()`);
  const trayClick = async () => { check(sendWhenLoaded(win), "the tray's message is sent"); await wait(150); };
  const reply = async (value) => { answer.resolve(value); await wait(150); };

  // 1. Chosen while the page is still loading: it's asked once it has loaded.
  const loading = win.loadFile(path.join(__dirname, "..", "src", "index.html"));
  check(win.webContents.isLoading(), "the page is still loading when the tray is used");
  sendWhenLoaded(win);
  await loading;
  await wait(300);
  let now = await state();
  check(now.open, "Skoura's own dialog opens (not a Windows message box)");
  check(now.title === "Checking for updates…", `it says Checking for updates… (${now.title})`);
  check(/Nothing about you or your study is sent/.test(now.text), "and that nothing about you is sent");
  check(!now.release && now.close === "OK", "only OK while checking");
  check(now.focusInside, "keyboard focus is in the dialog");
  check(asked === 1, "one check was asked for");

  // 2. A second click while it's checking asks nothing more.
  await trayClick();
  check(asked === 1, `a second click while checking asks nothing more (${asked})`);

  // 3. Up to date.
  await reply({ ok: true, newer: false, current: "0.2.2", latest: "0.2.2", url: PAGE });
  now = await state();
  check(now.title === "You're up to date", `up to date: title (${now.title})`);
  check(now.text === "You have the latest version of Skoura (0.2.2).", `up to date: text (${now.text})`);
  check(!now.release && now.close === "OK", "up to date: just OK");
  check(now.settings === "You have the latest version (0.2.2)", `Settings shows the same answer (${now.settings})`);
  await js(`document.querySelector("#updateCheckDialogClose").click()`);
  check(!(await state()).open, "OK closes it");

  // 4. A newer version: Later closes and opens nothing.
  await trayClick();
  now = await state();
  check(now.open && now.title === "Checking for updates…" && !now.release, "a new check starts fresh at Checking…");
  await reply({ ok: true, newer: true, current: "0.2.2", latest: "0.2.4", url: PAGE });
  now = await state();
  check(now.title === "Skoura 0.2.4 is available", `newer: title (${now.title})`);
  check(now.text === "You have 0.2.2. The release page has the download.", `newer: text (${now.text})`);
  check(now.release && now.close === "Later", "newer: Later and Open release page");
  check(now.settings === "0.2.4 is available", "Settings shows it too");
  await js(`document.querySelector("#updateCheckDialogClose").click()`);
  check(!(await state()).open && opened.length === 0, "Later closes it and opens nothing");

  // 5. Open release page opens the checked release's page and closes.
  await trayClick();
  await reply({ ok: true, newer: true, current: "0.2.2", latest: "0.2.4", url: PAGE });
  await js(`document.querySelector("#updateCheckDialogOpen").click()`);
  await wait(150);
  check(opened.length === 1 && opened[0] === PAGE, `Open release page opens ${PAGE} (${opened})`);
  check(!(await state()).open, "and closes the dialog");

  // 6. A page that can't be opened: the address is shown, in the error colour.
  openReply = { ok: false };
  await trayClick();
  await reply({ ok: true, newer: true, current: "0.2.2", latest: "0.2.4", url: PAGE });
  await js(`document.querySelector("#updateCheckDialogOpen").click()`);
  await wait(150);
  now = await state();
  check(now.open && now.error && now.text.includes(PAGE), `the address is shown when it can't be opened (${now.text})`);
  const colours = await js(`(() => {
    const text = getComputedStyle(document.querySelector("#updateCheckDialogText")).color;
    const probe = document.createElement("span");
    probe.style.color = "var(--danger)";
    document.querySelector("#updateCheckDialog").append(probe);
    const danger = getComputedStyle(probe).color;
    probe.remove();
    return { text, danger };
  })()`);
  check(colours.text === colours.danger, `in the error colour (${colours.text} vs ${colours.danger})`);
  openReply = { ok: true };
  await js(`document.querySelector("#updateCheckDialogClose").click()`);

  // 7. No answer from GitHub, and a check that fails outright. The last
  //    error colour doesn't stay behind.
  await trayClick();
  now = await state();
  check(!now.error, "a new check clears the last error colour");
  await reply({ ok: false, error: "Couldn't check. Try again later." });
  now = await state();
  check(now.title === "Couldn't check for updates" && /Try again later/.test(now.text) && now.close === "OK" && !now.release, `no answer: Couldn't check (${now.title})`);
  check(now.settings === "Couldn't check. Try again later.", "Settings shows it too");
  await js(`document.querySelector("#updateCheckDialogClose").click()`);
  await trayClick();
  answer.reject(new Error("bridge failed"));
  await wait(150);
  now = await state();
  check(now.title === "Couldn't check for updates", "a check that throws is Couldn't check too");

  // 8. After a failure it works again, and Escape closes it.
  await js(`document.querySelector("#updateCheckDialogClose").click()`);
  const before = asked;
  await trayClick();
  check(asked === before + 1, "it checks again after a failure");
  await reply({ ok: true, newer: false, current: "0.2.2", latest: "0.2.2", url: PAGE });
  win.webContents.sendInputEvent({ type: "keyDown", keyCode: "Escape" });
  win.webContents.sendInputEvent({ type: "keyUp", keyCode: "Escape" });
  await wait(200);
  check(!(await state()).open, "Escape closes it");

  // 9. Skoura's own look: the Settings sheet and buttons, on screen, in
  //    light and dark.
  await trayClick();
  await reply({ ok: true, newer: true, current: "0.2.2", latest: "0.2.4", url: PAGE });
  for (const theme of ["light", "dark"]) {
    const look = await js(`(() => {
      document.documentElement.dataset.theme = ${JSON.stringify(theme)};
      const dialog = document.querySelector("#updateCheckDialog");
      const box = dialog.getBoundingClientRect();
      const close = document.querySelector("#updateCheckDialogClose");
      const open = document.querySelector("#updateCheckDialogOpen");
      return {
        sheet: dialog.matches(".settings-dialog.settings-sheet.is-narrow"),
        buttons: close.matches(".button.settings-button") && open.matches(".button.settings-button-primary"),
        inside: box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight && box.width > 200,
        background: getComputedStyle(dialog).backgroundColor,
        title: getComputedStyle(document.querySelector("#updateCheckDialogTitle")).color
      };
    })()`);
    check(look.sheet && look.buttons, `${theme}: Settings' own sheet and buttons`);
    check(look.inside, `${theme}: the dialog is fully on screen`);
    check(look.background !== "rgba(0, 0, 0, 0)" && look.title !== look.background, `${theme}: drawn with the theme's colours (${look.background}, ${look.title})`);
  }

  check(errors.length === 0, `no page errors (${errors.join(" | ")})`);
  win.destroy();
  console.log(`Tray update check e2e passed (${checks} checks).`);
  app.exit(0);
}).catch((error) => {
  console.error(error);
  app.exit(1);
});
