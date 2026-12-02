"use strict";
// Checks every Skoura N5 card against the card rules (part of `npm test`).
//
//   node scripts/check-deck-cards.js            every card, and coverage by word group
//   node scripts/check-deck-cards.js <group>    one group's cards only
//
// A card fails if it is missing a part, its sentence lacks its word or has a
// kanji without furigana, its picture has no catalogue entry or いらすとや
// page (or, where the picture folder is here, no file), a link leaves the
// approved sites, its sentence repeats another card's, or its sentence is too
// long. The group files must match vocab-deck-groups.js and be loaded by the
// feature loader before vocab-deck-cards.js.
const fs = require("fs");
const path = require("path");

const appDir = path.resolve(__dirname, "..");
const deck = require("../src/shared/vocab-deck-cards.js");
const groups = require("../src/shared/vocab-deck-groups.js");
const course = require("../src/shared/vocab-course.js");
const catalogue = require("../src/shared/deck-pictures-data.js");

const MAX_SENTENCE = 32;
const LINK_HOSTS = new Set(["jisho.org", "www.irasutoya.com"]);
const pictureDir = path.join(appDir, "assets", "illustrations", "irasutoya");
const havePictures = fs.existsSync(pictureDir);
const KANJI = /[㐀-鿿々]/;
const KANA = /^[ぁ-ゖァ-ヺー・]+$/;

function check(only) {
  const errors = [];
  const fail = (card, text) => errors.push(`${card.group}/${card.wordId}: ${text}`);

  // The group files: real groups, in course order, all loaded in the app.
  const order = groups.GROUPS.map((group) => group.id);
  deck.GROUP_FILES.forEach((file, index) => {
    if (!order.includes(file)) errors.push(`vocab-deck-cards.js lists "${file}", which is not a word group`);
    if (index && order.indexOf(file) < order.indexOf(deck.GROUP_FILES[index - 1])) errors.push(`vocab-deck-cards.js: "${file}" is out of course order`);
  });
  const loader = fs.readFileSync(path.join(appDir, "src", "renderer", "feature-loader.js"), "utf8");
  const indexAt = loader.indexOf('"shared/vocab-deck-cards.js"');
  deck.GROUP_FILES.forEach((file) => {
    const at = loader.indexOf(`"shared/vocab-deck-cards/${file}.js"`);
    if (at < 0 || at > indexAt) errors.push(`feature-loader.js must load shared/vocab-deck-cards/${file}.js before vocab-deck-cards.js`);
  });

  const sentences = new Map();
  deck.CARDS.filter((card) => !only || card.group === only).forEach((card) => {
    const word = course.wordById(card.wordId);
    if (!word) return fail(card, "no such word in the course");
    if (groups.groupOf(card.wordId) !== card.group) fail(card, `belongs in group ${groups.groupOf(card.wordId)}`);
    ["meaning", "english", "picture"].forEach((key) => { if (!String(card[key] || "").trim()) fail(card, `no ${key}`); });
    if (card.english && !/[.!?]$/.test(card.english.trim())) fail(card, "the English sentence should end with . ! or ?");

    // The sentence: one marked word, furigana on every kanji, short.
    const targets = card.sentence.filter((part) => part.target);
    if (targets.length !== 1) fail(card, `the sentence needs exactly one {word}, has ${targets.length}`);
    const flat = card.sentence.flatMap((part) => (part.target ? part.parts : [part]));
    flat.forEach((part) => {
      if (typeof part === "string") { if (KANJI.test(part)) fail(card, `kanji without furigana in "${part}"`); }
      else if (!KANA.test(part.reading)) fail(card, `furigana "${part.reading}" for ${part.base} is not kana`);
    });
    const plain = deck.plain(card.sentence);
    if (!plain) fail(card, "no sentence");
    if ([...plain].length > MAX_SENTENCE) fail(card, `sentence is ${[...plain].length} characters (at most ${MAX_SENTENCE})`);
    if (!/[。！？]$/.test(plain)) fail(card, "the sentence should end with 。！ or ？");
    if (targets[0]) {
      const marked = deck.plain(targets[0].parts);
      const written = String(word.expression).replace(/[～~]/g, "");
      const kana = String(word.kana).replace(/[～~]/g, "");
      if (!marked || !(marked[0] === written[0] || marked[0] === kana[0] || written.includes(marked) || marked.includes(written))) {
        fail(card, `the marked word "${marked}" doesn't look like ${written} (${kana})`);
      }
    }
    if (sentences.has(plain)) fail(card, `same sentence as ${sentences.get(plain)}`);
    sentences.set(plain, card.wordId);

    // Audio fixes: only for kanji in the sentence, in kana.
    Object.entries(card.say).forEach(([base, reading]) => {
      if (!flat.some((part) => typeof part !== "string" && part.base === base)) fail(card, `say "${base}" isn't a kanji part of the sentence`);
      if (!KANA.test(reading)) fail(card, `say "${base}" should be kana`);
    });
    if (card.wordSay && !KANA.test(card.wordSay)) fail(card, "wordSay should be kana");

    // The picture and the links.
    const picture = catalogue.byId(card.picture);
    if (!picture) fail(card, `picture "${card.picture}" is not in deck-pictures-data.js (node scripts/deck-pictures.js accept ${card.group})`);
    else {
      if (!picture.post) fail(card, `picture "${card.picture}" has no いらすとや page`);
      if (havePictures && !fs.existsSync(path.join(pictureDir, picture.file))) fail(card, `picture file ${picture.file} is missing (node scripts/deck-pictures.js fetch ${card.group})`);
    }
    [["Image source", card.imageSource], ["Learn more", card.learnMore]].forEach(([name, url]) => {
      let host = "";
      try { host = new URL(url).hostname; } catch { /* reported below */ }
      if (!LINK_HOSTS.has(host)) fail(card, `${name} link "${url}" is not on an approved site`);
    });
  });
  return errors;
}

if (require.main === module) {
  const only = process.argv[2];
  if (only && !groups.byId(only)) { console.error(`No word group "${only}".`); process.exit(1); }
  const errors = check(only);
  const coverage = groups.GROUPS.map((group) => {
    const done = deck.CARDS.filter((card) => card.group === group.id).length;
    return `${group.id} ${done}/${groups.wordsOf(group.id).length}`;
  });
  if (errors.length) {
    console.error(`Card check failed (${errors.length}):\n${errors.join("\n")}`);
    process.exit(1);
  }
  console.log(`Card check passed: ${deck.CARDS.filter((card) => !only || card.group === only).length} cards (${deck.CARDS.length} of 1,261 written).`);
  if (!only) console.log(`By group: ${coverage.join(", ")}`);
}

module.exports = { check };
