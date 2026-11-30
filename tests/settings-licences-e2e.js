"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { hrefFor, referencedUrls } = require("../src/shared/legal-links");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "settings-licences");

async function run() {
  const root = path.resolve(__dirname, "..");
  const documents = {
    license: fs.readFileSync(path.join(root, "LICENSE"), "utf8"),
    licenses: fs.readFileSync(path.join(root, "docs", "THIRD_PARTY_NOTICES.md"), "utf8"),
    privacy: fs.readFileSync(path.join(root, "docs", "PRIVACY.md"), "utf8")
  };
  const sources = referencedUrls(documents.licenses);
  for (const bad of ["http://example.test", "javascript:alert(1)", "https://user:pass@example.test/", "file:///C:/README"]) {
    assert.equal(hrefFor(bad), "");
  }
  assert.ok(sources.has(hrefFor("https://www.virvoxproject.com/voicevoxの利用規約")));
  assert.ok(!sources.has(hrefFor("https://github.com/unrelated/project")));

  const win = new BrowserWindow({
    show: false, width: 1180, height: 800,
    webPreferences: { contextIsolation: true, backgroundThrottling: false }
  });
  const evaluate = (code) => win.webContents.executeJavaScript(code);
  await win.loadFile(path.join(root, "src", "index.html"));
  const result = await evaluate(`(async (documents, knownSources) => {
    const check = (ok, message) => { if (!ok) throw new Error(message); };
    accountability.onboarded = true;
    document.getElementById("routineSetupDialog")?.close();
    const contents = document.querySelector("#legalDialogContent");
    const actions = document.querySelector("#legalDialogActions");
    const state = { copied: "", opened: "" };
    window.desktop = {
      legalDocument: async (name) => ({ ok: true, contents: documents[name] }),
      openLegalLink: async (url) => { state.opened = url; return { ok: knownSources.includes(url) }; },
      copyText: async (text) => { state.copied = text; return { ok: true }; }
    };
    await showView("settings");
    await openLegalDocument("licenses");
    const sections = [...contents.querySelectorAll("details")];
    const releasedHeadings = documents.licenses.match(/^## .+$/gm).map((line) => line.slice(3));
    check(sections.map((row) => row.querySelector("summary strong").textContent).join("|") === releasedHeadings.join("|"),
      "Every bundled notice gets its own row in document order");
    check(sections.every((row) => !row.open), "Third-party sections are collapsed initially");
    const links = [...contents.querySelectorAll("a")];
    check(links.length >= 15 && links.every((link) => knownSources.includes(link.href)), "Rendered links match the bundled source URLs");
    const voices = sections[releasedHeadings.indexOf("VOICEVOX")];
    voices.querySelector("summary").click();
    check(voices.open && ["四国めたん", "玄野武宏", "春日部つむぎ", "雨晴はう", "青山龍星"]
      .every((voice) => voices.textContent.includes("VOICEVOX:" + voice)), "The expandable voice section includes every credit");
    const voiceLink = voices.querySelector("a");
    voiceLink.click();
    check(state.opened === voiceLink.href, "Source links use the native open-link action");
    document.querySelector("#copyLegalText").click();
    await Promise.resolve();
    check(state.copied === documents.licenses, "Copy gives the complete bundled notices");
    elements.legalDialog.close();

    await openLegalDocument("license");
    check(contents.textContent.includes("Skoura project contributors") && contents.textContent.includes("THE SOFTWARE IS PROVIDED"), "Skoura’s MIT licence contains the copyright and full terms");
    document.querySelector("#copyLegalText").click();
    await Promise.resolve();
    check(state.copied === documents.license, "Copy preserves the bundled MIT text exactly");
    elements.legalDialog.close();

    let resolveEarlier;
    window.desktop.legalDocument = (name) => name === "licenses"
      ? new Promise((resolve) => { resolveEarlier = resolve; })
      : Promise.resolve({ ok: true, contents: documents[name] });
    const earlier = openLegalDocument("licenses");
    elements.legalDialog.close();
    await openLegalDocument("privacy");
    resolveEarlier({ ok: true, contents: documents.licenses });
    await earlier;
    check(actions.hidden && contents.textContent.includes("Anki and AnkiConnect") && !contents.querySelector("details"),
      "Privacy remains separate even when an earlier licence load finishes late");
    elements.legalDialog.close();
    window.desktop.legalDocument = async (name) => ({ ok: true, contents: documents[name] });
    return true;
  })(${JSON.stringify(documents)}, ${JSON.stringify([...sources])})`);
  assert.equal(result, true);

  win.setSize(780, 620);
  win.webContents.setZoomFactor(1.25);
  await evaluate("openLegalDocument('licenses').then(() => document.querySelector('#legalDialogContent details').open = true)");
  assert.ok(await evaluate(`(() => {
    const dialog = elements.legalDialog;
    const body = elements.legalDialogContent.parentElement;
    return dialog.scrollWidth <= dialog.clientWidth + 1 && body.scrollWidth <= body.clientWidth + 1
      && body.scrollHeight > body.clientHeight && !elements.copyLegalText.disabled;
  })()`), "At compact width and larger text, the licence body scrolls while the copy action remains available.");
  console.log("Settings and licences review passed.");
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => app.exit(2), 45000).unref();
