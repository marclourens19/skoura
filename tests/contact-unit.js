"use strict";

// skoura.app and Skoura's two email addresses (0.2.2): new certificates point
// at skoura.app/verify/, Help & about opens the website and the two addresses
// (and nothing else), and no shipped file still gives the old address.
const assert = require("assert");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const keys = require("../src/shared/certificate-keys");
const certificate = require("../src/shared/certificate");
const { approvedExternalUrl } = require("../src/main/lifecycle");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

// New certificates print and encode skoura.app; old ones keep their
// workers.dev address, which still works.
assert.equal(keys.VERIFY_BASE, "https://skoura.app/verify/");
// The address isn't signed, so a certificate claimed under 0.2.1 that's saved
// again from 0.2.2 shows skoura.app too; both addresses open the same page.
const sample = {
  v: 1, type: "skoura-certificate", id: "SK-N5-7F3A-29C1-K8QZ-M4TD", name: "Test Learner", level: "N5",
  title: "Certificate in Japanese · Beginner · CEFR A1 · JLPT N5 content", issued: "2026-12-04",
  distinction: false, scores: { knowledge: 100, listening: 50, total: 150 }, published: true, kid: "ktest"
};
const art = certificate.svg(sample, { verifyBase: keys.VERIFY_BASE });
assert.ok(art.includes("Check this certificate at skoura.app/verify/SK-N5-7F3A-29C1-K8QZ-M4TD"), "a certificate shows its skoura.app address");
assert.equal(art.includes("workers.dev"), false);
assert.equal(certificate.svg({ ...sample, published: false }, { verifyBase: keys.VERIFY_BASE }).includes("skoura.app/verify"), false, "a private certificate has no address");

// The website opens through the external-link check.
const main = read("src/main/main.js");
const hosts = new Set([...main.matchAll(/^\s+"([a-z0-9.-]+)",?$/gm)].map((match) => match[1]));
assert.ok(hosts.has("skoura.app"), "skoura.app is an approved host");
assert.equal(approvedExternalUrl("https://skoura.app/", hosts), "https://skoura.app/");
assert.equal(approvedExternalUrl("https://skoura.app.evil.example/", hosts), null);
assert.equal(hosts.has("www.skoura.app"), false, "only the bare domain the app uses");

// Email support and Say hello: a fixed pair, through handleTrusted.
assert.ok(main.includes('handleTrusted("open-contact-email"'));
assert.ok(main.includes('const CONTACT_EMAILS = new Map([["support", "support@skoura.app"], ["hello", "hello@skoura.app"]]);'));
assert.ok(main.includes("await shell.openExternal(`mailto:${address}`);"), "only a mailto: for a known address");
assert.match(read("src/main/preload.js"), /openContactEmail: \(which\) => ipcRenderer\.invoke\("open-contact-email", String\(which \?\? ""\)\)/);

const html = read("src/index.html");
for (const [id, address] of [["contactSupport", "support@skoura.app"], ["contactHello", "hello@skoura.app"], ["openDocs", "skoura.app"], ["openWebsite", "skoura.app"]]) {
  const row = new RegExp(`<button id="${id}" class="settings-link-row" type="button">[\\s\\S]*?</button>`).exec(html)?.[0] || "";
  assert.ok(row.includes(address), `${id} shows ${address}`);
}
const settings = read("src/renderer/settings-controller.js");
assert.ok(settings.includes('openContactEmail("support", "support@skoura.app")'));
assert.ok(settings.includes('openContactEmail("hello", "hello@skoura.app")'));
assert.ok(settings.includes('const SKOURA_WEBSITE_URL = "https://skoura.app/";'));
assert.ok(settings.includes('const SKOURA_DOCS_URL = "https://skoura.app/docs";'), "Docs opens skoura.app/docs");
assert.equal(approvedExternalUrl("https://skoura.app/docs", hosts), "https://skoura.app/docs");

// Every shipped document names the new address, and none the old one.
for (const doc of ["docs/PRIVACY.md", "docs/TERMS.md", "docs/SECURITY.md", "docs/CERTIFICATE-TERMS.md", "docs/CERTIFICATE-PRIVACY.md"]) {
  assert.ok(read(doc).includes("support@skoura.app"), `${doc} gives support@skoura.app`);
}
const tracked = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" }).split("\n")
  .filter((file) => file && !/^(notes|certificate-plan|exam-plan|grammar-plan|profile-plan|vocab-plan)\//.test(file))
  .filter((file) => /\.(md|js|html|json|yml|txt)$/.test(file) && file !== "tests/contact-unit.js");
const old = tracked.filter((file) => fs.existsSync(path.join(root, file)) && read(file).includes("protonmail"));
assert.deepEqual(old, [], "no shipped file still gives the old protonmail address");

console.log("Contact and website tests passed (skoura.app verify links, Docs and Website rows, two fixed email addresses, documents)");
