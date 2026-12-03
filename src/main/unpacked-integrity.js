"use strict";

// The few files that ship outside app.asar (the Anki worker and what it
// loads: electron-builder's asarUnpack) are plain files on disk, and
// Electron's asar integrity check doesn't cover them. So an installed build
// keeps their SHA-256 hashes inside app.asar, where they can't be changed,
// and checks every file against them before loading any. A changed,
// missing or extra file stops Skoura at start-up.
//
// scripts/build-installer.js writes the list (unpacked-files.json) just
// before packaging; development runs don't need it.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const MANIFEST_NAME = "unpacked-files.json";

const sha256 = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");
const toPosix = (file) => file.split(path.sep).join("/");

// Every file under root, as posix paths relative to it.
function listFiles(root, base = root) {
  let entries;
  try { entries = fs.readdirSync(root, { withFileTypes: true }); } catch { return []; }
  return entries.flatMap((entry) => {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) return listFiles(full, base);
    return [toPosix(path.relative(base, full))];
  });
}

// The manifest for a source tree: { version: 1, files: { "src/...": hash } }.
function buildManifest(appDir, relativeFiles) {
  const files = {};
  [...relativeFiles].sort().forEach((relative) => {
    files[relative] = sha256(fs.readFileSync(path.join(appDir, relative)));
  });
  return { version: 1, files };
}

// null when every unpacked file matches; otherwise what is wrong, for the
// message. unpackedDir is resources/app.asar.unpacked.
function checkUnpacked(manifest, unpackedDir) {
  if (!manifest || manifest.version !== 1 || !manifest.files || typeof manifest.files !== "object") {
    return "the list of Skoura's files is missing";
  }
  const expected = Object.keys(manifest.files);
  if (!expected.length) return "the list of Skoura's files is empty";
  for (const relative of expected) {
    let bytes;
    try { bytes = fs.readFileSync(path.join(unpackedDir, ...relative.split("/"))); } catch { return `${relative} is missing`; }
    if (sha256(bytes) !== manifest.files[relative]) return `${relative} has been changed`;
  }
  const extra = listFiles(unpackedDir).find((relative) => !Object.hasOwn(manifest.files, relative));
  if (extra) return `${extra} was added`;
  return null;
}

module.exports = { MANIFEST_NAME, buildManifest, checkUnpacked, listFiles, sha256 };
