"use strict";

// The scrambled いらすとや pictures (src/main/picture-bundle.js), the store and
// skoura-picture: protocol that serve them (src/main/picture-store.js), and
// the build staging (scripts/lib/protected-assets.js). Every check passes with
// the git-ignored picture folder and Reading library present or missing; with
// them present, the real pictures are bundled too.

const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const zlib = require("zlib");
const bundleModule = require("../src/main/picture-bundle");
const { writeBundle, openBundle, scrambleFile, isScrambledFile, readableFile, pictureSignatures, fileSignatures } = bundleModule;
const { bundlePathFor, createPictureStore, fileFromUrl, pictureResponder } = require("../src/main/picture-store");
const { createReadingLibrary } = require("../src/main/reading-library");
const protectedAssets = require("../scripts/lib/protected-assets");
const pictureScript = require("../scripts/pictures");

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "skoura-picture-bundle-"));
const sha256 = (data) => crypto.createHash("sha256").update(data).digest("hex");

// A small real PNG and a JFIF JPEG header, so the signature checks have
// something true to find.
function png(seed) {
  const chunk = (type, data) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32 ? zlib.crc32(body) : 0);
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(2, 0);
  header.writeUInt32BE(2, 4);
  header[8] = 8;
  header[9] = 2;
  const pixels = zlib.deflateSync(Buffer.from([0, seed, 0, 0, 0, 0, 0, 0, seed, 0, 0, 0, 0, 0]));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header), chunk("IDAT", pixels), Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82])]);
}
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]), crypto.randomBytes(500), Buffer.from([0xff, 0xd9])]);

try {
  // The signatures are found in plain pictures.
  assert.ok(pictureSignatures(png(1)).includes("PNG header"), "a PNG is recognised");
  assert.ok(pictureSignatures(png(1)).includes("PNG IHDR chunk"));
  assert.ok(pictureSignatures(png(1)).includes("PNG IEND chunk"));
  assert.ok(pictureSignatures(jpeg).includes("JPEG JFIF header"), "a JPEG is recognised");
  assert.deepEqual(pictureSignatures(crypto.randomBytes(4096)), []);

  // A bundle: no signature left, every picture comes back byte for byte.
  const pictures = [
    { file: "apple/fruit_apple.png", data: png(1) },
    { file: "deck/tamanegi_onion+(1).png", data: png(2) },
    { file: "kanji/photo.jpg", data: jpeg }
  ];
  const bundlePath = path.join(temp, "test.skp");
  assert.equal(writeBundle(bundlePath, pictures), 3);
  const raw = fs.readFileSync(bundlePath);
  assert.deepEqual(pictureSignatures(raw), [], "the bundle has no PNG or JPEG signature");
  assert.deepEqual(fileSignatures(bundlePath), []);
  assert.ok(!raw.includes(Buffer.from("fruit_apple", "ascii")), "the picture names are scrambled too");
  const bundle = openBundle(bundlePath);
  assert.deepEqual(bundle.files(), pictures.map((picture) => picture.file).sort());
  pictures.forEach(({ file, data }) => assert.ok(bundle.read(file).equals(data), `${file} comes back unchanged`));
  assert.equal(bundle.read("missing.png"), null);
  bundle.close();
  assert.equal(bundle.read("apple/fruit_apple.png"), null, "a closed bundle reads nothing");
  assert.throws(() => writeBundle(path.join(temp, "twice.skp"), [pictures[0], pictures[0]]), /repeated/);

  // fileSignatures finds a signature split across its read windows.
  {
    const big = Buffer.concat([crypto.randomBytes(8 * 1024 * 1024 - 3), png(3)]);
    fs.writeFileSync(path.join(temp, "split.bin"), big);
    assert.ok(fileSignatures(path.join(temp, "split.bin")).includes("PNG header"), "a signature across two reads is found");
  }

  // Damage: a changed picture reads as missing; a damaged index, a cut
  // file or another file is refused.
  {
    const damaged = Buffer.from(raw);
    damaged[damaged.length - 5] ^= 0xff;
    fs.writeFileSync(path.join(temp, "damaged.skp"), damaged);
    const opened = openBundle(path.join(temp, "damaged.skp"));
    const results = opened.files().map((file) => opened.read(file));
    assert.equal(results.filter((data) => data === null).length, 1, "the changed picture reads as missing, the others still work");
    opened.close();
    const badIndex = Buffer.from(raw);
    badIndex[30] ^= 0xff;
    fs.writeFileSync(path.join(temp, "bad-index.skp"), badIndex);
    assert.throws(() => openBundle(path.join(temp, "bad-index.skp")), /damaged/);
    fs.writeFileSync(path.join(temp, "short.skp"), raw.subarray(0, raw.length - 10));
    assert.throws(() => openBundle(path.join(temp, "short.skp")), /damaged|cut short/);
    fs.writeFileSync(path.join(temp, "not.skp"), png(4));
    assert.throws(() => openBundle(path.join(temp, "not.skp")), /not a Skoura picture bundle/);
  }

  // One scrambled file (a Skoura Book page).
  {
    const scrambled = scrambleFile(jpeg);
    assert.ok(isScrambledFile(scrambled));
    assert.deepEqual(pictureSignatures(scrambled), [], "a scrambled page has no JPEG header");
    assert.ok(readableFile(scrambled).equals(jpeg));
    assert.ok(readableFile(jpeg).equals(jpeg), "a file that never was scrambled passes through");
    const broken = Buffer.from(scrambled);
    broken[broken.length - 1] ^= 1;
    assert.equal(readableFile(broken), null, "a damaged page reads as missing");
  }

  // The store: the installed app reads only its bundle; development reads
  // SKOURA_PICTURE_BUNDLE or the folder.
  assert.equal(bundlePathFor({ isPackaged: true, resourcesPath: "R", environment: { SKOURA_PICTURE_BUNDLE: "x" } }), path.join("R", "pictures", "irasutoya.skp"), "the installed app ignores the variable");
  assert.equal(bundlePathFor({ isPackaged: false, resourcesPath: "R", environment: {} }), "");
  assert.equal(bundlePathFor({ isPackaged: false, resourcesPath: "R", environment: { SKOURA_PICTURE_BUNDLE: bundlePath } }), path.resolve(bundlePath));
  {
    const store = createPictureStore({ bundlePath, folder: temp, folderFiles: ["a.png"], useFolder: true });
    assert.equal(store.source, "bundle", "a bundle wins over the folder");
    assert.deepEqual(store.files(), bundle.files());
    store.close();
    const folder = path.join(temp, "folder");
    fs.mkdirSync(path.join(folder, "apple"), { recursive: true });
    fs.writeFileSync(path.join(folder, "apple", "fruit_apple.png"), png(1));
    fs.writeFileSync(path.join(temp, "secret.png"), png(9));
    const fromFolder = createPictureStore({ bundlePath: path.join(temp, "none.skp"), folder, folderFiles: ["apple/fruit_apple.png"], useFolder: true });
    assert.equal(fromFolder.source, "folder");
    assert.ok(fromFolder.read("apple/fruit_apple.png").equals(png(1)));
    assert.equal(fromFolder.read("../secret.png"), null, "only listed names are read");
    assert.equal(createPictureStore({ bundlePath: "", folder, folderFiles: ["apple/fruit_apple.png"], useFolder: false }).source, "none", "the installed app never falls back to a folder");
    const warnings = [];
    const broken = createPictureStore({ bundlePath: path.join(temp, "not.skp"), warn: (message) => warnings.push(message) });
    assert.equal(broken.source, "none");
    assert.equal(warnings.length, 1, "a broken bundle is reported once and shows placeholders");
  }

  // The protocol: only skoura-picture://pictures/<picture>, GET only.
  assert.equal(fileFromUrl("skoura-picture://pictures/apple/fruit_apple.png"), "apple/fruit_apple.png");
  assert.equal(fileFromUrl(`skoura-picture://pictures/${encodeURI("deck/tamanegi_onion+(1).png")}`), "deck/tamanegi_onion+(1).png");
  assert.equal(fileFromUrl("skoura-picture://pictures/a%20b/c.png"), "a b/c.png");
  // The URL parser folds "..": it can only name a picture inside the store.
  ["skoura-picture://pictures/../secret.png", "skoura-picture://pictures/%2e%2e/secret.png"].forEach((address) => {
    assert.equal(fileFromUrl(address), "secret.png", `"..": ${address} stays inside`);
  });
  for (const bad of [
    "skoura-picture://other/apple/fruit_apple.png",
    "file:///C:/apple.png",
    "skoura-picture://pictures/a/..%2f..%2fsecret.png",
    "skoura-picture://pictures/a%5Cb.png",
    "skoura-picture://pictures/apple/fruit_apple.png?x=1",
    "skoura-picture://pictures/notes.txt",
    "skoura-picture://pictures/%E0%A4%A.png",
    "not a url"
  ]) assert.equal(fileFromUrl(bad), "", `refused: ${bad}`);
  {
    const store = createPictureStore({ bundlePath });
    const respond = pictureResponder(store);
    const ok = respond({ method: "GET", url: "skoura-picture://pictures/apple/fruit_apple.png" });
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get("content-type"), "image/png");
    assert.equal(ok.headers.get("cache-control"), "no-store", "Chromium keeps no copy");
    assert.equal(respond({ method: "GET", url: "skoura-picture://pictures/kanji/photo.jpg" }).headers.get("content-type"), "image/jpeg");
    assert.equal(respond({ method: "GET", url: "skoura-picture://pictures/missing.png" }).status, 404);
    assert.equal(respond({ method: "POST", url: "skoura-picture://pictures/apple/fruit_apple.png" }).status, 404);
    store.close();
  }

  // Staging the Reading library: Skoura Books' pictures scrambled, other
  // books and the narration copied unchanged; the library reads them back.
  {
    const source = path.join(temp, "library");
    fs.mkdirSync(path.join(source, "300001"), { recursive: true });
    fs.mkdirSync(path.join(source, "100002"), { recursive: true });
    fs.writeFileSync(path.join(source, "300001", "1.jpg"), jpeg);
    fs.writeFileSync(path.join(source, "300001", "cover.jpg"), jpeg);
    fs.writeFileSync(path.join(source, "300001", "1.ogg"), "narration");
    fs.writeFileSync(path.join(source, "100002", "1.jpg"), jpeg);
    fs.writeFileSync(path.join(source, "catalogue.json"), "[]");
    const target = path.join(temp, "staged");
    assert.deepEqual(protectedAssets.stageReadingLibrary({ source, target }), { books: 2, scrambled: 2 });
    assert.ok(isScrambledFile(fs.readFileSync(path.join(target, "300001", "1.jpg"))), "a Skoura Book page is scrambled");
    assert.ok(isScrambledFile(fs.readFileSync(path.join(target, "300001", "cover.jpg"))), "a Skoura Book cover is scrambled");
    assert.equal(fs.readFileSync(path.join(target, "300001", "1.ogg"), "utf8"), "narration");
    assert.ok(fs.readFileSync(path.join(target, "100002", "1.jpg")).equals(jpeg), "other books are copied unchanged");
    assert.deepEqual(protectedAssets.plainSkouraBookPictures(target), []);
    assert.deepEqual(protectedAssets.plainSkouraBookPictures(source), ["300001/1.jpg", "300001/cover.jpg"]);
    assert.deepEqual(protectedAssets.stageReadingLibrary({ source, target: path.join(temp, "again") }).scrambled, 2);
    fs.writeFileSync(path.join(target, "catalogue.json"), JSON.stringify([{ id: 300001, title: "T", pages: 1, level: "S" }]));
  }

  // The real pictures and books, when this checkout has them.
  const used = pictureScript.usedPictures();
  const present = [...used].filter((file) => fs.existsSync(path.join(pictureScript.pictureDir, ...file.split("/"))));
  if (present.length) {
    const target = path.join(temp, "real.skp");
    const staged = protectedAssets.stagePictureBundle({ target });
    assert.equal(staged.count, present.length, "every shown picture that is present goes in");
    assert.deepEqual(staged.changed, [], "every picture matches the manifest");
    assert.deepEqual(fileSignatures(target), [], "the real bundle has no PNG or JPEG signature");
    const expected = new Map(pictureScript.readManifest().map((entry) => [entry.file.split(path.sep).join("/"), entry.sha256]));
    const real = openBundle(target);
    real.files().forEach((file) => assert.equal(sha256(real.read(file)), expected.get(file), `${file} comes back as the manifest records it`));
    assert.ok(real.files().every((file) => used.has(file)), "only shown pictures are bundled");
    real.close();
    console.log(`Real bundle: ${staged.count} pictures, ${(fs.statSync(target).size / 1048576).toFixed(1)} MB, no signature.`);
  } else {
    console.log("No いらすとや pictures in this checkout; the real-bundle check is skipped.");
  }
  const realLibrary = path.join(__dirname, "..", "reading-library");
  if (fs.existsSync(realLibrary) && fs.readdirSync(realLibrary).some((name) => Number(name) >= 300000)) {
    const target = path.join(temp, "real-library");
    const staged = protectedAssets.stageReadingLibrary({ source: realLibrary, target });
    assert.ok(staged.scrambled > 0);
    assert.deepEqual(protectedAssets.plainSkouraBookPictures(target), [], "no Skoura Book picture is left plain");
    const library = createReadingLibrary(target);
    library.list().then(async (books) => {
      const skouraBook = books.find((book) => book.id >= 300000);
      assert.ok(skouraBook.cover.startsWith("data:image/jpeg;base64,/9j/"), "a scrambled cover reads back as a JPEG");
      const page = await library.page(skouraBook.id, 1);
      assert.ok(page.startsWith("data:image/jpeg;base64,/9j/"), "a scrambled page reads back as a JPEG");
      console.log(`Real library: ${staged.books} books, ${staged.scrambled} Skoura Book pictures scrambled and read back.`);
      fs.rmSync(temp, { recursive: true, force: true });
      console.log("Picture bundle tests passed.");
    }).catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
  } else {
    console.log("No Skoura Books in this checkout; the real-library check is skipped.");
    fs.rmSync(temp, { recursive: true, force: true });
    console.log("Picture bundle tests passed.");
  }
} catch (error) {
  fs.rmSync(temp, { recursive: true, force: true });
  throw error;
}
