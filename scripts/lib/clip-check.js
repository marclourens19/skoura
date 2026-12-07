"use strict";

// The pre-made voice clips are not in git: they are made
// on this PC from the VOICEVOX engine, like reading-library/, and the
// installer carries them.
//
//   npm run vocab-audio    assets/vocab-audio  (Vocab's cards and Practice)
//   npm run speech-audio   assets/speech-audio (Grammar, Kanji, Kana, Settings)
//
// Both need the engine in vendor/voicevox (npm run voice:fetch, then
// npm run voice:prepare). The lists of clips (src/shared/*-audio-data.js)
// are in git. scripts/build-installer.js and scripts/verify-installer.js
// stop if any clip is missing.

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const APP_DIR = path.resolve(__dirname, "..", "..");

const CLIP_SETS = Object.freeze([
  Object.freeze({
    name: "Vocab",
    folder: "assets/vocab-audio",
    list: "src/shared/vocab-audio-data.js",
    command: "npm run vocab-audio",
    lines: () => require("./vocab-audio-lines.js").vocabLines()
  }),
  Object.freeze({
    name: "Speech",
    folder: "assets/speech-audio",
    list: "src/shared/speech-audio-data.js",
    command: "npm run speech-audio",
    lines: () => require("./speech-audio-lines.js").speechLines()
  })
]);

// A clip list's names, from its source text (the file in the repository or
// the copy packed in app.asar).
function clipNames(source) {
  const sandbox = { module: { exports: {} }, globalThis: {} };
  vm.runInNewContext(source, sandbox);
  return Object.keys(sandbox.module.exports.CLIPS || {});
}

// What's wrong with the clips, as sentences (empty when every clip is there).
// hasFile(relativePath) says whether a clip file exists: on disk by default,
// or inside the packed app. listSource(set) gives a clip list's source text.
function clipProblems({
  appDir = APP_DIR,
  hasFile = (relative) => fs.existsSync(path.join(appDir, relative)),
  listSource = (set) => fs.readFileSync(path.join(appDir, set.list), "utf8")
} = {}) {
  const problems = [];
  for (const set of CLIP_SETS) {
    const names = clipNames(listSource(set));
    const listed = new Set(names);
    const unlisted = set.lines().filter((line) => !listed.has(line.key));
    const missing = names.filter((name) => !hasFile(`${set.folder}/${name}.ogg`));
    if (unlisted.length) {
      problems.push(`${set.name}: ${unlisted.length} line(s) have no clip in ${set.list} (first: ${unlisted[0].text}); run ${set.command}`);
    }
    if (missing.length) {
      problems.push(`${set.name}: ${missing.length} of ${names.length} clips are missing from ${set.folder} (first: ${missing[0]}.ogg); run ${set.command} (VOICEVOX needed)`);
    }
  }
  return problems;
}

module.exports = { CLIP_SETS, clipNames, clipProblems };
