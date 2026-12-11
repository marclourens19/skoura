"use strict";

// Notes, checked the way the rest of Skoura is (contrast-audit.js,
// display-scale-audit.js, accessibility-audit.js), on the real Skoura with a
// notebook that has every kind of page and block, in Skoura's window and in
// Notes' own window.
//
// node tests/notes-audit.js runs it at 100%, 125%, 150% and 200% display
// scale. At each scale, every screen of Notes (light and dark) is laid out
// at the windows' smallest sizes (Skoura 1000 × 640, Notes 420 × 520) with
// nothing pushed out of sight. At 100% also:
// - contrast: every piece of text on every screen, as drawn, against what is
//   behind it (4.5:1, or 3:1 for large text), in light and dark;
// - accessibility: every control has a name in the accessibility tree; the
//   page list is a tree of tree items, the editor a multi-line text box,
//   menus are menus of menu items, dialogs have names; with reduced motion
//   nothing in Notes moves;
// - the keyboard alone: into Notes, through it with Tab (focus always
//   visible, never lost), the page list with the arrows, search, the block
//   menu, renaming, the page list folded and back.

const path = require("path");

const scaleArgument = process.argv.find((argument) => argument.startsWith("--scale="));
// --shots=<folder>: also saves a picture of each screen there, to look at.
const shotsArgument = process.argv.find((argument) => argument.startsWith("--shots="));

if (!process.versions.electron) {
  const { runElectronTest } = require("./support/electron-profile");
  for (const scale of [1, 1.25, 1.5, 2]) {
    const result = runElectronTest({ script: __filename, args: [`--scale=${scale}`], label: `notes-audit-${scale}`, timeout: 400000 });
    if (result.status !== 0) {
      process.stderr.write(`Notes audit failed at ${scale * 100}%.\n`);
      process.exit(1);
    }
  }
  process.stdout.write("Notes audit passed at 100%, 125%, 150% and 200%.\n");
  process.exit(0);
}

const { app, BrowserWindow } = require("electron");
const scale = Number(scaleArgument?.split("=")[1]) || 1;
app.commandLine.appendSwitch("force-device-scale-factor", String(scale));
const {
  check, delay, until, js, cdp, press, type, notesWindows, start, skouraWindow, report
} = require("./support/notes-app");

start();
const FULL = scale === 1;
app.on("will-quit", () => { process.exitCode = report(`Notes audit at ${scale * 100}%`); });

// ---- The notebook ---------------------------------------------------------------------------

const TODAY = new Date().toISOString().slice(0, 10);
// Every block, mark and card, in the editor's own document form.
const RICH_DOC = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Verbs and their groups" }] },
    { type: "paragraph", content: [
      { type: "text", text: "Plain words, " }, { type: "text", marks: [{ type: "strong" }], text: "bold" },
      { type: "text", text: ", " }, { type: "text", marks: [{ type: "em" }], text: "italic" },
      { type: "text", text: ", " }, { type: "text", marks: [{ type: "code" }], text: "code" },
      { type: "text", text: " and a link to " },
      { type: "skoura_link", attrs: { ref: { type: "grammar-lesson", id: "masu-masen", label: "Polite verbs" } } },
      { type: "text", text: "." }
    ] },
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "る-verbs" }] },
    { type: "bullet_list", content: [
      { type: "list_item", content: [{ type: "paragraph", content: [{ type: "text", text: "食べる → 食べます" }] }] },
      { type: "list_item", content: [{ type: "paragraph", content: [{ type: "text", text: "見る → 見ます" }] }] }
    ] },
    { type: "ordered_list", attrs: { order: 1 }, content: [
      { type: "list_item", content: [{ type: "paragraph", content: [{ type: "text", text: "Drop る" }] }] },
      { type: "list_item", content: [{ type: "paragraph", content: [{ type: "text", text: "Add ます" }] }] }
    ] },
    { type: "todo_list", content: [
      { type: "todo_item", attrs: { checked: true }, content: [{ type: "paragraph", content: [{ type: "text", text: "Read lesson 12" }] }] },
      { type: "todo_item", attrs: { checked: false }, content: [{ type: "paragraph", content: [{ type: "text", text: "Do the quiz" }] }] }
    ] },
    { type: "callout", content: [{ type: "paragraph", content: [{ type: "text", text: "行く is the odd one out." }] }] },
    { type: "toggle", attrs: { open: true }, content: [
      { type: "paragraph", content: [{ type: "text", text: "Why it matters" }] },
      { type: "paragraph", content: [{ type: "text", text: "Every polite sentence ends this way." }] }
    ] },
    { type: "blockquote", content: [{ type: "paragraph", content: [{ type: "text", text: "Practice a little every day." }] }] },
    { type: "horizontal_rule" },
    { type: "paragraph", content: [
      { type: "ruby", attrs: { rt: "た" }, content: [{ type: "text", text: "食" }] }, { type: "text", text: "べる means to eat." }
    ] },
    { type: "lesson_card", attrs: { ref: { type: "grammar-lesson", id: "masu-masen", label: "Polite verbs" } } },
    { type: "word_card", attrs: { ref: { type: "word", id: "taberu", label: "食べる" } } },
    { type: "kanji_card", attrs: { ref: { type: "kanji", id: "食", label: "食" } } },
    { type: "page_link", attrs: { id: "PAGE_CHILD" } },
    { type: "paragraph" }
  ]
};

// Builds it in Skoura's page with the model and saves it through the page's
// own calls, then has Skoura's Notes read it again.
const SEED = `
  const M = NotesModel;
  const now = Date.now();
  let nb = (await window.desktop.notes.loadNotebook()).notebook;
  let made = M.addSection(nb, "Grammar study"); nb = made.notebook; const section = made.id;
  made = M.addPage(nb, { title: "Verbs", glyph: "動", parentId: section, now }); nb = made.notebook; const rich = made.id;
  made = M.addPage(nb, { title: "Groups in detail", parentId: rich, now }); nb = made.notebook; const child = made.id;
  made = M.addPage(nb, { title: "Particles", now }); nb = made.notebook; const particles = made.id;
  made = M.addPage(nb, { title: "An old page", now }); nb = made.notebook; nb = M.trash(nb, made.id, { now });
  made = M.addPage(nb, { kind: "plan", title: "Road to N5", now }); nb = made.notebook; const plan = made.id;
  nb = M.setExamDate(nb, plan, "2027-07-04", { now });
  const due = (days) => new Date(now + days * 86400000).toISOString().slice(0, 10);
  [["Hiragana rows", "kana", -2, "done"], ["Lessons 1 to 10", "grammar", 3, "doing"], ["Unit 1 words", "vocab", 6, "todo"],
    ["First 20 kanji", "kanji", 9, "todo"], ["One graded book", "reading", null, "todo"], ["Practice test 1", "exam", 14, "todo"]]
    .forEach(([task, sectionName, days, status]) => {
      nb = M.addTask(nb, plan, { task, section: sectionName, due: days === null ? null : due(days), status }, { now }).notebook;
    });
  made = M.journalPage(nb, ${JSON.stringify(TODAY)}, { now }); nb = made.notebook; const journal = made.id;
  nb = M.setFavorite(nb, rich, true);
  const doc = JSON.parse(${JSON.stringify(JSON.stringify(RICH_DOC))}.replace("PAGE_CHILD", child));
  await notesArea.pause();
  const saves = [await window.desktop.notes.saveNotebook(nb)];
  const page = (id, pageDoc) => ({ ...nb.pages[id], doc: pageDoc });
  const words = (text) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
  saves.push(await window.desktop.notes.savePage(page(rich, doc)));
  saves.push(await window.desktop.notes.savePage(page(child, words("Group 1, group 2 and the two odd ones."))));
  saves.push(await window.desktop.notes.savePage(page(particles, words("は, が, を and に."))));
  saves.push(await window.desktop.notes.savePage(page(journal, words("Studied for 40 minutes. The て-form is getting easier."))));
  await notesArea.resume();
  window.auditPages = { rich, child, particles, plan, journal };
  return saves.every((answer) => answer.ok);`;

// ---- Measuring --------------------------------------------------------------------------------

// Every piece of visible text, as drawn: its colour (with any opacity on the
// way up) over the colours behind it. Disabled controls are left out, as
// WCAG leaves them out.
const TEXT_SAMPLES = `
  const parse = (value) => {
    const text = String(value);
    let match = text.match(/rgba?\\(([^)]+)\\)/);
    if (match) {
      const parts = match[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
    }
    match = text.match(/color\\(srgb ([^)]+)\\)/);
    if (match) {
      const parts = match[1].split(/[ /]+/).filter(Boolean).map(Number);
      return [parts[0] * 255, parts[1] * 255, parts[2] * 255, parts.length > 3 ? parts[3] : 1];
    }
    return [0, 0, 0, 0];
  };
  const over = (top, bottom) => [0, 1, 2].map((i) => top[i] * top[3] + bottom[i] * (1 - top[3])).concat(1);
  const backgroundOf = (node) => {
    const layers = [];
    for (let current = node; current; current = current.parentElement) {
      const colour = parse(getComputedStyle(current).backgroundColor);
      if (colour[3] > 0) layers.push(colour);
      if (colour[3] >= 1) break;
    }
    const base = parse(getComputedStyle(document.documentElement).backgroundColor);
    return layers.reverse().reduce((bottom, top) => over(top, bottom), base[3] ? base : [255, 255, 255, 1]);
  };
  const opacityOf = (node) => {
    let opacity = 1;
    for (let current = node; current; current = current.parentElement) opacity *= Number(getComputedStyle(current).opacity);
    return opacity;
  };
  const toCss = (rgb) => rgb.slice(0, 3).map(Math.round);
  const lum = (rgb) => {
    const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
    return .2126 * r + .7152 * g + .0722 * b;
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const results = [];
  for (const node of document.querySelectorAll("body *")) {
    if (!node.getClientRects().length) continue;
    if (node.closest("[hidden], .sr-only, [aria-hidden='true'], :disabled, [aria-disabled='true'], .exam-guard-cover, .app-sidebar")) continue;
    if (![...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim())) continue;
    const style = getComputedStyle(node);
    if (style.visibility === "hidden") continue;
    const background = backgroundOf(node);
    const fg = parse(style.color);
    const opacity = opacityOf(node);
    if (opacity < .05) continue;
    const colour = over([fg[0], fg[1], fg[2], fg[3] * opacity], background);
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.6 && Number(style.fontWeight) >= 700);
    results.push({
      text: node.textContent.trim().slice(0, 32),
      where: String(node.className?.baseVal ?? node.className).slice(0, 60) || node.tagName.toLowerCase(),
      ratio: Number(ratio(toCss(colour), toCss(background)).toFixed(2)),
      minimum: large ? 3 : 4.5
    });
  }
  return results;`;

// Nothing pushed out of sight: the page doesn't scroll sideways, and every
// control and line of text sits inside the window (or inside a box that
// scrolls sideways, as a wide table does).
const LAYOUT = `
  const width = document.documentElement.clientWidth;
  const problems = [];
  if (document.scrollingElement.scrollWidth > width + 1) problems.push("the page scrolls sideways (" + document.scrollingElement.scrollWidth + " > " + width + ")");
  const scrollsSideways = (node) => {
    for (let current = node.parentElement; current; current = current.parentElement) {
      const overflow = getComputedStyle(current).overflowX;
      if ((overflow === "auto" || overflow === "scroll") && current.scrollWidth > current.clientWidth + 1) return true;
    }
    return false;
  };
  const describe = (node) => (node.getAttribute("aria-label") || node.textContent.trim().slice(0, 30) || node.className) + " (" + String(node.className?.baseVal ?? node.className).slice(0, 40) + ")";
  for (const node of document.querySelectorAll("#notesView *, body.notes-window-body *")) {
    if (!node.getClientRects().length || node.closest("[hidden], .sr-only")) continue;
    const style = getComputedStyle(node);
    if (style.visibility === "hidden" || style.position === "fixed" && node.classList.contains("sr-only")) continue;
    const interactive = node.matches("button, input, textarea, select, a[href], [role=treeitem], [role=menuitem], [role=option], [role=tab], [contenteditable=true]");
    const rect = node.getBoundingClientRect();
    // Visually hidden labels (one pixel, clipped) are for screen readers.
    if (rect.width <= 1 && rect.height <= 1) continue;
    if (interactive && rect.width > 0 && (rect.left < -1 || rect.right > width + 1) && !scrollsSideways(node)) {
      problems.push("out of the window: " + describe(node) + " [" + Math.round(rect.left) + ", " + Math.round(rect.right) + "]");
    }
    // Text cut off without an ellipsis.
    const ownText = [...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim());
    if (ownText && style.overflowX === "hidden" && style.textOverflow !== "ellipsis" && node.scrollWidth > node.clientWidth + 2) {
      problems.push("text cut off: " + describe(node) + " (" + node.scrollWidth + " > " + node.clientWidth + ")");
    }
  }
  return problems;`;

// ---- The screens ------------------------------------------------------------------------------

const waitFor = (test, what, ms = 4000) => `{
  const end = Date.now() + ${ms};
  while (!(${test})) {
    if (Date.now() > end) throw new Error("waiting for ${what}");
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}`;
const shown = (selector) => `Boolean([...document.querySelectorAll(${JSON.stringify(selector)})].find((n) => n.getClientRects().length))`;
const closeAll = `
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
  // Escape where the focus is, as a key press would arrive.
  (document.activeElement || document).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 60));`;
const openRow = (title) => `
  ${closeAll}
  [...document.querySelectorAll(".notes-row")].find((row) => row.textContent.trim().replace(/^.\\s*/u, "").startsWith(${JSON.stringify(title)}) || row.textContent.includes(${JSON.stringify(title)}))?.click();
  ${waitFor(`document.querySelector('.notes-crumb[aria-current="page"]')?.textContent.includes(${JSON.stringify(title)})`, title)}`;

// Each: [name, code run in the page to reach it]. They run in order.
const SCREENS = [
  ["a page with every block", `${openRow("Verbs")}
    ${waitFor(shown(".notes-editor-text .notes-callout, .notes-editor-text [data-callout], .notes-editor-text aside"), "the blocks")}`],
  ["the block menu", `${openRow("Verbs")}
    const text = document.querySelector(".notes-editor-text");
    text.focus();
    const range = document.createRange();
    range.selectNodeContents(text.lastElementChild);
    range.collapse(false);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    window.auditType = "/";`],
  ["a page's menu", `${closeAll}
    ${waitFor(`!${shown(".notes-slash")}`, "the block menu closed")}
    document.querySelector(".notes-page-more").click();
    ${waitFor(shown("[role=menu]"), "the page menu")}`],
  ["search", `${closeAll}
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", code: "KeyK", ctrlKey: true, bubbles: true }));
    window.auditType = "Verbs";`],
  ["search with no results", `${closeAll}
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", code: "KeyK", ctrlKey: true, bubbles: true }));
    window.auditType = "zzzz";`],
  ["Trash", `${closeAll}
    [...document.querySelectorAll(".notes-place")].find((row) => row.textContent.startsWith("Trash")).click();
    ${waitFor(`document.body.textContent.includes("An old page") && ${shown(".notes-trash, [class*=trash]")}`, "Trash")}`],
  ["the journal", `${closeAll}
    [...document.querySelectorAll(".notes-place")].find((row) => row.textContent.startsWith("Journal")).click();
    ${waitFor(`document.querySelector(".notes-editor-text")?.textContent.includes("40 minutes")`, "the journal page")}`],
  ["a study plan as a table", `${openRow("Road to N5")}
    [...document.querySelectorAll(".kh-segment")].find((b) => b.textContent === "Table").click();
    ${waitFor(shown(".notes-plan-table"), "the table")}`],
  ["a study plan as a board", `
    [...document.querySelectorAll(".kh-segment")].find((b) => b.textContent === "Board").click();
    await new Promise((resolve) => setTimeout(resolve, 150));`],
  ["a study plan as a calendar", `
    [...document.querySelectorAll(".kh-segment")].find((b) => b.textContent === "Calendar").click();
    await new Promise((resolve) => setTimeout(resolve, 150));`]
];

async function reach(contents, name, code) {
  await js(contents, `${code}\nreturn true;`);
  const typed = await js(contents, "const t = window.auditType; window.auditType = null; return t;");
  if (typed === "/") {
    // On a new empty line, where "/" opens the menu.
    await press(contents, "Return");
    await press(contents, "Slash");
    await delay(250);
  } else if (typed) {
    await type(contents, typed);
    await delay(250);
  }
  await delay(120);
}

async function picture(contents, where, theme, screen) {
  if (!shotsArgument) return;
  const folder = shotsArgument.slice("--shots=".length);
  require("fs").mkdirSync(folder, { recursive: true });
  const name = `${where} ${screen} ${theme}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const image = await contents.capturePage();
  require("fs").writeFileSync(path.join(folder, `${name}.png`), image.toPNG());
}

async function measure(contents, where, theme, screen) {
  const dark = await js(contents, "const set = document.documentElement.dataset.theme; return set ? set === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;");
  check(dark === (theme === "dark"), `${where}, ${screen}: drawn in the ${theme} theme`);
  await picture(contents, where, theme, screen);
  if (FULL) {
    const samples = await js(contents, TEXT_SAMPLES);
    check(samples.length > 3, `${where}, ${screen}, ${theme}: text to measure (${samples.length})`);
    const low = samples.filter((sample) => sample.ratio < sample.minimum);
    check(!low.length, `${where}, ${screen}, ${theme}: every text at least 4.5:1 (3:1 large)${low.length ? `: ${low.slice(0, 6).map((s) => `"${s.text}" ${s.where} ${s.ratio}`).join("; ")}` : ""}`);
  }
  const problems = await js(contents, LAYOUT);
  check(!problems.length, `${where}, ${screen}, ${theme} at ${scale * 100}%: laid out whole${problems.length ? `: ${problems.slice(0, 5).join("; ")}` : ""}`);
}

// Names and roles, read from Chromium's own accessibility tree.
async function accessibility(contents, where, screen) {
  if (!FULL) return;
  await cdp(contents, "Accessibility.enable", {});
  const { nodes } = await cdp(contents, "Accessibility.getFullAXTree", {});
  const NAMED = new Set(["button", "menuitem", "menuitemcheckbox", "menuitemradio", "treeitem", "textbox", "checkbox", "link", "tab", "combobox", "option", "searchbox", "switch", "radio", "slider", "spinbutton", "tree", "menu", "dialog", "grid", "listbox", "progressbar"]);
  const nameless = nodes.filter((node) => !node.ignored && NAMED.has(node.role?.value) && !String(node.name?.value || "").trim());
  const described = [];
  for (const node of nameless.slice(0, 4)) {
    const html = await cdp(contents, "DOM.getOuterHTML", { backendNodeId: node.backendDOMNodeId }).then((r) => r.outerHTML.slice(0, 140), () => "?");
    described.push(`${node.role.value}: ${html}`);
  }
  check(!nameless.length, `${where}, ${screen}: every control has a name${described.length ? `: ${described.join(" | ")}` : ""}`);
}

// themes: Skoura's page, which sets the theme for both windows.
async function screensIn(contents, where, themes) {
  for (const theme of ["light", "dark"]) {
    await js(themes, `await window.desktop.setNativeTheme(${JSON.stringify(theme)}); return true;`);
    await delay(250);
    for (const [screen, code] of SCREENS) {
      await reach(contents, screen, code);
      await measure(contents, where, theme, screen);
      if (theme === "light") await accessibility(contents, where, screen);      // The "/" and its line go again, so the page is as it was.
      if (screen === "the block menu") {
        await press(contents, "Escape");
        await press(contents, "Backspace");
        await press(contents, "Backspace");
      }
    }
    await js(contents, `${closeAll} return true;`);
  }
}

async function run() {
  const main = await skouraWindow();
  const m = main.webContents;
  main.setContentSize(1000, 640);
  await delay(300);
  await js(m, "await showView('notes'); return true;");
  await until(() => js(m, "return Boolean(document.querySelector('#notesView .notes-empty-actions button'));"), "the first page card");

  // ---- Before there are pages -----------------------------------------------------------------
  for (const theme of ["light", "dark"]) {
    await js(m, `await window.desktop.setNativeTheme(${JSON.stringify(theme)}); return true;`);
    await delay(200);
    await measure(m, "Skoura", theme, "no pages yet");
  }
  await accessibility(m, "Skoura", "no pages yet");

  // ---- Every screen in Skoura's window --------------------------------------------------------
  check(await js(m, SEED), "the audit's notebook is saved");
  await until(() => js(m, "return document.querySelectorAll('#notesView [role=treeitem]').length >= 3;"), "the page list");
  await js(m, "notesArea.setPagesOpen(true); return true;");
  await screensIn(m, "Skoura", m);

  // ---- Structure and motion -------------------------------------------------------------------
  if (FULL) {
    await reach(m, "page", SCREENS[0][1]);
    const roles = await js(m, `const tree = document.querySelector("#notesView [role=tree]");
      const item = tree?.querySelector("[role=treeitem]");
      const text = document.querySelector("#notesView .notes-editor-text");
      return {
        tree: Boolean(tree) && Boolean(tree.getAttribute("aria-label") || tree.getAttribute("aria-labelledby")),
        items: [...document.querySelectorAll("#notesView [role=treeitem]")].every((n) => n.hasAttribute("aria-level") || n.closest("[role=group], [role=tree]")),
        expandable: [...document.querySelectorAll("#notesView [role=treeitem][aria-expanded]")].length > 0,
        current: document.querySelectorAll("#notesView [role=treeitem][aria-selected=true], #notesView [role=treeitem][aria-current]").length > 0,
        editor: text?.getAttribute("role") === "textbox" && text.getAttribute("aria-multiline") === "true" && Boolean(text.getAttribute("aria-label") || text.getAttribute("aria-labelledby")),
        lists: Boolean(text?.querySelector("ul, ol")),
        title: Boolean(document.querySelector("#notesView .notes-title-text")?.getAttribute("aria-label"))
      };`);
    check(roles.tree && roles.items, `the page list is a named tree of tree items (${JSON.stringify(roles)})`);
    check(roles.expandable && roles.current, "a page with sub-pages says whether it is open, and the open page is marked");
    check(roles.editor && roles.title, "the page is a named, multi-line text box under a named title");
    check(roles.lists, "lists are real lists to a screen reader");
    await js(m, `document.querySelector(".notes-page-more").click(); return true;`);
    await delay(150);
    const menu = await js(m, `const open = [...document.querySelectorAll("[role=menu]")].find((n) => n.getClientRects().length);
      return { menu: Boolean(open) && Boolean(open.getAttribute("aria-label") || open.getAttribute("aria-labelledby")), items: open ? [...open.querySelectorAll("[role=menuitem], [role=menuitemcheckbox]")].length : 0, focus: open?.contains(document.activeElement) };`);
    check(menu.menu && menu.items > 2 && menu.focus, `a page's menu is a named menu of menu items, with the focus in it (${JSON.stringify(menu)})`);
    await js(m, `${closeAll} return true;`);

    await cdp(m, "Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    const motion = await js(m, `const moving = [];
      for (const node of document.querySelectorAll("#notesView, #notesView *")) {
        const style = getComputedStyle(node);
        const longest = (value) => Math.max(...value.split(",").map((part) => parseFloat(part) * (part.trim().endsWith("ms") ? 1 : 1000)));
        if (longest(style.transitionDuration) > 1 || (style.animationName !== "none" && longest(style.animationDuration) > 1)) moving.push(String(node.className).slice(0, 40));
      }
      return moving;`);
    check(!motion.length, `with reduced motion, nothing in Notes moves${motion.length ? `: ${motion.slice(0, 5).join(", ")}` : ""}`);
    await cdp(m, "Emulation.setEmulatedMedia", { features: [] });
  }

  // ---- Keyboard only --------------------------------------------------------------------------
  if (FULL) await keyboardWalk(main);

  // ---- Notes' own window, at its smallest ------------------------------------------------------
  await js(m, "await window.desktop.setNativeTheme('light'); return true;");
  await js(m, `${closeAll} document.querySelector("#notesView .notes-page-beside").click(); return true;`);
  const win = await until(() => notesWindows()[0], "Notes' window");
  const n = win.webContents;
  await until(() => !n.isLoading() && js(n, "return Boolean(document.querySelector('.notes-editor-text'));"), "Notes' window page");
  win.setContentSize(420, 520);
  await delay(300);
  for (const theme of ["light", "dark"]) {
    await js(m, `await window.desktop.setNativeTheme(${JSON.stringify(theme)}); return true;`);
    await delay(250);
    await measure(m, "Skoura", theme, "the card while Notes is in its own window");
  }
  await accessibility(m, "Skoura", "the card while Notes is in its own window");
  await screensIn(n, "Notes' window", m);
  await js(n, `document.querySelector(".notes-pages-show, .notes-page-pages, [aria-label='Show pages']")?.click(); return true;`);
  await delay(250);
  for (const theme of ["light", "dark"]) {
    await js(m, `await window.desktop.setNativeTheme(${JSON.stringify(theme)}); return true;`);
    await delay(250);
    await measure(n, "Notes' window", theme, "the page list over the page");
  }
  await js(m, "await window.desktop.setNativeTheme('system'); return true;");
  app.quit();
}

// Into Notes and through it without a mouse.
async function keyboardWalk(main) {
  const m = main.webContents;
  await js(m, `${closeAll} await showView("dashboard"); document.getElementById("notesNav").focus(); return true;`);
  main.focus();
  await press(m, "Enter");
  await until(() => js(m, "return !document.getElementById('notesView').hidden && Boolean(document.querySelector('#notesView .notes-editor-text'));"), "Notes from the sidebar by Enter");
  check(true, "Enter on the sidebar's Notes opens it");

  // Tab through the whole area: the focus is always somewhere visible, and
  // always shows.
  const FOCUS = `const node = document.activeElement;
    if (!node || node === document.body) return { lost: true };
    const style = getComputedStyle(node);
    const ring = (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== "none";
    const caret = node.isContentEditable || node.matches("input, textarea");
    return {
      lost: false,
      label: (node.getAttribute("aria-label") || node.textContent.trim().slice(0, 24) || node.tagName) + " (" + String(node.className).slice(0, 36) + ")",
      inNotes: Boolean(node.closest("#notesView")),
      visible: node.getClientRects().length > 0 && !node.closest("[hidden]"),
      shows: ring || caret,
      windowFocused: document.hasFocus()
    };`;
  const stops = [];
  for (let step = 0; step < 45; step += 1) {
    await press(m, "Tab");
    await delay(40);
    let at = await js(m, FOCUS);
    // Chromium draws no focus ring while its window isn't the active one, so
    // a window that came to the front for a moment would hide it. Make
    // Skoura's window active again and look once more; with the window
    // active, a missing ring still fails.
    if (!at.lost && at.visible && !at.shows && !at.windowFocused) {
      main.focus();
      await until(() => js(m, "return document.hasFocus();"), "Skoura's window active again", 3000).catch(() => {});
      at = await js(m, FOCUS);
    }
    stops.push(at);
  }
  const lost = stops.filter((stop) => stop.lost || !stop.visible);
  const unseen = stops.filter((stop) => !stop.lost && stop.visible && !stop.shows);
  check(!lost.length, `Tab never loses the focus or puts it somewhere unseen${lost.length ? `: ${JSON.stringify(lost.slice(0, 3))}` : ""}`);
  check(!unseen.length, `the focus always shows${unseen.length ? `: ${[...new Set(unseen.map((s) => s.label))].slice(0, 6).join("; ")}` : ""}`);
  const labels = stops.map((stop) => stop.label || "").join(" | ");
  check(/Search/.test(labels) && /treeitem|notes-page-row/.test(labels) && /notes-editor-text|Page title/.test(labels),
    `Tab reaches search, the page list and the page (${stops.filter((s) => s.inNotes).length} stops in Notes)`);

  // The page list with the arrows; Enter opens a page.
  await js(m, `const first = [...document.querySelectorAll('#notesView [role=tree]')].find((tree) => tree.querySelectorAll('[role=treeitem]').length > 1).querySelector('[role=treeitem]'); first.focus(); window.auditFirst = first; return true;`);
  const first = await js(m, "return document.activeElement.textContent.trim();");
  await press(m, "ArrowDown");
  await delay(60);
  const second = await js(m, "const node = document.activeElement; return node.getAttribute('role') === 'treeitem' && node !== window.auditFirst ? node.textContent.trim() : null;");
  check(second, `the arrows move through the page list (${first} → ${second})`);
  await press(m, "Return");
  await until(() => js(m, `return document.querySelector('#notesView .notes-crumb[aria-current="page"]')?.textContent.includes(${JSON.stringify(second)}.replace(/^\\S\\s*/u, "").slice(0, 6));`), "the page opened by Enter", 4000)
    .then(() => check(true, "Enter opens the page"), () => check(false, "Enter opens the page"));

  // F2 renames; Escape leaves the name as it was.
  await js(m, `document.querySelector('#notesView [role=treeitem]').focus(); return true;`);
  await press(m, "F2");
  await delay(120);
  const renaming = await js(m, "return document.activeElement?.tagName === 'INPUT' && Boolean(document.activeElement.closest('#notesView'));");
  await press(m, "Escape");
  await delay(120);
  const back = await js(m, "return document.activeElement?.getAttribute('role') === 'treeitem';");
  check(renaming && back, "F2 renames a page from the list, and Escape puts the focus back on it");

  // Search: Ctrl+K, type, Enter opens the page; Escape returns.
  await press(m, "K", 2);
  await delay(150);
  await type(m, "Particles");
  await delay(400);
  await press(m, "Return");
  await until(() => js(m, `return document.querySelector('#notesView .notes-crumb[aria-current="page"]')?.textContent.includes("Particles");`), "the search result opened", 4000)
    .then(() => check(true, "Ctrl+K, a word and Enter open a page"), () => check(false, "Ctrl+K, a word and Enter open a page"));

  // The block menu: "/" in the text, arrows, Enter, Escape.
  await until(() => js(m, `return Boolean(document.querySelector("#notesView .notes-editor-text"));`), "the page's text", 4000);
  await js(m, `const text = document.querySelector("#notesView .notes-editor-text");
    text.focus();
    const range = document.createRange();
    range.selectNodeContents(text.lastElementChild);
    range.collapse(false);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    return true;`);
  await press(m, "Return");
  await press(m, "Slash");
  await delay(250);
  const SLASH = `[...document.querySelectorAll("#notesView .notes-slash")].find((n) => !n.hidden && n.getClientRects().length)`;
  const menu = await js(m, `const open = ${SLASH};
    if (!open) return null;
    const picked = open.querySelector("[role=option][aria-selected=true]");
    return { name: open.getAttribute("aria-label"), picked: picked?.textContent.slice(0, 20), owned: document.activeElement.getAttribute("aria-activedescendant") === picked?.id };`);
  check(menu && menu.picked && menu.owned, `"/" opens the block menu with one choice picked, and the text says which (${JSON.stringify(menu)})`);
  await press(m, "ArrowDown");
  await press(m, "ArrowDown");
  await press(m, "Return");
  await delay(200);
  const inserted = await js(m, `return { open: Boolean(${SLASH}), picked: document.activeElement?.classList.contains("notes-editor-text") };`);
  check(!inserted.open && inserted.picked, "Enter picks the block and closes the menu, the caret still in the text");
  await press(m, "Slash");
  await delay(150);
  await press(m, "Escape");
  await delay(150);
  const closed = await js(m, `return !(${SLASH}) && document.activeElement?.classList.contains("notes-editor-text");`);
  check(closed, "Escape closes the block menu and leaves the focus in the text");

  // Ctrl+\ folds the page list and brings it back.
  const before = await js(m, "return notesArea.pagesOpen();");
  await press(m, "Backslash", 2);
  await delay(250);
  const folded = await js(m, "return notesArea.pagesOpen();");
  await press(m, "Backslash", 2);
  await delay(250);
  const again = await js(m, "return notesArea.pagesOpen();");
  check(folded !== before && again === before, "Ctrl+\\ folds the page list and brings it back");
}

run().catch((error) => {
  check(false, `the run finished (${error.stack || error.message})`);
  app.exit(1);
});
