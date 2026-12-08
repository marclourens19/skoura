(function exposePictures(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const api = factory(root, isNode);
  if (isNode) module.exports = api;
  else root.Pictures = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createPictures(root, isNode) {
  "use strict";

  // The one place that turns a word or a Kanji item into a picture. Every
  // picture is an いらすとや illustration in assets/illustrations/irasutoya,
  // and that folder is never in git (the creator's terms ban passing the
  // files on), so a developer or a build may not have it. Every lookup here
  // returns null when the file is missing; callers then show their
  // placeholder, and no page ever shows a broken image.
  //
  // Which files are present: the main process lists the folder once and the
  // preload hands the list over as desktop.pictureFiles. In Node (tests,
  // scripts) the folder is read directly. Without either, every lookup is
  // treated as present and image() removes itself if the file fails to load.

  const FOLDER = "assets/illustrations/irasutoya";
  // Pages get the pictures through Skoura's own protocol
  // (src/main/picture-store.js; the Electron tests register it too, in
  // tests/support/electron-profile.js): the installed app keeps them only in
  // a scrambled bundle. Node (tests, scripts) names the folder's files.
  const BASE = isNode ? `../${FOLDER}/` : "skoura-picture://pictures/";

  function load(nodePath, globalName) {
    if (isNode) return require(nodePath);
    return root[globalName] || null;
  }
  const illustrations = load("./illustrations-data.js", "Illustrations");
  const mnemonics = load("./kanji-mnemonics-data.js", "KanjiMnemonicsData");
  // Vocab's mapping loads with the Vocab feature, so look it up each time.
  function vocabPictures() {
    return load("./vocab-pictures-data.js", "VocabPictures");
  }

  // Every file under a folder, as paths relative to it with forward slashes.
  // Node only; the main process and the tests use it.
  function listFiles(folder) {
    const fs = require("fs");
    const path = require("path");
    const files = [];
    const walk = (directory, prefix) => {
      let entries;
      try {
        entries = fs.readdirSync(directory, { withFileTypes: true });
      } catch {
        return;
      }
      entries.forEach((entry) => {
        if (entry.isDirectory()) walk(path.join(directory, entry.name), `${prefix}${entry.name}/`);
        else if (entry.isFile()) files.push(`${prefix}${entry.name}`);
      });
    };
    walk(folder, "");
    return files.sort();
  }

  // null means "not known", which only happens outside the app and Node.
  let available = null;
  function setAvailableFiles(files) {
    available = Array.isArray(files) ? new Set(files) : null;
  }
  if (isNode) setAvailableFiles(listFiles(require("path").join(__dirname, "..", "..", FOLDER)));
  else if (root.desktop && Array.isArray(root.desktop.pictureFiles)) setAvailableFiles(root.desktop.pictureFiles);

  function availableFiles() {
    return available ? [...available] : [];
  }

  function hasFile(file) {
    return Boolean(file) && (available === null || available.has(file));
  }

  function fromEntry(entry) {
    if (!entry || !hasFile(entry.file)) return null;
    return Object.freeze({ id: entry.id, file: entry.file, src: BASE + encodeURI(entry.file), alt: entry.alt });
  }

  // An illustration by its id in illustrations-data.js, or, for a Skoura N5
  // card, in deck-pictures-data.js (which loads with Vocab); or null.
  function illustration(id) {
    return fromEntry(illustrations.byId(id) || load("./deck-pictures-data.js", "DeckPictures")?.byId(id));
  }

  // The picture for a Kanji lesson item: its text and type ("radical",
  // "kanji" or "word") and, for a word, its kana; or null.
  function kanjiPictureFor(text, type, kana = "") {
    return illustration(mnemonics.pictureFor(text, type, kana));
  }

  // The picture for a Vocab word id, or null: none mapped, an abstract word,
  // a picture still to download, or the file missing.
  function pictureFor(wordId) {
    const mapping = vocabPictures();
    const id = mapping ? mapping.illustrationFor(wordId) : "";
    return id ? illustration(id) : null;
  }

  // An <img> for a picture from the lookups above, or null. If the file still
  // fails to load, it removes itself and calls onMissing, so the caller can
  // put its placeholder back.
  function image(picture, { className = "", decorative = false, lazy = false, onMissing = null } = {}) {
    if (!picture || typeof document === "undefined") return null;
    const node = document.createElement("img");
    node.src = picture.src;
    node.alt = decorative ? "" : picture.alt;
    node.loading = lazy ? "lazy" : "eager";
    node.decoding = "async";
    node.draggable = false;
    if (className) node.className = className;
    node.addEventListener("error", () => {
      const parent = node.parentNode;
      node.remove();
      if (typeof onMissing === "function") onMissing(parent);
    }, { once: true });
    return node;
  }

  return Object.freeze({
    FOLDER,
    CREDIT: illustrations.CREDIT,
    listFiles,
    setAvailableFiles,
    availableFiles,
    hasFile,
    illustration,
    kanjiPictureFor,
    pictureFor,
    image
  });
});
