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

  // The same cases as skoura-certify's test/break-it.test.js:
  // names that look empty (Hangul fillers), joiners and variation selectors,
  // marks with no letter under them, and marks piled into a smear.
  for (const bad of [
    "\u3164\u3164", "\u115F\u1160", "\uFFA0\uFFA0", "Ann\u3164Lee", "Ann\u115FLee",
    "Ann\u034FLee", "Ann\u17B4Lee", "辻\uFE00太郎", "辻\u{E0100}太郎", "Ann\u180BLee",
    "\u0301Ann", "\u0301\u0301", "\u0301\u0301\u0301\u0301", "Ann \u0301Lee", "Ann-\u0301Lee",
    `Z${"\u0336\u0337\u0338\u0335\u0334".repeat(3)}oe`, `Ann${"\u0300".repeat(6)}`
  ]) assert.equal(certificate.cleanName(bad), null, JSON.stringify(bad));
  assert.equal(certificate.cleanName(`Ann${"\u0300".repeat(5)}`), `An\u01F9${"\u0300".repeat(4)}`, "four marks on one letter is the most");
  for (const ok of [
    "Nguye\u0302\u0303n Va\u0306n An", "देवनागरी नाम", "สมชาย ใจดี", "ราชันย์ แก้วกล้า", "محمد علي", "דוד כהן",
    "Ελένη Παπαδοπούλου", "Иван Петров", "김민준", "Ṭhích Nhất Hạnh"
  ]) assert.equal(certificate.cleanName(ok), ok.normalize("NFC"), ok);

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

  // ---- Two formats ----------------------

  // An old certificate ("Certificate in Japanese", SK-N5-) is drawn exactly as
  // Skoura 0.2.2 drew it: the fixtures were saved from 0.2.2's code.
  const fs = require("node:fs");
  const path = require("node:path");
  const fixture = (name) => fs.readFileSync(path.join(__dirname, "fixtures", `certificate-v1-${name}.svg`), "utf8").replace(/\r\n/g, "\n");
  const icon = { iconUrl: "../assets/app/app-icon-32.png", verifyBase: "https://skoura.app/verify/" };
  assert.equal(certificate.svg(credential, icon), fixture("published-distinction"), "v1 drawn exactly as in 0.2.2");
  assert.equal(certificate.svg({ ...credential, published: false, distinction: false, name: "田中 愛子" }, icon), fixture("app-only"));
  assert.equal(certificate.svg({ ...credential, name: "Maximiliana Alexandrina Wolfeschlegelsteinhausen-Bergerdorff" }, {}), fixture("long-name-no-options"));

  // A new certificate: Skoura Japanese Proficiency, SJP-5, SJP5-.
  const v2 = { v: 2, type: "skoura-certificate", id: "SJP5-7F3A-29C1-K8QZ-M4TD", name: "Aiko Tanaka", level: "SJP-5", title: "Skoura Japanese Proficiency · SJP-5 · Beginner", issued: "2026-12-04", distinction: true, scores: { knowledge: 120, listening: 60, total: 180 }, published: true, kid: "ktest" };
  const v2signed = certificate.canonicalJson(v2);
  const v2signature = Buffer.from(await webcrypto.subtle.sign({ name: "Ed25519" }, pair.privateKey, new TextEncoder().encode(v2signed))).toString("base64url");
  const v2record = { credential: v2, signed: v2signed, signature: v2signature, kid: "ktest", savedAt: 2 };
  assert.equal(await certificate.verify(v2record, testKeys, webcrypto.subtle), true, "a v2 certificate checks offline");
  assert.equal(certificate.normaliseRecord(v2record).credential.id, v2.id);
  const drawn = certificate.svg(v2, icon);
  const text = (art) => (art.match(/<text[^>]*>[^<]*<\/text>/g) || []).map((node) => node.replace(/<[^>]+>/g, "")).join(" | ");
  for (const words of ["Skoura Japanese Proficiency", "SJP-5 · Beginner", "日本語 合格証書", "has passed the SJP-5 examination of Skoura Japanese Proficiency,",
    "SJP-5 covers material typically studied for the JLPT N5. Independent of, and not a substitute for, the JLPT.", "SJP5-7F3A-29C1-K8QZ-M4TD", "合", "格", "4 December 2026", "Awarded with distinction"]) {
    assert.ok(text(drawn).includes(words), words);
  }
  for (const gone of ["CEFR", "Certificate in Japanese", "修", "Course content follows", "completed the Skoura Japanese Course"]) assert.ok(!text(drawn).includes(gone), gone);
  assert.ok(drawn.includes('aria-label="Skoura Japanese Proficiency certificate, SJP-5, for Aiko Tanaka"'));
  assert.ok(drawn.includes("skoura.app/verify/SJP5-7F3A-29C1-K8QZ-M4TD"), "the verify address on v2 too");
  assert.ok(!/\b(180|120|60)\b|score|point/i.test(text(drawn)), "no score on a v2 certificate");
  // The approved design, exactly (saved when it was approved).
  const approved = fs.readFileSync(path.join(__dirname, "fixtures", "certificate-v2-approved.svg"), "utf8").replace(/\r\n/g, "\n");
  const approvedIcon = "data:image/png;base64," + fs.readFileSync(path.join(__dirname, "..", "assets", "app", "app-icon-32.png")).toString("base64");
  assert.equal(certificate.svg({ ...v2, id: "SJP5-7K3M-Q9TD-2XHF-8PRW", name: "Hana Example", scores: {}, kid: "k1" }, { iconUrl: approvedIcon, verifyBase: "https://skoura.app/verify/" }), approved, "v2 is the approved design");
  // The claim preview has no version: it is drawn as what this app claims.
  assert.equal(certificate.FORMAT, 2);
  assert.equal(certificate.TERMS_VERSION, "certificate-2");
  assert.ok(text(certificate.svg({ id: "SJP5-XXXX-XXXX-XXXX-XXXX", name: "Your name", issued: "2026-12-04", distinction: false, published: false })).includes("SJP-5 · Beginner"));

  // A record is kept only as its own format: version, ID, level and title agree.
  assert.equal(certificate.recordFormat(credential), 1);
  assert.equal(certificate.recordFormat(v2), 2);
  const mixes = {
    "v2 with an SK-N5 ID": { ...v2, id: "SK-N5-7F3A-29C1-K8QZ-M4TD" },
    "v1 with an SJP5 ID": { ...credential, id: "SJP5-7F3A-29C1-K8QZ-M4TD" },
    "v2 with the v1 title": { ...v2, title: credential.title },
    "v1 with the v2 title": { ...credential, title: v2.title },
    "v2 at level N5": { ...v2, level: "N5" },
    "v1 at level SJP-5": { ...credential, level: "SJP-5" },
    "version 3": { ...v2, v: 3 },
    "version as text": { ...v2, v: "2" },
    "another type": { ...v2, type: "skoura-diploma" },
    "a lowercase ID": { ...v2, id: v2.id.toLowerCase() }
  };
  for (const [what, mixed] of Object.entries(mixes)) {
    assert.equal(certificate.recordFormat(mixed), 0, what);
    const mixedSigned = certificate.canonicalJson(mixed);
    const mixedSignature = Buffer.from(await webcrypto.subtle.sign({ name: "Ed25519" }, pair.privateKey, new TextEncoder().encode(mixedSigned))).toString("base64url");
    const mixedRecord = { credential: mixed, signed: mixedSigned, signature: mixedSignature, kid: "ktest" };
    assert.equal(certificate.normaliseRecord(mixedRecord), null, `${what}: never kept`);
    assert.equal(await certificate.verify(mixedRecord, testKeys, webcrypto.subtle), false, `${what}: never shown, even signed`);
  }

  // The app's preload turns the pages' test hooks off, so the
  // app itself can never be told to trust another key
  // (tests/certification-e2e.js checks what the hooks then do).
  const preload = require("node:fs").readFileSync(require("node:path").join(__dirname, "../src/main/preload.js"), "utf8");
  assert.match(preload.slice(preload.indexOf('exposeInMainWorld("desktop"')), /^\s{2}noTestHooks: true,$/m, "the app's preload sets desktop.noTestHooks");

  console.log("Certificate tests passed.");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
