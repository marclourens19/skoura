"use strict";

// The Vocab deck, Today and Kanji records are kept in memory and written a
// moment after the last change (persistence.js readRecord / writeRecord).
// Nothing a learner does may be lost to that, and nothing kept may be written
// back over a restore or "Delete all data". Run by tests/run-record-saving.js,
// which starts Skoura twice on one profile:
//
//   --answer  a backup restore and "Delete all data" straight after answers
//             leave exactly what they should; then 50 Vocab cards are rated
//             and the window is closed at once.
//   --check   Skoura started again holds all 50 answers.

const { app, BrowserWindow } = require("electron");
const { check, until, js, start, skouraWindow, report } = require("./support/notes-app");

const phase = process.argv.includes("--check") ? "check" : "answer";
start();

const answers = () => "return readRecord(VOCAB_SRS_KEY, VocabSrs.normalise).log.length;";

// Opens the deck to study, with 50 new cards a day (the most it offers),
// and rates `count` cards Good as fast as the page takes them.
const rate = (count) => String.raw`
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
  await showView("vocab");
  saveJson(VOCAB_DECK_SETTINGS_KEY, { newPerDay: 50, maxReviews: 9999, retention: 0.9, autoplay: false, cardFont: "rounded" });
  setVocabMode("dictionary");
  setVocabMode("decks");
  document.querySelector("#vocabDeckStudy").click();
  const press = (key) => document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  for (let card = 0; card < ${count}; card += 1) {
    if (!document.querySelector("#vocabStudyCard")) return card;
    press(" ");
    press("3");
    await new Promise((done) => setTimeout(done, 0));
  }
  return ${count};`;

async function reloaded(main) {
  const page = main.webContents;
  await until(() => !page.isLoading() && js(page, "return Boolean(document.getElementById('notesNav')) && typeof readRecord === 'function';"), "Skoura's page again", 30000);
  await js(page, "document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close()); return true;");
  // "Delete all data" turns keeping Skoura in the tray back on; closing the
  // window must quit, as in the other tests.
  await js(page, "await window.desktop.setKeepRunningInTray(false); return true;");
  // Vocab's code, so the deck's normaliser is there.
  await js(page, "await showView('vocab'); return true;");
}

app.whenReady().then(async () => {
  const main = await skouraWindow();
  const page = main.webContents;
  await js(page, "await showView('vocab'); return true;");

  if (phase === "answer") {
    // ---- A restore straight after answers --------------------------------------------
    check(await js(page, rate(5)) === 5, "five cards rated before the backup");
    const backup = await js(page, "window.__backup = await buildBackup(); return window.__backup.data['skoura-vocab-srs-v1']?.log?.length ?? 0;");
    check(backup === 5, `the backup holds the five answers kept in memory (${backup})`);
    check(await js(page, rate(5)) === 5, "five more rated after it");
    const restored = await js(page, "const result = await applyBackupRestore(window.__backup.data); return result.ok;");
    check(restored, "the backup is restored at once, while the five newer answers wait to be written");
    page.reload();
    await reloaded(main);
    const afterRestore = await js(page, answers());
    check(afterRestore === 5, `after the restore the deck holds the backup's five answers, none written back from memory (${afterRestore})`);

    // ---- "Delete all data" straight after answers ------------------------------------
    check(await js(page, rate(5)) === 5, "five cards rated before deleting");
    await js(page, String.raw`
      elements.deleteAllDataAcknowledgement.value = "DELETE";
      elements.deleteAllDataAcknowledgement.dispatchEvent(new Event("input", { bubbles: true }));
      elements.confirmDeleteAllData.click();
      return true;`);
    await until(() => js(page, "return !document.getElementById('notesNav') || document.readyState !== 'complete' || typeof keptRecords === 'undefined';").catch(() => true), "the reload after deleting", 10000).catch(() => {});
    await reloaded(main);
    const afterDelete = await js(page, answers());
    check(afterDelete === 0, `after "Delete all data" no answer is written back from memory (${afterDelete})`);

    // ---- 50 answers, then the window closes at once ----------------------------------
    // Rated, counted and looked at in one call: a save waits 400 ms, and on
    // a busy PC a round trip to the page for each would outlast it.
    const outcome = await js(page, `const rated = await (async () => { ${rate(50)} })();
      return { rated, held: (() => { ${answers()} })(), waiting: [...keptRecords.values()].some((kept) => kept.changed) };`);
    check(outcome.rated === 50, `50 cards rated (${outcome.rated})`);
    check(outcome.held === 50, "the deck holds the 50 answers");
    check(outcome.waiting, "some are still waiting to be written as the window closes");
    // A failed check ends the run here, with the window still open.
    if (report("Record saving e2e, answering")) return;
    main.close();
    return;
  }

  // ---- Started again ---------------------------------------------------------------
  const kept = await js(page, answers());
  check(kept === 50, `Skoura started again holds all 50 answers (${kept})`);
  app.quit();
}).catch((error) => {
  process.stdout.write(`record saving e2e could not finish: ${error.stack || error}\n`);
  check(false, "the run finished");
  app.quit();
});

if (phase === "check") app.on("will-quit", () => report("Record saving e2e, started again"));
