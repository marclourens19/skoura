(function exposeSpeechAudio(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const vocabAudio = isNode ? require("./vocab-audio.js") : root.VocabAudio;
  const data = isNode ? require("./speech-audio-data.js") : root.SpeechAudioData;
  const api = factory(vocabAudio, data);
  if (isNode) module.exports = api;
  else root.SpeechAudio = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createSpeechAudio(vocabAudio, data) {
  "use strict";

  // Everything else the app says, said ahead of time by VOICEVOX
  // (scripts/build-speech-audio.js) and shipped as Ogg Opus in
  // assets/speech-audio: Grammar's listen buttons (lessons, quick checks,
  // Exam Practice, the Dictionary) at both their speeds, Kanji's words,
  // readings and example sentences, Kana's sounds and the Settings sample,
  // each in both voices of Settings → Reading & audio. The Japanese voice
  // (renderer/japanese-voice.js) asks here for a line's clip: Vocab's own
  // (VocabAudio) if it has one, then these. A line with neither is said live.
  //
  // Clips are named as Vocab's are (vocab-audio.js keyFor: voice, speed and
  // the exact text said), so a line two places say is made once.
  const FOLDER = "assets/speech-audio";
  const CLIPS = (data && data.CLIPS) || Object.freeze({});
  const keyFor = (voice, speed, text) => vocabAudio.keyFor(voice, speed, text);

  const has = (key) => Object.prototype.hasOwnProperty.call(CLIPS, key);

  // The clip for a line, as a path from src/index.html, or "" without one.
  function clipFor(voice, speed, text) {
    const vocab = vocabAudio?.clipFor?.(voice, speed, text);
    if (vocab) return vocab;
    const key = keyFor(voice, speed, text);
    return has(key) ? `../${FOLDER}/${key}.ogg` : "";
  }

  return Object.freeze({ FOLDER, CLIPS, keyFor, has, clipFor, count: () => Object.keys(CLIPS).length });
});
