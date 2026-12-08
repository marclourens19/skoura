"use strict";

// Where the app's いらすとや pictures come from, and the skoura-picture:
// protocol that hands them to the page (skoura-picture://pictures/<file>).
//
// - The installed app reads only the scrambled bundle the build made
//   (resources/pictures/irasutoya.skp, picture-bundle.js) and unscrambles each
//   picture in memory when the page asks for it. No picture file sits in the
//   install folder or app.asar.
// - A development run reads the bundle SKOURA_PICTURE_BUNDLE names (the tests
//   use this to check a real bundle) or else the git-ignored picture folder.
// - With neither, there are no pictures and the app shows its placeholders.
//
// The protocol is registered on the main window's session only, so other
// windows (the certificate check's own partition) can't ask for pictures.
// Answers carry "Cache-Control: no-store" so Chromium keeps no copy on disk.

const fs = require("fs");
const path = require("path");
const { openBundle } = require("./picture-bundle");

const SCHEME = "skoura-picture";
const HOST = "pictures";
const TYPES = Object.freeze({ ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg" });

// The bundle to read, or "" for none: the installed app's own, or in
// development the one SKOURA_PICTURE_BUNDLE names.
function bundlePathFor({ isPackaged, resourcesPath, environment = process.env }) {
  if (isPackaged) return path.join(resourcesPath, "pictures", "irasutoya.skp");
  return environment.SKOURA_PICTURE_BUNDLE ? path.resolve(environment.SKOURA_PICTURE_BUNDLE) : "";
}

// files: the picture names this install has ("folder/name.png");
// read(file): its bytes, or null; source: "bundle", "folder" or "none".
// folderFiles is the folder's listing (src/shared/pictures.js), used only
// when development has no bundle.
function createPictureStore({ bundlePath = "", folder = "", folderFiles = [], useFolder = false, warn = () => {} } = {}) {
  if (bundlePath && fs.existsSync(bundlePath)) {
    try {
      const bundle = openBundle(bundlePath);
      return { source: "bundle", files: () => bundle.files(), read: (file) => bundle.read(file), close: () => bundle.close() };
    } catch (error) {
      warn(`The picture bundle can't be read, so pictures show as placeholders: ${error.message}`);
      return { source: "none", files: () => [], read: () => null, close() {} };
    }
  }
  if (useFolder && folder) {
    const known = new Set(folderFiles);
    return {
      source: "folder",
      files: () => [...known].sort(),
      // Only a listed name is read, so a request can't reach outside the folder.
      read(file) {
        if (!known.has(file)) return null;
        try {
          return fs.readFileSync(path.join(folder, ...file.split("/")));
        } catch {
          return null;
        }
      },
      close() {}
    };
  }
  return { source: "none", files: () => [], read: () => null, close() {} };
}

// The picture name a skoura-picture: address asks for, or "" if it isn't one.
function fileFromUrl(address) {
  let url;
  try {
    url = new URL(address);
  } catch {
    return "";
  }
  if (url.protocol !== `${SCHEME}:` || url.hostname !== HOST || url.search || url.hash) return "";
  let file;
  try {
    file = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
  } catch {
    return "";
  }
  if (!file || file.includes("\\") || file.split("/").some((part) => !part || part === "." || part === "..")) return "";
  return Object.hasOwn(TYPES, path.extname(file).toLowerCase()) ? file : "";
}

// The protocol handler: the picture as a Response, or 404.
function pictureResponder(store) {
  return (request) => {
    const file = request.method === "GET" ? fileFromUrl(request.url) : "";
    const data = file ? store.read(file) : null;
    if (!data) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
    return new Response(data, {
      status: 200,
      headers: {
        "Content-Type": TYPES[path.extname(file).toLowerCase()],
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });
  };
}

module.exports = { SCHEME, HOST, bundlePathFor, createPictureStore, fileFromUrl, pictureResponder };
