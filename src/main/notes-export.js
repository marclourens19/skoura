"use strict";

// Writes notes as Markdown (src/shared/notes-markdown.js) where the learner
// chose with the system dialog: one page as a .md file, or the whole
// notebook as a new folder. Only the learner's own pictures are copied, and
// only those the exported pages show. Nothing that already exists is
// written over: the whole notebook goes into a new folder, a page into a
// file of a free name, and a page's pictures into a new folder beside it.

const fs = require("fs/promises");
const path = require("path");
const markdown = require("../shared/notes-markdown.js");
const model = require("../shared/notes-model.js");
const { ATTACHMENT_PATTERN } = require("./notes-store");

// Names tried for one page's file before giving up: "<name>", "<name> (2)" ...
const MAX_TRIES = 1000;

async function freeName(folder, name, io) {
  for (let count = 1; ; count += 1) {
    const candidate = count === 1 ? name : `${name} (${count})`;
    try {
      await io.stat(path.join(folder, candidate));
    } catch (error) {
      if (error?.code === "ENOENT") return candidate;
      throw error;
    }
  }
}

function pictureBytes(bundle, name) {
  if (!ATTACHMENT_PATTERN.test(name)) return null;
  const base64 = bundle.attachments?.[name];
  return typeof base64 === "string" ? Buffer.from(base64, "base64") : null;
}

// The whole notebook into a new folder inside `parent`. Returns the folder.
async function exportNotebook(bundle, parent, { io = fs, now = new Date() } = {}) {
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const folder = path.join(parent, await freeName(parent, `Skoura Notes ${day}`, io));
  const { files, pictures } = markdown.notebookToFiles(bundle.notebook, bundle.pages);
  await io.mkdir(folder, { recursive: true });
  for (const file of files) {
    const target = path.join(folder, ...file.path.split("/"));
    await io.mkdir(path.dirname(target), { recursive: true });
    await io.writeFile(target, file.text, { encoding: "utf8", flag: "wx" });
  }
  let copied = 0;
  for (const name of pictures) {
    const bytes = pictureBytes(bundle, name);
    if (!bytes) continue;
    await io.mkdir(path.join(folder, "pictures"), { recursive: true });
    await io.writeFile(path.join(folder, "pictures", name), bytes, { flag: "wx" });
    copied += 1;
  }
  return { ok: true, folder, pages: files.length, pictures: copied };
}

// One page as `file` (a .md path the learner chose), or, when a file of
// that name is already there, as "<name> (2).md" beside it: Windows' Save
// dialog asks before replacing, but an export never writes over anything.
// Its pictures go into a new "<name> pictures" folder beside it.
async function exportPage(bundle, pageId, file, { io = fs } = {}) {
  if (!model.isId(pageId) || !bundle.pages?.[pageId]) return { ok: false, error: "That page isn't in your notes." };
  const page = bundle.pages[pageId];
  const folder = path.dirname(file);
  const extension = path.extname(file);
  const base = path.basename(file, extension);
  const used = markdown.picturesIn(page.doc).filter((name) => pictureBytes(bundle, name));
  for (let count = 1; count <= MAX_TRIES; count += 1) {
    const name = count === 1 ? base : `${base} (${count})`;
    const target = path.join(folder, `${name}${extension}`);
    const picturesFolder = used.length ? await freeName(folder, `${name} pictures`, io) : null;
    const text = markdown.pageToMarkdown(page, {
      pageTitle: (kid) => (bundle.pages?.[kid] && !bundle.pages[kid].trashedAt ? bundle.pages[kid].title || "Untitled" : null),
      picture: (picture) => (used.includes(picture) ? `${encodeURI(picturesFolder)}/${picture}` : null)
    });
    try {
      await io.writeFile(target, text, { encoding: "utf8", flag: "wx" });
    } catch (error) {
      if (error?.code === "EEXIST") continue;
      throw error;
    }
    if (picturesFolder) {
      await io.mkdir(path.join(folder, picturesFolder), { recursive: true });
      for (const picture of used) await io.writeFile(path.join(folder, picturesFolder, picture), pictureBytes(bundle, picture), { flag: "wx" });
    }
    return { ok: true, file: target, name: path.basename(target), pictures: used.length };
  }
  return { ok: false, error: "There are too many files of that name there. Choose another name." };
}

module.exports = { exportNotebook, exportPage };
