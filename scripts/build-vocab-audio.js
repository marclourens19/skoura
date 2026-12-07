"use strict";

// Makes Vocab's audio ahead of time, so every speaker button plays on the
// first click with no engine to wait for.
//
//   npm run vocab-audio                 make the clips that are missing
//   npm run vocab-audio -- --all        make every clip again
//   npm run vocab-audio -- --sample 60  make 60 clips into a temporary folder
//                                       and say how big all of them would be
//                                       (nothing in the repository changes)
//
// The lines are every Deck card's word and sentence (at 90% speed) and every
// word Practice's Listening rounds say (at the app's pace), each in both
// voices of Settings → Reading & audio (四国めたん and 玄野武宏):
// scripts/lib/vocab-audio-lines.js. Each is said by the VOICEVOX engine in
// vendor/voicevox as the app would say it live (src/main/voicevox.js), unless
// VOICEVOX reads its kanji otherwise than the card's furigana: then it is
// given the furigana in katakana. Each clip is brought to the level the
// live voice plays at (renderer/japanese-voice.js levelFor), encoded as Opus
// by Chromium's WebCodecs and written as an Ogg file in assets/vocab-audio.
// The clips and their lengths go to src/shared/vocab-audio-data.js.
//
// WAV already said is kept in vendor/voicevox-vocab-cache (git-ignored), so
// a run after a card changes only says what changed.
//
// The audio is VOICEVOX's: each character's terms allow it to be shipped
// with a credit, which Settings and the licence notices give.
//
// The build itself is scripts/lib/clip-builder.js, shared with
// scripts/build-speech-audio.js (everything else the app says).

const { app, BrowserWindow } = require("electron");
const path = require("path");
const { runBuild } = require("./lib/clip-builder.js");
const lines = require("./lib/vocab-audio-lines.js");

const ROOT = path.join(__dirname, "..");
const kindOf = (line) => `${line.uses[0].startsWith("practice") ? "practice word" : line.uses[0].endsWith("sentence") ? "card sentence" : "card word"}, ${line.voice}`;

runBuild({
  app,
  BrowserWindow,
  name: "vocab-audio",
  lines: lines.vocabLines,
  out: path.join(ROOT, "assets", "vocab-audio"),
  manifest: path.join(ROOT, "src", "shared", "vocab-audio-data.js"),
  manifestInfo: {
    globalName: "VocabAudioData",
    title: "Vocab audio",
    comment: [
      "Vocab's clips in assets/vocab-audio, made by scripts/build-vocab-audio.js",
      "from VOICEVOX; don't edit by hand. Each clip's name comes from",
      "vocab-audio.js keyFor, with its length in seconds."
    ]
  },
  cache: path.join(ROOT, "vendor", "voicevox-vocab-cache"),
  kindOf
});
