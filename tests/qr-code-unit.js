"use strict";

// Skoura's QR encoder (src/shared/qr-code.js). Its output was checked on
// 1 December 2026 by decoding it with jsQR, an independent decoder: codes of
// every version from 1 to 10, and the code on a drawn certificate, all read
// back exactly. These fingerprints pin that checked output, so any change to
// the encoder shows up here; check a new output the same way before
// updating them.

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const qr = require("../src/shared/qr-code.js");
const certificate = require("../src/shared/certificate.js");

const fingerprint = (matrix) => crypto.createHash("sha256").update(matrix.map((row) => row.map((on) => (on ? "1" : "0")).join("")).join("\n")).digest("hex");
const url = "https://skoura-certify.skoura-certify.workers.dev/verify/SK-N5-7F3A-29C1-K8QZ-M4TD";

const code = qr.encode(url);
assert.equal(code.length, 37, "a verify address is a version 5 code (37 modules)");
assert.equal(fingerprint(code), "6916235fd2c9bd3f7f59d3dfc7b90709b09badb82b8c719a95e27fba3879d72a");
assert.equal(fingerprint(qr.encode("Hello, Skoura!")), "c1d35313704072c1767702b1e63bb02e4efac9624c6ba5f97e53c3bb5b68e827");

// The three finder patterns are where a reader looks for them.
const finderAt = (matrix, left, top) => {
  for (let dy = 0; dy < 7; dy += 1) {
    for (let dx = 0; dx < 7; dx += 1) {
      const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
      if (matrix[top + dy][left + dx] !== (ring !== 2)) return false;
    }
  }
  return true;
};
assert.ok(finderAt(code, 0, 0) && finderAt(code, 30, 0) && finderAt(code, 0, 30), "finder patterns in three corners");
// The timing pattern alternates between them.
for (let i = 8; i < 29; i += 1) assert.equal(code[6][i], i % 2 === 0);
// The dark module.
assert.equal(code[37 - 8][8], true);

// Longer text grows the version; too long is refused.
assert.equal(qr.encode("x".repeat(200)).length, 10 * 4 + 17);
assert.throws(() => qr.encode("x".repeat(300)), /Too long/);

// On the certificate: only with a public page, as path data.
const credential = { id: "SK-N5-7F3A-29C1-K8QZ-M4TD", name: "Aiko Tanaka", issued: "2026-12-01", distinction: false, published: true };
const base = "https://skoura-certify.skoura-certify.workers.dev/verify/";
assert.ok(certificate.svg(credential, { verifyBase: base }).includes(qr.pathData(code)), "the certificate carries its verify address's code");
assert.ok(!certificate.svg({ ...credential, published: false }, { verifyBase: base }).includes("Scan to check"), "no code without a public page");

console.log("QR code tests passed.");
