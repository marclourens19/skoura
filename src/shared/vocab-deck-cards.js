(function exposeVocabDeckCards(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  // One file per word group (vocab-deck-groups.js), in course order. The
  // feature loader loads the same files, before this one.
  const GROUP_FILES = ["u01", "u02", "u03", "u04a", "u04b", "u05", "u06", "u07", "u08a", "u08b", "u09a", "u09b", "u10", "u11", "u12", "u13", "u14", "u15", "u16a", "u16b"];
  const groups = isNode ? GROUP_FILES.map((name) => require(`./vocab-deck-cards/${name}.js`)) : root.VocabDeckCardGroups || [];
  const course = isNode ? require("./vocab-course.js") : root.VocabCourse;
  const pictures = isNode ? require("./deck-pictures-data.js") : root.DeckPictures;
  const api = factory(groups, GROUP_FILES, course, pictures);
  if (isNode) module.exports = api;
  else root.VocabDeckCards = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCards(groups, groupFiles, course, pictures) {
  "use strict";

  // The cards of the Skoura N5 deck, by word id. Each follows the card rules:
  //   Front  the word and one short, natural sentence that uses it. Nothing
  //          else: furigana, English, audio and the picture wait for the flip.
  //   Back   furigana over the word and over every kanji in the sentence, the
  //          meaning and the sentence's English, Word and Sentence audio
  //          (VOICEVOX at 90% speed in the voice chosen in Settings, on tap), and a picture of the
  //          meaning with Image source (the original artwork) and Learn more
  //          (a page on this word and meaning).
  //
  // A group file (vocab-deck-cards/<group>.js) lists its cards as
  //   { wordId, meaning, sentence, english, picture, say?, wordSay?, learnMore? }
  //   sentence  Grammar's markup: [漢字|かんじ] for furigana (every kanji in
  //             one), {…} around the word, e.g.
  //             "[私|わたし]の{[先生|せんせい]}は[日本人|にほんじん]です。"
  //   picture   an id in deck-pictures-data.js (a library picture, or one
  //             downloaded for the deck); it may be another word's picture
  //             when that fits the sentence.
  //   say       { "<kanji>": "<reading>" }: what the audio reads instead of
  //             that kanji, where VOICEVOX would read it another way
  //             (日本人 as にほんじん, never にっぽんじん).
  //   wordSay   the same for the word's own audio.
  //   learnMore a page other than Jisho's for the word, when needed.
  // Image source comes from the picture's いらすとや page, and Learn more from
  // Jisho, so neither is written by hand.

  // "[私|わたし]の{[先生|せんせい]}は" -> parts: text, { base, reading }, and
  // one { target: true, parts } for the word.
  function parse(markup) {
    const out = [];
    let target = null;
    const push = (part) => (target ? target.parts : out).push(part);
    const pattern = /\[([^\]|]+)\|([^\]]+)\]|\{|\}|([^[{}]+)/g;
    let match;
    while ((match = pattern.exec(String(markup)))) {
      if (match[1]) push(Object.freeze({ base: match[1], reading: match[2] }));
      else if (match[0] === "{") target = { target: true, parts: [] };
      else if (match[0] === "}") {
        if (target) out.push(Object.freeze({ target: true, parts: Object.freeze(target.parts) }));
        target = null;
      } else push(match[3]);
    }
    return Object.freeze(out);
  }

  const flat = (parts) => parts.flatMap((part) => (part && part.target ? part.parts : [part]));
  const plain = (parts) => flat(parts).map((part) => (typeof part === "string" ? part : part.base)).join("");
  const reading = (parts) => flat(parts).map((part) => (typeof part === "string" ? part : part.reading)).join("");

  const wordExpression = (wordId) => String(course?.wordById(wordId)?.expression || "").replace(/[～~]/g, "");
  const jisho = (text) => `https://jisho.org/search/${encodeURIComponent(text)}`;

  const CARDS = [];
  const BY_WORD = new Map();
  groups.forEach((group) => (group.cards || []).forEach((raw) => {
    if (BY_WORD.has(raw.wordId)) return;
    const picture = pictures?.byId?.(raw.picture) || null;
    const card = Object.freeze({
      ...raw,
      group: group.group,
      markup: raw.sentence,
      sentence: parse(raw.sentence),
      say: Object.freeze({ ...(raw.say || {}) }),
      imageSource: picture ? picture.post : "",
      learnMore: raw.learnMore || jisho(wordExpression(raw.wordId))
    });
    CARDS.push(card);
    BY_WORD.set(card.wordId, card);
  }));

  // The sentence as its audio reads it: kanji and all, except where say
  // gives another reading.
  function sentenceText(card) {
    return flat(card.sentence).map((part) => (typeof part === "string" ? part : card.say[part.base] || part.base)).join("");
  }

  // The word as its audio reads it.
  function wordText(card, written) {
    return card.wordSay || written || wordExpression(card.wordId);
  }

  return Object.freeze({
    GROUP_FILES: Object.freeze([...groupFiles]),
    CARDS: Object.freeze(CARDS),
    cardFor: (wordId) => BY_WORD.get(wordId) || null,
    parse,
    plain,
    reading,
    sentenceText,
    wordText
  });
});
