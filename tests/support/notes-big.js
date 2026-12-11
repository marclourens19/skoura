"use strict";

// A big notebook written straight to a profile's notes folder, as Skoura's
// store writes it: 2,000 pages (sections, sub-pages, a year of journal
// days, study plans, some in Trash), one page of 5,000 blocks, and 300 of
// the learner's own pictures. Written before Skoura starts, so it is read
// as a learner's own notebook would be.

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const Model = require("../../src/shared/notes-model.js");

const FAR_MARKER = "The far marker: とおいところ";
const START = Date.parse("2026-01-05T09:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

// A fixed sequence, so every run builds the same notebook.
function sequence(seed) {
  let value = seed;
  return () => ((value = (value * 16807) % 2147483647) / 2147483647);
}

const ENGLISH = [
  "Practice the polite form until it comes without thinking.",
  "The particle は marks what the sentence is about; が marks who does it.",
  "Read the story aloud twice, then once more without the furigana.",
  "New words from the station: きっぷ, でぐち, いりぐち and のりかえ.",
  "Remember that 行く is the odd one out in the て-form.",
  "Counters change their sound: いっぽん, にほん, さんぼん.",
  "Wrote ten sentences with たいです about the weekend.",
  "Kanji to review: 日 月 火 水 木 金 土, and the readings for each.",
  "Listening: the speaker drops the last vowel, so です sounds like des.",
  "Mock exam score went up by six points in the reading part."
];
const JAPANESE = [
  "わたしは まいにち にほんごを べんきょうします。",
  "きのう ともだちと えいがを みました。",
  "あしたは あめが ふるかもしれません。",
  "この ほんは とても おもしろかったです。",
  "えきまで あるいて じゅっぷん かかります。"
];

const text = (value, marks) => (marks ? { type: "text", marks, text: value } : { type: "text", text: value });
const paragraph = (...content) => ({ type: "paragraph", content });
const item = (type, value, attrs) => ({ type, ...(attrs ? { attrs } : {}), content: [paragraph(text(value))] });

// n top-level blocks of every common kind, Japanese and English mixed.
function blocks(n, random, pictures = []) {
  const out = [];
  let picture = 0;
  for (let at = 0; out.length < n; at += 1) {
    const pick = random();
    const line = ENGLISH[Math.floor(random() * ENGLISH.length)];
    const japanese = JAPANESE[Math.floor(random() * JAPANESE.length)];
    if (at % 40 === 0) out.push({ type: "heading", attrs: { level: at % 80 ? 2 : 1 }, content: [text(`Part ${at / 40 + 1}: ${line.split(" ").slice(0, 3).join(" ")}`)] });
    else if (picture < pictures.length && at % 4 === 3) out.push({ type: "image", attrs: { src: `skoura-note-file:${pictures[picture++]}`, alt: `Picture ${picture}`, width: 640, height: 480 } });
    else if (pick < 0.45) out.push(paragraph(text(`${line} `), text(japanese, random() < 0.3 ? [{ type: "strong" }] : undefined)));
    else if (pick < 0.55) out.push(paragraph({ type: "ruby", attrs: { rt: "た" }, content: [text("食")] }, text(`べる: ${line}`)));
    else if (pick < 0.65) out.push({ type: "bullet_list", content: [item("list_item", japanese), item("list_item", line)] });
    else if (pick < 0.72) out.push({ type: "ordered_list", attrs: { order: 1 }, content: [item("list_item", line), item("list_item", japanese)] });
    else if (pick < 0.8) out.push({ type: "todo_list", content: [item("todo_item", line, { checked: random() < 0.5 })] });
    else if (pick < 0.85) out.push({ type: "callout", content: [paragraph(text(japanese))] });
    else if (pick < 0.9) out.push({ type: "blockquote", content: [paragraph(text(line))] });
    else if (pick < 0.94) out.push({ type: "toggle", attrs: { open: random() < 0.5 }, content: [paragraph(text("Why")), paragraph(text(line))] });
    else out.push(paragraph(text(japanese)));
  }
  if (picture < pictures.length) throw new Error("Not every picture found a place on its page.");
  return { type: "doc", content: out.slice(0, n) };
}

// ---- Pictures: real PNG files, each different, named by their hash -----------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes) {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}
// A 640 × 480 picture of coloured tiles, each picture different.
function png(number, random) {
  const width = 640;
  const height = 480;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  // Tiles of 16 px, each its own colour.
  const tiles = Array.from({ length: (width / 16) * (height / 16) }, () => [0, 1, 2].map(() => Math.floor(random() * 256)));
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const row = y * (width * 3 + 1);
    for (let x = 0; x < width; x += 1) {
      const colour = tiles[(y >> 4) * (width / 16) + (x >> 4)];
      raw[row + 1 + x * 3] = colour[0];
      raw[row + 2 + x * 3] = (colour[1] + number) & 255;
      raw[row + 3 + x * 3] = colour[2];
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", zlib.deflateSync(raw, { level: 6 })),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

// Writes the notebook into <profile>/notes and says what it made.
function seedBigNotebook(profile, { pages = 2000, bigBlocks = 5000, pictures = 300 } = {}) {
  const random = sequence(11);
  const folder = path.join(profile, "notes");
  fs.mkdirSync(path.join(folder, "pages"), { recursive: true });
  fs.mkdirSync(path.join(folder, "attachments"), { recursive: true });

  const pictureNames = [];
  for (let number = 0; number < pictures; number += 1) {
    const bytes = png(number, random);
    const name = `${crypto.createHash("sha256").update(bytes).digest("hex")}.png`;
    fs.writeFileSync(path.join(folder, "attachments", name), bytes);
    pictureNames.push(name);
  }

  let notebook = Model.createNotebook();
  const docs = {};
  const at = (n) => START + n * 60 * 1000;
  const sectionIds = [];
  for (const name of ["Grammar", "Vocab", "Kanji", "Reading", "Listening", "Exam"]) {
    const made = Model.addSection(notebook, name);
    notebook = made.notebook;
    sectionIds.push(made.id);
  }

  // A year of journal days.
  const journal = [];
  for (let day = 0; day < 365; day += 1) {
    const date = new Date(START + day * DAY).toISOString().slice(0, 10);
    const made = Model.journalPage(notebook, date, { now: START + day * DAY });
    notebook = made.notebook;
    journal.push(made.id);
    docs[made.id] = blocks(3 + Math.floor(random() * 6), random);
  }

  // Study plans.
  const plans = [];
  for (let number = 0; number < 15; number += 1) {
    const made = Model.addPage(notebook, { title: `Study plan ${number + 1}`, kind: "plan", now: at(number) });
    notebook = made.notebook;
    plans.push(made.id);
    for (let row = 0; row < 30; row += 1) {
      notebook = Model.addTask(notebook, made.id, {
        task: `${["Lesson", "Word list", "Kanji set", "Book"][row % 4]} ${row + 1}`,
        section: Model.PLAN_SECTIONS[row % Model.PLAN_SECTIONS.length],
        due: new Date(START + (row * 3 + number) * DAY).toISOString().slice(0, 10),
        status: Model.PLAN_STATUSES[row % 3]
      }, { now: at(number) }).notebook;
    }
  }

  // Everything else: pages in sections and under Pages, some inside others.
  const ordinary = [];
  let pictureAt = 0;
  const big = Model.addPage(notebook, { title: "Everything from the textbook", glyph: "本", now: at(1) });
  notebook = big.notebook;
  ordinary.push(big.id);
  docs[big.id] = blocks(bigBlocks, random);
  // One line near the end that appears nowhere else.
  const markerAt = Math.floor(bigBlocks * 0.98);
  docs[big.id].content[markerAt] = paragraph(text(FAR_MARKER));
  notebook = Model.setFavorite(notebook, big.id, true);
  while (journal.length + plans.length + ordinary.length < pages) {
    const number = ordinary.length;
    // Some inside another page, most in a section, the rest under Pages.
    const parentId = number > 20 && number % 5 === 0 ? ordinary[Math.floor(random() * Math.min(number, 400))]
      : number % 4 ? sectionIds[number % sectionIds.length] : null;
    const made = Model.addPage(notebook, {
      title: `${["Notes on", "Words from", "Questions about", "Practice:"][number % 4]} ${ENGLISH[number % ENGLISH.length].split(" ").slice(1, 4).join(" ")} ${number}`,
      glyph: number % 3 ? null : "日",
      parentId,
      now: at(number)
    });
    notebook = made.notebook;
    ordinary.push(made.id);
    // 300 pictures spread over 150 pages, two each.
    const own = number % 9 === 1 && pictureAt < pictureNames.length ? pictureNames.slice(pictureAt, (pictureAt += 2)) : [];
    docs[made.id] = blocks(8 + Math.floor(random() * 30), random, own);
  }
  // A few old pages in Trash.
  for (const id of ordinary.slice(-25)) notebook = Model.trash(notebook, id, { now: at(9999) });

  // Each page's text in its own file; the notebook keeps the rest, and
  // knows which pages have text, as Skoura's own saves keep it.
  const ids = Object.keys(notebook.pages);
  const pagesWithText = { ...notebook.pages };
  for (const id of ids) pagesWithText[id] = { ...notebook.pages[id], blank: !docs[id] || Model.isBlank(docs[id]) };
  notebook = { ...notebook, pages: pagesWithText };
  for (const id of ids) {
    const page = { ...notebook.pages[id], doc: docs[id] || Model.emptyDoc() };
    const clean = Model.normalisePage(page, { id, now: START });
    fs.writeFileSync(path.join(folder, "pages", `${id}.json`), JSON.stringify(clean));
  }
  notebook = Model.setLast(notebook, { kind: "page", id: big.id === ordinary[0] ? ordinary[1] : ordinary[0] });
  const kept = Model.normaliseNotebook(notebook, { now: START, withoutDocs: true }).notebook;
  fs.writeFileSync(path.join(folder, "notebook.json"), JSON.stringify(kept));
  return { bigId: big.id, bigTitle: "Everything from the textbook", markerAt, journal, plans, ordinary, pictureNames, pageCount: ids.length };
}

module.exports = { seedBigNotebook, blocks, sequence, FAR_MARKER };
