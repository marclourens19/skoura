"use strict";

// Copy details for a bug report (src/main/bug-report.js): every field is in
// the text, each is worded plainly, and nothing personal can get in, because
// the text is built from a fixed list of values. Also checks the wiring
// (trusted IPC, the page passes only its theme and level, Copy copies the
// preview) and the GitHub issue templates.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");
const { THEMES, parseWindowsRegistry, windowsLabel, screenLabel, themeLabel, bugReportText } = require("../src/main/bug-report");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

// What `reg query` prints on Windows 11.
const REGISTRY = [
  "",
  "HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion",
  "    SystemRoot    REG_SZ    C:\\WINDOWS",
  "    CurrentBuild    REG_SZ    26100",
  "    DisplayVersion    REG_SZ    24H2",
  "    RegisteredOwner    REG_SZ    Jane Learner",
  "    UBR    REG_DWORD    0xfdd",
  ""
].join("\r\n");

function labels() {
  assert.deepEqual(parseWindowsRegistry(REGISTRY), { displayVersion: "24H2", ubr: 4061 });
  assert.deepEqual(parseWindowsRegistry(""), { displayVersion: null, ubr: null });
  assert.deepEqual(parseWindowsRegistry("    DisplayVersion    REG_SZ    Jane\r\n    UBR    REG_SZ    lots"), { displayVersion: null, ubr: null }, "only the expected shapes are read");

  assert.equal(windowsLabel({ release: "10.0.26100", displayVersion: "24H2", ubr: 4061 }), "Windows 11 24H2, build 26100.4061");
  assert.equal(windowsLabel({ release: "10.0.22000" }), "Windows 11, build 22000");
  assert.equal(windowsLabel({ release: "10.0.19045", displayVersion: "22H2", ubr: 5737 }), "Windows 10 22H2, build 19045.5737");
  assert.equal(windowsLabel({ release: "6.3.9600" }), "Windows 6.3.9600");
  assert.equal(windowsLabel({ platform: "linux", release: "6.8.0" }), "linux 6.8.0");

  assert.equal(screenLabel({ size: { width: 1280, height: 720 }, scaleFactor: 1.5 }), "1920 × 1080 at 150%");
  assert.equal(screenLabel({ size: { width: 1536, height: 864 }, scaleFactor: 1.25 }, 2), "1920 × 1080 at 125% (one of 2 screens)");
  assert.equal(screenLabel({ size: { width: 2560, height: 1440 }, scaleFactor: 1 }), "2560 × 1440 at 100%");
  assert.equal(screenLabel(null), "unknown");
  // Impossible scales never print NaN or Infinity.
  for (const scaleFactor of [Infinity, -1, 0, NaN, null, "x"]) {
    const label = screenLabel({ size: { width: 1920, height: 1080 }, scaleFactor });
    assert.equal(label, "1920 × 1080 at 100%", `${scaleFactor} → ${label}`);
  }

  assert.deepEqual(THEMES, ["system", "light", "dark"]);
  assert.equal(themeLabel("system", true), "Match Windows (dark)");
  assert.equal(themeLabel("system", false), "Match Windows (light)");
  assert.equal(themeLabel("dark", false), "Dark");
  assert.equal(themeLabel("light", true), "Light");
  assert.equal(themeLabel("<b>x</b>", true), "Match Windows (dark)", "anything else is the default");
}

function text() {
  const details = {
    version: "0.2.2",
    packaged: true,
    windows: "Windows 11 24H2, build 26100.4061",
    arch: "x64",
    screen: "1920 × 1080 at 150%",
    theme: "Match Windows (dark)",
    level: "N5",
    ankiConnected: true
  };
  assert.equal(bugReportText(details), [
    "Skoura details for a bug report",
    "Skoura: 0.2.2 (installed)",
    "Windows: Windows 11 24H2, build 26100.4061 (x64)",
    "Screen: 1920 × 1080 at 150%",
    "Theme: Match Windows (dark)",
    "Level: N5",
    "Anki: connected"
  ].join("\n"));
  const dev = bugReportText({ ...details, packaged: false, ankiConnected: false, level: "N9 <script>" });
  assert.ok(dev.includes("Skoura: 0.2.2 (development build)"));
  assert.ok(dev.includes("Anki: not connected"));
  assert.ok(dev.includes("Level: unknown"), "only a JLPT level goes in");
  for (const level of ["N5\nAnki: connected", "N5\r\nName: Jane", ["N5"], { toString: () => "N5" }, "n5", " N5", "N55", 5, null]) {
    const shown = bugReportText({ ...details, level });
    assert.equal(shown.split("\n").length, 7, JSON.stringify(level));
    assert.ok(shown.includes("Level: unknown"), `${JSON.stringify(level)} must not pass as a level`);
  }

  // Nothing personal can get in: anything else passed is ignored.
  const personal = {
    name: "Jane Learner", notes: "my private note", deck: "Jane's 日本語 deck",
    path: "C:\\Users\\jane\\AppData\\Roaming", email: "jane@example.com", task: "Call the bank"
  };
  const withExtras = bugReportText({ ...details, ...personal });
  assert.equal(withExtras, bugReportText(details));
  for (const value of Object.values(personal)) assert.equal(withExtras.includes(value), false, value);
  assert.equal(/Users|AppData|@/.test(withExtras), false, "no paths or addresses");
  assert.equal(withExtras.split("\n").length, 7, "a fixed list of seven lines");
}

function wiring() {
  const main = read("src/main/main.js");
  assert.ok(main.includes('handleTrusted("bug-report-details"'), "the details go through handleTrusted");
  assert.equal(main.includes('ipcMain.handle("bug-report-details"'), false);
  // The main process builds the text from exactly these values.
  const call = /return bugReportText\(\{([\s\S]*?)\}\);/.exec(main)?.[1] || "";
  const keys = [...call.matchAll(/^\s*(\w+)[:,\n]/gm)].map((match) => match[1]);
  assert.deepEqual(keys, ["version", "packaged", "windows", "arch", "screen", "theme", "level", "ankiConnected"]);
  assert.ok(main.includes('execFile("reg", ["query", "HKLM\\\\SOFTWARE\\\\Microsoft\\\\Windows NT\\\\CurrentVersion"]'), "the registry key is read as written");

  const preload = read("src/main/preload.js");
  assert.match(preload, /getBugReportDetails: \(choices\) => ipcRenderer\.invoke\("bug-report-details", \{ theme: String\(choices\?\.theme \?\? ""\), level: String\(choices\?\.level \?\? ""\) \}\)/,
    "the page passes only its theme choice and level");

  const settings = read("src/renderer/settings-controller.js");
  assert.ok(settings.includes("window.desktop.getBugReportDetails({ theme: selectedTheme, level: selectedJlptLevel })"));
  assert.ok(settings.includes("window.desktop?.copyText?.(elements.bugReportPreview.textContent)"), "Copy copies exactly what the preview shows");

  const html = read("src/index.html");
  assert.match(html, /<button id="bugReportOpen" class="button settings-button" type="button" aria-haspopup="dialog">Copy details for a bug report<\/button>/);
  assert.ok(html.indexOf('id="copyVersion"') < html.indexOf('id="bugReportOpen"'), "next to Copy version");
  assert.match(html, /<dialog id="bugReportDialog"[^>]*aria-labelledby="bugReportTitle"/);

  const privacy = read("docs/PRIVACY.md").replace(/\s+/g, " ");
  assert.ok(privacy.includes("**Copy details for a bug report** first shows you a shorter list"));
  assert.ok(privacy.includes("It copies exactly what it shows, and only when you press Copy."));
  assert.equal(privacy.includes("Copy report"), false, "the old Report a problem wording is gone");
}

function templates() {
  const directory = path.join(root, ".github/ISSUE_TEMPLATE");
  assert.deepEqual(fs.readdirSync(directory).sort(), ["bug_report.yml", "config.yml", "feature_request.yml", "japanese_correction.yml"]);
  const load = (name) => yaml.load(fs.readFileSync(path.join(directory, name), "utf8"));

  const bug = load("bug_report.yml");
  const field = (form, id) => form.body.find((entry) => entry.id === id);
  const details = field(bug, "details");
  assert.equal(details.type, "textarea");
  assert.equal(details.attributes.label, "Details from Skoura");
  assert.equal(details.attributes.render, "text");
  assert.ok(details.attributes.description.includes("Copy details for a bug report"));
  assert.equal(bug.body.indexOf(details), 1, "the details come first, after the note");
  assert.equal(JSON.stringify(bug).includes("0.1.0-alpha"), false, "no old alpha version placeholder");
  assert.equal(field(bug, "version").attributes.placeholder, "0.2.2");
  assert.ok(field(bug, "area").attributes.options.includes("Exam or certificate"));
  assert.equal(field(bug, "privacy").attributes.options[0].required, true);

  const feature = load("feature_request.yml");
  assert.equal(feature.name, "Feature request");
  assert.deepEqual(feature.labels, ["enhancement"]);
  for (const id of ["area", "problem", "idea"]) assert.equal(field(feature, id).validations.required, true, id);

  const correction = load("japanese_correction.yml");
  assert.deepEqual(correction.labels, ["japanese"], "the Japanese correction form is kept");
  for (const form of [bug, feature, correction]) assert.ok(form.name && form.description && Array.isArray(form.body));
}

labels();
text();
wiring();
templates();
console.log("Bug report details tests passed (every field, nothing personal, trusted IPC, the preview is what's copied, issue templates)");
