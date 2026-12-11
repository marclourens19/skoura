"use strict";

// The Notes editor in Skoura's real page, under its real CSP. Checked: it
// isn't loaded at start-up; the Notes feature loads the bundled editor and
// the Notes scripts once; the Notes host is the only, checked way back into
// Skoura (store, links, today, the lock); the editor keeps every block and
// mark it reads, takes typing and undo, lets nothing unsafe in from a paste
// (no script runs, no web or Skoura picture, no javascript: link), keeps a
// pasted Skoura lesson's furigana, refuses dragging and a damaged page; and
// nothing logs an error or warning, or breaks the CSP, along the way.

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
require("./support/electron-profile").useIsolatedProfile(app, "notes-editor");
app.disableHardwareAcceleration();

const PICTURE = `skoura-note-file:${"ab".repeat(32)}.png`;
const SAMPLE = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "The て-form" }] },
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "る-verbs" }] },
    {
      type: "paragraph",
      content: [
        { type: "ruby", attrs: { rt: "た" }, content: [{ type: "text", text: "食" }] },
        { type: "text", text: "べる → " },
        { type: "text", marks: [{ type: "strong" }], text: "bold" },
        { type: "text", text: " " },
        { type: "text", marks: [{ type: "em" }, { type: "underline" }], text: "both" },
        { type: "hard_break" },
        { type: "text", marks: [{ type: "strike" }], text: "gone" },
        { type: "text", marks: [{ type: "code" }], text: "code" },
        { type: "text", marks: [{ type: "highlight" }], text: "marked" },
        { type: "text", marks: [{ type: "link", attrs: { href: "https://jisho.org/" } }], text: "Jisho" }
      ]
    },
    { type: "blockquote", content: [{ type: "paragraph", content: [{ type: "text", text: "A quote" }] }] },
    { type: "callout", content: [{ type: "paragraph", content: [{ type: "text", text: "Remember this" }] }] },
    {
      type: "todo_list",
      content: [{
        type: "todo_item", attrs: { checked: true },
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Done" }] },
          { type: "todo_list", content: [{ type: "todo_item", attrs: { checked: false }, content: [{ type: "paragraph", content: [{ type: "text", text: "Under it" }] }] }] }
        ]
      }]
    },
    {
      type: "toggle", attrs: { open: false },
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Why?" }] },
        { type: "paragraph", content: [{ type: "text", text: "Because." }] }
      ]
    },
    { type: "horizontal_rule" },
    {
      type: "bullet_list",
      content: [{ type: "list_item", content: [{ type: "paragraph", content: [{ type: "text", text: "One" }] }] }]
    },
    {
      type: "ordered_list",
      attrs: { order: 3 },
      content: [{ type: "list_item", content: [{ type: "paragraph", content: [{ type: "text", text: "Three" }] }] }]
    },
    { type: "paragraph", content: [{ type: "text", text: "End" }] }
  ]
};

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1366, height: 900, webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const logged = [];
  win.webContents.on("console-message", (event) => {
    if (event.level === "warning" || event.level === "error") logged.push(`${event.level}: ${event.message}`);
  });
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };

  await win.loadURL(`file://${path.resolve(__dirname, "../src/index.html").replace(/\\/g, "/")}?view=dashboard`);
  await js(`
    window.cspViolations = [];
    document.addEventListener("securitypolicyviolation", (event) => cspViolations.push(event.violatedDirective + " " + event.blockedURI));
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    window.storeCalls = [];
    const record = (name) => async (...args) => { storeCalls.push(name); return { ok: true }; };
    const calls = ["loadNotebook", "saveNotebook", "loadPage", "savePage", "deletePage", "restoreBegin", "restoreEnd", "exportMarkdown"];
    window.desktop = { ...(window.desktop || {}), notes: Object.fromEntries(calls.map((name) => [name, record(name)])) };
  `);

  // 1. Nothing of Notes at start-up. (The lock that keeps Notes shut during
  // a test, notes-lock.js, is Skoura's own and always there.)
  const before = await js(`return {
    editor: typeof window.ProseMirror, notes: typeof window.NotesEditor, host: typeof window.NotesHost,
    tags: document.querySelectorAll('script[src*="vendor/"], script[src*="notes-"]:not([src$="notes-lock.js"])').length
  };`);
  check(before.editor === "undefined" && before.notes === "undefined" && before.host === "undefined" && before.tags === 0, `nothing of Notes loads at start-up (${JSON.stringify(before)})`);

  // 2. The Notes feature loads the editor and the Notes scripts, once.
  const loaded = await js(`
    const first = await ensureFeatureForView("notes");
    const second = await ensureNotesFeature();
    const PM = window.ProseMirror;
    return {
      same: first === second,
      frozen: Object.isFrozen(first) && Object.isFrozen(PM) && Object.isFrozen(PM.view),
      namespaces: Object.keys(PM).join(","),
      scripts: [...document.querySelectorAll("script[data-lazy-feature]")].map((script) => script.dataset.lazyFeature)
        .filter((name) => /notes|vendor|skoura-/.test(name)),
      calls: Object.keys(first).join(","),
      whiteSpace: getComputedStyle(Object.assign(document.body.appendChild(document.createElement("div")), { className: "notes-editor-text" })).whiteSpace
    };`);
  check(loaded.same && loaded.frozen, "the host is made once and the editor's namespaces are frozen");
  check(loaded.namespaces === "model,transform,state,view,history,keymap,commands,inputrules,schemaList", `the bundle exposes its packages (${loaded.namespaces})`);
  check(loaded.scripts.join(",") === "shared/notes-model.js,shared/notes-grammar-log.js,shared/notes-fill.js,shared/notes-search.js,shared/skoura-links.js,vendor/notes-editor.js,vendor/notes-icons.js,renderer/notes-host.js,renderer/notes-editor.js,renderer/notes-ui.js,renderer/notes-tree.js,renderer/notes-move.js,renderer/notes-find.js,renderer/notes-block-menu.js,renderer/notes-journal.js,renderer/notes-plan.js,renderer/notes-area.js,renderer/notes-controller.js,renderer/skoura-refs.js", `each Notes script loads once, in order (${loaded.scripts})`);
  check(loaded.calls === "store,openSkouraLink,linkCatalogue,todayStudy,lock", `the host has exactly the named calls (${loaded.calls})`);
  check(["pre-wrap", "break-spaces"].includes(loaded.whiteSpace), `the editor's text keeps its spaces (${loaded.whiteSpace})`);

  // 3. The host: checked when made, and each call works.
  const host = await js(`
    const host = await ensureNotesFeature();
    const store = window.desktop.notes;
    const ok = { store, openSkouraLink() {}, linkCatalogue() {}, todayStudy() {}, lock: { isOn() {}, onChange() {} } };
    const refuses = (calls) => { try { NotesHost.create(calls); return false; } catch (error) { return error instanceof TypeError; } };
    const refused = [
      refuses({ ...ok, accountability: {} }),
      refuses({ ...ok, store: { ...store, savePage: undefined } }),
      refuses({ ...ok, lock: { isOn() {} } }),
      refuses({ ...ok, todayStudy: undefined }),
      refuses({ ...ok, linkCatalogue: undefined }),
      refuses(null)
    ];
    await host.store.savePage("a", {});
    const changes = [];
    const stop = host.lock.onChange((on) => changes.push(on));
    const off = host.lock.isOn();
    ScreenGuard.set("notes-check", true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const on = host.lock.isOn();
    ScreenGuard.set("notes-check", false);
    await new Promise((resolve) => setTimeout(resolve, 0));
    stop();
    ScreenGuard.set("notes-check", true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    ScreenGuard.set("notes-check", false);
    const opened = await host.openSkouraLink({ type: "kanji", id: "日", label: "日" });
    const kanjiShown = !document.getElementById("kanjiView").hidden && document.getElementById("kanjiItemDialogGlyph")?.textContent === "日";
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    const unknown = await host.openSkouraLink({ type: "nothing-like-it" });
    const stayed = !document.getElementById("kanjiView").hidden;
    return { refused, saved: storeCalls.includes("savePage"), off, on, changes, today: host.todayStudy(), opened, kanjiShown, unknown, stayed };`);
  check(host.refused.every(Boolean), `the host refuses extra, missing or broken calls (${host.refused})`);
  check(host.saved, "the store call reaches desktop.notes");
  check(host.off === false && host.on === true, "the lock is on while a test guards the screen");
  check(JSON.stringify(host.changes) === "[true,false]", `the lock reports each change once, and stops when asked (${JSON.stringify(host.changes)})`);
  check(/^\d{4}-\d{2}-\d{2}$/.test(host.today.date), `today comes from Skoura's clock (${host.today.date})`);
  check(host.opened === true && host.kanjiShown, "a Skoura link opens its place (a kanji's entry)");
  check(host.unknown === false && host.stayed, "an unknown one opens nothing and says so");

  // 4. The editor: every block and mark kept, typing, undo.
  const editing = await js(`
    const PM = window.ProseMirror;
    const box = document.body.appendChild(document.createElement("div"));
    box.id = "notesEditorCheck";
    const changes = [];
    const editor = window.notesEditorCheck = NotesEditor.mount(box, { doc: ${JSON.stringify(SAMPLE)}, onChange: (doc) => changes.push(doc) });
    const same = JSON.stringify(editor.json()) === ${JSON.stringify(JSON.stringify(SAMPLE))};
    const shown = {
      ruby: box.querySelector("ruby rt")?.textContent,
      headings: [...box.querySelectorAll("h2, h3")].map((h) => h.tagName).join(","),
      link: box.querySelector("a")?.getAttribute("rel"),
      ordered: box.querySelector("ol")?.getAttribute("start"),
      todos: [...box.querySelectorAll(".notes-check")].map((tick) => tick.getAttribute("aria-checked")).join(","),
      folded: box.querySelector(".notes-toggle")?.dataset.open,
      callout: box.querySelector(".notes-callout-mark")?.textContent
    };
    editor.focus();
    editor.view.dispatch(editor.view.state.tr.setSelection(PM.state.Selection.atEnd(editor.view.state.doc)));
    return { same, shown };`);
  check(editing.same, "a page with every block and mark comes back exactly as it went in");
  check(editing.shown.ruby === "た" && editing.shown.headings === "H2,H3" && editing.shown.link === "noreferrer" && editing.shown.ordered === "3"
    && editing.shown.todos === "true,false" && editing.shown.folded === "false" && editing.shown.callout === "!", `blocks show as they should (${JSON.stringify(editing.shown)})`);
  win.webContents.insertText(" 日本語");
  const typed = await js(`
    const PM = window.ProseMirror;
    const view = window.notesEditorCheck.view;
    const text = view.state.doc.lastChild.textContent;
    PM.history.undo(view.state, view.dispatch);
    return { text, undone: view.state.doc.lastChild.textContent };`);
  check(typed.text === "End 日本語", `typing goes into the page (${typed.text})`);
  check(typed.undone === "End", `undo takes it back (${typed.undone})`);

  // Loading, the host, the editor and typing: no CSP report, error or warning.
  const quiet = await js(`return cspViolations.slice();`);
  check(quiet.length === 0 && logged.length === 0, `all quiet so far (${quiet.join("; ")} ${logged.join("; ")})`);

  // 5. Pasting: nothing unsafe gets in, a Skoura lesson's furigana does. The
  // pasted page's inline handlers come off before the HTML is read, so the
  // CSP never has to refuse them; the editor drops the rest it doesn't keep.
  const pasted = await js(`
    const PM = window.ProseMirror;
    const view = window.notesEditorCheck.view;
    view.dispatch(view.state.tr.setSelection(PM.state.Selection.atEnd(view.state.doc)));
    view.pasteHTML('<script>window.pasteRan = 1<\\/script><style>body{display:none}</style>'
      + '<p onclick="window.pasteRan = 2">Pasted <a href="javascript:window.pasteRan=3">bad</a> <a href="https://jisho.org/word/x">good</a></p>'
      + '<img src="https://example.com/x.png"><img src="skoura-picture:abc.png" onerror="window.pasteRan = 4">'
      + '<iframe src="https://example.com/"></iframe><p><ruby><rb>漢字</rb><rp>(</rp><rt>かんじ</rt><rp>)</rp></ruby>です</p>');
    await new Promise((resolve) => setTimeout(resolve, 50));
    const json = JSON.stringify(view.state.doc.toJSON());
    const box = document.getElementById("notesEditorCheck");
    // Pictures: only the learner's own are read from pasted HTML.
    const template = document.createElement("template");
    template.innerHTML = '<p>a</p><img src="${PICTURE}" alt="mine"><img src="skoura-picture:abc.png"><img src="https://example.com/y.png">';
    const parsed = PM.model.DOMParser.fromSchema(NotesEditor.schema).parse(template.content).toJSON();
    return {
      ran: window.pasteRan ?? null,
      stillShown: getComputedStyle(document.body).display !== "none",
      unsafe: /javascript:|onclick|onerror|example\\.com|skoura-picture|iframe|script/i.test(json),
      goodLink: json.includes("https://jisho.org/word/x"),
      ruby: (() => {
        let found = null;
        view.state.doc.descendants((node) => { if (node.type.name === "ruby" && node.attrs.rt === "かんじ") found = node.textContent; });
        return found;
      })(),
      domUnsafe: box.querySelectorAll("img, iframe, script, style, [onclick], [onerror]").length,
      pictures: parsed.content.filter((node) => node.type === "image").map((node) => node.attrs.src),
      csp: cspViolations.splice(0)
    };`);
  const pasteLogs = logged.splice(0);
  check(pasted.ran === null && pasted.stillShown, "nothing in a pasted page runs or styles Skoura");
  check(!pasted.unsafe && pasted.domUnsafe === 0, "no script, frame, handler, javascript: link or outside picture gets into the page");
  check(pasted.goodLink, "a web link is kept");
  check(pasted.ruby === "漢字", `a pasted Skoura lesson keeps its furigana (${pasted.ruby})`);
  check(pasted.pictures.length === 1 && pasted.pictures[0] === PICTURE, `only the learner's own picture is read (${pasted.pictures})`);
  check(pasted.csp.length === 0, `handlers come off before the paste is read, so the CSP has nothing to refuse (${pasted.csp.join("; ")})`);
  check(pasteLogs.length === 0, `and the paste logs nothing:\n${pasteLogs.join("\n")}`);

  // A page from disk or a backup is never checked the way a paste is: a link
  // in it that isn't a web or Skoura link, or a picture that isn't the
  // learner's own, is kept in the page but never drawn or copied out.
  const saved = await js(`
    const PM = window.ProseMirror;
    const view = window.notesEditorCheck.view;
    const before = view.state.doc;
    const doc = PM.model.Node.fromJSON(NotesEditor.schema, { type: "doc", content: [
      { type: "paragraph", content: [
        { type: "text", text: "bad", marks: [{ type: "link", attrs: { href: "javascript:window.savedRan=1" } }] },
        { type: "text", text: " also bad", marks: [{ type: "link", attrs: { href: " JavaScript:window.savedRan=2" } }] },
        { type: "text", text: " good", marks: [{ type: "link", attrs: { href: "https://jisho.org/word/y" } }] }] },
      { type: "image", attrs: { src: "skoura-picture://pictures/vocab/neko.png", alt: "lesson" } },
      { type: "image", attrs: { src: "https://example.com/z.png", alt: "web" } }] });
    view.dispatch(view.state.tr.replaceWith(0, view.state.doc.content.size, doc.content));
    await new Promise((resolve) => setTimeout(resolve, 50));
    const box = document.getElementById("notesEditorCheck");
    const drawn = [...box.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"));
    const shown = [...box.querySelectorAll("img[src]")].map((img) => img.getAttribute("src"));
    const copied = document.createElement("div");
    copied.append(PM.model.DOMSerializer.fromSchema(NotesEditor.schema).serializeFragment(view.state.doc.content));
    const result = {
      drawn,
      shown,
      copiedLinks: [...copied.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
      copiedPictures: [...copied.querySelectorAll("img[src]")].map((img) => img.getAttribute("src")),
      ran: window.savedRan ?? null
    };
    view.dispatch(view.state.tr.replaceWith(0, view.state.doc.content.size, before.content));
    return result;`);
  check(saved.drawn.length === 1 && saved.drawn[0] === "https://jisho.org/word/y" && saved.ran === null,
    `a saved page's javascript: links are drawn without an address; its web link keeps one (${JSON.stringify(saved.drawn)})`);
  check(saved.shown.every((src) => /^skoura-note-file:/.test(src)), `no saved picture but the learner's own is shown (${JSON.stringify(saved.shown)})`);
  check(saved.copiedLinks.join() === "https://jisho.org/word/y" && saved.copiedPictures.length === 0,
    `nor copied out (${JSON.stringify(saved.copiedLinks)}, ${JSON.stringify(saved.copiedPictures)})`);

  // 6. No dragging; a damaged page is refused, not emptied; read-only works.
  const guarded = await js(`
    const box = document.getElementById("notesEditorCheck");
    const text = box.querySelector(".notes-editor-text");
    const drag = new DragEvent("dragstart", { bubbles: true, cancelable: true });
    text.querySelector("p").dispatchEvent(drag);
    let refused = null;
    try { NotesEditor.mount(document.createElement("div"), { doc: { type: "doc", content: [{ type: "no-such-block" }] } }); }
    catch (error) { refused = error.code; }
    window.notesEditorCheck.setEditable(false);
    const readOnly = text.getAttribute("contenteditable");
    window.notesEditorCheck.destroy();
    box.remove();
    return { dragBlocked: drag.defaultPrevented, refused, readOnly, csp: cspViolations };`);
  check(guarded.dragBlocked, "text can't be dragged out of a page");
  check(guarded.refused === "bad-doc", `a page the editor can't read is refused (${guarded.refused})`);
  check(guarded.readOnly === "false", "a page can be shown read-only");
  check(guarded.csp.length === 0, `nothing else meets the CSP (${guarded.csp.join("; ")})`);
  check(logged.length === 0, `no other console errors or warnings:\n${logged.join("\n")}`);

  console.log(`Notes editor e2e passed (${checks} checks).`);
  win.destroy();
  app.quit();
}).catch((error) => {
  console.error(error.stack || error);
  app.exit(1);
});
setTimeout(() => app.exit(2), 60000).unref();
