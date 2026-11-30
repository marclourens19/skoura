(function exposeJapaneseSpeech(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.JapaneseSpeech = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createJapaneseSpeech() {
  "use strict";

  // What the Japanese voice is given for a line written in Grammar's markup
  // ([漢字|かな] furigana, {…} highlights): the written text, so VOICEVOX
  // reads it with the dictionary's pitch, except the furigana words it
  // misreads written (日本 as にっぽん against にほん, 二つ as に, 何 as なに
  // before です, 魚 as ぎょ), which are given as their furigana in katakana.
  // Katakana, because a hiragana は at the start of a word is read as the
  // particle わ (はは as わわ). Kanji and Vocab both speak through this;
  // tests/kanji-voicevox-check.js and tests/vocab-unit1-voice-check.js check
  // every line with the engine.
  const SAID_FROM_FURIGANA = Object.freeze(new Set([
    "日本|にほん", "日本人|にほんじん", "一月|ひとつき", "一日|ついたち", "二|ふた", "六|むっ", "七|しち", "何|なん", "魚|さかな", "私|わたくし"
  ]));

  const katakana = (kana) => String(kana).replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

  function spokenText(markup) {
    return String(markup ?? "")
      .replace(/\[([^|\]]*)\|([^\]]*)\]/g, (match, base, kana) => (SAID_FROM_FURIGANA.has(`${base}|${kana}`) ? katakana(kana) : base))
      .replace(/[{}]/g, "");
  }

  return Object.freeze({ SAID_FROM_FURIGANA, spokenText });
});
