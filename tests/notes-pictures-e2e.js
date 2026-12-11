"use strict";

// The learner's own pictures in notes, in Skoura's real page saving to a
// real notes store in a throwaway profile.
//
// In the main process: a picture is decoded and encoded again (hidden data
// such as a photo's camera and place gone, at most 2,400 px on its long
// side), anything that isn't a PNG or JPEG picture is refused, and the same
// picture is kept once. The skoura-note-file: protocol answers only for a
// kept picture's name, with "Cache-Control: no-store". Pictures no page
// shows are cleaned up at start-up (Trash pages count; nothing goes if a
// page can't be read).
//
// In the page: "/" Picture opens the file picker; pasting a picture and
// dropping a file add it; a picture from Skoura's lessons is refused, and a
// web picture in pasted text is left out. A caption is typed under a
// picture and is its alt text. Pictures can't be dragged. They show again
// after a restart.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain, nativeImage, protocol, session } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");
const pictures = require("../src/main/notes-pictures");
const model = require("../src/shared/notes-model.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-pictures");
protocol.registerSchemesAsPrivileged([{ scheme: pictures.SCHEME, privileges: { standard: true, secure: true } }]);
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page", "notes-export-markdown", "notes-add-picture"];
const DAY_AGO = Date.now() - 24 * 3600 * 1000;
const id = (name) => `${name}`.toLowerCase().padEnd(16, "_");

// A picture of width x height made of colours, different for each seed.
function made(width, height, seed = 0) {
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const at = (y * width + x) * 4;
      pixels[at] = (x * 3 + seed * 40) & 255;
      pixels[at + 1] = (y * 5 + seed * 70) & 255;
      pixels[at + 2] = ((x + y) * 2 + seed * 90) & 255;
      pixels[at + 3] = 255;
    }
  }
  return nativeImage.createFromBitmap(pixels, { width, height });
}

// A JPEG carrying a camera's hidden data (an APP1 "Exif" block after its
// start), as a phone's photo does.
function withHiddenData(jpeg) {
  const text = Buffer.from("Exif\0\0GPSLatitude 51.5074 N; Model: SecretCam 9000", "latin1");
  const length = Buffer.alloc(2);
  length.writeUInt16BE(text.length + 2);
  return Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xe1]), length, text, jpeg.subarray(2)]);
}

const PAGE_HELPERS = `
  window.t = {
    async until(test, what, ms = 8000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (test()) return true;
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      throw new Error("Timed out: " + what);
    },
    row(label) {
      return [...document.querySelectorAll('#notesView [role="treeitem"]')].find((row) => row.querySelector(".notes-row-label")?.textContent === label);
    },
    title() { return document.querySelector("#notesView .notes-title")?.textContent; },
    editor() { return document.querySelector("#notesView .notes-blocks .ProseMirror"); },
    pictures() { return [...document.querySelectorAll("#notesView .notes-picture")]; },
    shown() {
      return this.pictures().map((figure) => {
        const img = figure.querySelector("img");
        return { loaded: img.complete && img.naturalWidth > 0, width: img.naturalWidth, alt: img.alt, src: img.getAttribute("src"),
          broken: figure.classList.contains("is-broken"), caption: figure.querySelector(".notes-picture-caption").value };
      });
    },
    note() {
      const note = document.querySelector("#notesView .notes-note");
      return note && !note.hidden ? note.textContent : "";
    },
    hideNote() { const note = document.querySelector("#notesView .notes-note"); if (note) note.hidden = true; },
    // The caret at the end of the page's last line.
    caretAtEnd() {
      const editor = this.editor();
      editor.focus();
      const last = [...editor.children].filter((node) => node.matches("p")).pop();
      getSelection().collapse(last, last.childNodes.length);
    },
    file(base64, name, type) {
      const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
      return new File([bytes], name, { type });
    },
    paste(files, html = "") {
      const data = new DataTransfer();
      files.forEach((file) => data.items.add(file));
      if (html) data.setData("text/html", html);
      const event = new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true });
      this.editor().dispatchEvent(event);
      return event.defaultPrevented;
    },
    drop(files, target, extra = {}) {
      const data = new DataTransfer();
      files.forEach((file) => data.items.add(file));
      Object.entries(extra).forEach(([type, value]) => data.setData(type, value));
      const box = target.getBoundingClientRect();
      const options = { dataTransfer: data, bubbles: true, cancelable: true, clientX: box.left + 20, clientY: box.top + box.height / 2 };
      target.dispatchEvent(new DragEvent("dragover", options));
      const event = new DragEvent("drop", options);
      target.dispatchEvent(event);
      return event.defaultPrevented;
    }
  };
  true;
`;

function serve(folder) {
  const store = createNotesStore({ directory: folder });
  for (const channel of CHANNELS) ipcMain.removeHandler(channel);
  ipcMain.handle("notes-load-notebook", () => store.loadNotebook());
  ipcMain.handle("notes-save-notebook", (_event, notebook) => store.saveNotebook(notebook));
  ipcMain.handle("notes-load-page", (_event, pageId) => store.loadPage(pageId));
  ipcMain.handle("notes-save-page", (_event, page) => store.savePage(page));
  ipcMain.handle("notes-delete-page", (_event, pageId) => store.deletePage(pageId));
  ipcMain.handle("notes-export-markdown", () => ({ ok: false, canceled: true }));
  // As main.js does it.
  ipcMain.handle("notes-add-picture", async (_event, bytes) => {
    const prepared = pictures.preparePicture(bytes, { nativeImage });
    if (!prepared.ok) return prepared;
    const saved = await store.savePicture(prepared.name, prepared.bytes);
    return saved.ok ? { ok: true, name: prepared.name, width: prepared.width, height: prepared.height } : saved;
  });
  if (session.defaultSession.protocol.isProtocolHandled(pictures.SCHEME)) session.defaultSession.protocol.unhandle(pictures.SCHEME);
  session.defaultSession.protocol.handle(pictures.SCHEME, pictures.noteFileResponder((name) => store.readPicture(name)));
  return store;
}

async function seed(folder) {
  let nb = model.createNotebook();
  nb = model.addPage(nb, { id: id("trip"), title: "My trip", now: DAY_AGO }).notebook;
  nb = model.addPage(nb, { id: id("other"), title: "Other", now: DAY_AGO }).notebook;
  const store = createNotesStore({ directory: folder });
  const docs = { [id("trip")]: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Kyoto, day one." }] }, { type: "paragraph" }] } };
  for (const pageId of Object.keys(nb.pages)) await store.savePage({ ...nb.pages[pageId], doc: docs[pageId] || model.emptyDoc() });
  await store.saveNotebook(nb);
  await store.flush();
}

async function openSkoura(root, problems) {
  const win = new BrowserWindow({
    show: true, x: -6000, y: 0, width: 1366, height: 900, skipTaskbar: true, focusable: false,
    webPreferences: { contextIsolation: true, preload: path.join(__dirname, "support", "notes-tree-preload.js"), backgroundThrottling: false }
  });
  win.webContents.on("console-message", (event) => {
    if (event.level === "warning" || event.level === "error") problems.push(`${event.level}: ${event.message}`);
  });
  const dbg = win.webContents.debugger;
  dbg.attach("1.3");
  const choosers = [];
  dbg.on("message", (_event, method, params) => { if (method === "Page.fileChooserOpened") choosers.push(params); });
  const send = (method, params = {}) => Promise.race([dbg.sendCommand(method, params), wait(20000).then(() => { throw new Error(`${method} timed out`); })]);
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  const page = path.join(root, "src", "index.html");
  await win.loadFile(page, { query: { view: "dashboard" } });
  await js(`localStorage.setItem("skoura-terms-v1", JSON.stringify({ version: "alpha-0.4" })); return true;`);
  await win.loadFile(page, { query: { view: "dashboard" } });
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await send("Page.enable");
  await send("Page.setInterceptFileChooserDialog", { enabled: true });
  await win.webContents.executeJavaScript(PAGE_HELPERS);
  await js(`
    accountability.onboarded = true;
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    window.desktop = { ...(window.desktop || {}), notes: window.notesTestStore };
    document.querySelector("#notesNav").click();
    await t.until(() => t.row("My trip"), "the page list");
    return true;`);
  const frame = () => js(`await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 200); }); return true;`);
  async function click({ x, y }) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
    await frame();
  }
  async function key(name) {
    const codes = { Enter: 13, Escape: 27 };
    const textValue = name === "Enter" ? "\r" : undefined;
    await send("Input.dispatchKeyEvent", { type: textValue ? "keyDown" : "rawKeyDown", key: name, windowsVirtualKeyCode: codes[name], nativeVirtualKeyCode: codes[name], text: textValue, unmodifiedText: textValue });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, windowsVirtualKeyCode: codes[name], nativeVirtualKeyCode: codes[name] });
    await frame();
  }
  async function typeText(value) {
    for (const char of value) {
      if (char === "/") {
        await send("Input.dispatchKeyEvent", { type: "keyDown", key: "/", code: "Slash", windowsVirtualKeyCode: 191, nativeVirtualKeyCode: 191, text: "/", unmodifiedText: "/" });
        await send("Input.dispatchKeyEvent", { type: "keyUp", key: "/", code: "Slash", windowsVirtualKeyCode: 191, nativeVirtualKeyCode: 191 });
      } else {
        await send("Input.insertText", { text: char });
      }
      await frame();
    }
  }
  const at = async (code) => js(`const box = (${code}).getBoundingClientRect(); return { x: Math.round(box.left + Math.min(80, box.width / 2)), y: Math.round(box.top + box.height / 2) };`);
  return { win, js, click, key, typeText, at, send, choosers };
}

async function run() {
  const root = path.resolve(__dirname, "..");
  const folder = path.join(app.getPath("userData"), "notes");
  const scratch = path.join(app.getPath("userData"), "files");
  fs.mkdirSync(scratch, { recursive: true });
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const kept = () => { try { return fs.readdirSync(path.join(folder, "attachments")).filter((name) => !name.endsWith(".tmp")).sort(); } catch { return []; } };

  // ---- In the main process -------------------------------------------------------------
  const big = pictures.preparePicture(made(3000, 1500, 1).toPNG(), { nativeImage });
  check(big.ok && big.width === 2400 && big.height === 1200 && /^[0-9a-f]{64}\.png$/.test(big.name), `a big picture is made 2,400 px on its long side, still a PNG (${big.width}x${big.height})`);
  const tall = pictures.preparePicture(made(900, 3600, 2).toJPEG(90), { nativeImage });
  check(tall.ok && tall.height === 2400 && tall.width === 600 && tall.name.endsWith(".jpg"), "a tall photo too, kept as a JPEG");
  const photo = withHiddenData(made(640, 480, 3).toJPEG(90));
  check(photo.includes("SecretCam"), "the test photo carries hidden data");
  const cleaned = pictures.preparePicture(photo, { nativeImage });
  check(cleaned.ok && !cleaned.bytes.includes("SecretCam") && !cleaned.bytes.includes("GPSLatitude") && !cleaned.bytes.includes("Exif"),
    "a photo's hidden data (camera, place) is gone once it is kept");
  const small = made(320, 200, 4).toPNG();
  check(pictures.preparePicture(small, { nativeImage }).name === pictures.preparePicture(small, { nativeImage }).name, "the same picture gets the same name");
  // A restore keeps a backup's picture only if it is shaped as these are
  // (notes-store.js checkBundle): every picture Skoura keeps must pass, and
  // a photo with its hidden data still in it must not. A noisy screenshot,
  // too big as a PNG, goes the JPEG way, where the encoder may add a colour
  // profile.
  const noise = Buffer.alloc(2400 * 1800 * 4);
  let state = 2463534242;
  for (let at = 0; at < noise.length; at += 1) {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    noise[at] = at % 4 === 3 ? 255 : state & 255;
  }
  const noisy = pictures.preparePicture(nativeImage.createFromBitmap(noise, { width: 2400, height: 1800 }).toPNG(), { nativeImage });
  check(noisy.ok && noisy.name.endsWith(".jpg"), `a noisy screenshot too big as a PNG is kept as a JPEG (${noisy.error || noisy.name.slice(65)})`);
  const keptKinds = [big, tall, cleaned, noisy, pictures.preparePicture(small, { nativeImage })];
  check(keptKinds.every((one) => one.ok && pictures.isKeptPicture(one.bytes, one.name.slice(65))),
    "every picture Skoura keeps passes the restore's check");
  const profiled = made(64, 48, 5).toJPEG(90);
  check(pictures.isKeptPicture(profiled, "jpg"), "so does the encoder's JPEG with its colour profile");
  check(!pictures.isKeptPicture(photo, "jpg") && !pictures.isKeptPicture(cleaned.bytes, "png"),
    "a photo with hidden data, or a picture named as the wrong kind, doesn't");
  const refusals = [
    [Buffer.from("not a picture at all"), "PNG and JPEG"],
    [Buffer.concat([small.subarray(0, 24), Buffer.alloc(400, 7)]), "can't be read"],
    [Buffer.from("GIF89a" + "x".repeat(50), "latin1"), "PNG and JPEG"],
    [Buffer.concat([small.subarray(0, 8), Buffer.alloc(pictures.MAX_IN_BYTES)]), "20 MB"],
    [new Uint8Array(0), "isn't a picture"],
    ["a string", "isn't a picture"]
  ];
  for (const [bytes, says] of refusals) {
    const answer = pictures.preparePicture(bytes, { nativeImage });
    check(!answer.ok && answer.error.includes(says), `refused: ${answer.error}`);
  }

  // A small file can hold an enormous picture: its size is read from the
  // header, and one over 100 megapixels is refused before it is decoded
  // (a 48 KB PNG of 20,000 x 20,000 took 1.7 GB to decode).
  check(JSON.stringify(pictures.headerSize(made(321, 123, 1).toPNG())) === '{"width":321,"height":123}', "a PNG's size is read from its header");
  check(JSON.stringify(pictures.headerSize(photo)) === JSON.stringify(nativeImage.createFromBuffer(photo).getSize()), "a JPEG's too, past its hidden data");
  const zlib = require("node:zlib");
  const pngChunk = (type, data) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(body) >>> 0);
    return Buffer.concat([length, body, crc]);
  };
  const side = 20000;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(side, 0);
  header.writeUInt32BE(side, 4);
  header[8] = 1;
  const bomb = Buffer.concat([small.subarray(0, 8), pngChunk("IHDR", header),
    pngChunk("IDAT", zlib.deflateSync(Buffer.alloc((1 + side / 8) * side), { level: 9 })), pngChunk("IEND", Buffer.alloc(0))]);
  let began = Date.now();
  let answer = pictures.preparePicture(bomb, { nativeImage });
  check(!answer.ok && answer.error.includes("100 megapixels") && Date.now() - began < 500,
    `a ${Math.round(bomb.length / 1024)} KB PNG of ${side} x ${side} is refused unread (${answer.error}, ${Date.now() - began} ms)`);
  const jpeg = Buffer.from(made(64, 48, 3).toJPEG(90));
  const frame = [...jpeg.keys()].find((at) => jpeg[at] === 0xff && jpeg[at + 1] === 0xc0);
  jpeg.writeUInt16BE(30000, frame + 5);
  jpeg.writeUInt16BE(30000, frame + 7);
  began = Date.now();
  answer = pictures.preparePicture(jpeg, { nativeImage });
  check(!answer.ok && answer.error.includes("100 megapixels") && Date.now() - began < 500, `a JPEG saying 30,000 x 30,000 is refused unread (${answer.error})`);
  const panorama = pictures.preparePicture(made(12000, 900, 4).toJPEG(80), { nativeImage });
  check(panorama.ok && panorama.width === 2400, "a wide panorama (12,000 px) is still taken");
  check(pictures.MAX_PIXELS === 100 * 1000 * 1000, "the limit is 100 megapixels");

  await seed(folder);
  let store = serve(folder);
  const wrong = await store.savePicture(`${"0".repeat(64)}.png`, big.bytes);
  check(!wrong.ok && !kept().length, "the store keeps a picture only under its own hash");
  const saved = await store.savePicture(big.name, big.bytes);
  const again = await store.savePicture(big.name, big.bytes);
  check(saved.ok && again.ok && kept().join() === big.name, "a picture is kept once");

  // The protocol: a kept picture, and nothing else.
  const fetched = await session.defaultSession.fetch(`skoura-note-file://pictures/${big.name}`);
  const body = Buffer.from(await fetched.arrayBuffer());
  check(fetched.status === 200 && fetched.headers.get("content-type") === "image/png" && fetched.headers.get("cache-control") === "no-store"
    && fetched.headers.get("x-content-type-options") === "nosniff" && body.equals(big.bytes), "skoura-note-file: shows a kept picture, never cached");
  for (const address of [
    `skoura-note-file://pictures/${"1".repeat(64)}.png`,
    `skoura-note-file://pictures/..%2Fnotebook.json`,
    `skoura-note-file://pictures/../notebook.json`,
    `skoura-note-file://elsewhere/${big.name}`,
    `skoura-note-file://pictures/${big.name}?x=1`,
    `skoura-note-file://pictures/notebook.json`
  ]) {
    const answer = await session.defaultSession.fetch(address);
    check(answer.status === 404 && answer.headers.get("cache-control") === "no-store", `nothing else is served: ${address}`);
  }
  check(!(await store.readPicture("../notebook.json")), "the store reads only picture names");

  // ---- In the page ---------------------------------------------------------------------
  const problems = [];
  let skoura = await openSkoura(root, problems);
  let { js, click, key, typeText, at, win, send, choosers } = skoura;
  await click(await at(`t.row("My trip")`));
  await js(`await t.until(() => t.title() === "My trip" && t.editor(), "My trip"); return true;`);

  // "/" Picture: Windows' file picker.
  const chosenFile = path.join(scratch, "desk.png");
  fs.writeFileSync(chosenFile, made(1200, 800, 5).toPNG());
  await js(`t.caretAtEnd(); return true;`);
  await typeText("/picture");
  let now = await js(`await t.until(() => document.querySelector(".notes-slash:not([hidden])"), "the / menu"); return document.querySelector(".notes-slash [aria-selected=true]")?.textContent;`);
  check(/^Picture/.test(now), `typing "/picture" offers Picture (${now})`);
  await key("Enter");
  const waitFor = async (test, what) => { const end = Date.now() + 8000; while (Date.now() < end) { if (test()) return; await wait(50); } throw new Error(`Timed out: ${what}`); };
  await waitFor(() => choosers.length, "the file picker");
  check(choosers[0].mode === "selectMultiple", "Picture opens the file picker, for one picture or more");
  await send("DOM.setFileInputFiles", { files: [chosenFile], backendNodeId: choosers[0].backendNodeId });
  now = await js(`await t.until(() => t.shown().length === 1 && t.shown()[0].loaded, "the picture"); return { shown: t.shown(), text: t.editor().textContent };`);
  check(now.shown[0].width === 1200 && /^skoura-note-file:\/\/pictures\/[0-9a-f]{64}\.png$/.test(now.shown[0].src) && !now.text.includes("/picture"),
    `the chosen picture shows in the page, through skoura-note-file: (${now.shown[0].src})`);
  check(kept().length === 2, "and is kept in the notes' attachments");

  // Pasting a picture.
  const pastedBytes = made(500, 300, 6).toJPEG(88).toString("base64");
  await js(`t.caretAtEnd(); return true;`);
  now = await js(`return t.paste([t.file(${JSON.stringify(pastedBytes)}, "image.jpg", "image/jpeg")]);`);
  now = await js(`await t.until(() => t.shown().length === 2 && t.shown().every((each) => each.loaded), "the pasted picture"); return t.shown()[1];`);
  check(now.width === 500 && now.src.endsWith(".jpg"), "a pasted picture is added");

  // Dropping a file from Windows onto the page.
  const dropped = made(400, 400, 7).toPNG().toString("base64");
  now = await js(`return t.drop([t.file(${JSON.stringify(dropped)}, "drop.png", "image/png")], t.editor().querySelector("p"));`);
  check(now, "a file dropped on the page is taken by Notes, not opened");
  now = await js(`await t.until(() => t.shown().length === 3 && t.shown().every((each) => each.loaded), "the dropped picture"); return t.shown().map((each) => each.width).join(",");`);
  check(now === "400,1200,500", `a dropped picture goes where it was dropped (${now})`);

  // Skoura's lesson pictures never get in; web pictures are left out.
  const lessonCopy = made(100, 100, 8).toPNG().toString("base64");
  await js(`t.caretAtEnd(); t.hideNote(); return true;`);
  now = await js(`const taken = t.paste([t.file(${JSON.stringify(lessonCopy)}, "image.png", "image/png")], '<img src="skoura-picture://pictures/vocab/neko.png">');
    await new Promise((r) => setTimeout(r, 600)); return { taken, count: t.shown().length, note: t.note() };`);
  check(now.taken && now.count === 3 && now.note.includes("Pictures from Skoura's lessons stay in the lessons"), `a copied lesson picture is refused, saying why (${now.note})`);
  await js(`t.hideNote(); return true;`);
  now = await js(`const taken = t.drop([t.file(${JSON.stringify(lessonCopy)}, "neko.png", "image/png")], t.editor().querySelector("p"), { "text/uri-list": "skoura-picture://pictures/vocab/neko.png" });
    await new Promise((r) => setTimeout(r, 600)); return { taken, count: t.shown().length, note: t.note() };`);
  check(now.count === 3 && now.note.includes("stay in the lessons"), "and so is one dropped");
  await js(`t.hideNote(); t.caretAtEnd(); return true;`);
  now = await js(`t.paste([], '<p>From a web page <img src="https://example.com/cat.png"> and <img src="skoura-picture://pictures/vocab/neko.png"></p>');
    await new Promise((r) => setTimeout(r, 400)); return { count: t.shown().length, text: t.editor().textContent, imgs: t.editor().querySelectorAll("img:not(.notes-picture-img):not(.notes-link-icon):not(.ProseMirror-separator)").length };`);
  check(now.count === 3 && now.text.includes("From a web page") && now.imgs === 0, `pasted text keeps its words but no web or lesson picture (${JSON.stringify(now)})`);
  check(await js(`return t.note().includes("stay in the lessons");`), "and says why the lesson picture was left out");
  await js(`t.hideNote(); return true;`);
  await js(`t.paste([t.file(btoa("not a picture"), "fake.png", "image/png")]); return true;`);
  now = await js(`await t.until(() => t.note(), "a note"); return { note: t.note(), count: t.shown().length };`);
  check(now.count === 3 && /wasn't added/.test(now.note), `a file that isn't really a picture is refused (${now.note})`);
  await js(`t.hideNote(); return true;`);

  // A caption, which is its alt text.
  await click(await at(`t.pictures()[1].querySelector(".notes-picture-caption")`));
  await typeText("My desk in Kyoto");
  now = await js(`await new Promise((r) => setTimeout(r, 200)); return t.shown()[1];`);
  check(now.caption === "My desk in Kyoto" && now.alt === "My desk in Kyoto", "a caption is typed under the picture and is its alt text");
  await key("Enter");
  now = await js(`const selection = getSelection(); const line = selection.anchorNode?.nodeType === 3 ? selection.anchorNode.parentElement : selection.anchorNode;
    return { inEditor: t.editor().contains(document.activeElement) || document.activeElement === t.editor(), after: line?.closest?.("p")?.previousElementSibling?.classList.contains("notes-picture") };`);
  check(now.inEditor && now.after, "Enter in a caption goes to the line under the picture");
  check(await js(`return t.shown()[0].caption === "" && t.shown()[0].alt === "Picture";`), "a picture with no caption is read as \"Picture\"");

  // Nothing is dragged.
  now = await js(`const img = t.pictures()[0].querySelector("img"); const event = new DragEvent("dragstart", { bubbles: true, cancelable: true });
    img.dispatchEvent(event); return { draggable: img.draggable, figure: t.pictures()[0].draggable, refused: event.defaultPrevented,
      drag: getComputedStyle(img).webkitUserDrag };`);
  check(!now.draggable && !now.figure && now.refused && now.drag === "none", "a picture can't be dragged");

  // Saved, and the same after a restart.
  await js(`await new Promise((r) => setTimeout(r, 1200)); return true;`);
  await store.flush();
  const file = JSON.parse(fs.readFileSync(path.join(folder, "pages", `${id("trip")}.json`), "utf8"));
  const images = file.doc.content.filter((block) => block.type === "image");
  check(images.length === 3 && images[1].attrs.alt === "My desk in Kyoto" && images.every((each) => /^skoura-note-file:[0-9a-f]{64}\.(png|jpg)$/.test(each.attrs.src) && each.attrs.width),
    "the page keeps its pictures by name, with caption and size");
  check(kept().length === 4, `four pictures are kept: three in the page and one no page shows (${kept().length})`);
  win.destroy();
  store = serve(folder);
  skoura = await openSkoura(root, problems);
  ({ js, click, key, typeText, at, win, send, choosers } = skoura);
  await click(await at(`t.row("My trip")`));
  now = await js(`await t.until(() => t.title() === "My trip" && t.shown().length === 3 && t.shown().every((each) => each.loaded), "the pictures again"); return t.shown()[1].caption;`);
  check(now === "My desk in Kyoto", "after a restart the pictures and caption are there");

  // ---- Clean-up at start-up --------------------------------------------------------------
  win.destroy();
  await store.flush();
  const removed = await createNotesStore({ directory: folder }).cleanPictures();
  check(removed.ok && removed.removed === 1 && kept().length === 3 && !kept().includes(big.name), "at start-up, a picture no page shows is removed");
  // A page with pictures in the Trash still keeps them.
  const nb = JSON.parse(fs.readFileSync(path.join(folder, "notebook.json"), "utf8"));
  const trashed = model.trash(model.normaliseNotebook(nb, { withoutDocs: true }).notebook, id("trip"), { now: Date.now() }).notebook;
  const trashStore = createNotesStore({ directory: folder });
  await trashStore.saveNotebook(trashed);
  await trashStore.flush();
  const inTrash = await createNotesStore({ directory: folder }).cleanPictures();
  check(inTrash.ok && inTrash.removed === 0 && kept().length === 3, "pictures of a page in the Trash are kept");
  // A page that can't be read: nothing is removed.
  fs.writeFileSync(path.join(folder, "attachments", big.name), big.bytes);
  fs.writeFileSync(path.join(folder, "pages", `${id("other")}.json`), "{ not json");
  const unsure = await createNotesStore({ directory: folder }).cleanPictures();
  check(!unsure.ok && kept().length === 4, "if a page can't be read, no picture is removed");

  check(problems.filter((line) => !/Failed to load resource: net::ERR_FILE_NOT_FOUND/.test(line)).length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  process.stdout.write(`Notes pictures e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
