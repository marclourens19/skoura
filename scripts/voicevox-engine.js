"use strict";

// Prepares the VOICEVOX engine the installer carries (vendor/voicevox, which is
// git-ignored and installed as resources/voicevox).
//
//   node scripts/voicevox-engine.js fetch     downloads the pinned CPU engine
//                                             (about 1.9 GB) into vendor/voicevox-download
//   node scripts/voicevox-engine.js prepare [archive]
//                                             unpacks it into vendor/voicevox and keeps
//                                             only the credited voices' models (0.vvm, 4.vvm, 15.vvm)
//   node scripts/voicevox-engine.js check     reports what's there
//
// The full engine has 27 voice models of about 60 MB each, too much for an
// NSIS installer. Skoura speaks with two characters (src/main/voicevox.js
// SPEAKERS: 四国めたん, and 玄野武宏 for a man's voice), so only their models
// are kept: the engine loads the models it finds, and its other characters
// simply aren't offered.

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { SPEAKERS, engineExecutable } = require("../src/main/voicevox");
const KEPT_MODELS = [...new Set(Object.values(SPEAKERS).map((speaker) => speaker.model))];

const VERSION = "0.26.2";
const ARCHIVE = `voicevox_engine-windows-cpu-${VERSION}.7z.001`;
const ARCHIVE_URL = `https://github.com/VOICEVOX/voicevox_engine/releases/download/${VERSION}/${ARCHIVE}`;
// Size of the pinned release asset, from the GitHub release.
const ARCHIVE_BYTES = 1894232642;

const appDir = path.resolve(__dirname, "..");
const vendorDir = path.join(appDir, "vendor");
const engineDir = path.join(vendorDir, "voicevox");
const downloadDir = path.join(vendorDir, "voicevox-download");
const MARKER = "SKOURA-VOICEVOX.json";
// The characters in the kept models, by the engine's speaker UUIDs: in 0.vvm
// 四国めたん, ずんだもん, 春日部つむぎ and 雨晴はう; in 4.vvm 玄野武宏 and
// 剣崎雌雄; in 15.vvm 青山龍星, もち子さん and 小夜/SAYO (and more ずんだもん
// styles). Skoura speaks only with SPEAKERS, but the engine offers every
// character in a model it loads, so their folders in
// resources/character_info (portraits, voice samples, terms) stay; the other
// characters' folders go with their models.
const KEPT_CHARACTERS = new Set([
  "7ffcb7ce-00ec-4bdc-82cd-45a8889e43ff",
  "388f246b-8c41-4ac1-8e2d-5d79f3ff56d9",
  "35b2c544-660e-401e-b503-0e14c635303a",
  "3474ee95-c274-47f9-aa1a-8322163d96f1",
  "1a17ca16-7ee5-4ea5-b191-2f02ace24d21",
  "9f3ee141-26ad-437e-97bd-d22298d02ad2",
  "a8cc6d22-aad0-4ab8-bf1e-2f843924164a",
  ...Object.values(SPEAKERS).map((speaker) => speaker.uuid)
]);
const characterFolders = (directory) => {
  const folder = path.join(directory, "resources", "character_info");
  return fs.existsSync(folder)
    ? fs.readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => path.join(folder, entry.name))
    : [];
};

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(absolute) : [absolute];
  });
}

function folderBytes(directory) {
  return walk(directory).reduce((total, file) => total + fs.statSync(file).size, 0);
}

// What vendor/voicevox holds, and anything wrong with it for a release.
function inspectEngine(directory = engineDir) {
  const executable = engineExecutable(directory, "win32");
  if (!fs.existsSync(directory)) return { present: false, directory, problems: [] };
  const problems = [];
  if (!fs.existsSync(executable)) problems.push("run.exe is missing");
  const files = walk(directory);
  const models = files.filter((file) => file.toLowerCase().endsWith(".vvm")).map((file) => path.basename(file));
  Object.values(SPEAKERS).forEach((speaker) => {
    if (!models.includes(speaker.model)) problems.push(`the ${speaker.character} voice model (${speaker.model}) is missing`);
  });
  const extra = models.filter((name) => !KEPT_MODELS.includes(name));
  if (extra.length) problems.push(`it carries voices Skoura doesn't credit: ${extra.join(", ")}`);
  const characters = characterFolders(directory).map((folder) => path.basename(folder));
  Object.values(SPEAKERS).forEach((speaker) => {
    if (!characters.includes(speaker.uuid)) problems.push(`the ${speaker.character} character folder is missing`);
  });
  const strangers = characters.filter((name) => !KEPT_CHARACTERS.has(name));
  if (strangers.length) problems.push(`it carries ${strangers.length} character folders for voices it doesn't have`);
  // The engine lists its own licence and its dependencies' in licenses.json,
  // and its terms in terms_of_service.md.
  const licences = path.join(directory, "licenses.json");
  if (!fs.existsSync(licences) || !/"VOICEVOX ENGINE"/.test(fs.readFileSync(licences, "utf8"))) problems.push("the engine's licenses.json is missing");
  if (!fs.existsSync(path.join(directory, "resources", "engine_manifest_assets", "terms_of_service.md"))) problems.push("the engine's terms of service are missing");
  let marker = null;
  try { marker = JSON.parse(fs.readFileSync(path.join(directory, MARKER), "utf8")); } catch {}
  if (marker?.version !== VERSION) problems.push(`it isn't the pinned engine ${VERSION} (run prepare again)`);
  return { present: true, directory, version: marker?.version || null, models, bytes: folderBytes(directory), problems };
}

async function fetchArchive() {
  fs.mkdirSync(downloadDir, { recursive: true });
  const target = path.join(downloadDir, ARCHIVE);
  if (fs.existsSync(target) && fs.statSync(target).size === ARCHIVE_BYTES) return target;
  process.stdout.write(`Downloading ${ARCHIVE} (${(ARCHIVE_BYTES / 1e9).toFixed(1)} GB) from GitHub…\n`);
  const response = await fetch(ARCHIVE_URL);
  if (!response.ok || !response.body) throw new Error(`The download failed (${response.status}).`);
  const partial = `${target}.part`;
  const { Readable } = require("stream");
  const { pipeline } = require("stream/promises");
  await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(partial));
  if (fs.statSync(partial).size !== ARCHIVE_BYTES) throw new Error("The download is incomplete.");
  fs.renameSync(partial, target);
  return target;
}

// Windows' own tar (libarchive) reads the engine's 7z archive.
function extract(archive, destination) {
  // Named in full, so a GNU tar earlier on the PATH (Git Bash) isn't used.
  const tar = process.platform === "win32"
    ? path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe")
    : "bsdtar";
  const result = spawnSync(tar, ["-xf", archive, "-C", destination], { stdio: "inherit", shell: false });
  if (result.error) throw new Error(`tar could not start: ${result.error.message}`);
  if (result.status !== 0) throw new Error("tar could not unpack the engine archive.");
}

function prepare(archive = path.join(downloadDir, ARCHIVE)) {
  if (!fs.existsSync(archive)) throw new Error(`No engine archive at ${archive}. Run "fetch" first, or pass the archive's path.`);
  const staging = path.join(vendorDir, "voicevox-staging");
  fs.rmSync(staging, { recursive: true, force: true });
  fs.mkdirSync(staging, { recursive: true });
  process.stdout.write(`Unpacking ${path.basename(archive)}…\n`);
  extract(archive, staging);
  const executable = walk(staging).find((file) => path.basename(file).toLowerCase() === "run.exe");
  if (!executable) throw new Error("The archive has no run.exe.");
  const root = path.dirname(executable);
  let removed = 0;
  for (const file of walk(root).filter((item) => item.toLowerCase().endsWith(".vvm"))) {
    if (KEPT_MODELS.includes(path.basename(file))) continue;
    fs.rmSync(file);
    removed += 1;
  }
  let characters = 0;
  for (const folder of characterFolders(root).filter((item) => !KEPT_CHARACTERS.has(path.basename(item)))) {
    fs.rmSync(folder, { recursive: true, force: true });
    characters += 1;
  }
  fs.writeFileSync(path.join(root, MARKER), `${JSON.stringify({ version: VERSION, source: ARCHIVE_URL, models: KEPT_MODELS, speakers: SPEAKERS }, null, 2)}\n`);
  fs.rmSync(engineDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
  fs.renameSync(root, engineDir);
  fs.rmSync(staging, { recursive: true, force: true });
  process.stdout.write(`Removed ${removed} voice models and ${characters} character folders Skoura doesn't use.\n`);
  return inspectEngine();
}

function report(found) {
  if (!found.present) return "VOICEVOX: not prepared (the app will use the system's Japanese voice).";
  const size = `${Math.round(found.bytes / 1e6)} MB`;
  return found.problems.length
    ? `VOICEVOX: ${found.directory} needs attention: ${found.problems.join("; ")}.`
    : `VOICEVOX ${found.version}: ready, ${size}, voices ${found.models.join(", ")} (${Object.values(SPEAKERS).map((speaker) => speaker.credit).join(", ")}).`;
}

module.exports = { VERSION, ARCHIVE_URL, engineDir, inspectEngine, report };

if (require.main === module) {
  const [command, argument] = process.argv.slice(2);
  (async () => {
    if (command === "fetch") {
      const archive = await fetchArchive();
      process.stdout.write(`${archive}\n`);
    } else if (command === "prepare") {
      const found = prepare(argument ? path.resolve(argument) : undefined);
      process.stdout.write(`${report(found)}\n`);
      if (found.problems.length) process.exitCode = 1;
    } else if (command === "check") {
      const found = inspectEngine();
      process.stdout.write(`${report(found)}\n`);
      if (found.present && found.problems.length) process.exitCode = 1;
    } else {
      process.stderr.write("Usage: node scripts/voicevox-engine.js fetch | prepare [archive] | check\n");
      process.exitCode = 2;
    }
  })().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
