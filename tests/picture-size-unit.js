"use strict";

// The size a picture's file says it has, read from its header alone
// (src/shared/picture-size.js), for every kind Notes takes: PNG, JPEG (past
// its hidden data), GIF, BMP and the three kinds of WebP; anything else,
// cut short or empty reads as null; over 100 megapixels is too large.

const assert = require("node:assert/strict");
const PictureSize = require("../src/shared/picture-size.js");

const bytes = (...parts) => new Uint8Array(Buffer.concat(parts.map((part) => (Buffer.isBuffer(part) ? part : Buffer.from(part)))));
const u16be = (n) => Buffer.from([n >> 8, n & 255]);
const u16le = (n) => Buffer.from([n & 255, n >> 8]);
const u32be = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const i32le = (n) => { const b = Buffer.alloc(4); b.writeInt32LE(n); return b; };
const u24le = (n) => Buffer.from([n & 255, (n >> 8) & 255, (n >> 16) & 255]);
const same = (file, width, height, label) => assert.deepEqual(PictureSize.read(file), { width, height }, label);

const png = (w, h) => bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], u32be(13), "IHDR", u32be(w), u32be(h), [8, 6, 0, 0, 0]);
same(png(640, 480), 640, 480, "PNG");
same(png(20000, 20000), 20000, 20000, "a PNG that says it is huge");

// JPEG: APP0, then an APP1 of hidden data, a DHT (C4, not a frame), then SOF2.
const segment = (marker, body) => bytes([0xff, marker], u16be(body.length + 2), body);
const jpeg = (w, h) => bytes([0xff, 0xd8], segment(0xe0, Buffer.from("JFIF\0\x01\x01\0\0\x01\0\x01\0\0", "latin1")),
  segment(0xe1, Buffer.alloc(3000, 7)), segment(0xc4, Buffer.alloc(20, 1)), segment(0xc2, Buffer.concat([Buffer.from([8]), u16be(h), u16be(w), Buffer.from([3, 1, 0x11, 0])])));
same(jpeg(1234, 567), 1234, 567, "JPEG, past hidden data and a table");
assert.equal(PictureSize.read(jpeg(1, 1).subarray(0, 200)), null, "a JPEG cut before its frame");

same(bytes("GIF89a", u16le(300), u16le(200), [0, 0, 0]), 300, 200, "GIF");
same(bytes("BM", Buffer.alloc(12), i32le(40), i32le(800), i32le(-600), Buffer.alloc(8)), 800, 600, "BMP, drawn top down");
same(bytes("BM", Buffer.alloc(12), i32le(12), u16le(50), u16le(40), Buffer.alloc(8)), 50, 40, "an old BMP");

const riff = (kind, body) => bytes("RIFF", Buffer.alloc(4), "WEBP", kind, Buffer.alloc(4), body);
same(riff("VP8 ", Buffer.concat([Buffer.from([0, 0, 0, 0x9d, 0x01, 0x2a]), u16le(1024), u16le(768), Buffer.alloc(4)])), 1024, 768, "WebP (lossy)");
const w = 4000 - 1;
const h = 3000 - 1;
same(riff("VP8L", Buffer.from([0x2f, w & 255, ((w >> 8) & 0x3f) | ((h & 3) << 6), (h >> 2) & 255, (h >> 10) & 0x0f, 0, 0, 0, 0, 0, 0])), 4000, 3000, "WebP (lossless)");
same(riff("VP8X", Buffer.concat([Buffer.alloc(4), u24le(16383 - 1), u24le(9999 - 1), Buffer.alloc(4)])), 16383, 9999, "WebP (extended)");

for (const [label, file] of [
  ["text", bytes("not a picture at all, just words")],
  ["empty", new Uint8Array(0)],
  ["a PNG cut short", png(1, 1).subarray(0, 18)],
  ["a PNG of 0 x 0", png(0, 0)],
  ["not bytes", "a string"],
  ["nothing", null]
]) assert.equal(PictureSize.read(file), null, label);

assert.equal(PictureSize.tooLarge({ width: 10000, height: 10000 }), false, "100 megapixels exactly is fine");
assert.equal(PictureSize.tooLarge({ width: 10001, height: 10000 }), true, "over it is too large");
assert.equal(PictureSize.tooLarge(null), false, "an unread size is left to the main process");

process.stdout.write("Picture size tests passed.\n");
