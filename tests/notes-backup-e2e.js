"use strict";

// Notes in Settings › Data's restore, in Skoura's real page. Checked: a
// backup from before Notes (0.2.2's own file) restores and leaves the notes
// alone, and says so; a backup with notes swaps them in first and keeps them
// only once the rest has worked; if the notes can't be swapped nothing
// changes; if the rest fails the old notes are put back; version 3 backups
// are read and newer ones refused; "Included in a backup" lists Notes.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
require("./support/electron-profile").useIsolatedProfile(app, "notes-backup");
app.disableHardwareAcceleration();

const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "backup-0.2.2.json"), "utf8"));

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1366, height: 900, webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const url = `file://${path.resolve(__dirname, "../src/index.html").replace(/\\/g, "/")}?view=dashboard`;
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };

  // The main process's side, recorded: what the page asks of the notes, and
  // whether saving the study data works.
  const stub = (options = {}) => js(`
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    window.notesCalls = [];
    window.desktop = {
      persistStore: async () => (${options.saveFails ? "({ ok: false, error: 'disk full' })" : "({ ok: true })"}),
      notes: {
        restoreBegin: async (from) => { notesCalls.push(["begin", from]); return ${options.beginFails ? "{ ok: false, error: 'Its notes are damaged.' }" : "{ ok: true, summary: { pages: 3, pictures: 1 } }"}; },
        restoreEnd: async (keep) => { notesCalls.push(["end", keep]); return { ok: true }; }
      }
    };
    return true;`);

  await win.loadURL(url);

  // "Included in a backup" names Notes.
  const chips = await js(`return [...document.querySelectorAll('[aria-label="A backup includes"] li')].map((li) => li.textContent);`);
  check(chips.includes("Notes") && !chips.includes("Grammar notes"), `the backup list names Notes (${chips.join(", ")})`);

  // 1. A 0.2.2 backup: no notes, so the notes are left alone, and the dialog says so.
  await stub();
  const old = await js(`
    const { payload, restore, error } = readBackup(${JSON.stringify(JSON.stringify(fixture.backup))});
    if (error) throw new Error(error);
    const text = describeBackup(payload, restore, { notes: null });
    const result = await applyBackupRestore(restore, {});
    return { text, ok: result.ok, calls: notesCalls };`);
  check(old.ok, "the 0.2.2 backup restores");
  check(old.text.endsWith("It has no notes, so your notes stay as they are."), "the dialog says the notes stay");
  check(old.calls.length === 0, "the notes are never touched");

  // 2. A version 3 backup with notes: swapped first, kept once the rest worked.
  const v3 = JSON.stringify({ ...fixture.backup, version: 3 });
  await win.loadURL(url);
  await stub();
  const withNotes = await js(`
    const { payload, restore, error } = readBackup(${JSON.stringify(v3)});
    if (error) throw new Error(error);
    const text = describeBackup(payload, restore, { notes: { token: "t1", pages: 3, pictures: 1 } });
    const result = await applyBackupRestore(restore, { notes: { token: "t1" } });
    return { text, ok: result.ok, calls: notesCalls };`);
  check(withNotes.ok, "a backup with notes restores");
  check(withNotes.text.endsWith("Its notes (3 pages and 1 picture) replace the notes on this PC."), `the dialog says what the notes hold (${withNotes.text})`);
  assert.deepEqual(withNotes.calls, [["begin", { token: "t1" }], ["end", true]]);
  checks += 1;
  check(await js(`return describeBackup({ exportedAt: "2026-12-08" }, {}, { notes: { pages: 1, pictures: 0 } }).endsWith("Its notes (1 page) replace the notes on this PC.");`), "one page, no pictures");
  check(await js(`return describeBackup({ exportedAt: "2026-12-08" }, {}, { automatic: true, notes: { error: "they are damaged" } }).endsWith("Its notes can't be restored (they are damaged), so your notes stay as they are.");`), "damaged notes are named, and stay out");

  // 3. The notes can't be swapped: nothing changes at all.
  await win.loadURL(url);
  await stub({ beginFails: true });
  const refused = await js(`
    localStorage.setItem("kana-game-progress-v1", JSON.stringify({ marker: true }));
    const before = localStorage.getItem("kana-game-progress-v1");
    const { restore } = readBackup(${JSON.stringify(v3)});
    const result = await applyBackupRestore(restore, { notes: { token: "t2" } });
    return { ok: result.ok, error: result.error, same: localStorage.getItem("kana-game-progress-v1") === before, calls: notesCalls };`);
  check(!refused.ok && refused.error === "Its notes are damaged.", "the restore stops with the notes' reason");
  check(refused.same, "the study data is unchanged");
  assert.deepEqual(refused.calls, [["begin", { token: "t2" }]]);
  checks += 1;

  // 4. The rest of the restore fails: the old notes are put back.
  await win.loadURL(url);
  await stub({ saveFails: true });
  const undone = await js(`
    localStorage.setItem("kana-game-progress-v1", JSON.stringify({ marker: true }));
    const before = localStorage.getItem("kana-game-progress-v1");
    const { restore } = readBackup(${JSON.stringify(v3)});
    const result = await applyBackupRestore(restore, { notes: { date: "2026-12-07" } });
    return { ok: result.ok, same: localStorage.getItem("kana-game-progress-v1") === before, calls: notesCalls };`);
  check(!undone.ok && undone.same, "the study data is put back");
  assert.deepEqual(undone.calls, [["begin", { date: "2026-12-07" }], ["end", false]]);
  checks += 1;

  // 5. Versions: 3 is read, a newer one is refused.
  check(await js(`return BACKUP_VERSION === 3;`), "backups are version 3");
  check(await js(`return readBackup(${JSON.stringify(JSON.stringify({ ...fixture.backup, version: 4 }))}).error === "That backup was made by a newer version of this app.";`), "a newer backup is refused");

  win.destroy();
  process.stdout.write(`Notes backup e2e passed (${checks} checks).\n`);
  app.exit(0);
}).catch((error) => {
  console.error(error);
  app.exit(1);
});
