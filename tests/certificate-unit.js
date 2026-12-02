"use strict";

// A Skoura certificate in the app (src/shared/certificate.js): the name rule,
// the offline signature check, and the drawn certificate.

const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const certificate = require("../src/shared/certificate.js");
const keys = require("../src/shared/certificate-keys.js");

(async () => {
  // The name rule matches the server's (skoura-certify src/credential.js).
  for (const ok of ["Aiko Tanaka", "Seán O'Brien", "Mary-Jane Smith", "J. R. R. Tolkien", "田中 愛子", "ジョン・スミス", "Zoë Ångström", "Nguyễn Văn An"]) {
    assert.equal(certificate.cleanName(ok), ok, ok);
  }
  for (const bad of ["A", "<script>alert(1)</script>", "Robert'); DROP TABLE x;--", "https://evil.example", "Bob‮evil", "Name 2", "a".repeat(81), "Anne--Marie", 42, null]) {
    assert.equal(certificate.cleanName(bad), null, String(bad));
  }
  assert.equal(certificate.cleanName("  José   Márquez "), "José Márquez");

  // A real signature checks offline; any change breaks it.
  const pair = await webcrypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const x = (await webcrypto.subtle.exportKey("jwk", pair.publicKey)).x;
  const credential = { v: 1, type: "skoura-certificate", id: "SK-N5-7F3A-29C1-K8QZ-M4TD", name: "Aiko Tanaka", level: "N5", title: "Certificate in Japanese · Beginner · CEFR A1 · JLPT N5 content", issued: "2026-12-01", distinction: true, scores: { knowledge: 120, listening: 60, total: 180 }, published: true, kid: "ktest" };
  const signed = certificate.canonicalJson(credential);
  const signature = Buffer.from(await webcrypto.subtle.sign({ name: "Ed25519" }, pair.privateKey, new TextEncoder().encode(signed))).toString("base64url");
  const record = { credential, signed, signature, kid: "ktest", savedAt: 1 };
  const testKeys = [{ kid: "ktest", x }];
  assert.equal(await certificate.verify(record, testKeys, webcrypto.subtle), true);
  const forged = certificate.canonicalJson({ ...credential, name: "Someone Else" });
  assert.equal(await certificate.verify({ ...record, signed: forged, credential: undefined }, testKeys, webcrypto.subtle), false, "a changed record fails");
  assert.equal(certificate.normaliseRecord({ ...record, credential: { ...credential, name: "Someone Else" } }), null, "what is shown must be what was signed");
  assert.equal(await certificate.verify(record, keys.KEYS, webcrypto.subtle), false, "an unknown key ID fails");

  // The app's published key is a real Ed25519 public key.
  assert.equal(keys.KEYS.length >= 1, true);
  for (const key of keys.KEYS) await webcrypto.subtle.importKey("jwk", { kty: "OKP", crv: "Ed25519", x: key.x }, { name: "Ed25519" }, false, ["verify"]);
  assert.match(keys.VERIFY_BASE, /^https:\/\/[a-z0-9.-]+\/verify\/$/);

  // The drawing: escaped text, distinction only when earned, no score, and
  // the honest line about the name.
  const art = certificate.svg({ ...credential, name: "A <b>&\" name" }, { verifyBase: keys.VERIFY_BASE });
  assert.ok(art.includes("A &lt;b&gt;&amp;&quot; name"));
  assert.ok(!art.includes("<b>"));
  assert.ok(art.includes("Awarded with distinction"));
  const words = (art.match(/<text[^>]*>[^<]*<\/text>/g) || []).map((node) => node.replace(/<[^>]+>/g, "")).join(" ");
  assert.ok(!/\b(180|120|60)\b|score|point/i.test(words), "no score on the certificate");
  assert.ok(art.includes("identity not verified"));
  assert.ok(art.includes("SK-N5-7F3A-29C1-K8QZ-M4TD"));
  assert.ok(art.includes("1 December 2026"));
  assert.ok(!certificate.svg({ ...credential, distinction: false }).includes("distinction"));
  assert.ok(certificate.svg({ ...credential, published: false }).includes("has no public page"));

  console.log("Certificate tests passed.");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
