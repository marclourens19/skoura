"use strict";

// Makes everything the app says outside Vocab ahead of time, so every
// speaker button and listening round plays on the first click with no
// engine to wait for.
//
//   npm run speech-audio                   make the clips that are missing
//   npm run speech-audio -- --all          make every clip again
//   npm run speech-audio -- --sample 60    make 60 clips into a temporary
//                                          folder and say how big all of
//                                          them would be
//   npm run speech-audio -- --only <re> --into <folder>
//                                          make the lines whose text or use
//                                          matches into a folder, to listen to
//
// The lines are Grammar's listen buttons (at both speeds), Kanji's words,
// readings and example sentences, Kana's sounds and the Settings sample,
// each in both voices of Settings → Reading & audio (四国めたん and 玄野武宏):
// scripts/lib/speech-audio-lines.js. A line Vocab already has a clip for
// uses Vocab's (src/shared/speech-audio.js). Clips go to assets/speech-audio,
// their lengths to src/shared/speech-audio-data.js; WAV already said is kept
// in vendor/voicevox-speech-cache (git-ignored).
//
// Where VOICEVOX misreads a kanji, a sentence is given its furigana'd words
// in kana, its particles left as hiragana (speech-audio-lines.js
// sayForSpeech). Grammar's lines are said as written where neither the text nor its kana
// reads as the furigana does (their readings were checked; the build notes
// each one); any other line
// that VOICEVOX can't read as its furigana stops the build.
//
// The build itself is scripts/lib/clip-builder.js, shared with
// scripts/build-vocab-audio.js.

const { app, BrowserWindow } = require("electron");
const path = require("path");
const { runBuild } = require("./lib/clip-builder.js");
const lines = require("./lib/speech-audio-lines.js");

const ROOT = path.join(__dirname, "..");
const placeOf = (line) => [...line.places][0];
const kindOf = (line) => `${placeOf(line)} at ${line.speed}, ${line.voice}`;
const grammarOnly = (line) => [...line.places].every((place) => place.startsWith("grammar"));

runBuild({
  app,
  BrowserWindow,
  name: "speech-audio",
  lines: lines.speechLines,
  out: path.join(ROOT, "assets", "speech-audio"),
  manifest: path.join(ROOT, "src", "shared", "speech-audio-data.js"),
  manifestInfo: {
    globalName: "SpeechAudioData",
    title: "Speech audio",
    comment: [
      "The clips in assets/speech-audio, made by scripts/build-speech-audio.js",
      "from VOICEVOX; don't edit by hand. Each clip's name comes from",
      "speech-audio.js keyFor, with its length in seconds."
    ]
  },
  cache: path.join(ROOT, "vendor", "voicevox-speech-cache"),
  kindOf,
  lenient: grammarOnly,
  say: lines.sayForSpeech
});
