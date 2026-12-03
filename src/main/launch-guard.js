"use strict";

// The installed app refuses to start with a debugging or inspection switch,
// or one that weakens Chromium's protections.
// DevTools are off in installed builds (main.js), but Chromium's own
// --remote-debugging-port would still let another program drive the page:
// draw anything as a certificate and save it with Skoura's own PDF button.
// The fuses already turn off Node's --inspect; this covers Chromium's side.
// Development builds (npm start, the tests) are not affected.
const DEBUG_SWITCHES = Object.freeze([
  "remote-debugging-port",
  "remote-debugging-pipe",
  "remote-debugging-io-pipes",
  "remote-debugging-address",
  "remote-debugging-targets",
  "remote-allow-origins",
  "auto-open-devtools-for-tabs",
  "inspect",
  "inspect-brk",
  "inspect-port",
  "inspect-brk-node",
  "inspect-publish-uid",
  "js-flags",
  // Switches that weaken Chromium's own protections: the page's sandbox and
  // same-origin rules, HTTPS checks, and where Skoura's server addresses lead.
  // (Not --allow-file-access-from-files: Electron always turns that on itself.)
  "no-sandbox",
  "disable-web-security",
  "disable-site-isolation-trials",
  "ignore-certificate-errors",
  "ignore-certificate-errors-spki-list",
  "host-rules",
  "host-resolver-rules",
  "load-extension"
]);

// Chromium on Windows reads switches written as --name, -name or /name, with
// or without =value, in any letter case.
function switchName(arg) {
  const match = /^(?:--?|\/)([a-z0-9-]+)(?:=|$)/i.exec(String(arg || ""));
  return match ? match[1].toLowerCase() : null;
}

// blockedSwitch({ hasSwitch, argv }) -> the first debugging switch present, or
// null. hasSwitch is Chromium's parsed command line (app.commandLine); argv is
// checked too, so a spelling Chromium accepts can't slip past either one.
function blockedSwitch({ hasSwitch = () => false, argv = [] } = {}) {
  for (const name of DEBUG_SWITCHES) {
    try { if (hasSwitch(name)) return name; } catch { /* treat as absent */ }
  }
  for (const arg of argv) {
    const name = switchName(arg);
    if (name && DEBUG_SWITCHES.includes(name)) return name;
  }
  return null;
}

module.exports = { DEBUG_SWITCHES, blockedSwitch, switchName };
