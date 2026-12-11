"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const visited = new Set();
const packages = new Map();

function normaliseLicense(value) {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value.map(normaliseLicense).filter(Boolean).join(" OR ");
  if (value && typeof value === "object") return normaliseLicense(value.type || value.name);
  return "";
}

function inspectPackage(directory) {
  let real;
  try { real = fs.realpathSync(directory); } catch { return; }
  if (visited.has(real)) return;
  visited.add(real);

  const manifestPath = path.join(real, "package.json");
  if (!fs.existsSync(manifestPath)) return;
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")); } catch { return; }

  if (manifest.name && manifest.version && real !== root) {
    packages.set(`${manifest.name}@${manifest.version}`, normaliseLicense(manifest.license || manifest.licenses));
  }

  const modules = path.join(real, "node_modules");
  if (!fs.existsSync(modules)) return;
  for (const entry of fs.readdirSync(modules, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const child = path.join(modules, entry.name);
    if (entry.name.startsWith("@")) {
      for (const scoped of fs.readdirSync(child, { withFileTypes: true })) {
        if (scoped.isDirectory()) inspectPackage(path.join(child, scoped.name));
      }
    } else {
      inspectPackage(child);
    }
  }
}

inspectPackage(root);

// Skoura is MIT licensed. An npm dependency is bundled into the app's own code,
// so a copyleft one (GPL, AGPL, and LGPL, since Electron bundles it rather than
// linking it as a replaceable library) would put the whole app under its terms;
// source-restricted and closed licences don't allow free redistribution. Each
// needs a manual review. Separate programs shipped beside the app (not npm
// packages) are listed with their own licences in docs/THIRD_PARTY_NOTICES.md.
const forbidden = /(?:^|[^A-Z])(AGPL|GPL|LGPL|SSPL|BUSL|UNLICENSED|PROPRIETARY)(?:$|[^A-Z])/i;
const missing = [...packages].filter(([, license]) => !license);
const incompatible = [...packages].filter(([, license]) => forbidden.test(license));

assert.ok(fs.existsSync(path.join(root, "LICENSE")), "The Skoura project licence is missing.");
assert.ok(fs.existsSync(path.join(root, "assets", "third-party", "jlpt-word-list", "LICENSE")), "The bundled vocabulary licence is missing.");
const kradLicence = path.join(root, "assets", "third-party", "kradfile", "LICENSE");
assert.ok(fs.existsSync(kradLicence) && /CC BY-SA 4\.0/.test(fs.readFileSync(kradLicence, "utf8")), "The bundled KRADFILE licence is missing.");
for (const font of ["dm-sans", "zen-maru-gothic"]) {
  const licence = path.join(root, "assets", "third-party", "fonts", font, "LICENSE");
  assert.ok(fs.existsSync(licence) && /SIL Open Font License/.test(fs.readFileSync(licence, "utf8")), `The bundled ${font} font licence is missing.`);
}
// The one LGPL exception: the VOICEVOX engine (LGPL v3), Skoura's Japanese
// voice. It isn't an npm package and isn't bundled into Skoura's code: it's a
// separate, unmodified program installed beside the app in resources/voicevox,
// which Skoura only talks to over a local HTTP port, so the LGPL applies to the
// engine alone. Its licence texts and the voice-model terms ship with the app,
// THIRD_PARTY_NOTICES links its source, and each voice it uses is credited.
const voicevoxDir = path.join(root, "assets", "third-party", "voicevox");
const voicevoxText = (name) => {
  const file = path.join(voicevoxDir, name);
  assert.ok(fs.existsSync(file), `The VOICEVOX ${name} is missing from assets/third-party/voicevox.`);
  return fs.readFileSync(file, "utf8");
};
assert.match(voicevoxText("LICENSE"), /LGPL v3/, "The VOICEVOX engine licence must say it is LGPL v3.");
assert.match(voicevoxText("LGPL_LICENSE"), /GNU LESSER GENERAL PUBLIC LICENSE\s+Version 3/);
assert.match(voicevoxText("GPL_LICENSE"), /GNU GENERAL PUBLIC LICENSE\s+Version 3/, "LGPL v3 builds on the GPL v3 text, which must ship too.");
assert.match(voicevoxText("ENGINE-TERMS.md"), /アプリケーションに組み込んで再配布することができます/, "The engine's terms must allow redistribution in an app.");
assert.match(voicevoxText("VOICE-MODEL-TERMS.txt"), /アプリケーションに組み込んで再配布することができます/, "The voice-model terms must allow redistribution in an app.");
const { SPEAKER } = require("../src/main/voicevox");
const notices = fs.readFileSync(path.join(root, "docs", "THIRD_PARTY_NOTICES.md"), "utf8");
assert.ok(notices.includes("https://github.com/VOICEVOX/voicevox_engine"), "THIRD_PARTY_NOTICES must link the VOICEVOX engine's source.");
assert.ok(notices.includes(SPEAKER.credit), `THIRD_PARTY_NOTICES must credit the voice as ${SPEAKER.credit}.`);
const settingsSource = fs.readFileSync(path.join(root, "src", "renderer", "settings-controller.js"), "utf8");
assert.ok(settingsSource.includes(SPEAKER.credit), `Settings must show the voice credit ${SPEAKER.credit}.`);
// A prepared engine (vendor/voicevox, git-ignored) must carry only the
// credited voice and its own licence.
const engine = require("./voicevox-engine").inspectEngine();
if (engine.present) {
  assert.deepEqual(engine.problems, [], `The prepared VOICEVOX engine needs attention: ${engine.problems.join("; ")}`);
}
// Third-party code bundled into src/vendor ships inside the app, so its
// licences must ship with it: each bundle's header lists its packages and
// their licence, each package's licence text is at the end of the bundle,
// and THIRD_PARTY_NOTICES names every package at the same version.
// (npm run test:licenses then rebuilds each bundle from its pinned packages.)
const vendorDir = path.join(root, "src", "vendor");
const vendorFiles = fs.existsSync(vendorDir) ? fs.readdirSync(vendorDir).filter((name) => name.endsWith(".js")) : [];
assert.ok(vendorFiles.includes("notes-editor.js"), "The Notes editor bundle (src/vendor/notes-editor.js) is missing.");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
for (const name of vendorFiles) {
  const text = fs.readFileSync(path.join(vendorDir, name), "utf8");
  const header = text.slice(0, text.indexOf("*/"));
  const listed = [...header.matchAll(/^ \*\s+((?:@[\w.-]+\/)?[\w.-]+)\s+(\d+\.\d+\.\d+)\s+(\S+)\s*$/gm)]
    .map(([, pkg, version, license]) => ({ pkg, version, license }));
  assert.ok(listed.length, `src/vendor/${name} must list its packages in its header.`);
  for (const { pkg, version, license } of listed) {
    assert.ok(!forbidden.test(license), `src/vendor/${name} bundles ${pkg} under ${license}, which needs manual review.`);
    assert.ok(text.includes(`/*! ${pkg} ${version} (${license})`), `src/vendor/${name} must carry ${pkg}'s licence text.`);
    assert.ok(notices.includes(`${pkg} ${version}`), `THIRD_PARTY_NOTICES must name ${pkg} ${version} (bundled in src/vendor/${name}).`);
    const pinned = manifest.devDependencies?.[pkg];
    if (pinned) assert.equal(pinned, version, `package.json pins ${pkg} ${pinned} but src/vendor/${name} was built from ${version}.`);
  }
}
assert.deepEqual(missing, [], `Packages without declared licences: ${missing.map(([name]) => name).join(", ")}`);
assert.deepEqual(incompatible, [], `Dependencies need manual licence review: ${incompatible.map(([name, license]) => `${name} (${license})`).join(", ")}`);

const counts = new Map();
for (const license of packages.values()) counts.set(license, (counts.get(license) || 0) + 1);
process.stdout.write(`Licence audit passed for ${packages.size} installed dependency packages across ${counts.size} declared licence expressions.\n`);

