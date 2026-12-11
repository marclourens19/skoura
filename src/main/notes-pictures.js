"use strict";

// The learner's own pictures in notes: what the main process does with one
// before it is kept, and the skoura-note-file: protocol that shows it.
//
// Every picture is decoded and encoded again here, whatever the page sent:
// only the pixels survive, so where a photo was taken, the camera and any
// other hidden data are gone, and a file that isn't really a picture is
// refused. A picture is at most 20 MB in and at most 2,400 px on its long
// side once kept. Its size is read from the file's header before anything
// is decoded (src/shared/picture-size.js): a small file can hold a picture
// so large that decoding it would take gigabytes, so one over 100
// megapixels is refused unread. It is named by the SHA-256 of what is kept, so the same
// picture is stored once however many pages show it.
//
// The protocol is registered on the main window's session (and, once it
// exists, the Notes window's own) and nowhere else. It reads only names of
// that shape from the notes' attachments folder, and answers with
// "Cache-Control: no-store" so Chromium keeps no copy on disk.

const crypto = require("crypto");
const path = require("path");
const PictureSize = require("../shared/picture-size.js");

const SCHEME = "skoura-note-file";
const HOST = "pictures";
const MAX_IN_BYTES = 20 * 1024 * 1024;
const LONG_SIDE = 2400;
const JPEG_QUALITY = 86;
// A screenshot stays a PNG unless that would be bigger than this.
const MAX_PNG_BYTES = 6 * 1024 * 1024;
const NAME = /^[0-9a-f]{64}\.(png|jpg)$/;
const TYPES = Object.freeze({ png: "image/png", jpg: "image/jpeg" });

const { MAX_PIXELS, isPng, isJpeg } = PictureSize;
const headerSize = PictureSize.read;

// bytes in (a Buffer or Uint8Array): { ok, name, bytes, width, height }, or
// { ok: false, error } for something that isn't a picture Skoura can keep.
function preparePicture(input, { nativeImage }) {
  if (!(input instanceof Uint8Array) || !input.length) return { ok: false, error: "That isn't a picture." };
  if (input.length > MAX_IN_BYTES) return { ok: false, error: "That picture is bigger than 20 MB." };
  const bytes = Buffer.from(input.buffer, input.byteOffset, input.length);
  const png = isPng(bytes);
  if (!png && !isJpeg(bytes)) return { ok: false, error: "Skoura can add PNG and JPEG pictures." };
  const said = headerSize(bytes);
  if (!said || !said.width || !said.height) return { ok: false, error: "That picture can't be read." };
  if (PictureSize.tooLarge(said)) return { ok: false, error: PictureSize.TOO_LARGE };
  let image = nativeImage.createFromBuffer(bytes);
  if (image.isEmpty()) return { ok: false, error: "That picture can't be read." };
  let { width, height } = image.getSize();
  if (!width || !height) return { ok: false, error: "That picture can't be read." };
  if (Math.max(width, height) > LONG_SIDE) {
    image = width >= height
      ? image.resize({ width: LONG_SIDE, quality: "best" })
      : image.resize({ height: LONG_SIDE, quality: "best" });
    ({ width, height } = image.getSize());
  }
  let out = png ? image.toPNG() : null;
  let type = "png";
  if (!out || out.length > MAX_PNG_BYTES) {
    out = image.toJPEG(JPEG_QUALITY);
    type = "jpg";
  }
  if (!out?.length) return { ok: false, error: "That picture can't be read." };
  const name = `${crypto.createHash("sha256").update(out).digest("hex")}.${type}`;
  return { ok: true, name, bytes: out, width, height };
}

// Whether `bytes` could be a picture preparePicture kept, as a backup's
// pictures are checked before a restore keeps them (notes-store.js
// checkBundle): a PNG or JPEG, as `type` ("png" or "jpg") says, of at most
// LONG_SIDE px a side, holding nothing but the picture. Its own encoder
// writes only the pixels, a JPEG's JFIF header and at most a colour
// profile; text, a photo's hidden data (Exif, XMP), comments and anything
// after the picture's end are refused, so a crafted backup can't bring in
// what adding a picture would have taken out, nor a picture too big to draw.
const PNG_CHUNKS = new Set(["IHDR", "PLTE", "tRNS", "IDAT", "IEND", "sRGB", "gAMA", "cHRM", "iCCP", "pHYs", "sBIT"]);
const MAX_PROFILE_BYTES = 64 * 1024;
const MAX_SCANS = 16;

function pngHoldsOnlyPicture(bytes) {
  let at = 8;
  let first = true;
  while (at + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(at);
    const type = bytes.toString("latin1", at + 4, at + 8);
    const end = at + 12 + length;
    if (end > bytes.length || !PNG_CHUNKS.has(type) || (first && type !== "IHDR")) return false;
    if (type === "iCCP" && length > MAX_PROFILE_BYTES) return false;
    first = false;
    if (type === "IEND") return end === bytes.length;
    at = end;
  }
  return false;
}

function jpegHoldsOnlyPicture(bytes) {
  let at = 2;
  let frames = 0;
  let scans = 0;
  while (at + 1 < bytes.length) {
    if (bytes[at] !== 0xff) return false;
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at += 1;
      continue;
    }
    if (marker === 0xd9) return at + 2 === bytes.length && frames === 1 && scans > 0;
    if (at + 4 > bytes.length) return false;
    const length = bytes.readUInt16BE(at + 2);
    const body = at + 4;
    const end = at + 2 + length;
    if (length < 2 || end > bytes.length) return false;
    if (marker === 0xe0) {
      const label = bytes.toString("latin1", body, Math.min(body + 5, end));
      if (label !== "JFIF\0" && label !== "JFXX\0") return false;
    } else if (marker === 0xe2) {
      if (bytes.toString("latin1", body, Math.min(body + 12, end)) !== "ICC_PROFILE\0") return false;
    } else if (marker >= 0xc0 && marker <= 0xc2) {
      frames += 1;
      if (frames > 1) return false;
    } else if (marker === 0xda) {
      scans += 1;
      if (scans > MAX_SCANS || !frames) return false;
      // The scan's coded data runs to the next marker that isn't a
      // stuffed 0xFF 0x00 or a restart (0xD0 to 0xD7).
      at = end;
      while (at + 1 < bytes.length && !(bytes[at] === 0xff && bytes[at + 1] !== 0 && (bytes[at + 1] < 0xd0 || bytes[at + 1] > 0xd7))) at += 1;
      continue;
    } else if (marker !== 0xdb && marker !== 0xc4 && marker !== 0xdd) {
      return false;
    }
    at = end;
  }
  return false;
}

function isKeptPicture(input, type) {
  if (!(input instanceof Uint8Array) || !input.length || input.length > MAX_IN_BYTES) return false;
  const bytes = Buffer.from(input.buffer, input.byteOffset, input.length);
  const said = headerSize(bytes);
  if (!said || !said.width || !said.height || Math.max(said.width, said.height) > LONG_SIDE) return false;
  if (type === "png") return isPng(bytes) && pngHoldsOnlyPicture(bytes);
  if (type === "jpg") return isJpeg(bytes) && jpegHoldsOnlyPicture(bytes);
  return false;
}

// The picture name a skoura-note-file: address asks for, or "".
function nameFromUrl(address) {
  let url;
  try {
    url = new URL(address);
  } catch {
    return "";
  }
  if (url.protocol !== `${SCHEME}:` || url.hostname !== HOST || url.search || url.hash) return "";
  const name = url.pathname.replace(/^\//, "");
  return NAME.test(name) ? name : "";
}

// The protocol handler. read(name) -> a promise of the bytes, or null.
function noteFileResponder(read) {
  const missing = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  return async (request) => {
    const name = request.method === "GET" ? nameFromUrl(request.url) : "";
    if (!name) return missing();
    const data = await Promise.resolve(read(name)).catch(() => null);
    if (!data) return missing();
    return new Response(data, {
      status: 200,
      headers: {
        "Content-Type": TYPES[path.extname(name).slice(1)],
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });
  };
}

module.exports = { SCHEME, HOST, NAME, MAX_IN_BYTES, MAX_PIXELS, LONG_SIDE, headerSize, preparePicture, isKeptPicture, nameFromUrl, noteFileResponder };
