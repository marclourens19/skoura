(function exposeVocabAudio(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const data = isNode ? require("./vocab-audio-data.js") : root.VocabAudioData;
  const api = factory(data);
  if (isNode) module.exports = api;
  else root.VocabAudio = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabAudio(data) {
  "use strict";

  // Vocab's words and sentences, said ahead of time by VOICEVOX
  // (scripts/build-vocab-audio.js) and shipped as Ogg Opus in
  // assets/vocab-audio, so a speaker button plays on the first click with
  // no engine to wait for. The Japanese voice (renderer/japanese-voice.js)
  // plays a clip when there is one for the line, voice and speed it is
  // asked for, and says it live otherwise.
  //
  // A clip's name comes from its voice, its speed (VOICEVOX's speedScale)
  // and the exact text the app says, so a changed card gets a new clip and
  // the audit (tests/vocab-audio-unit.js) notices one that's missing.
  const FOLDER = "assets/vocab-audio";
  const CLIPS = (data && data.CLIPS) || Object.freeze({});

  const pace = (speed) => Math.round(Math.min(2, Math.max(0.5, Number(speed) || 1)) * 100);

  function keyFor(voice, speed, text) {
    let hash = 0x811c9dc5;
    const input = `${voice}|${pace(speed)}|${String(text ?? "")}`;
    for (let index = 0; index < input.length; index += 1) {
      hash ^= input.charCodeAt(index);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return `${voice}-${pace(speed)}-${hash.toString(16).padStart(8, "0")}`;
  }

  const has = (key) => Object.prototype.hasOwnProperty.call(CLIPS, key);

  // The clip for a line, as a path from src/index.html, or "" without one.
  function clipFor(voice, speed, text) {
    const key = keyFor(voice, speed, text);
    return has(key) ? `../${FOLDER}/${key}.ogg` : "";
  }

  return Object.freeze({ FOLDER, CLIPS, keyFor, has, clipFor, count: () => Object.keys(CLIPS).length });
});
