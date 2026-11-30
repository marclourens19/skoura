"use strict";

// Builds src/shared/kanji-strokes-data.js, the stroke order for every course
// kanji, from KanjiVG's SVG files (https://kanjivg.tagaini.net, CC BY-SA 3.0):
//   node scripts/build-kanji-strokes.js <folder of KanjiVG kanji/*.svg>
// Each kanji keeps KanjiVG's stroke paths in writing order and where each
// stroke's number is drawn, on KanjiVG's 109 × 109 grid. Fails when a file is
// missing or its stroke count differs from the course's own count.

const fs = require("fs");
const path = require("path");
const srs = require("../src/shared/kanji-srs.js");
const foundation = require("../src/shared/kanji-foundation-data.js");

const source = process.argv[2];
if (!source || !fs.existsSync(source)) {
  process.stderr.write("Usage: node scripts/build-kanji-strokes.js <folder of KanjiVG kanji/*.svg>\n");
  process.exit(2);
}

const characters = srs.LEVELS.flat().join("").split("");
const fileFor = (character) => `${character.codePointAt(0).toString(16).padStart(5, "0")}.svg`;
const round = (value) => Math.round(Number(value) * 100) / 100;
const problems = [];
const data = {};

characters.forEach((character) => {
  const file = path.join(source, fileFor(character));
  if (!fs.existsSync(file)) {
    problems.push(`${character}: no ${fileFor(character)}`);
    return;
  }
  const svg = fs.readFileSync(file, "utf8");
  const code = fileFor(character).slice(0, 5);
  const strokes = [];
  for (const match of svg.matchAll(/<path\b[^>]*>/g)) {
    const tag = match[0];
    const id = tag.match(/\bid="kvg:([0-9a-f]+)-s(\d+)"/);
    const d = tag.match(/\bd="([^"]+)"/);
    if (!id || id[1] !== code || !d) continue;
    strokes.push({ number: Number(id[2]), d: d[1].replace(/\s+/g, " ").trim() });
  }
  strokes.sort((left, right) => left.number - right.number);
  const numbers = [...svg.matchAll(/<text transform="matrix\(1 0 0 1 ([\d.-]+) ([\d.-]+)\)">(\d+)<\/text>/g)]
    .map((match) => ({ number: Number(match[3]), at: [round(match[1]), round(match[2])] }))
    .sort((left, right) => left.number - right.number);
  const expected = foundation.entryByCharacter(character)?.strokes;
  if (strokes.some((stroke, index) => stroke.number !== index + 1)) problems.push(`${character}: strokes not numbered 1 to ${strokes.length}`);
  if (numbers.length !== strokes.length) problems.push(`${character}: ${numbers.length} stroke numbers for ${strokes.length} strokes`);
  if (strokes.length !== expected) problems.push(`${character}: KanjiVG has ${strokes.length} strokes, the course says ${expected}`);
  data[character] = { strokes: strokes.map((stroke) => stroke.d), numbers: numbers.map((row) => row.at) };
});

if (problems.length) {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exit(1);
}

const lines = Object.entries(data).map(([character, entry]) => `    ${JSON.stringify(character)}: ${JSON.stringify(entry)}`);
const output = `"use strict";

// Stroke order for every course kanji, built by scripts/build-kanji-strokes.js
// from KanjiVG (https://kanjivg.tagaini.net), commit 610091c. Do not edit by hand.
//
// KanjiVG: Copyright (C) 2009/2010/2011 Ulrich Apel. Licensed under the Creative
// Commons Attribution-Share Alike 3.0 licence
// (https://creativecommons.org/licenses/by-sa/3.0/). This file is an
// adaptation of KanjiVG's data (paths and number positions kept, the rest of
// each file left out) and is shared under the same licence. See
// docs/THIRD_PARTY_NOTICES.md.
//
// Each kanji: its stroke paths in writing order, and where each stroke's
// number is drawn, on KanjiVG's 109 × 109 grid.

(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KanjiStrokes = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const SIZE = 109;
  const DATA = Object.freeze({
${lines.join(",\n")}
  });
  return Object.freeze({
    SIZE,
    SOURCE: "KanjiVG",
    SOURCE_URL: "https://kanjivg.tagaini.net",
    LICENCE: "CC BY-SA 3.0",
    forCharacter: (character) => DATA[character] || null,
    characters: () => Object.keys(DATA)
  });
});
`;
fs.writeFileSync(path.resolve(__dirname, "../src/shared/kanji-strokes-data.js"), output);
process.stdout.write(`Wrote stroke order for ${Object.keys(data).length} kanji.\n`);
