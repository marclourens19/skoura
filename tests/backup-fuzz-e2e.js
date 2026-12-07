"use strict";
// Hostile backups. Settings › Restore takes any object for each
// known dataset, so a hand-edited or damaged backup can put anything there:
// wrong types, prototype keys, HTML, huge numbers, very long text. Each kind
// is restored here the way Settings does it, then every page is opened. The
// app must start, every page must open without an uncaught error, nothing
// may run from the backup, and a forged certificate must never be shown.
const assert = require("assert"), fs = require("fs"), path = require("path");
const { app, BrowserWindow } = require("electron");
require("./support/electron-profile").useIsolatedProfile(app, "backup-fuzz");
app.disableHardwareAcceleration();

const VIEWS = ["dashboard", "kana", "vocab", "kanji", "grammar", "reading", "exam", "profile", "anki-stats", "settings"];
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "backup-0.2.2.json"), "utf8")).backup.data;
const HTML = "<img src=x onerror=\"window.__ran=1\"><script>window.__ran=1</script>";
const FIELDS = ["version", "tasks", "sessions", "cards", "earned", "certificates", "entries", "words", "items", "progress", "log", "days", "history",
  "settings", "lessons", "decks", "reviews", "state", "records", "answers", "results", "papers", "books", "units", "level", "name", "title", "id",
  "createdAt", "updatedAt", "savedAt", "at", "date", "day", "count", "total", "streak", "goal", "minutes", "seconds", "list", "queue", "seen", "due"];

// Each kind gives a value for a dataset key (always an object: anything else
// is dropped by readBackup before it gets this far).
const KINDS = {
  empty: () => ({}),
  prototype: () => JSON.parse('{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}},"hasOwnProperty":1,"toString":"x"}'),
  wrongTypes: () => Object.fromEntries(FIELDS.map((field, index) => [field, [() => "nope", () => 7, () => ({}), () => [1, "2", null], () => null, () => true][index % 6]()])),
  otherWrongTypes: () => Object.fromEntries(FIELDS.map((field, index) => [field, [() => [], () => "", () => -1, () => ({ a: { b: [] } }), () => false, () => 1e308][index % 6]()])),
  html: () => Object.fromEntries(FIELDS.map((field) => [field, HTML])),
  numbers: () => Object.fromEntries(FIELDS.map((field, index) => [field, [-1, 0, 1e308, -1e308, 2 ** 53 + 1, 0.5][index % 6]])),
  longText: () => Object.fromEntries(FIELDS.slice(0, 12).map((field) => [field, "x".repeat(20000)])),
  // Bigger than local storage holds (about 50M characters in all): the
  // restore fails, and what was there before is put back.
  tooBig: () => Object.fromEntries(FIELDS.slice(0, 12).map((field) => [field, "x".repeat(200000)])),
  arraysOfJunk: () => Object.fromEntries(FIELDS.map((field) => [field, [null, 1, "a", [], {}, { id: HTML, name: HTML, at: "nope", date: "2026-02-31" }]])),
  // The 0.2.2 fixture with every value's type swapped, all the way down.
  fixtureSwapped: (key) => swap(fixture[key] ?? {})
};
function swap(value, depth = 0) {
  if (depth > 6) return null;
  if (Array.isArray(value)) return Object.fromEntries(value.map((item, index) => [String(index), swap(item, depth + 1)]));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v], index) => [k, index % 2 ? [swap(v, depth + 1)] : swap(v, depth + 1)]));
  if (typeof value === "string") return value.length % 2 ? 0 : { value };
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "true" : 0;
  return {};
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1366, height: 900, webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const errors = [];
  win.webContents.on("console-message", (event) => {
    const level = event.level ?? event.params?.level;
    if (level === "error" || level === 3) errors.push(event.message);
  });
  win.webContents.on("render-process-gone", (_event, details) => errors.push(`renderer gone: ${details.reason}`));
  const url = `file://${path.resolve(__dirname, "../src/index.html").replace(/\\/g, "/")}?view=dashboard`;
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  const start = async () => {
    await win.loadURL(url);
    await js(`
      window.__uncaught = [];
      window.addEventListener("error", (event) => window.__uncaught.push(String(event.message || event.error)));
      window.addEventListener("unhandledrejection", (event) => window.__uncaught.push("rejection: " + String(event.reason?.stack || event.reason)));
      window.tick = () => new Promise((resolve) => setTimeout(resolve, 0));
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      return true;`);
  };
  let checks = 0;
  const problems = [];
  const check = (value, label) => { if (value) checks += 1; else problems.push(label); };

  await start();
  const keys = await js(`return BACKUP_KEYS;`);
  for (const [kind, make] of Object.entries(KINDS)) {
    errors.length = 0;
    const data = Object.fromEntries(keys.map((key) => [key, make(key)]));
    // A forged certificate rides along in every kind.
    data["skoura-certificates-v1"] = { version: 1, certificates: [{ credential: { v: 2, name: HTML }, signed: JSON.stringify({ v: 2, type: "skoura-certificate", id: "SJP5-AAAA-AAAA-AAAA-AAAA", name: "Forged Name", level: "SJP-5", title: "Skoura Japanese Proficiency · SJP-5 · Beginner", issued: "2026-12-04", distinction: true, scores: {}, published: true, kid: "k1" }), signature: "AAAA", kid: "k1" }, "junk", null, 5] };
    const contents = JSON.stringify({ format: await js(`return BACKUP_FORMAT;`), version: 1, exportedAt: HTML, data });
    const restored = await js(`
      const { restore, error } = readBackup(${JSON.stringify(contents)});
      if (error) return "read: " + error;
      document.querySelector("#restoreBackupDescription").textContent = describeBackup({ exportedAt: ${JSON.stringify(HTML)} }, restore);
      return (await applyBackupRestore(restore)).ok === true ? "ok" : "failed";`);
    check(restored === (kind === "tooBig" ? "failed" : "ok"), `${kind}: restored (${restored})`);
    await start();
    for (const view of VIEWS) {
      const opened = await js(`
        try {
          await showView(${JSON.stringify(view)});
          await new Promise((r) => setTimeout(r, 250));
          const panel = document.getElementById(VIEW_PANELS[${JSON.stringify(view)}]);
          return panel && !panel.hidden ? "ok" : "hidden";
        } catch (error) { return "threw: " + (error?.stack || error); }`);
      check(opened === "ok", `${kind}: ${view} opens (${opened})`);
    }
    const state = await js(`return {
      uncaught: window.__uncaught,
      ran: Boolean(window.__ran),
      polluted: ({}).polluted !== undefined || Object.prototype.polluted !== undefined,
      forgedShown: document.body.textContent.includes("Forged Name") || document.body.innerHTML.includes("<img src=\\"x\\""),
      stray: [...document.querySelectorAll("img[src='x'], script:not([src])")].length
    };`);
    check(state.uncaught.length === 0, `${kind}: no uncaught errors (${state.uncaught.slice(0, 3).join(" | ").slice(0, 600)})`);
    check(!state.ran && state.stray === 0, `${kind}: nothing from the backup runs or becomes markup`);
    check(!state.polluted, `${kind}: no prototype pollution`);
    check(!state.forgedShown, `${kind}: a forged certificate is never shown`);
    check(!errors.some((message) => /renderer gone/.test(message)), `${kind}: the page never crashes`);
    // Errors while starting up land here too (before the page's own listeners).
    check(errors.length === 0, `${kind}: no errors in the console (${[...new Set(errors)].slice(0, 4).join(" | ").slice(0, 600)})`);
  }
  if (problems.length) {
    console.error(problems.join("\n"));
    throw new assert.AssertionError({ message: `Backup fuzz found ${problems.length} problem(s)` });
  }
  console.log(`Backup fuzz e2e passed (${checks} checks, ${Object.keys(KINDS).length} kinds of hostile backup, ${VIEWS.length} pages each).`);
  app.exit(0);
}).catch((error) => {
  console.error(error);
  app.exit(1);
});
