"use strict";

// The いらすとや pictures ship scrambled. いらすとや's permission
// holds only while the app can't export or pass the pictures on, and plain
// image files in the install folder can be copied by anyone who opens it.
// So the build packs the pictures the app shows into one bundle
// (resources/pictures/irasutoya.skp) and scrambles each Skoura Book page,
// which has the pictures drawn in. Only Skoura reads them back, in memory: the
// main process serves pictures through its own skoura-picture: protocol
// (picture-store.js) and book pages as data URLs (reading-library.js). Nothing
// is written to disk unscrambled.
//
// This is a speed bump, not encryption. The way to unscramble ships inside
// the app, so a determined person with the app can still undo it. What it
// stops is the easy case: opening the install folder, or unpacking app.asar,
// and finding ready-to-use image files. docs/ASSET_PROVENANCE.md says so.
//
// Scrambling: AES-256-CTR with a fixed key, so the bytes look random (no PNG
// or JPEG signature survives). Each piece gets its own 16-byte counter start,
// the first 16 bytes of the SHA-256 of its plain bytes, which doubles as a
// check that it came back unchanged.
//
// Bundle layout: "SKPB", a version byte, the scrambled index's length (uint32,
// little-endian), the index's 16-byte counter start, the scrambled index
// (JSON: [{ file, offset, length, iv }], offsets counted from the end of the
// index), then every picture's scrambled bytes.
// One scrambled file (a Skoura Book page): "SKPF", its counter start, then the
// scrambled bytes.

const crypto = require("crypto");
const fs = require("fs");

const BUNDLE_MAGIC = Buffer.from("SKPB", "ascii");
const FILE_MAGIC = Buffer.from("SKPF", "ascii");
const VERSION = 1;
const KEY = crypto.createHash("sha256").update("Skoura picture scramble, version 1").digest();
const IV_BYTES = 16;
const BUNDLE_HEAD = BUNDLE_MAGIC.length + 1 + 4 + IV_BYTES;

function checkIv(plain) {
  return crypto.createHash("sha256").update(plain).digest().subarray(0, IV_BYTES);
}

// CTR mode is its own inverse: the same call scrambles and unscrambles.
function crypt(data, iv) {
  const cipher = crypto.createCipheriv("aes-256-ctr", KEY, iv);
  return Buffer.concat([cipher.update(data), cipher.final()]);
}

function scramble(plain) {
  const iv = checkIv(plain);
  return { iv, data: crypt(plain, iv) };
}

// The plain bytes, or null when they don't match their check.
function unscramble(data, iv) {
  const plain = crypt(data, iv);
  return checkIv(plain).equals(iv) ? plain : null;
}

// One file's bytes, scrambled with its own header.
function scrambleFile(plain) {
  const { iv, data } = scramble(plain);
  return Buffer.concat([FILE_MAGIC, iv, data]);
}

function isScrambledFile(buffer) {
  return Buffer.isBuffer(buffer) && buffer.length >= FILE_MAGIC.length + IV_BYTES
    && buffer.subarray(0, FILE_MAGIC.length).equals(FILE_MAGIC);
}

// A file's plain bytes: unscrambled when it is a scrambled file (null if it
// is damaged), unchanged when it never was scrambled.
function readableFile(buffer) {
  if (!isScrambledFile(buffer)) return buffer;
  const iv = buffer.subarray(FILE_MAGIC.length, FILE_MAGIC.length + IV_BYTES);
  return unscramble(buffer.subarray(FILE_MAGIC.length + IV_BYTES), iv);
}

// Writes a bundle of [{ file, data }] (file: "folder/name.png", data: the
// plain bytes) to target. Returns the number of pictures.
function writeBundle(target, pictures) {
  const seen = new Set();
  const index = [];
  const pieces = [];
  let offset = 0;
  [...pictures].sort((left, right) => (left.file < right.file ? -1 : left.file > right.file ? 1 : 0)).forEach(({ file, data }) => {
    if (typeof file !== "string" || !file || seen.has(file)) throw new Error(`Picture bundle: bad or repeated name ${JSON.stringify(file)}`);
    seen.add(file);
    const piece = scramble(data);
    index.push({ file, offset, length: piece.data.length, iv: piece.iv.toString("hex") });
    pieces.push(piece.data);
    offset += piece.data.length;
  });
  const scrambledIndex = scramble(Buffer.from(JSON.stringify(index), "utf8"));
  const head = Buffer.alloc(BUNDLE_HEAD);
  BUNDLE_MAGIC.copy(head, 0);
  head.writeUInt8(VERSION, BUNDLE_MAGIC.length);
  head.writeUInt32LE(scrambledIndex.data.length, BUNDLE_MAGIC.length + 1);
  scrambledIndex.iv.copy(head, BUNDLE_MAGIC.length + 5);
  const descriptor = fs.openSync(target, "w");
  try {
    [head, scrambledIndex.data, ...pieces].forEach((piece) => fs.writeSync(descriptor, piece));
  } finally {
    fs.closeSync(descriptor);
  }
  return index.length;
}

function readExactly(descriptor, length, position) {
  const buffer = Buffer.alloc(length);
  let done = 0;
  while (done < length) {
    const read = fs.readSync(descriptor, buffer, done, length - done, position + done);
    if (!read) throw new Error("Picture bundle: the file is cut short.");
    done += read;
  }
  return buffer;
}

// Opens a bundle for reading. Throws if it isn't one or its index is damaged.
// files(): the picture names; read(file): its plain bytes, or null when the
// bundle doesn't have it or the bytes don't match their check.
function openBundle(source) {
  const descriptor = fs.openSync(source, "r");
  try {
    const size = fs.fstatSync(descriptor).size;
    if (size < BUNDLE_HEAD) throw new Error("Picture bundle: the file is too small.");
    const head = readExactly(descriptor, BUNDLE_HEAD, 0);
    if (!head.subarray(0, BUNDLE_MAGIC.length).equals(BUNDLE_MAGIC)) throw new Error("Picture bundle: not a Skoura picture bundle.");
    if (head.readUInt8(BUNDLE_MAGIC.length) !== VERSION) throw new Error("Picture bundle: unknown version.");
    const indexLength = head.readUInt32LE(BUNDLE_MAGIC.length + 1);
    if (BUNDLE_HEAD + indexLength > size) throw new Error("Picture bundle: the index is cut short.");
    const indexBytes = unscramble(readExactly(descriptor, indexLength, BUNDLE_HEAD), head.subarray(BUNDLE_MAGIC.length + 5));
    if (!indexBytes) throw new Error("Picture bundle: the index is damaged.");
    const dataStart = BUNDLE_HEAD + indexLength;
    const entries = new Map();
    JSON.parse(indexBytes.toString("utf8")).forEach((entry) => {
      const valid = entry && typeof entry.file === "string" && Number.isSafeInteger(entry.offset) && Number.isSafeInteger(entry.length)
        && entry.offset >= 0 && entry.length >= 0 && dataStart + entry.offset + entry.length <= size && /^[0-9a-f]{32}$/.test(entry.iv);
      if (!valid) throw new Error("Picture bundle: the index is damaged.");
      entries.set(entry.file, entry);
    });
    let open = true;
    return {
      files: () => [...entries.keys()].sort(),
      has: (file) => entries.has(file),
      read(file) {
        const entry = entries.get(file);
        if (!entry || !open) return null;
        return unscramble(readExactly(descriptor, entry.length, dataStart + entry.offset), Buffer.from(entry.iv, "hex"));
      },
      close() {
        if (!open) return;
        open = false;
        fs.closeSync(descriptor);
      }
    };
  } catch (error) {
    fs.closeSync(descriptor);
    throw error;
  }
}

// Picture signatures that must never appear in shipped scrambled bytes: PNG's
// header, its first and last chunks, and the JPEG JFIF and Exif headers. Each
// is at least 6 bytes long, so random-looking bytes don't hit one by chance
// (a 4-byte pattern would turn up about once in 4 GB). Used by the tests and
// verify-installer.js.
const SIGNATURES = Object.freeze([
  ["PNG header", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
  ["PNG IHDR chunk", Buffer.from([0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52])],
  ["PNG IEND chunk", Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82])],
  ["JPEG JFIF header", Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00])],
  ["JPEG Exif header", Buffer.from([0x45, 0x78, 0x69, 0x66, 0x00, 0x00])]
]);

// The signatures found in a buffer, by name.
function pictureSignatures(buffer) {
  return SIGNATURES.filter(([, signature]) => buffer.includes(signature)).map(([name]) => name);
}

// The same for a file of any size, read in pieces that overlap by enough to
// catch a signature split across two reads.
function fileSignatures(file) {
  const found = new Set();
  const overlap = 16;
  const size = 8 * 1024 * 1024;
  const descriptor = fs.openSync(file, "r");
  try {
    const chunk = Buffer.alloc(size);
    let tail = Buffer.alloc(0);
    let position = 0;
    for (;;) {
      const read = fs.readSync(descriptor, chunk, 0, size, position);
      if (!read) break;
      const window = Buffer.concat([tail, chunk.subarray(0, read)]);
      pictureSignatures(window).forEach((name) => found.add(name));
      tail = Buffer.from(window.subarray(Math.max(0, window.length - overlap)));
      position += read;
    }
  } finally {
    fs.closeSync(descriptor);
  }
  return [...found];
}

module.exports = {
  BUNDLE_MAGIC,
  FILE_MAGIC,
  scrambleFile,
  isScrambledFile,
  readableFile,
  writeBundle,
  openBundle,
  pictureSignatures,
  fileSignatures
};
