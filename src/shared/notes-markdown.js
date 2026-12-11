(function initNotesMarkdown(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.NotesMarkdown = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // Notes to Markdown: a page as one .md file, or the whole notebook as a
  // folder of them (sub-pages in a folder named after their page, journal
  // days in "Journal", the learner's own pictures in "pictures").
  //
  // Furigana is written the way Japanese text writes it without ruby:
  // 漢字（かんじ）. A link to something in Skoura is written as its label,
  // since a Markdown file can't open Skoura. Nothing in the Trash is
  // exported. Blocks this version doesn't know are written as their text,
  // so nothing the learner wrote is lost.

  const PICTURE_SOURCE = /^skoura-note-file:([0-9a-f]{64}\.(?:png|jpg|webp|gif))$/;
  const RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i;
  const STATUS_WORDS = { todo: "To do", doing: "Doing", done: "Done" };
  const SECTION_WORDS = { kana: "Kana", grammar: "Grammar", vocab: "Vocab", kanji: "Kanji", reading: "Reading", exam: "Exam" };

  // ---- Text -------------------------------------------------------------------

  // Characters Markdown would read as formatting are escaped.
  function escapeText(text) {
    return String(text).replace(/([\\`*_[\]<>|~])/g, "\\$1");
  }

  // A line that would start a heading, list, quote or rule is escaped at its
  // start, so text stays text.
  function escapeLineStart(line) {
    return line
      .replace(/^(\s*)([#>+-])/, "$1\\$2")
      .replace(/^(\s*\d+)([.)])/, "$1\\$2");
  }

  function wrapMarks(text, marks) {
    if (!text) return text;
    let out = text;
    const names = new Set((marks || []).map((mark) => mark?.type));
    if (names.has("code")) out = `\`${String(out).replace(/\\([\\`*_[\]<>|~])/g, "$1").replace(/`/g, "'")}\``;
    if (names.has("strong")) out = `**${out}**`;
    if (names.has("em")) out = `*${out}*`;
    if (names.has("strike")) out = `~~${out}~~`;
    const link = (marks || []).find((mark) => mark?.type === "link" && typeof mark.attrs?.href === "string");
    if (link && /^(https?:|mailto:)/i.test(link.attrs.href)) out = `[${out}](${link.attrs.href.replace(/[()\s]/g, encodeURIComponent)})`;
    return out;
  }

  // The plain text inside any node.
  function plainText(node) {
    if (!node || typeof node !== "object") return "";
    if (node.type === "text") return String(node.text || "");
    if (node.type === "ruby") return rubyText(node);
    if (node.type === "hard_break") return " ";
    const label = refLabel(node);
    if (label) return label;
    return (Array.isArray(node.content) ? node.content : []).map(plainText).join("");
  }

  function rubyText(node) {
    const base = (Array.isArray(node.content) ? node.content : []).map((child) => String(child?.text || "")).join("");
    const reading = String(node.attrs?.rt || "").trim();
    return reading ? `${base}（${reading}）` : base;
  }

  // A Skoura link or card carries { ref: { label } }.
  function refLabel(node) {
    const label = node?.attrs?.ref?.label ?? node?.attrs?.label;
    return typeof label === "string" && node?.attrs?.ref ? label : "";
  }

  function inline(nodes) {
    let out = "";
    for (const node of Array.isArray(nodes) ? nodes : []) {
      if (!node || typeof node !== "object") continue;
      if (node.type === "text") out += wrapMarks(escapeText(node.text || ""), node.marks);
      else if (node.type === "hard_break") out += "  \n";
      else if (node.type === "ruby") out += wrapMarks(escapeText(rubyText(node)), node.marks);
      else if (refLabel(node)) out += wrapMarks(escapeText(refLabel(node)), node.marks);
      else out += escapeText(plainText(node));
    }
    return out;
  }

  // ---- Blocks -----------------------------------------------------------------

  // The first line gets `first`, the others `rest`; an empty line keeps only
  // the prefix's visible part ("> " becomes ">").
  function prefixLines(text, first, rest = first) {
    return text.split("\n").map((line, index) => {
      const prefix = index === 0 ? first : rest;
      return line ? prefix + line : prefix.trimEnd();
    }).join("\n");
  }

  function blocks(nodes, context) {
    return (Array.isArray(nodes) ? nodes : [])
      .map((node) => block(node, context))
      .filter((text) => text !== null && text !== undefined)
      .join("\n\n");
  }

  // A to-do list is a bulleted list whose items start with [ ] or [x].
  function listItems(list, context, ordered, todos = false) {
    const start = Number.isInteger(list.attrs?.order) ? list.attrs.order : 1;
    return (Array.isArray(list.content) ? list.content : []).map((item, index) => {
      const marker = ordered ? `${start + index}. ` : "- ";
      const tick = todos ? `[${item?.attrs?.checked ? "x" : " "}] ` : "";
      // A tight list: an item's paragraph and its sub-list on following lines.
      const body = (Array.isArray(item?.content) ? item.content : [])
        .map((child) => block(child, context))
        .filter((text) => text !== null && text !== undefined)
        .join("\n");
      return prefixLines(tick ? (body ? tick + body : tick.trimEnd()) : body, marker, " ".repeat(marker.length));
    }).join("\n");
  }

  function block(node, context) {
    if (!node || typeof node !== "object") return null;
    switch (node.type) {
      case "paragraph": {
        const text = inline(node.content);
        return text ? text.split("\n").map(escapeLineStart).join("\n") : "";
      }
      case "heading": {
        // The page title is "#"; Heading is "##" and Sub-heading "###".
        const level = node.attrs?.level === 2 ? "###" : "##";
        return `${level} ${inline(node.content)}`.trimEnd();
      }
      case "blockquote":
      case "callout":
        return prefixLines(blocks(node.content, context) || "", "> ");
      case "todo_list":
        return listItems(node, context, false, true);
      case "horizontal_rule":
        return "---";
      case "bullet_list":
        return listItems(node, context, false);
      case "ordered_list":
        return listItems(node, context, true);
      case "toggle": {
        // A toggle: its first line, then what it folds away, indented.
        const [summary, ...rest] = Array.isArray(node.content) ? node.content : [];
        const head = `- ${summary ? plainText(summary) : ""}`.trimEnd();
        const body = blocks(rest, context);
        return body ? `${head}\n${prefixLines(body, "  ")}` : head;
      }
      case "page_link": {
        // A sub-page: its title on a line of its own.
        const name = context.pageTitle ? context.pageTitle(String(node.attrs?.id || "")) : null;
        return name ? escapeLineStart(escapeText(name)) : null;
      }
      case "image": {
        const match = PICTURE_SOURCE.exec(String(node.attrs?.src || ""));
        if (!match) return null;
        const where = context.picture(match[1]);
        const alt = escapeText(String(node.attrs?.alt || "").replace(/[\r\n]+/g, " "));
        return where ? `![${alt}](${where})` : null;
      }
      default: {
        const label = refLabel(node);
        if (label) return escapeLineStart(escapeText(label));
        if (Array.isArray(node.content) && node.content.some((child) => child?.type === "text" || child?.type === "ruby")) {
          return inline(node.content);
        }
        return blocks(node.content, context);
      }
    }
  }

  // The learner's pictures a page shows, by file name.
  function picturesIn(doc) {
    const found = new Set();
    const walk = (node) => {
      if (!node || typeof node !== "object") return;
      const match = node.type === "image" ? PICTURE_SOURCE.exec(String(node.attrs?.src || "")) : null;
      if (match) found.add(match[1]);
      (Array.isArray(node.content) ? node.content : []).forEach(walk);
    };
    walk(doc);
    return [...found];
  }

  // ---- A page -------------------------------------------------------------------

  function planTable(plan) {
    const rows = Array.isArray(plan?.rows) ? plan.rows : [];
    if (!rows.length) return "";
    const cell = (value) => escapeText(String(value || "")).replace(/\n/g, " ");
    const lines = ["| Task | Section | Due | Status |", "| --- | --- | --- | --- |"];
    for (const row of rows) {
      lines.push(`| ${cell(row.task)} | ${cell(SECTION_WORDS[row.section])} | ${cell(row.due)} | ${cell(STATUS_WORDS[row.status] || "To do")} |`);
    }
    return lines.join("\n");
  }

  // picture(name) gives the path a picture is written at, relative to this
  // page's file, or null to leave it out.
  // pageTitle(id): a sub-page's title, for its line in the page.
  function pageToMarkdown(page, { picture = () => null, pageTitle = () => null } = {}) {
    const parts = [`# ${escapeText(page?.title || "Untitled")}`];
    const facts = [];
    if (page?.links?.lesson?.label) facts.push(`Lesson: ${escapeText(page.links.lesson.label)}`);
    if (Array.isArray(page?.tags) && page.tags.length) facts.push(`Tags: ${page.tags.map(escapeText).join(", ")}`);
    if (page?.plan?.examDate) facts.push(`Exam: ${page.plan.examDate}`);
    if (facts.length) parts.push(facts.join("  \n"));
    const table = page?.kind === "plan" ? planTable(page.plan) : "";
    if (table) parts.push(table);
    const body = blocks(page?.doc?.content, { picture, pageTitle });
    if (body.trim()) parts.push(body.trim());
    return `${parts.join("\n\n")}\n`;
  }

  // ---- File names -----------------------------------------------------------------

  // A name Windows, macOS and Linux all accept.
  function safeName(title) {
    let name = Array.from(String(title || "")
      .normalize("NFC")
      .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, " ")
      .replace(/\s+/g, " ")
      .trim())
      .slice(0, 80)
      .join("")
      .replace(/[. ]+$/, "")
      .trim();
    if (!name || /^\.+$/.test(name)) name = "Untitled";
    if (RESERVED.test(name.split(".")[0])) name = `${name}_`;
    return name;
  }

  // Names within one folder never clash, ignoring case.
  function uniqueName(name, taken) {
    let candidate = name;
    for (let count = 2; taken.has(candidate.toLowerCase()); count += 1) candidate = `${name} (${count})`;
    taken.add(candidate.toLowerCase());
    return candidate;
  }

  function relativeUp(depth) {
    return "../".repeat(depth);
  }

  // The whole notebook as files: [{ path, text }] with "/" separators, plus
  // the pictures to copy into "pictures/". pages: every page with its text.
  function notebookToFiles(notebook, pages) {
    const files = [];
    const pictures = new Set();
    const inTrash = (id) => {
      const trashed = new Set((notebook.trash || []).map((entry) => entry.id));
      let current = id;
      const seen = new Set();
      while (current && !seen.has(current)) {
        if (trashed.has(current)) return true;
        seen.add(current);
        current = notebook.pages[current]?.parentId;
      }
      return false;
    };
    const writePage = (id, folder, depth, taken) => {
      const page = pages[id] || notebook.pages[id];
      if (!page || inTrash(id)) return;
      const name = uniqueName(safeName(page.title), taken);
      const text = pageToMarkdown(page, {
        pageTitle: (kid) => (notebook.pages[kid] && !inTrash(kid) ? notebook.pages[kid].title || "Untitled" : null),
        picture: (file) => {
          pictures.add(file);
          return `${relativeUp(depth)}pictures/${file}`;
        }
      });
      files.push({ path: `${folder}${name}.md`, text });
      const kids = notebook.order?.[id] || [];
      if (kids.length) {
        const inner = new Set();
        for (const kid of kids) writePage(kid, `${folder}${name}/`, depth + 1, inner);
      }
    };
    const top = new Set(["journal", "pictures"]);
    for (const id of notebook.order?.root || []) writePage(id, "", 0, top);
    // The learner's own sections: a folder each, named like a page.
    for (const section of notebook.sections || []) {
      const ids = notebook.order?.[section.id] || [];
      if (!ids.some((id) => !inTrash(id))) continue;
      const name = uniqueName(safeName(section.name), top);
      const inner = new Set();
      for (const id of ids) writePage(id, `${name}/`, 1, inner);
    }
    const days = Object.keys(notebook.journal || {}).sort();
    if (days.length) {
      const taken = new Set();
      for (const day of days) {
        const page = pages[notebook.journal[day]] || notebook.pages[notebook.journal[day]];
        if (!page) continue;
        const name = uniqueName(safeName(`${day} ${page.title || ""}`), taken);
        files.push({
          path: `Journal/${name}.md`,
          text: pageToMarkdown(page, {
            picture: (file) => {
              pictures.add(file);
              return `../pictures/${file}`;
            }
          })
        });
      }
    }
    return { files, pictures: [...pictures].sort() };
  }

  return Object.freeze({ pageToMarkdown, notebookToFiles, picturesIn, safeName, uniqueName, escapeText });
});
