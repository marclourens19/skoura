"use strict";

// The いらすとや picture folder. Its files may not be redistributed, so they
// are git-ignored and come from private storage instead:
//
//   node scripts/pictures.js check      what the folder has against the manifest
//   node scripts/pictures.js sync       copy the files in from the private source
//   node scripts/pictures.js coverage   the Vocab word-to-picture coverage
//
// The private source is a folder: SKOURA_PICTURES_SOURCE, or "source" in
// pictures.config.json at the repository root (git-ignored). It holds the
// files at the same relative paths as the picture folder (an "images/" folder
// level, as in the original download, is fine too). Every copied file must
// match the SHA-256 in assets/illustrations/irasutoya-manifest.json.

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const appDir = path.resolve(__dirname, "..");
const pictureDir = path.join(appDir, "assets", "illustrations", "irasutoya");
const manifestPath = path.join(appDir, "assets", "illustrations", "irasutoya-manifest.json");
const configPath = path.join(appDir, "pictures.config.json");

function readManifest() {
  return JSON.parse(fs.readFileSync(manifestPath, "utf8")).map((entry) => ({
    file: String(entry.local_file).replace(/^images\//, ""),
    sha256: entry.sha256,
    accepted: entry.visual_acceptance === "ACCEPT"
  }));
}

function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

// The configured private source folder, or "" when none is set.
function pictureSource(environment = process.env) {
  if (environment.SKOURA_PICTURES_SOURCE) return path.resolve(environment.SKOURA_PICTURES_SOURCE);
  if (!fs.existsSync(configPath)) return "";
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  return config && typeof config.source === "string" && config.source ? path.resolve(appDir, config.source) : "";
}

// Each manifest file: present and matching, missing, or changed.
function checkFolder(folder = pictureDir) {
  const result = { present: [], missing: [], changed: [], total: 0 };
  readManifest().forEach((entry) => {
    result.total += 1;
    const target = path.join(folder, entry.file);
    if (!fs.existsSync(target)) result.missing.push(entry.file);
    else if (sha256(target) !== entry.sha256) result.changed.push(entry.file);
    else result.present.push(entry.file);
  });
  return result;
}

// The pictures the app shows: manifest files whose path (as "folder/file.png")
// appears in src/, where the picture lists live (src/shared/*-data.js). The
// permission terms want as few pictures handed out as possible, so only these
// ship: the rest of the folder (books/, the Skoura Books' build-time sources;
// _preview/, scratch; pictures waiting for review) stays out of the installer
// (electron-builder.config.cjs) and scripts/verify-installer.js refuses it.
function usedPictures(srcDir = path.join(appDir, "src")) {
  let text = "";
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(js|html|css|json)$/.test(entry.name)) text += `${fs.readFileSync(full, "utf8")}\n`;
  });
  walk(srcDir);
  return new Set(readManifest().map((entry) => entry.file.split(path.sep).join("/")).filter((file) => text.includes(file)));
}

// Every file in the picture folder the app doesn't show, as "folder/file".
function unusedPictureFiles(folder = pictureDir, used = usedPictures()) {
  const unused = [];
  const walk = (dir, relative) => {
    if (!fs.existsSync(dir)) return;
    fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
      const file = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(path.join(dir, entry.name), file);
      else if (!used.has(file)) unused.push(file);
    });
  };
  walk(folder, "");
  return unused.sort();
}

function sourceFile(source, file) {
  return [path.join(source, file), path.join(source, "images", file)].find((candidate) => fs.existsSync(candidate)) || "";
}

// Copies every manifest file the folder lacks (or has changed) from the
// source. Files that fail the hash check are reported and not copied.
function syncFolder(source, folder = pictureDir) {
  if (!source) throw new Error("No picture source set. Set SKOURA_PICTURES_SOURCE or \"source\" in pictures.config.json.");
  if (!fs.existsSync(source)) throw new Error(`The picture source folder does not exist: ${source}`);
  const result = { copied: [], kept: [], notInSource: [], badHash: [] };
  readManifest().forEach((entry) => {
    const target = path.join(folder, entry.file);
    if (fs.existsSync(target) && sha256(target) === entry.sha256) {
      result.kept.push(entry.file);
      return;
    }
    const from = sourceFile(source, entry.file);
    if (!from) {
      result.notInSource.push(entry.file);
      return;
    }
    if (sha256(from) !== entry.sha256) {
      result.badHash.push(entry.file);
      return;
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(from, target);
    result.copied.push(entry.file);
  });
  return result;
}

// The Vocab course's picture coverage, unit by unit.
function coverage() {
  const course = require("../src/shared/vocab-course.js");
  const mapping = require("../src/shared/vocab-pictures-data.js");
  const units = course.UNITS.map((unit) => {
    const counts = { have: 0, "on-disk": 0, wanted: 0, "no-picture": 0, "": 0 };
    const wanted = [];
    unit.lessons.forEach((lesson) => lesson.words.forEach((id) => {
      const status = mapping.statusOf(id);
      counts[status] += 1;
      if (status === "wanted" || status === "on-disk") {
        const word = course.wordById(id);
        const term = mapping.SEARCH[id] || word.expression.replace(/^[～~]|[～~]$/g, "");
        wanted.push({ id, word: word.expression, meaning: [].concat(word.meanings)[0], status, term,
          file: mapping.ON_DISK[id] || "", url: `https://www.irasutoya.com/search?q=${encodeURIComponent(term)}` });
      }
    }));
    return { number: unit.number, id: unit.id, title: unit.title, counts, wanted };
  });
  return units;
}

function printCoverage(units) {
  const total = { have: 0, "on-disk": 0, wanted: 0, "no-picture": 0, "": 0 };
  units.forEach((unit) => Object.keys(total).forEach((key) => { total[key] += unit.counts[key]; }));
  process.stdout.write("Unit  have  on-disk  wanted  no-picture  unmapped\n");
  units.forEach((unit) => process.stdout.write(`${String(unit.number).padStart(4)}  ${String(unit.counts.have).padStart(4)}  ${String(unit.counts["on-disk"]).padStart(7)}  ${String(unit.counts.wanted).padStart(6)}  ${String(unit.counts["no-picture"]).padStart(10)}  ${String(unit.counts[""]).padStart(8)}  ${unit.title}\n`));
  process.stdout.write(` All  ${String(total.have).padStart(4)}  ${String(total["on-disk"]).padStart(7)}  ${String(total.wanted).padStart(6)}  ${String(total["no-picture"]).padStart(10)}  ${String(total[""]).padStart(8)}\n`);
}

// The coverage as Markdown: the table, then each unit's pictures to get.
function coverageMarkdown(units) {
  const lines = ["| Unit | Have | On disk, needs review | To download | No picture needed |", "|---|---|---|---|---|"];
  units.forEach((unit) => lines.push(`| ${unit.number} ${unit.title} | ${unit.counts.have} | ${unit.counts["on-disk"]} | ${unit.counts.wanted} | ${unit.counts["no-picture"]} |`));
  units.filter((unit) => unit.wanted.length).forEach((unit) => {
    lines.push("", `### Unit ${unit.number}: ${unit.title}`, "");
    unit.wanted.forEach((item) => lines.push(item.status === "on-disk"
      ? `- ${item.word} (${item.meaning}): review \`${item.file}\``
      : `- ${item.word} (${item.meaning}): search [${item.term}](${item.url})`));
  });
  return `${lines.join("\n")}\n`;
}

function main(argv) {
  const command = argv[0] || "check";
  if (command === "check") {
    const result = checkFolder();
    process.stdout.write(`Pictures: ${result.present.length} of ${result.total} present, ${result.missing.length} missing, ${result.changed.length} changed.\n`);
    result.changed.forEach((file) => process.stdout.write(`  changed: ${file}\n`));
    if (argv.includes("--strict") && result.present.length !== result.total) return 1;
    return 0;
  }
  if (command === "sync") {
    const result = syncFolder(pictureSource());
    process.stdout.write(`Copied ${result.copied.length}, already present ${result.kept.length}, not in the source ${result.notInSource.length}, failed the hash check ${result.badHash.length}.\n`);
    result.badHash.forEach((file) => process.stdout.write(`  hash mismatch: ${file}\n`));
    result.notInSource.forEach((file) => process.stdout.write(`  not in source: ${file}\n`));
    return result.badHash.length ? 1 : 0;
  }
  if (command === "coverage") {
    const units = coverage();
    if (argv.includes("--json")) process.stdout.write(`${JSON.stringify(units, null, 2)}\n`);
    else if (argv.includes("--markdown")) process.stdout.write(coverageMarkdown(units));
    else printCoverage(units);
    return 0;
  }
  process.stderr.write("Use check, sync or coverage.\n");
  return 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { pictureDir, manifestPath, readManifest, pictureSource, checkFolder, syncFolder, coverage, usedPictures, unusedPictureFiles };
