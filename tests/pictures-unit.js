"use strict";

// The picture resolver, the Vocab picture mapping and the picture scripts.
// The いらすとや files are git-ignored, so every check here must pass with the
// folder present and with it missing.

const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const pictures = require("../src/shared/pictures");
const illustrations = require("../src/shared/illustrations-data");
const mnemonics = require("../src/shared/kanji-mnemonics-data");
const mapping = require("../src/shared/vocab-pictures-data");
const course = require("../src/shared/vocab-course");
const pictureScript = require("../scripts/pictures");

const folder = path.join(__dirname, "..", pictures.FOLDER);
const manifest = pictureScript.readManifest();
const manifestFiles = new Set(manifest.map((entry) => entry.file));
const onDisk = pictures.listFiles(folder);

// The resolver starts from what is on disk.
assert.deepEqual(pictures.availableFiles().sort(), onDisk, "the resolver starts from the folder's files");

// With every file present.
pictures.setAvailableFiles(manifest.map((entry) => entry.file));
const school = pictures.pictureFor("gakkou");
assert.ok(school, "学校 has a picture when its file is present");
assert.equal(school.src, "../assets/illustrations/irasutoya/school_building/tatemono_gakkou.png");
assert.equal(school.alt, illustrations.byId("school").alt);
assert.equal(pictures.kanjiPictureFor("木", "kanji").id, "tree", "Kanji's 木 still shows the tree");
assert.equal(pictures.kanjiPictureFor("学", "kanji").id, "kanji-study-night-girl", "every kanji has a picture, 学 included");
assert.equal(pictures.kanjiPictureFor("一日", "word", "ついたち").id, pictures.illustration(require("../src/shared/kanji-mnemonics-data").pictureFor("一日", "word", "ついたち")).id, "a word is found by its reading");
assert.equal(pictures.illustration("apple").file, "apple/fruit_apple.png");
assert.equal(pictures.pictureFor("n5-taisetsu"), null, "an abstract word has no picture");
assert.equal(pictures.pictureFor("n5-kaban"), null, "a picture still to download is null");
assert.equal(pictures.pictureFor("not-a-word"), null);
assert.equal(pictures.illustration("no-such-picture"), null);

// With no files at all: every lookup is null, never a broken path.
pictures.setAvailableFiles([]);
assert.equal(pictures.pictureFor("gakkou"), null, "without files, a word's picture is null");
assert.equal(pictures.kanjiPictureFor("木", "kanji"), null, "without files, Kanji's picture is null");
Object.keys(mapping.HAVE).forEach((id) => assert.equal(pictures.pictureFor(id), null, `${id} has no picture without files`));
assert.equal(pictures.image(null), null, "no picture, no image");

// With one file missing, only that picture goes.
pictures.setAvailableFiles(manifest.map((entry) => entry.file).filter((file) => file !== "tree/tree_mark_side.png"));
assert.equal(pictures.kanjiPictureFor("木", "kanji"), null);
assert.ok(pictures.kanjiPictureFor("山", "kanji"));
pictures.setAvailableFiles(onDisk);

// listFiles on a folder that does not exist is empty, not an error.
assert.deepEqual(pictures.listFiles(path.join(os.tmpdir(), `skoura-no-pictures-${process.pid}`)), []);

// The library: every listed illustration is a manifest file the review accepted.
illustrations.ENTRIES.forEach((entry) => {
  assert.ok(manifestFiles.has(entry.file), `illustration ${entry.id} is in the manifest`);
  assert.ok(manifest.find((item) => item.file === entry.file).accepted, `illustration ${entry.id} passed the asset review`);
});
// When the folder is present, every manifest file is there and unchanged.
if (onDisk.length) {
  const check = pictureScript.checkFolder();
  assert.deepEqual(check.missing, [], "the picture folder has every manifest file");
  assert.deepEqual(check.changed, [], "no picture differs from its manifest hash");
}

// The Vocab mapping: every course word in exactly one group.
const courseWords = course.LESSONS.flatMap((lesson) => lesson.words);
const groups = [Object.keys(mapping.HAVE), Object.keys(mapping.ON_DISK), mapping.WANTED, mapping.NO_PICTURE];
const grouped = groups.flat();
assert.equal(new Set(grouped).size, grouped.length, "no word is in two picture groups");
courseWords.forEach((id) => assert.ok(mapping.statusOf(id), `${id} has a picture status`));
grouped.forEach((id) => assert.ok(courseWords.includes(id), `${id} in the picture mapping is a course word`));
Object.entries(mapping.HAVE).forEach(([id, picture]) => assert.ok(illustrations.byId(picture), `${id}'s picture ${picture} is a listed illustration`));
const shown = Object.values(mapping.HAVE);
assert.equal(new Set(shown).size, shown.length, "each picture belongs to one word, so picture → word is never ambiguous");
Object.entries(mapping.ON_DISK).forEach(([id, file]) => {
  assert.ok(manifestFiles.has(file), `${id}'s file ${file} is in the manifest`);
  assert.ok(!manifest.find((item) => item.file === file).accepted, `${id}'s file is not yet accepted, or it belongs in HAVE`);
});
Object.keys(mapping.SEARCH).forEach((id) => assert.ok(mapping.WANTED.includes(id), `${id} has a search term, so it is wanted`));
["n5-taisetsu", "n5-koko", "n5-ichi", "kyou"].forEach((id) => assert.equal(mapping.statusOf(id), "no-picture", `${id} needs no picture`));
// Units 1 to 5 come first: every concrete word there is mapped to a picture,
// one on disk or one to download.
course.UNITS.slice(0, 5).forEach((unit) => unit.lessons.forEach((lesson) => lesson.words.forEach((id) => {
  assert.notEqual(mapping.statusOf(id), "", `unit ${unit.number} word ${id} is mapped`);
})));

// The scripts: the source path comes from the environment or the config file.
assert.equal(pictureScript.pictureSource({ SKOURA_PICTURES_SOURCE: "C:/private/pictures" }), path.resolve("C:/private/pictures"));

// Sync copies the manifest files from a source folder and rejects a file
// whose hash is wrong. Two real entries stand in for the manifest.
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "skoura-pictures-"));
try {
  const source = path.join(scratch, "source");
  const target = path.join(scratch, "target");
  const good = Buffer.from("not really a png");
  const entries = [
    { local_file: "images/a/good.png", sha256: crypto.createHash("sha256").update(good).digest("hex"), visual_acceptance: "ACCEPT" },
    { local_file: "images/b/bad.png", sha256: "0".repeat(64), visual_acceptance: "ACCEPT" }
  ];
  fs.mkdirSync(path.join(source, "images", "a"), { recursive: true });
  fs.mkdirSync(path.join(source, "b"), { recursive: true });
  fs.writeFileSync(path.join(source, "images", "a", "good.png"), good);
  fs.writeFileSync(path.join(source, "b", "bad.png"), "tampered");
  const realRead = fs.readFileSync;
  fs.readFileSync = (file, ...rest) => (file === pictureScript.manifestPath ? JSON.stringify(entries) : realRead(file, ...rest));
  try {
    const synced = pictureScript.syncFolder(source, target);
    assert.deepEqual(synced.copied, ["a/good.png"]);
    assert.deepEqual(synced.badHash, ["b/bad.png"]);
    assert.ok(fs.existsSync(path.join(target, "a", "good.png")));
    assert.ok(!fs.existsSync(path.join(target, "b", "bad.png")), "a file failing its hash is not copied");
    assert.deepEqual(pictureScript.syncFolder(source, target).kept, ["a/good.png"], "a second sync keeps what is there");
    const check = pictureScript.checkFolder(target);
    assert.deepEqual([check.present, check.missing], [["a/good.png"], ["b/bad.png"]]);
    assert.throws(() => pictureScript.syncFolder("", target), /No picture source/);
  } finally {
    fs.readFileSync = realRead;
  }
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}

// Kanji and Vocab agree on a word's picture where both show one, except these.
const KANJI_DIFFERS = new Set(["本", "人", "飲む", "休む"]);
Object.entries(mnemonics.WORD_PICTURES).forEach(([text, picture]) => {
  if (KANJI_DIFFERS.has(text)) return;
  const id = Object.keys(mapping.HAVE).find((wordId) => course.wordById(wordId)?.expression === text.split(":")[0]);
  if (!id) return;
  assert.equal(mapping.HAVE[id], picture, `${text} shows the same picture in Kanji and Vocab`);
});

process.stdout.write(`Picture tests passed (${onDisk.length ? "with" : "without"} the picture folder)\n`);
