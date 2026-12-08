"use strict";

// Stages the いらすとや pictures for the installer, scrambled
// (src/main/picture-bundle.js), in the git-ignored local-build folder:
//
// - local-build/pictures/irasutoya.skp: the pictures the app shows
//   (scripts/pictures.js usedPictures), each checked against the manifest's
//   SHA-256 first. Installs as resources/pictures.
// - local-build/reading-library: a copy of reading-library with every Skoura
//   Book's pages and cover scrambled (they have the pictures drawn in).
//   Installs as resources/reading-library. Other books are copied unchanged.
//
// scripts/build-installer.js runs both before electron-builder, and
// scripts/verify-installer.js checks the result.

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { writeBundle, scrambleFile, isScrambledFile } = require("../../src/main/picture-bundle");
const { SKOURA_BOOKS } = require("../../src/main/reading-library");
const pictures = require("../pictures");

const appDir = path.resolve(__dirname, "..", "..");
const stageDir = path.join(appDir, "local-build");
const bundleDir = path.join(stageDir, "pictures");
const bundleFile = path.join(bundleDir, "irasutoya.skp");
const libraryStage = path.join(stageDir, "reading-library");
const PICTURE_FILE = /\.(png|jpe?g)$/i;

function resetDirectory(directory) {
  const relative = path.relative(stageDir, directory);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`Refusing to clean an unexpected folder: ${directory}`);
  }
  fs.rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
  fs.mkdirSync(directory, { recursive: true });
}

const isSkouraBook = (name) => /^\d+$/.test(name) && Number(name) >= SKOURA_BOOKS.from && Number(name) <= SKOURA_BOOKS.to;

// Writes the bundle of the shown pictures that are present and match the
// manifest. Returns { count, missing, changed, file }; with no picture at all
// no bundle is written (file is "") and the app shows placeholders.
function stagePictureBundle({ folder = pictures.pictureDir, used = pictures.usedPictures(), target = bundleFile } = {}) {
  if (target === bundleFile) resetDirectory(bundleDir);
  const expected = new Map(pictures.readManifest().map((entry) => [entry.file.split(path.sep).join("/"), entry.sha256]));
  const entries = [];
  const missing = [];
  const changed = [];
  [...used].sort().forEach((file) => {
    const full = path.join(folder, ...file.split("/"));
    if (!fs.existsSync(full)) return missing.push(file);
    const data = fs.readFileSync(full);
    if (crypto.createHash("sha256").update(data).digest("hex") !== expected.get(file)) return changed.push(file);
    entries.push({ file, data });
  });
  if (!entries.length) return { count: 0, missing, changed, file: "" };
  fs.mkdirSync(path.dirname(target), { recursive: true });
  return { count: writeBundle(target, entries), missing, changed, file: target };
}

// Copies the Reading library to the stage, scrambling each Skoura Book's
// pictures. Returns { books, scrambled } (books: folders copied).
function stageReadingLibrary({ source = path.join(appDir, "reading-library"), target = libraryStage } = {}) {
  if (target === libraryStage) resetDirectory(libraryStage);
  else fs.mkdirSync(target, { recursive: true });
  if (!fs.existsSync(source)) return { books: 0, scrambled: 0 };
  let books = 0;
  let scrambled = 0;
  const copy = (from, to, scrambleHere) => {
    fs.mkdirSync(to, { recursive: true });
    fs.readdirSync(from, { withFileTypes: true }).forEach((entry) => {
      const fromPath = path.join(from, entry.name);
      const toPath = path.join(to, entry.name);
      if (entry.isDirectory()) return copy(fromPath, toPath, scrambleHere);
      if (!entry.isFile()) return;
      if (scrambleHere && PICTURE_FILE.test(entry.name)) {
        const data = fs.readFileSync(fromPath);
        fs.writeFileSync(toPath, isScrambledFile(data) ? data : scrambleFile(data));
        scrambled += 1;
      } else {
        fs.copyFileSync(fromPath, toPath);
      }
    });
  };
  fs.readdirSync(source, { withFileTypes: true }).forEach((entry) => {
    const fromPath = path.join(source, entry.name);
    if (entry.isDirectory()) {
      books += 1;
      copy(fromPath, path.join(target, entry.name), isSkouraBook(entry.name));
    } else if (entry.isFile()) {
      fs.copyFileSync(fromPath, path.join(target, entry.name));
    }
  });
  return { books, scrambled };
}

// Every Skoura Book picture in a library folder that is not scrambled.
function plainSkouraBookPictures(library) {
  if (!fs.existsSync(library)) return [];
  const plain = [];
  fs.readdirSync(library, { withFileTypes: true }).filter((entry) => entry.isDirectory() && isSkouraBook(entry.name)).forEach((book) => {
    const walk = (directory, prefix) => fs.readdirSync(directory, { withFileTypes: true }).forEach((entry) => {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) return walk(full, `${prefix}${entry.name}/`);
      if (PICTURE_FILE.test(entry.name) && !isScrambledFile(fs.readFileSync(full))) plain.push(`${prefix}${entry.name}`);
    });
    walk(path.join(library, book.name), `${book.name}/`);
  });
  return plain;
}

module.exports = { stageDir, bundleDir, bundleFile, libraryStage, stagePictureBundle, stageReadingLibrary, plainSkouraBookPictures };
