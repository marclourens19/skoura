"use strict";

// Going between sections, in a shown window on the ten-year learner: the
// pages reset their scroll before a page is shown, not after (the browser
// had to lay the page out at once to do it), and nothing a learner sees
// changes with that:
// - Profile, Settings and Vocab open at the top, also when opened again
//   from themselves;
// - the application shell never stays scrolled;
// - each page's scrollbar shows, fits its page and follows a scroll;
// - Profile's calendar has as many weeks as fit, also after the window was
//   resized while Profile was away.

const { app } = require("electron");
const { PROFILE_ENV } = require("./support/electron-profile");
const { seedTenYearLearner } = require("./support/ten-year-learner");
const { check, delay, until, js, start, skouraWindow, report } = require("./support/notes-app");

seedTenYearLearner(process.env[PROFILE_ENV]);
start();
app.on("will-quit", () => { process.exitCode = report("Section scroll e2e"); });

// Two frames, so observers and animation frames have run.
const settle = (m) => js(m, "await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))); await new Promise((done) => setTimeout(done, 100)); return true;");
const go = async (m, view) => {
  await js(m, `await showView(${JSON.stringify(view)}); document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close()); return true;`);
  await settle(m);
};
// A page's scroll frame and bar: where it is, how far it goes, and whether
// the bar shows and fits.
const frame = (m, scroll, bar) => js(m, `const scroll = document.getElementById(${JSON.stringify(scroll)});
  const track = document.getElementById(${JSON.stringify(bar)});
  const thumb = track.querySelector(".settings-scrollbar-thumb");
  const max = scroll.scrollHeight - scroll.clientHeight;
  const expected = Math.max(44, Math.round(track.clientHeight * scroll.clientHeight / scroll.scrollHeight));
  return { top: scroll.scrollTop, max, shown: !track.hidden, thumbFits: Math.abs(thumb.offsetHeight - expected) <= 1,
    now: Number(track.getAttribute("aria-valuenow")), valueMax: Number(track.getAttribute("aria-valuemax")) };`);
const scrollTo = (m, scroll, top) => js(m, `document.getElementById(${JSON.stringify(scroll)}).scrollTop = ${top}; return true;`);

async function run() {
  const main = await skouraWindow();
  main.showInactive();
  const m = main.webContents;
  await settle(m);

  const pages = [
    ["profile", "profileScroll", "profileScrollbar"],
    ["settings", "settingsScroll", "settingsScrollbar"],
    ["vocab", "vocabHomeScroll", "vocabHomeScrollbar"]
  ];
  for (const [view, scroll, bar] of pages) {
    await go(m, view);
    let seen = await frame(m, scroll, bar);
    check(seen.top === 0 && seen.max > 100, `${view} opens at the top of a page that scrolls (${JSON.stringify(seen)})`);
    check(seen.shown && seen.thumbFits && seen.valueMax === Math.round(seen.max), `${view}'s bar shows and fits (${JSON.stringify(seen)})`);
    await scrollTo(m, scroll, 100);
    await settle(m);
    seen = await frame(m, scroll, bar);
    check(seen.top === 100 && seen.now === 100, `${view}'s bar follows a scroll (${JSON.stringify(seen)})`);
    await go(m, "dashboard");
    await go(m, view);
    seen = await frame(m, scroll, bar);
    check(seen.top === 0 && seen.shown && seen.thumbFits && seen.now === 0, `${view} opens at the top again after another section (${JSON.stringify(seen)})`);
    await scrollTo(m, scroll, 80);
    await settle(m);
    await go(m, view);
    seen = await frame(m, scroll, bar);
    check(seen.top === 0, `${view} goes to the top when opened again from itself (${JSON.stringify(seen)})`);
  }

  // The shell: anything that scrolls it is put back.
  await go(m, "dashboard");
  const shell = await js(m, `const before = document.scrollingElement.scrollHeight - innerHeight;
    document.body.style.minHeight = "3000px";
    window.scrollTo(0, 120);
    const moved = window.scrollY;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    await new Promise((done) => setTimeout(done, 100));
    const after = window.scrollY;
    document.body.style.minHeight = "";
    return { before, moved, after };`);
  check(shell.moved > 0 && shell.after === 0, `the application shell goes back if anything scrolls it (${JSON.stringify(shell)})`);

  // Profile's calendar after a resize while Profile was away.
  await go(m, "profile");
  const weeks = () => js(m, "return { shown: Number(document.querySelector('#profileHeatmap')?.getAttribute('aria-colcount')), fit: (() => { const room = document.getElementById('profileScroll').clientWidth - 46 - 32; return Math.max(13, Math.min(PROFILE_HEATMAP_WEEKS, Math.floor((room + 3) / (PROFILE_HEATMAP_MIN_CELL + 3)))); })() };");
  let calendar = await weeks();
  check(calendar.shown > 0 && calendar.shown === calendar.fit, `Profile's calendar shows as many weeks as fit (${JSON.stringify(calendar)})`);
  const [width, height] = main.getSize();
  for (const newWidth of [Math.max(820, Math.round(width * 0.6)), width]) {
    await go(m, "dashboard");
    main.setSize(newWidth, height);
    await delay(400);
    await go(m, "profile");
    await delay(200);
    calendar = await weeks();
    check(calendar.shown === calendar.fit, `after a resize while away (${newWidth} wide), the calendar fits again (${JSON.stringify(calendar)})`);
  }
  app.quit();
}

run().catch((error) => {
  process.stdout.write(`section scroll e2e could not finish: ${error.stack || error}\n`);
  check(false, "the run finished");
  app.quit();
});
