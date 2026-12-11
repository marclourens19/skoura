(function initPictureSize(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PictureSize = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // How big a picture says it is, read from its file's header alone, before
  // anything decodes it. A small file can hold an enormous picture (a 48 KB
  // PNG of 20,000 x 20,000 takes 1.7 GB to decode), so Notes reads the size
  // first and refuses a picture over 100 megapixels unread: in the page,
  // before it turns and shrinks a picture, and again in the main process,
  // before it keeps one.
  //
  // read(bytes) -> { width, height } for a PNG, JPEG, GIF, BMP or WebP file
  // (bytes: a Uint8Array or Buffer), or null when the header can't be read.

  const MAX_PIXELS = 100 * 1000 * 1000;
  const TOO_LARGE = "That picture is too large to add (over 100 megapixels).";

  const ascii = (bytes, from, to) => String.fromCharCode(...bytes.subarray(from, to));
  const u16be = (bytes, at) => (bytes[at] << 8) | bytes[at + 1];
  const u16le = (bytes, at) => bytes[at] | (bytes[at + 1] << 8);
  const u24le = (bytes, at) => bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16);
  const u32be = (bytes, at) => ((bytes[at] << 24) >>> 0) + ((bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]);
  const i32le = (bytes, at) => bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16) | (bytes[at + 3] << 24);

  const isPng = (bytes) => bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isJpeg = (bytes) => bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

  function png(bytes) {
    if (bytes.length < 24 || ascii(bytes, 12, 16) !== "IHDR") return null;
    return { width: u32be(bytes, 16), height: u32be(bytes, 20) };
  }

  // The first start-of-frame segment (SOF0 to SOF15, but not DHT, JPG or
  // DAC, which share the range) holds the size.
  function jpeg(bytes) {
    let at = 2;
    while (at + 9 < bytes.length) {
      if (bytes[at] !== 0xff) return null;
      const marker = bytes[at + 1];
      if (marker === 0xff) {
        at += 1;
        continue;
      }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        at += 2;
        continue;
      }
      const length = u16be(bytes, at + 2);
      if (length < 2) return null;
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { width: u16be(bytes, at + 7), height: u16be(bytes, at + 5) };
      }
      if (marker === 0xd9 || marker === 0xda) return null;
      at += 2 + length;
    }
    return null;
  }

  function gif(bytes) {
    if (bytes.length < 10 || !/^GIF8[79]a$/.test(ascii(bytes, 0, 6))) return null;
    return { width: u16le(bytes, 6), height: u16le(bytes, 8) };
  }

  function bmp(bytes) {
    if (bytes.length < 26 || ascii(bytes, 0, 2) !== "BM") return null;
    const header = i32le(bytes, 14);
    if (header === 12) return { width: u16le(bytes, 18), height: u16le(bytes, 20) };
    if (header < 40) return null;
    return { width: Math.abs(i32le(bytes, 18)), height: Math.abs(i32le(bytes, 22)) };
  }

  function webp(bytes) {
    if (bytes.length < 30 || ascii(bytes, 0, 4) !== "RIFF" || ascii(bytes, 8, 12) !== "WEBP") return null;
    const kind = ascii(bytes, 12, 16);
    if (kind === "VP8 ") return { width: u16le(bytes, 26) & 0x3fff, height: u16le(bytes, 28) & 0x3fff };
    if (kind === "VP8L") {
      const [b0, b1, b2, b3] = bytes.subarray(21, 25);
      return { width: 1 + (((b1 & 0x3f) << 8) | b0), height: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)) };
    }
    if (kind === "VP8X") return { width: 1 + u24le(bytes, 24), height: 1 + u24le(bytes, 27) };
    return null;
  }

  function read(bytes) {
    if (!bytes || typeof bytes.length !== "number" || !(bytes instanceof Uint8Array)) return null;
    const size = isPng(bytes) ? png(bytes) : isJpeg(bytes) ? jpeg(bytes) : gif(bytes) || bmp(bytes) || webp(bytes);
    return size && size.width > 0 && size.height > 0 ? size : null;
  }

  const tooLarge = (size) => Boolean(size) && size.width * size.height > MAX_PIXELS;

  return Object.freeze({ MAX_PIXELS, TOO_LARGE, read, tooLarge, isPng, isJpeg });
});
