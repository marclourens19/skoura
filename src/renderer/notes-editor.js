// The Notes editor: Skoura's page editor, built from the bundled ProseMirror
// (src/vendor/notes-editor.js, which sets window.ProseMirror).
//
// Runs in Skoura's own window and in the Notes window, so it reaches nothing
// of Skoura's but what it is given. A page's text is kept as the editor's
// JSON document, never as HTML (src/shared/notes-model.js and
// notes-markdown.js read the same node names).
//
// What it lets in is narrow on purpose: links only to web pages and Skoura;
// pictures only the learner's own (the skoura-note-file: protocol), so a
// pasted web picture or a Skoura lesson picture never gets into a note; and
// nothing can be dragged.
//
// The blocks: text, Heading and Sub-heading, bulleted and numbered lists,
// to-dos, callout, toggle, quote and divider. Only lists and to-dos nest:
// Tab puts an item under the one above, Shift+Tab brings it back out, and
// Enter on an empty item or Backspace at an item's start move it out one
// level. Markdown keys turn a line into a block as it is typed.
//
// Every block can also be made, turned into another, moved, copied and
// deleted from the keyboard: "/" opens the menu of blocks, Ctrl+/ the block
// menu, Alt+Shift+Up and Down move a block, Ctrl+D copies it. Blocks are
// never dragged.

(function exposeNotesEditor(root) {
  "use strict";

  const PM = root.ProseMirror;
  if (!PM) throw new Error("The Notes editor needs src/vendor/notes-editor.js first.");
  const { Schema } = PM.model;
  const { EditorState, Plugin, PluginKey, Selection, TextSelection, NodeSelection } = PM.state;
  const { EditorView } = PM.view;

  const SAFE_LINK = /^(https?:\/\/|skoura:)/i;
  const OWN_PICTURE = /^skoura-note-file:[0-9a-f]{64}\.(png|jpg|webp|gif)$/;
  // Where the page shows one: skoura-note-file://pictures/<name>.
  const pictureUrl = (src) => `skoura-note-file://pictures/${String(src).slice("skoura-note-file:".length)}`;
  // A picture's width or height: a whole number of pixels, or null.
  const size = (value) => {
    const number = Number(value);
    return Number.isInteger(number) && number > 0 && number <= 100000 ? number : null;
  };
  // Skoura's lesson pictures never go in a note.
  const LESSON_PICTURE = /skoura-picture:/i;
  const CAPTION_MAX = 300;
  // A doc change that only opens or closes a toggle: kept with the page,
  // but not an edit.
  const FOLD = "notes-fold";

  // A link into Skoura as a note keeps it: { type, id, label }. The label is
  // the name it had, for when Skoura no longer has it.
  const REF_TYPES = root.NotesModel?.REF_TYPES || ["grammar-lesson", "grammar-unit", "grammar-test", "kana-row", "kanji", "word", "book", "exam"];
  function cleanRef(value) {
    if (!value || typeof value !== "object" || !REF_TYPES.includes(value.type)) return null;
    const id = typeof value.id === "string" ? value.id.trim().slice(0, 100) : "";
    if (!id) return null;
    const label = typeof value.label === "string" && value.label.trim() ? value.label.trim().slice(0, 200) : id;
    return { type: value.type, id, label };
  }
  function refIn(dom) {
    try {
      return cleanRef(JSON.parse(dom.dataset.ref || ""));
    } catch {
      return null;
    }
  }
  // The card blocks, and what each may show.
  const CARD_TYPES = Object.freeze({ lesson_card: ["grammar-lesson"], word_card: ["word"], kanji_card: ["kanji"] });
  const PAGE_ID = /^[a-z0-9_-]{16,64}$/;

  const cardSpec = (name) => ({
    group: "block", atom: true, selectable: true, draggable: false, attrs: { ref: {} },
    parseDOM: [{
      tag: `div.notes-card[data-card="${name}"]`, priority: 60,
      getAttrs: (dom) => {
        const ref = refIn(dom);
        return ref && CARD_TYPES[name].includes(ref.type) ? { ref } : false;
      }
    }],
    toDOM: (node) => ["div", { class: "notes-card", "data-card": name, "data-ref": JSON.stringify(node.attrs.ref) }, node.attrs.ref.label]
  });

  const schema = new Schema({
    nodes: {
      doc: { content: "block+" },
      paragraph: {
        content: "inline*", group: "block",
        parseDOM: [{ tag: "p" }, { tag: "div" }],
        toDOM: () => ["p", 0]
      },
      // Heading and Sub-heading: shown as h2 and h3 under the page title.
      heading: {
        attrs: { level: { default: 1 } }, content: "inline*", group: "block", defining: true,
        parseDOM: [
          { tag: "h1", attrs: { level: 1 } }, { tag: "h2", attrs: { level: 1 } },
          { tag: "h3", attrs: { level: 2 } }, { tag: "h4", attrs: { level: 2 } },
          { tag: "h5", attrs: { level: 2 } }, { tag: "h6", attrs: { level: 2 } }
        ],
        toDOM: (node) => [node.attrs.level === 1 ? "h2" : "h3", 0]
      },
      blockquote: {
        content: "paragraph+", group: "block", defining: true,
        parseDOM: [{ tag: "blockquote" }],
        toDOM: () => ["blockquote", 0]
      },
      // A sand tile with a round "!" mark.
      callout: {
        content: "paragraph+", group: "block", defining: true,
        parseDOM: [{ tag: "aside.notes-callout", contentElement: ".notes-callout-body" }],
        toDOM: () => ["aside", { class: "notes-callout" },
          ["span", { class: "notes-callout-mark", contenteditable: "false", "aria-hidden": "true" }, "!"],
          ["div", { class: "notes-callout-body" }, 0]]
      },
      // Its first line shows; what follows folds away behind the chevron.
      toggle: {
        attrs: { open: { default: true } }, content: "paragraph block*", group: "block", defining: true,
        parseDOM: [
          {
            tag: "div.notes-toggle", priority: 60, contentElement: ".notes-toggle-body",
            getAttrs: (dom) => ({ open: dom.dataset.open !== "false" })
          },
          { tag: "details", getAttrs: (dom) => ({ open: dom.open }) }
        ],
        toDOM: (node) => ["div", { class: `notes-toggle${node.attrs.open ? " is-open" : ""}`, "data-open": String(node.attrs.open) },
          ["span", {
            class: "notes-toggle-mark", contenteditable: "false", role: "button",
            "aria-expanded": String(node.attrs.open), "aria-label": "What's inside"
          }],
          ["div", { class: "notes-toggle-body" }, 0]]
      },
      horizontal_rule: {
        group: "block",
        parseDOM: [{ tag: "hr" }],
        toDOM: () => ["hr"]
      },
      bullet_list: {
        content: "list_item+", group: "block list",
        parseDOM: [{ tag: "ul" }],
        toDOM: () => ["ul", 0]
      },
      ordered_list: {
        attrs: { order: { default: 1 } }, content: "list_item+", group: "block list",
        parseDOM: [{ tag: "ol", getAttrs: (dom) => ({ order: dom.hasAttribute("start") ? Number(dom.getAttribute("start")) || 1 : 1 }) }],
        toDOM: (node) => (node.attrs.order === 1 ? ["ol", 0] : ["ol", { start: node.attrs.order }, 0])
      },
      // An item is a line of text with, under it, lists nested inside it.
      list_item: {
        content: "paragraph list*", defining: true,
        parseDOM: [{ tag: "li" }],
        toDOM: () => ["li", 0]
      },
      todo_list: {
        content: "todo_item+", group: "block list",
        parseDOM: [{ tag: "ul.notes-todos", priority: 60 }],
        toDOM: () => ["ul", { class: "notes-todos" }, 0]
      },
      todo_item: {
        attrs: { checked: { default: false } }, content: "paragraph list*", defining: true,
        parseDOM: [{
          tag: "li.notes-todo", priority: 60, contentElement: ".notes-todo-text",
          getAttrs: (dom) => ({ checked: dom.dataset.checked === "true" })
        }],
        toDOM: (node) => ["li", { class: "notes-todo", "data-checked": String(node.attrs.checked) },
          ["span", {
            class: "notes-check", contenteditable: "false", role: "checkbox",
            "aria-checked": String(node.attrs.checked), "aria-label": "Done"
          }],
          ["div", { class: "notes-todo-text" }, 0]]
      },
      // The learner's own picture. alt is its caption, shown under it;
      // width and height keep its space while it loads.
      image: {
        group: "block", attrs: { src: {}, alt: { default: "" }, width: { default: null }, height: { default: null } }, draggable: false,
        parseDOM: [{
          tag: "img[src]",
          getAttrs: (dom) => (OWN_PICTURE.test(dom.getAttribute("src") || "")
            ? { src: dom.getAttribute("src"), alt: dom.getAttribute("alt") || "", width: size(dom.getAttribute("width")), height: size(dom.getAttribute("height")) }
            : false)
        }],
        // A saved page or a backup could name anything: only the learner's
        // own pictures are drawn (the picture's own view checks it too).
        toDOM: (node) => ["img", {
          ...(OWN_PICTURE.test(node.attrs.src || "") ? { src: node.attrs.src } : {}), alt: node.attrs.alt, draggable: "false",
          ...(node.attrs.width ? { width: String(node.attrs.width), height: String(node.attrs.height) } : {})
        }]
      },
      // Furigana: the base text is editable, the reading is an attribute.
      ruby: {
        inline: true, group: "inline", content: "text*", attrs: { rt: { default: "" } },
        parseDOM: [{
          tag: "ruby",
          getAttrs: (dom) => ({ rt: [...dom.querySelectorAll("rt")].map((rt) => rt.textContent).join("") }),
          contentElement: (dom) => {
            const base = dom.cloneNode(true);
            base.querySelectorAll("rt, rp").forEach((part) => part.remove());
            return base;
          }
        }],
        toDOM: (node) => ["ruby", { lang: "ja" }, ["span", 0], ["rt", { contenteditable: "false" }, node.attrs.rt]]
      },
      // A link to a lesson, kana row, kanji, word, book or the Exam: a chip.
      skoura_link: {
        inline: true, group: "inline", atom: true, selectable: true, draggable: false, attrs: { ref: {} },
        parseDOM: [{
          tag: "a.notes-skoura-link[data-ref]", priority: 60,
          getAttrs: (dom) => {
            const ref = refIn(dom);
            return ref ? { ref } : false;
          }
        }],
        toDOM: (node) => ["a", { class: "notes-skoura-link", "data-ref": JSON.stringify(node.attrs.ref) }, node.attrs.ref.label]
      },
      lesson_card: cardSpec("lesson_card"),
      word_card: cardSpec("word_card"),
      kanji_card: cardSpec("kanji_card"),
      // A page inside this one: its icon and title, opening it.
      page_link: {
        group: "block", atom: true, selectable: true, draggable: false, attrs: { id: {} },
        parseDOM: [{
          tag: "div.notes-page-link[data-page]", priority: 60,
          getAttrs: (dom) => (PAGE_ID.test(dom.dataset.page || "") ? { id: dom.dataset.page } : false)
        }],
        toDOM: (node) => ["div", { class: "notes-page-link", "data-page": node.attrs.id }]
      },
      text: { group: "inline" },
      hard_break: {
        inline: true, group: "inline", selectable: false,
        parseDOM: [{ tag: "br" }],
        toDOM: () => ["br"]
      }
    },
    marks: {
      strong: {
        parseDOM: [
          { tag: "strong" },
          { tag: "b", getAttrs: (dom) => dom.style.fontWeight !== "normal" && null },
          // Bold as other programs write it: "bold", or a weight of 600 up.
          { style: "font-weight", getAttrs: (value) => /^(bold(er)?|[6-9]\d\d)$/.test(String(value).trim()) && null }
        ],
        toDOM: () => ["strong", 0]
      },
      em: { parseDOM: [{ tag: "i" }, { tag: "em" }, { style: "font-style=italic" }], toDOM: () => ["em", 0] },
      underline: { parseDOM: [{ tag: "u" }], toDOM: () => ["u", 0] },
      strike: { parseDOM: [{ tag: "s" }, { tag: "del" }, { tag: "strike" }], toDOM: () => ["s", 0] },
      code: { parseDOM: [{ tag: "code" }], toDOM: () => ["code", 0] },
      highlight: { parseDOM: [{ tag: "mark" }], toDOM: () => ["mark", 0] },
      link: {
        attrs: { href: {} }, inclusive: false,
        parseDOM: [{
          tag: "a[href]",
          getAttrs: (dom) => (SAFE_LINK.test(dom.getAttribute("href") || "") ? { href: dom.getAttribute("href") } : false)
        }],
        // A pasted link is checked as it is read; one from a saved page or a
        // backup is checked here, so no other kind of link is ever drawn.
        toDOM: (mark) => ["a", { ...(SAFE_LINK.test(String(mark.attrs.href || "").trim()) ? { href: mark.attrs.href } : {}), rel: "noreferrer", draggable: "false" }, 0]
      }
    }
  });

  const N = schema.nodes;
  const M = schema.marks;

  // Nothing is ever dragged: not text, not a picture, not a block.
  const noDragging = new Plugin({
    props: {
      handleDrop: () => true,
      handleDOMEvents: {
        dragstart: (_view, event) => {
          event.preventDefault();
          return true;
        }
      }
    }
  });

  // A hint in an empty page, shown only while the page has no text at all.
  function placeholder(text) {
    return new Plugin({
      props: {
        decorations(state) {
          const { doc } = state;
          const only = doc.childCount === 1 ? doc.firstChild : null;
          if (!text || !only || only.type.name !== "paragraph" || only.content.size) return null;
          return PM.view.DecorationSet.create(doc, [
            PM.view.Decoration.node(0, only.nodeSize, { class: "notes-empty-hint", "data-hint": text })
          ]);
        }
      }
    });
  }

  // ---- Lists and to-dos ---------------------------------------------------------

  const { splitListItem, liftListItem, sinkListItem } = PM.schemaList;

  // The list item or to-do the caret is in (the innermost), with its depth.
  function itemAt(state) {
    const { $from } = state.selection;
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      const node = $from.node(depth);
      if (node.type === N.list_item || node.type === N.todo_item) return { node, depth };
    }
    return null;
  }

  // Is the caret on the item's own line (not in a list nested under it)?
  function onItemLine(state, item) {
    const { $from } = state.selection;
    return $from.depth === item.depth + 1 && $from.index(item.depth) === 0;
  }

  // Tab and Shift+Tab: in a list they always stay in the page (an item that
  // can't move just stays); elsewhere they move the focus as usual.
  const indent = (state, dispatch) => {
    const item = itemAt(state);
    if (!item) return false;
    sinkListItem(item.node.type)(state, dispatch);
    return true;
  };
  const outdent = (state, dispatch) => {
    const item = itemAt(state);
    if (!item) return false;
    liftListItem(item.node.type)(state, dispatch);
    return true;
  };

  // Enter: an empty item moves out one level (at the top it ends the list);
  // otherwise the item splits, and a new to-do starts unticked.
  const enterInList = (state, dispatch) => {
    const item = itemAt(state);
    if (!item) return false;
    const { $from, empty } = state.selection;
    if (empty && onItemLine(state, item) && !$from.parent.content.size && item.node.childCount === 1) {
      return liftListItem(item.node.type)(state, dispatch);
    }
    return splitListItem(item.node.type, item.node.type === N.todo_item ? { checked: false } : undefined)(state, dispatch);
  };

  // Backspace at the very start of an item moves it out one level; at the
  // start of a heading it becomes text.
  const backspaceAtStart = (state, dispatch) => {
    const { $from, empty } = state.selection;
    if (!empty || $from.parentOffset > 0) return false;
    const item = itemAt(state);
    if (item && onItemLine(state, item)) return liftListItem(item.node.type)(state, dispatch);
    if ($from.parent.type === N.heading) return PM.commands.setBlockType(N.paragraph)(state, dispatch);
    return false;
  };

  // Ctrl+Enter: ticks the to-do the caret is in, or opens or folds its toggle.
  function toggleAt(state, dispatch) {
    const { $from } = state.selection;
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      const node = $from.node(depth);
      if (node.type === N.todo_item || node.type === N.toggle) {
        if (dispatch) dispatch(flip(state.tr, $from.before(depth), node));
        return true;
      }
    }
    return false;
  }

  function flip(tr, at, node) {
    if (node.type === N.todo_item) return tr.setNodeMarkup(at, null, { ...node.attrs, checked: !node.attrs.checked });
    return tr.setNodeMarkup(at, null, { ...node.attrs, open: !node.attrs.open }).setMeta(FOLD, true);
  }

  // Clicking a to-do's tick or a toggle's chevron.
  const clicks = new Plugin({
    props: {
      handleDOMEvents: {
        mousedown(view, event) {
          const mark = event.target instanceof Element ? event.target.closest(".notes-check, .notes-toggle-mark") : null;
          if (!mark || !view.dom.contains(mark) || event.button !== 0) return false;
          event.preventDefault();
          if (!view.editable) return true;
          const holder = mark.parentElement;
          const at = positionOf(view, holder);
          if (at === null) return true;
          view.dispatch(flip(view.state.tr, at, view.state.doc.nodeAt(at)));
          return true;
        }
      }
    }
  });

  // The position just before the node drawn as dom.
  function positionOf(view, dom) {
    let inside;
    try {
      inside = view.posAtDOM(dom, 0);
    } catch {
      return null;
    }
    const { doc } = view.state;
    for (const at of [inside, inside - 1]) {
      if (at >= 0 && at <= doc.content.size && view.nodeDOM(at) === dom) return at;
    }
    const $pos = doc.resolve(Math.max(0, Math.min(inside, doc.content.size)));
    for (let depth = $pos.depth; depth > 0; depth -= 1) {
      if (view.nodeDOM($pos.before(depth)) === dom) return $pos.before(depth);
    }
    return null;
  }

  // ---- Blocks: what the menus and Alt+Shift+arrows act on --------------------------
  //
  // The block is what the caret is in: in a list, its innermost item; in a
  // callout, quote or toggle's first line, the whole of it; further down a
  // toggle, the block there; otherwise the line itself, or the divider or
  // picture chosen.

  const LISTS = new Set([N.bullet_list, N.ordered_list, N.todo_list]);
  const ITEMS = new Set([N.list_item, N.todo_item]);
  const BOXES = new Set([N.callout, N.blockquote, N.toggle]);
  const LIST_OF = Object.freeze({ bullets: N.bullet_list, numbers: N.ordered_list, todos: N.todo_list });
  const BOX_OF = Object.freeze({ callout: N.callout, toggle: N.toggle, quote: N.blockquote });
  // What a block can be turned into, in the menus' order.
  const TURNS = Object.freeze(["text", "heading", "subheading", "bullets", "numbers", "todos", "callout", "toggle", "quote"]);
  // What the "/" menu can add.
  const KINDS = Object.freeze([...TURNS, "divider"]);

  function blockAt(state) {
    const { selection } = state;
    if (selection instanceof NodeSelection) {
      const $at = selection.$from;
      return { node: selection.node, pos: selection.from, depth: $at.depth + 1, parent: $at.parent, index: $at.index() };
    }
    const { $from } = selection;
    if ($from.depth === 0) return null;
    let depth = 1;
    while (depth < $from.depth) {
      const node = $from.node(depth);
      if (LISTS.has(node.type) || ((ITEMS.has(node.type) || node.type === N.toggle) && $from.index(depth) > 0)) depth += 1;
      else break;
    }
    return { node: $from.node(depth), pos: $from.before(depth), depth, parent: $from.node(depth - 1), index: $from.index(depth - 1) };
  }

  function kindOf(block) {
    const { node, parent } = block;
    if (ITEMS.has(node.type)) return Object.keys(LIST_OF).find((kind) => LIST_OF[kind] === parent.type) || null;
    if (node.type === N.paragraph) return "text";
    if (node.type === N.heading) return node.attrs.level === 1 ? "heading" : "subheading";
    const box = Object.keys(BOX_OF).find((kind) => BOX_OF[kind] === node.type);
    if (box) return box;
    if (node.type === N.horizontal_rule) return "divider";
    if (node.type === N.image) return "picture";
    if (node.type === N.page_link) return "subpage";
    return null;
  }

  // Several commands made as one change, so one Undo takes it all back.
  function runner(state) {
    const tr = state.tr;
    let current = state;
    const run = {
      tr,
      get state() {
        return current;
      },
      do(command) {
        let done = false;
        command(current, (step) => {
          for (const each of step.steps) tr.step(each);
          current = current.apply(step);
          tr.setSelection(Selection.fromJSON(tr.doc, current.selection.toJSON()));
          done = true;
        });
        return done;
      },
      change(build) {
        return run.do((now, dispatch) => {
          dispatch(build(now.tr));
          return true;
        });
      }
    };
    return run;
  }

  // Brings the caret's block down to plain lines: an item comes out of its
  // lists, a callout, quote or toggle lets its lines out, a heading becomes
  // text. Returns where a box's lines now are.
  function flatten(run) {
    let spread = null;
    for (let guard = 0; guard < 16; guard += 1) {
      const block = blockAt(run.state);
      if (!block) return spread;
      const { node, pos } = block;
      if (ITEMS.has(node.type)) {
        if (!run.do(liftListItem(node.type))) return spread;
      } else if (BOXES.has(node.type)) {
        const { anchor, head } = run.state.selection;
        run.change((tr) => {
          tr.replaceWith(pos, pos + node.nodeSize, node.content);
          return tr.setSelection(TextSelection.create(tr.doc, anchor - 1, head - 1));
        });
        spread = { from: pos, to: pos + node.content.size };
      } else {
        if (node.type === N.heading) run.do(PM.commands.setBlockType(N.paragraph));
        return spread;
      }
    }
    return spread;
  }

  // Makes the plain line (or lines) the caret is on into the kind.
  function shape(run, kind) {
    if (kind === "heading" || kind === "subheading") {
      return run.do(PM.commands.setBlockType(N.heading, { level: kind === "heading" ? 1 : 2 }));
    }
    if (LIST_OF[kind]) return run.do(PM.schemaList.wrapInList(LIST_OF[kind]));
    if (BOX_OF[kind]) return run.do(PM.commands.wrapIn(BOX_OF[kind]));
    if (kind === "divider") {
      const { $from } = run.state.selection;
      if ($from.parent.type !== N.paragraph) return false;
      const from = $from.before();
      const to = $from.after();
      return run.change((tr) => {
        tr.replaceWith(from, to, [N.horizontal_rule.create(), N.paragraph.create(null, $from.parent.content)]);
        return tr.setSelection(TextSelection.create(tr.doc, from + 2));
      });
    }
    return kind === "text";
  }

  // Turns the caret's block into the kind. A list becomes another kind of
  // list whole, keeping how its items nest (wholeList false: only the item);
  // a callout, quote or toggle that can hold the same lines keeps them.
  function turn(run, kind, { wholeList = true } = {}) {
    const block = blockAt(run.state);
    if (!block || !TURNS.includes(kind)) return false;
    const from = kindOf(block);
    if (!TURNS.includes(from)) return false;
    if (from === kind) return true;
    const { node, pos } = block;
    const { anchor, head } = run.state.selection;
    if (LIST_OF[kind] && LIST_OF[from] && wholeList) {
      const $item = run.state.doc.resolve(pos);
      const list = $item.parent;
      const at = $item.before();
      const type = LIST_OF[kind];
      const itemType = type === N.todo_list ? N.todo_item : N.list_item;
      const items = [];
      list.forEach((item) => items.push(itemType.create(
        itemType === N.todo_item ? { checked: item.type === N.todo_item && item.attrs.checked } : null,
        item.content
      )));
      return run.change((tr) => {
        tr.replaceWith(at, at + list.nodeSize, type.create(null, items));
        return tr.setSelection(TextSelection.create(tr.doc, anchor, head));
      });
    }
    if (BOX_OF[kind] && BOX_OF[from] && BOX_OF[kind].validContent(node.content)) {
      return run.change((tr) => tr.setNodeMarkup(pos, BOX_OF[kind]));
    }
    const spread = flatten(run);
    if (!spread) return shape(run, kind);
    // A box's lines all take the new kind, and the caret stays where it was.
    const caret = run.state.selection;
    const mark = run.tr.steps.length;
    let done = false;
    const lines = [];
    run.state.doc.nodesBetween(spread.from, spread.to, (node, at) => {
      if (at >= spread.from && at < spread.to) lines.push(node);
      return false;
    });
    if (LIST_OF[kind] && lines.every((line) => line.type === N.paragraph)) {
      // Each line an item of the list.
      const itemType = kind === "todos" ? N.todo_item : N.list_item;
      let start = spread.from;
      let index = 0;
      lines.forEach((line, at) => {
        if (caret.head > start + line.nodeSize) index = at + 1;
        start += line.nodeSize;
      });
      const shift = 2 + 2 * index;
      return run.change((tr) => {
        tr.replaceWith(spread.from, spread.to, LIST_OF[kind].create(null, lines.map((line) => itemType.create(null, line))));
        return tr.setSelection(TextSelection.create(tr.doc, caret.anchor + shift, caret.head + shift));
      });
    }
    if (kind !== "text") {
      run.change((tr) => tr.setSelection(TextSelection.between(tr.doc.resolve(spread.from + 1), tr.doc.resolve(spread.to - 1))));
      done = shape(run, kind);
      if (!done) run.change((tr) => tr.setSelection(Selection.fromJSON(tr.doc, caret.toJSON())));
    }
    const mapping = run.tr.mapping.slice(mark);
    run.change((tr) => tr.setSelection(TextSelection.create(tr.doc, mapping.map(caret.anchor), mapping.map(caret.head))));
    return done || kind === "text" || shape(run, kind);
  }

  // A new block of the kind under the caret's block, with the caret in it.
  // In a list, the same kind of list gets a new item; any other block goes
  // under the whole list.
  function addBelow(run, kind) {
    const block = blockAt(run.state);
    if (!block) return false;
    const { node, pos, parent } = block;
    if (ITEMS.has(node.type) && LIST_OF[kind] === parent.type) {
      const at = pos + node.nodeSize;
      return run.change((tr) => {
        tr.insert(at, node.type.createAndFill());
        return tr.setSelection(TextSelection.create(tr.doc, at + 2));
      });
    }
    let at = pos + node.nodeSize;
    if (ITEMS.has(node.type)) {
      const $item = run.state.doc.resolve(pos);
      for (let depth = $item.depth; depth > 0; depth -= 1) {
        if (LISTS.has($item.node(depth).type) && !ITEMS.has($item.node(depth - 1).type)) {
          at = $item.after(depth);
          break;
        }
      }
    }
    run.change((tr) => {
      tr.insert(at, N.paragraph.create());
      return tr.setSelection(TextSelection.create(tr.doc, at + 1));
    });
    return shape(run, kind);
  }

  // Is the caret on an empty line that is the whole of its block?
  function emptyBlockLine(state) {
    const { $from, empty } = state.selection;
    const block = blockAt(state);
    if (!block || !empty || !$from.parent.isTextblock || $from.parent.content.size) return false;
    if (block.depth === $from.depth) return true;
    return block.depth === $from.depth - 1 && block.node.childCount === 1 && (ITEMS.has(block.node.type) || BOXES.has(block.node.type));
  }

  // Alt+Shift+Up and Down: the block swaps places with the one beside it,
  // and stops at the edge of its list, toggle or page.
  function moveBlock(direction) {
    return (state, dispatch) => {
      const block = blockAt(state);
      if (!block) return false;
      const { node, pos, parent, index } = block;
      const other = index + direction;
      const low = Math.min(index, other);
      if (other < 0 || other >= parent.childCount || (parent.type === N.toggle && low === 0)) return false;
      const beside = parent.child(other);
      const swapped = direction < 0 ? [node, beside] : [beside, node];
      if (!parent.canReplace(low, low + 2, PM.model.Fragment.from(swapped))) return false;
      if (dispatch) {
        const start = direction < 0 ? pos - beside.nodeSize : pos;
        const shift = direction < 0 ? -beside.nodeSize : beside.nodeSize;
        const tr = state.tr.replaceWith(start, start + node.nodeSize + beside.nodeSize, swapped);
        const { selection } = state;
        const inside = (at) => at >= pos && at <= pos + node.nodeSize;
        const anchor = inside(selection.anchor) ? selection.anchor : selection.head;
        dispatch(tr.setSelection(selection instanceof NodeSelection
          ? NodeSelection.create(tr.doc, selection.from + shift)
          : TextSelection.create(tr.doc, anchor + shift, selection.head + shift)).scrollIntoView());
      }
      return true;
    };
  }

  // Ctrl+D: a copy of the block just under it, with the caret in the copy.
  function duplicateBlock(state, dispatch) {
    const block = blockAt(state);
    if (!block || block.node.type === N.page_link) return false;
    const { node, pos } = block;
    if (dispatch) {
      const tr = state.tr.insert(pos + node.nodeSize, node);
      const { selection } = state;
      const shift = node.nodeSize;
      dispatch(tr.setSelection(selection instanceof NodeSelection
        ? NodeSelection.create(tr.doc, selection.from + shift)
        : TextSelection.create(tr.doc, selection.head + shift)).scrollIntoView());
    }
    return true;
  }

  // The block goes, and a list's only item takes its list along. The caret
  // goes to the end of the block above.
  function deleteBlock(state, dispatch) {
    const block = blockAt(state);
    if (!block) return false;
    let { node, pos } = block;
    let $at = state.doc.resolve(pos);
    while ($at.depth > 0 && $at.parent.childCount === 1 && LISTS.has($at.parent.type)) {
      node = $at.parent;
      pos = $at.before();
      $at = state.doc.resolve(pos);
    }
    if (dispatch) {
      const tr = state.tr;
      if ($at.depth === 0 && state.doc.childCount === 1) tr.replaceWith(pos, pos + node.nodeSize, N.paragraph.create());
      else tr.delete(pos, pos + node.nodeSize);
      const at = Math.min(pos, tr.doc.content.size);
      dispatch(tr.setSelection(Selection.near(tr.doc.resolve(at), -1)).scrollIntoView());
    }
    return true;
  }

  // ---- Skoura links and cards -----------------------------------------------------------
  //
  // Drawn from Skoura's catalogue, which the holder gives as links:
  //   find(ref)  the catalogue's entry (SkouraLinks), null when Skoura no
  //              longer has it, undefined while the catalogue loads
  //   open(ref)  opens it in Skoura
  //   icon(type) the section icon's address
  // A link shows the name Skoura has for it now, so a renamed lesson keeps
  // its link; one Skoura no longer has shows the name the note kept, struck
  // through. A click (or Enter on it) opens it. Nothing here can be dragged.

  const LINK_NODES = new Set(["skoura_link", ...Object.keys(CARD_TYPES)]);
  const NOUNS = { "grammar-lesson": "lesson", "grammar-unit": "unit", "grammar-test": "unit test", "kana-row": "kana row", kanji: "kanji", word: "word", book: "book", exam: "exam" };
  const ICONS = { "grammar-lesson": "grammar", "grammar-unit": "grammar", "grammar-test": "grammar", "kana-row": "kana-blitz", kanji: "kanji", word: "vocab", book: "reading", exam: "exam" };
  const goneLine = (ref) => `This ${NOUNS[ref?.type] || "page"} isn't in Skoura any more`;

  function tag(name, className, text) {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Lesson markup ("[前|まえ]に") or word segments as text with furigana.
  function withReadings(element, runs) {
    for (const { text, reading } of runs) {
      if (!reading) {
        element.append(text);
        continue;
      }
      const ruby = tag("ruby");
      const over = tag("rt", "", reading);
      over.setAttribute("aria-hidden", "true");
      ruby.append(text, over);
      element.append(ruby);
    }
    return element;
  }
  const markupRuns = (markup) => (root.SkouraLinks ? root.SkouraLinks.parts(markup) : [{ text: String(markup || "").replace(/\[([^\]|]+)\|[^\]]+\]/g, "$1").replace(/[{}]/g, ""), reading: "" }]);

  function linkViews(links) {
    const shown = new Set();
    const find = (ref) => (typeof links?.find === "function" ? links.find(ref) : undefined);
    const open = (ref) => {
      if (find(ref) !== null && typeof links?.open === "function") links.open(ref);
    };
    const iconFor = (type) => {
      const picture = tag("img", "notes-link-icon");
      picture.src = typeof links?.icon === "function" ? links.icon(type) : `../assets/icons/${ICONS[type] || "notes"}.png`;
      picture.alt = "";
      picture.draggable = false;
      return picture;
    };

    class LinkView {
      constructor(node) {
        this.node = node;
        this.dom = this.make();
        this.dom.contentEditable = "false";
        this.dom.draggable = false;
        this.dom.addEventListener("click", (event) => {
          event.preventDefault();
          open(this.node.attrs.ref);
        });
        shown.add(this);
        this.draw();
      }
      draw() {
        const ref = this.node.attrs.ref || {};
        const entry = find(ref);
        const gone = entry === null;
        this.dom.classList.toggle("is-broken", gone);
        this.dom.title = gone ? goneLine(ref) : "";
        if (gone) this.dom.setAttribute("aria-disabled", "true");
        else this.dom.removeAttribute("aria-disabled");
        this.fill(ref, entry, gone);
      }
      update(node) {
        if (node.type !== this.node.type) return false;
        this.node = node;
        this.draw();
        return true;
      }
      // Chromium keeps a chosen piece that can't be edited chosen only while
      // it is marked draggable (else a key press moves the caret to the top
      // of the page). It still never drags: noDragging cancels every drag
      // in the page.
      selectNode() {
        this.dom.classList.add("ProseMirror-selectednode");
        this.dom.draggable = true;
      }
      deselectNode() {
        this.dom.classList.remove("ProseMirror-selectednode");
        this.dom.draggable = false;
      }
      ignoreMutation() {
        return true;
      }
      destroy() {
        shown.delete(this);
      }
    }

    // The inline chip: the section icon, then the name.
    class Chip extends LinkView {
      make() {
        const dom = tag("span", "notes-link-chip notes-skoura-link");
        dom.setAttribute("role", "link");
        return dom;
      }
      fill(ref, entry) {
        // Its name to a screen reader is what it links to.
        this.dom.setAttribute("aria-label", entry?.label || ref.label || ref.id || "Skoura link");
        const name = tag("span", "", entry?.label || ref.label || ref.id || "");
        if (/[\u3040-\u30ff\u3400-\u9fff]/.test(name.textContent)) name.lang = "ja";
        this.dom.replaceChildren(iconFor(ref.type), name);
      }
    }

    // A card block: a lesson's hero, or a word's or kanji's dictionary card.
    class Card extends LinkView {
      make() {
        const dom = tag("div", "notes-card");
        dom.dataset.card = this.node.type.name;
        dom.setAttribute("role", "link");
        return dom;
      }
      fill(ref, entry, gone) {
        const card = entry?.card;
        this.dom.removeAttribute("data-colour");
        this.dom.setAttribute("aria-label", entry?.label || ref.label || ref.id || "Skoura link");
        if (gone || !card) {
          // Gone, or still loading: the name the note kept, on a quiet tile.
          const line = tag("div", "notes-card-quiet");
          const name = tag("span", "", ref.label || ref.id || "");
          if (/[\u3040-\u30ff\u3400-\u9fff]/.test(name.textContent)) name.lang = "ja";
          line.append(iconFor(ref.type), name);
          this.dom.replaceChildren(line);
          return;
        }
        if (this.node.type.name === "lesson_card") this.lesson(card);
        else this.entry(ref.type, card);
      }
      // A smaller copy of the lesson's own hero (Grammar's lesson page).
      lesson(card) {
        const hero = tag("div", "grammar-lesson-hero notes-lesson-card");
        if (card.colour) this.dom.dataset.colour = card.colour;
        const art = tag("div", "grammar-lesson-hero-art");
        const meta = tag("div", "grammar-lesson-tile-meta");
        meta.append(tag("span", "grammar-lesson-tile-number", String(card.position)));
        if (card.minutes) meta.append(tag("span", "grammar-lesson-tile-minutes", `${card.minutes} min`));
        const runs = markupRuns(card.glyph);
        const glyph = withReadings(tag("span", "grammar-glyph"), runs);
        glyph.lang = "ja";
        glyph.dataset.length = String(Math.min(4, [...runs.map((run) => run.text).join("")].length || 1));
        art.append(meta, glyph);
        if (card.romaji) art.append(tag("span", "grammar-lesson-hero-romaji", card.romaji));
        const copy = tag("div", "grammar-lesson-hero-copy");
        const title = withReadings(tag("strong", "grammar-lesson-hero-title"), markupRuns(card.title));
        copy.append(tag("span", "grammar-lesson-hero-eyebrow", card.eyebrow), title);
        if (card.description) copy.append(withReadings(tag("p", "grammar-lesson-intro"), markupRuns(card.description)));
        const go = tag("span", "notes-card-open", "Open lesson");
        go.append(tag("span", "notes-card-arrow", "→"));
        copy.append(go);
        hero.append(art, copy);
        this.dom.replaceChildren(hero);
      }
      // A word or kanji as Vocab's Dictionary shows one, with its section icon.
      entry(type, card) {
        const point = tag("div", "grammar-library-point notes-entry-card");
        const side = tag("span", "grammar-library-point-side");
        const pattern = tag("strong", "grammar-library-point-pattern");
        pattern.lang = "ja";
        const body = tag("span", "grammar-library-point-body");
        if (type === "word") {
          withReadings(pattern, card.segments.map((segment) => ({ text: segment.base, reading: segment.reading })));
          pattern.dataset.length = String(Math.min(6, [...card.expression].length || 1));
          const reading = tag("span", "grammar-library-point-formation", card.kana);
          reading.lang = "ja";
          body.append(tag("span", "grammar-library-point-meaning", card.meanings.slice(0, 2).join("; ")), reading);
        } else {
          pattern.textContent = card.character;
          pattern.dataset.length = "1";
          const readings = tag("span", "grammar-library-point-formation", [card.on.join("・"), card.kun.join("・")].filter(Boolean).join(" · "));
          readings.lang = "ja";
          body.append(tag("span", "grammar-library-point-meaning", card.meanings.slice(0, 3).join(", ")), readings);
        }
        side.append(pattern);
        point.append(side, body, iconFor(type));
        this.dom.replaceChildren(point);
      }
    }

    const plugin = new Plugin({
      props: {
        nodeViews: {
          skoura_link: (node) => new Chip(node),
          ...Object.fromEntries(Object.keys(CARD_TYPES).map((name) => [name, (node) => new Card(node)]))
        },
        // The page's selection around exactly one link or card is that link
        // or card chosen (else reading it back from the page loses it).
        // The positions are in the document being read, which while typing
        // is newer than the editor's.
        createSelectionBetween(_view, $anchor, $head) {
          const doc = $anchor.doc;
          const from = Math.min($anchor.pos, $head.pos);
          if (from === Math.max($anchor.pos, $head.pos) || from >= doc.content.size) return null;
          const node = doc.nodeAt(from);
          if (!node || !LINK_NODES.has(node.type.name) || Math.max($anchor.pos, $head.pos) !== from + node.nodeSize) return null;
          return NodeSelection.create(doc, from);
        },
        // Enter on a chosen link or card opens it; Backspace and Delete take
        // it out. Read before the editor takes in the page's selection, which
        // can have moved off a chosen card by then.
        handleDOMEvents: {
          keydown(view, event) {
            const { selection } = view.state;
            if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return false;
            if (!(selection instanceof NodeSelection) || !LINK_NODES.has(selection.node.type.name)) return false;
            if (event.key === "Enter") {
              event.preventDefault();
              open(selection.node.attrs.ref);
              return true;
            }
            if ((event.key === "Backspace" || event.key === "Delete") && view.editable) {
              event.preventDefault();
              view.dispatch(view.state.tr.deleteSelection().scrollIntoView());
              return true;
            }
            return false;
          }
        }
      }
    });
    return { plugin, redraw: () => shown.forEach((each) => each.draw()) };
  }

  // ---- Sub-pages ---------------------------------------------------------------------
  //
  // Every page made inside this one shows in it as a block: its icon and
  // title, a click (or Enter on it chosen) opening it. The holder keeps them
  // in step with the page list (sync), so they come and go with the pages
  // themselves. Typing can't take one out: Backspace or Delete on a chosen
  // one asks to move that page to the Trash instead (pages.remove).
  //
  //   pages: { find(id) → { title } or null, glyph(id) → element, open(id), remove(id) }

  const SUBPAGES = new PluginKey("notes-subpages");

  // Whether a change touches a sub-page block at all: looked for only where
  // each step changes the page, so typing in a long page stays quick.
  function touchesSubpage(tr) {
    for (let at = 0; at < tr.steps.length; at += 1) {
      const doc = tr.docs[at];
      let hit = false;
      tr.steps[at].getMap().forEach((from, to) => {
        if (hit || to <= from) return;
        doc.nodesBetween(from, to, (node) => {
          if (node.type === N.page_link) hit = true;
          return !hit;
        });
      });
      if (hit) return true;
    }
    return false;
  }

  function subpageIds(doc) {
    const ids = [];
    doc.descendants((node) => {
      if (node.type === N.page_link) ids.push(node.attrs.id);
      return node.isBlock && !node.isAtom;
    });
    return ids;
  }

  function subpageViews(pages) {
    const shown = new Set();
    const find = (id) => (typeof pages?.find === "function" ? pages.find(id) : null);

    class SubpageView {
      constructor(node) {
        this.node = node;
        this.dom = tag("div", "notes-page-link");
        this.dom.setAttribute("role", "link");
        this.dom.contentEditable = "false";
        this.dom.draggable = false;
        this.dom.addEventListener("click", (event) => {
          event.preventDefault();
          if (find(this.node.attrs.id) && typeof pages?.open === "function") pages.open(this.node.attrs.id);
        });
        shown.add(this);
        this.draw();
      }
      draw() {
        const { id } = this.node.attrs;
        const page = find(id);
        this.dom.dataset.page = id;
        this.dom.classList.toggle("is-broken", !page);
        const icon = typeof pages?.glyph === "function" ? pages.glyph(id) : null;
        const name = tag("span", "notes-page-link-name", page ? page.title || "Untitled" : "A page that's gone");
        if (/[\u3040-\u30ff\u3400-\u9fff]/.test(name.textContent)) name.lang = "ja";
        name.classList.toggle("is-untitled", Boolean(page) && !page.title);
        this.dom.setAttribute("aria-label", name.textContent);
        this.dom.replaceChildren(...(icon ? [icon] : []), name);
      }
      update(node) {
        if (node.type !== this.node.type) return false;
        this.node = node;
        this.draw();
        return true;
      }
      // Kept chosen the same way as Skoura's cards (see linkViews).
      selectNode() {
        this.dom.classList.add("ProseMirror-selectednode");
        this.dom.draggable = true;
      }
      deselectNode() {
        this.dom.classList.remove("ProseMirror-selectednode");
        this.dom.draggable = false;
      }
      ignoreMutation() {
        return true;
      }
      destroy() {
        shown.delete(this);
      }
    }

    const plugin = new Plugin({
      key: SUBPAGES,
      // Only the holder's sync (or an Undo of it) takes a sub-page block
      // out; any other change that would is refused.
      filterTransaction(tr, state) {
        if (!tr.docChanged || tr.getMeta(SUBPAGES) || tr.getMeta("history$") || !touchesSubpage(tr)) return true;
        const before = subpageIds(state.doc);
        if (!before.length) return true;
        const after = new Set(subpageIds(tr.doc));
        return before.every((id) => after.has(id));
      },
      props: {
        nodeViews: { page_link: (node) => new SubpageView(node) },
        handleDOMEvents: {
          keydown(view, event) {
            const { selection } = view.state;
            if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return false;
            if (!(selection instanceof NodeSelection) || selection.node.type !== N.page_link) return false;
            const { id } = selection.node.attrs;
            if (event.key === "Enter") {
              event.preventDefault();
              if (find(id) && typeof pages?.open === "function") pages.open(id);
              return true;
            }
            if ((event.key === "Backspace" || event.key === "Delete") && view.editable) {
              event.preventDefault();
              if (typeof pages?.remove === "function") pages.remove(id);
              return true;
            }
            return false;
          }
        }
      }
    });
    return { plugin, redraw: () => shown.forEach((each) => each.draw()) };
  }

  // ---- The learner's pictures ------------------------------------------------------
  //
  // A picture is added from the "/" menu, by pasting, or by dropping a file
  // from Windows onto the page; the holder's pictures.add(file) has the
  // main process clean and keep it. Nothing is dragged out or around, and a
  // picture from Skoura's lessons is refused. Its caption is typed under it
  // and is its alt text.

  const PICTURES = new PluginKey("notes-pictures");

  // The image files in a paste or drop, or [] if it holds a lesson picture
  // (then refused is true).
  function picturesIn(data) {
    if (!data) return { files: [], refused: false };
    const marks = ["text/html", "text/uri-list", "text/plain"].map((type) => {
      try {
        return data.getData(type) || "";
      } catch {
        return "";
      }
    }).join(" ");
    const files = [...(data.files || [])].filter((file) => /^image\//.test(file.type));
    return LESSON_PICTURE.test(marks) ? { files: [], refused: true } : { files, refused: false };
  }

  function pictureViews(pictures) {
    const tell = (title, text = "") => { if (typeof pictures?.notice === "function") pictures.notice({ title, text }); };

    class PictureView {
      constructor(node, view, getPos) {
        this.node = node;
        this.view = view;
        this.getPos = getPos;
        this.dom = tag("figure", "notes-picture");
        this.dom.contentEditable = "false";
        this.dom.draggable = false;
        this.frame = tag("div", "notes-picture-frame");
        this.img = tag("img", "notes-picture-img");
        this.img.draggable = false;
        this.img.decoding = "async";
        this.img.addEventListener("error", () => this.dom.classList.add("is-broken"));
        this.img.addEventListener("load", () => this.dom.classList.remove("is-broken"));
        this.gone = tag("span", "notes-picture-gone", "This picture is no longer here.");
        this.frame.append(this.img, this.gone);
        this.caption = tag("input", "notes-picture-caption");
        this.caption.type = "text";
        this.caption.maxLength = CAPTION_MAX;
        this.caption.placeholder = "Add a caption";
        this.caption.setAttribute("aria-label", "Caption");
        this.caption.spellcheck = true;
        this.caption.addEventListener("input", () => this.setCaption(this.caption.value));
        this.caption.addEventListener("keydown", (event) => {
          if (event.isComposing) return;
          if (event.key === "Enter" || event.key === "ArrowDown") {
            event.preventDefault();
            this.leave(1);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            this.leave(-1);
          } else if (event.key === "Escape") {
            event.preventDefault();
            this.choose();
          }
        });
        this.dom.append(this.frame, this.caption);
        this.draw();
      }
      draw() {
        const { src, alt, width, height } = this.node.attrs;
        const url = OWN_PICTURE.test(src) ? pictureUrl(src) : "";
        if (this.img.getAttribute("src") !== url) {
          this.dom.classList.toggle("is-broken", !url);
          if (url) this.img.src = url;
          else this.img.removeAttribute("src");
        }
        this.img.alt = alt || "Picture";
        if (width && height) {
          this.img.width = width;
          this.img.height = height;
          this.frame.style.setProperty("--notes-picture-ratio", `${width} / ${height}`);
        }
        if (document.activeElement !== this.caption && this.caption.value !== alt) this.caption.value = alt;
        const editable = this.view.editable;
        this.caption.readOnly = !editable;
        this.caption.hidden = !editable && !alt;
      }
      setCaption(text) {
        const pos = this.getPos();
        if (typeof pos !== "number" || !this.view.editable) return;
        const alt = String(text).replace(/[\r\n]+/g, " ").slice(0, CAPTION_MAX);
        if (alt === this.node.attrs.alt) return;
        this.view.dispatch(this.view.state.tr.setNodeMarkup(pos, null, { ...this.node.attrs, alt }).setMeta(PICTURES, "caption"));
      }
      choose() {
        const pos = this.getPos();
        if (typeof pos !== "number") return;
        this.view.focus();
        this.view.dispatch(this.view.state.tr.setSelection(NodeSelection.create(this.view.state.doc, pos)));
      }
      // Out of the caption: to the line after the picture (one is made if
      // there is none) or before it.
      leave(direction) {
        const pos = this.getPos();
        if (typeof pos !== "number") return;
        const { state } = this.view;
        const after = pos + this.node.nodeSize;
        let tr = state.tr;
        if (direction > 0 && this.view.editable) {
          const next = state.doc.resolve(after).nodeAfter;
          if (!next || !next.isTextblock) tr = tr.insert(after, N.paragraph.create());
          tr = tr.setSelection(TextSelection.near(tr.doc.resolve(after + 1)));
        } else {
          tr = tr.setSelection(Selection.near(state.doc.resolve(direction > 0 ? after : pos), direction > 0 ? 1 : -1));
        }
        this.view.focus();
        this.view.dispatch(tr.scrollIntoView());
      }
      update(node) {
        if (node.type !== this.node.type) return false;
        this.node = node;
        this.draw();
        return true;
      }
      selectNode() {
        this.dom.classList.add("ProseMirror-selectednode");
      }
      deselectNode() {
        this.dom.classList.remove("ProseMirror-selectednode");
      }
      // The caption's own typing and clicks are its own, not the page's.
      stopEvent(event) {
        return event.target === this.caption;
      }
      ignoreMutation() {
        return true;
      }
    }

    // Each file in turn, kept by the holder, then put in the page at `at`
    // (a position) or the caret.
    async function add(view, files, at = null) {
      if (typeof pictures?.add !== "function" || !view.editable) {
        tell("Pictures can't be added here.");
        return 0;
      }
      let added = 0;
      let place = at;
      const errors = [];
      for (const file of files) {
        let kept;
        try {
          kept = await pictures.add(file);
        } catch (error) {
          kept = { ok: false, error: error?.message || "That picture couldn't be added." };
        }
        if (!kept?.ok || !/^[0-9a-f]{64}\.(png|jpg)$/.test(String(kept.name))) {
          errors.push(kept?.error || "That picture couldn't be added.");
          continue;
        }
        if (view.isDestroyed || !view.editable) break;
        const node = N.image.create({ src: `skoura-note-file:${kept.name}`, alt: "", width: size(kept.width), height: size(kept.height) });
        place = insertPicture(view, node, place);
        added += 1;
      }
      if (errors.length) tell(errors.length === 1 ? "That picture wasn't added." : `${errors.length} pictures weren't added.`, errors[0]);
      return added;
    }

    // In place of an empty line, else after the block `at` is in; the caret
    // goes to the line after it. Returns where the next picture goes.
    function insertPicture(view, node, at) {
      const tr = view.state.tr;
      const end = tr.doc.content.size;
      const $from = at === null ? tr.selection.$from : tr.doc.resolve(Math.max(0, Math.min(end, at)));
      let pos = $from.pos;
      if ($from.depth > 0) {
        const top = $from.node(1);
        if (top.isTextblock && !top.content.size) {
          tr.replaceWith($from.before(1), $from.after(1), node);
          pos = $from.before(1);
        } else {
          pos = $from.after(1);
          tr.insert(pos, node);
        }
      } else {
        tr.insert(pos, node);
      }
      const after = pos + node.nodeSize;
      const next = tr.doc.resolve(after).nodeAfter;
      if (!next || !next.isTextblock) tr.insert(after, N.paragraph.create());
      tr.setSelection(TextSelection.create(tr.doc, after + 1));
      view.dispatch(tr.scrollIntoView());
      return after;
    }

    const plugin = new Plugin({
      key: PICTURES,
      props: {
        nodeViews: { image: (node, view, getPos) => new PictureView(node, view, getPos) },
        handlePaste(view, event) {
          const { files, refused } = picturesIn(event.clipboardData);
          if (refused) {
            tell("Pictures from Skoura's lessons stay in the lessons.", "Add your own pictures to your notes.");
            // A copied picture is refused; copied text keeps its words (the
            // picture in it is left out as it is read).
            if ([...(event.clipboardData?.files || [])].length || !event.clipboardData?.getData("text/html")) {
              event.preventDefault();
              return true;
            }
            return false;
          }
          if (!files.length) return false;
          event.preventDefault();
          add(view, files);
          return true;
        },
        // Only files from Windows can be dropped, and only pictures. (This
        // comes before the plugin that refuses every other drop.)
        handleDrop(view, event) {
          event.preventDefault();
          const { files, refused } = picturesIn(event.dataTransfer);
          if (refused) {
            tell("Pictures from Skoura's lessons stay in the lessons.", "Add your own pictures to your notes.");
            return true;
          }
          if (!files.length) return true;
          const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
          add(view, files, at ? at.pos : null);
          return true;
        },
        handleDOMEvents: {
          // A file held over the page may be dropped on it.
          dragover(_view, event) {
            if ([...(event.dataTransfer?.types || [])].includes("Files")) {
              event.preventDefault();
              event.dataTransfer.dropEffect = "copy";
            }
            return false;
          }
        }
      }
    });
    return { plugin, add, redraw: (view) => view.dispatch(view.state.tr.setMeta(PICTURES, "redraw")) };
  }

  // ---- The "/" menu ------------------------------------------------------------------
  //
  // A "/" typed at the start of a line or after a space opens it; what is
  // typed after the "/" filters it. An "@" there opens the menu of Skoura
  // links the same way (trigger "@"; card names the card block it's for). The holder draws the menu: it hears where
  // the "/" is and what follows it, and gets the arrow keys, Enter and Escape
  // while the menu is open. Leaving the line, a space with nothing matching,
  // or a selection closes it.

  const SLASH = new PluginKey("notes-slash");

  function slashMenu({ onSlash, onSlashKey }) {
    return new Plugin({
      key: SLASH,
      state: {
        init: () => null,
        apply(tr, value, _before, state) {
          const meta = tr.getMeta(SLASH);
          let open = meta !== undefined ? meta : value && { ...value, from: tr.mapping.map(value.from) };
          if (!open) return null;
          const { selection, doc } = state;
          const { $head } = selection;
          if (!selection.empty || open.from < $head.start() || open.from >= $head.pos) return null;
          const text = doc.textBetween(open.from, $head.pos, "\n", "\n");
          const trigger = /^[@＠]/.test(text) ? "@" : /^[/／]/.test(text) ? "/" : "";
          if (!trigger || text.includes("\n") || text.length > (trigger === "@" ? 40 : 32)) return null;
          open = { from: open.from, to: $head.pos, query: text.slice(1), plus: Boolean(open.plus), trigger, card: open.card || null };
          return open;
        }
      },
      props: {
        handleTextInput(view, from, to, text) {
          if (!["/", "／", "@", "＠"].includes(text) || !view.editable) return false;
          const $from = view.state.doc.resolve(from);
          if (!$from.parent.isTextblock) return false;
          const before = $from.parentOffset ? $from.parent.textBetween($from.parentOffset - 1, $from.parentOffset, "\n", " ") : "";
          if (before && !/\s/.test(before)) return false;
          view.dispatch(view.state.tr.insertText(text, from, to).setMeta(SLASH, { from }));
          return true;
        },
        handleKeyDown(view, event) {
          if (!SLASH.getState(view.state) || event.ctrlKey || event.metaKey || event.altKey) return false;
          if (!["ArrowUp", "ArrowDown", "Enter", "Escape"].includes(event.key)) return false;
          return typeof onSlashKey === "function" && onSlashKey(event.key) === true;
        },
        handleDOMEvents: {
          blur(view) {
            if (SLASH.getState(view.state)) view.dispatch(view.state.tr.setMeta(SLASH, null));
            return false;
          }
        }
      },
      view: () => ({
        update(view, before) {
          const now = SLASH.getState(view.state);
          if (now === SLASH.getState(before) || typeof onSlash !== "function") return;
          if (!now) onSlash(null);
          else {
            const at = view.coordsAtPos(now.from);
            onSlash({ trigger: now.trigger, card: now.card, query: now.query, plus: now.plus, rect: { left: at.left, top: at.top, bottom: at.bottom } });
          }
        },
        destroy() {
          if (typeof onSlash === "function") onSlash(null);
        }
      })
    });
  }

  // The block a menu is open for, outlined in blue while it is.
  const PICKED = new PluginKey("notes-picked");
  const picked = new Plugin({
    key: PICKED,
    state: {
      init: () => null,
      apply(tr, value) {
        const meta = tr.getMeta(PICKED);
        if (meta !== undefined) return meta;
        if (value === null) return null;
        const mapped = tr.mapping.mapResult(value, 1);
        return mapped.deleted ? null : mapped.pos;
      }
    },
    props: {
      decorations(state) {
        const at = PICKED.getState(state);
        const node = at === null ? null : state.doc.nodeAt(at);
        if (!node) return null;
        return PM.view.DecorationSet.create(state.doc, [PM.view.Decoration.node(at, at + node.nodeSize, { class: "is-picked" })]);
      }
    }
  });

  // On an empty line of its own, while the caret is in it: what "/" does.
  function lineHint(text) {
    const FOCUS = new PluginKey("notes-line-hint");
    return new Plugin({
      key: FOCUS,
      state: {
        init: () => false,
        apply: (tr, value) => (tr.getMeta(FOCUS) ?? value)
      },
      props: {
        decorations(state) {
          if (!text || !FOCUS.getState(state)) return null;
          const { doc } = state;
          if (doc.childCount === 1 && doc.firstChild.type === N.paragraph && !doc.firstChild.content.size) return null;
          const { $from, empty } = state.selection;
          const block = blockAt(state);
          if (!empty || !block || block.depth !== $from.depth || $from.parent.type !== N.paragraph || $from.parent.content.size) return null;
          const at = $from.before();
          return PM.view.DecorationSet.create(doc, [
            PM.view.Decoration.node(at, at + $from.parent.nodeSize, { class: "notes-empty-hint", "data-hint": text })
          ]);
        },
        handleDOMEvents: {
          focus(view) {
            view.dispatch(view.state.tr.setMeta(FOCUS, true));
            return false;
          },
          blur(view) {
            view.dispatch(view.state.tr.setMeta(FOCUS, false));
            return false;
          }
        }
      }
    });
  }

  // A right click opens the block menu for the block under the pointer.
  function rightClick(onBlockMenu) {
    return new Plugin({
      props: {
        handleDOMEvents: {
          contextmenu(view, event) {
            if (!view.editable || typeof onBlockMenu !== "function") return false;
            event.preventDefault();
            const found = view.posAtCoords({ left: event.clientX, top: event.clientY });
            if (found) {
              const { selection, doc } = view.state;
              const atom = found.inside >= 0 ? doc.nodeAt(found.inside) : null;
              if (atom && (atom.type === N.horizontal_rule || atom.type === N.image)) {
                view.dispatch(view.state.tr.setSelection(NodeSelection.create(doc, found.inside)));
              } else if (found.pos < selection.from || found.pos > selection.to) {
                view.dispatch(view.state.tr.setSelection(Selection.near(doc.resolve(found.pos))));
              }
            }
            view.focus();
            onBlockMenu({ x: event.clientX, y: event.clientY });
            return true;
          }
        }
      }
    });
  }

  // ---- Japanese ----------------------------------------------------------------------
  //
  // Japanese in a note is drawn 1.1 times the size of the English round it,
  // as in Skoura's lessons, and marked as Japanese so it is read aloud and
  // drawn as Japanese. The editor marks each run as the page changes; only
  // the lines that changed are looked at again.

  const JAPANESE = /[\u3000-\u303f\u3040-\u30ff\u31f0-\u31ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff01-\uff60\uff66-\uff9f]+/g;
  const JA_RUN = { class: "notes-ja", lang: "ja" };

  function japaneseRuns(doc, from, to) {
    const runs = [];
    doc.nodesBetween(from, to, (node, pos) => {
      // Furigana is Japanese as a whole (see its toDOM).
      if (node.type === N.ruby) return false;
      if (!node.isText) return true;
      for (const match of node.text.matchAll(JAPANESE)) {
        runs.push(PM.view.Decoration.inline(pos + match.index, pos + match.index + match[0].length, JA_RUN));
      }
      return false;
    });
    return runs;
  }

  const japanese = new Plugin({
    state: {
      init: (_config, state) => PM.view.DecorationSet.create(state.doc, japaneseRuns(state.doc, 0, state.doc.content.size)),
      apply(tr, set) {
        if (!tr.docChanged) return set;
        const { doc } = tr;
        let next = set.map(tr.mapping, doc);
        // The lines each step touched, where they are now.
        const lines = [];
        tr.mapping.maps.forEach((map, index) => {
          const after = tr.mapping.slice(index + 1);
          map.forEach((_oldStart, _oldEnd, newStart, newEnd) => {
            const from = Math.max(0, after.map(newStart, -1) - 1);
            const to = Math.min(doc.content.size, after.map(newEnd, 1) + 1);
            doc.nodesBetween(from, to, (node, pos) => {
              if (!node.isTextblock) return true;
              lines.push([pos, pos + node.nodeSize]);
              return false;
            });
          });
        });
        for (const [from, to] of lines) {
          next = next.remove(next.find(from, to));
          next = next.add(doc, japaneseRuns(doc, from, to));
        }
        return next;
      }
    },
    props: {
      decorations(state) {
        return this.getState(state);
      }
    }
  });

  // ---- Furigana ----------------------------------------------------------------------
  //
  // A reading over kanji. Ctrl+Shift+F (or "/" Furigana) asks the holder to
  // open its box; the holder reads furiganaTarget() and gives back the base
  // and the reading. Clicking a reading opens the box for it too.

  function rubyAround(state) {
    const { selection } = state;
    if (selection instanceof NodeSelection && selection.node.type === N.ruby) return { node: selection.node, pos: selection.from };
    const { $from, $to } = selection;
    if ($from.parent.type === N.ruby && $to.parent === $from.parent) return { node: $from.parent, pos: $from.before() };
    return null;
  }

  const MOST = 40;

  // What the box is for: { from, to, base, reading, existing }, or null
  // when the selection can't take furigana (it runs over more than one line).
  function furiganaTarget(state) {
    const ruby = rubyAround(state);
    if (ruby) {
      return { from: ruby.pos, to: ruby.pos + ruby.node.nodeSize, base: ruby.node.textContent, reading: ruby.node.attrs.rt, existing: true };
    }
    const { selection } = state;
    if (!(selection instanceof TextSelection)) return null;
    const { from, to, $from, $to } = selection;
    if ($from.parent !== $to.parent || !$from.parent.isTextblock) return null;
    if (!$from.parent.canReplaceWith($from.index(), $to.index(), N.ruby)) return null;
    const base = state.doc.textBetween(from, to, "", "");
    if (base.length > MOST) return null;
    return { from, to, base, reading: "", existing: false };
  }

  // Puts furigana on the target (a reading with no text takes it off).
  function setFurigana(target, base, reading) {
    return (state, dispatch) => {
      const now = furiganaTarget(state);
      if (!target || !now || now.from !== target.from || now.to !== target.to) return false;
      const text = String(base ?? "").trim();
      const over = String(reading ?? "").trim();
      if (!text || text.length > MOST || over.length > MOST || /[\r\n]/.test(text + over)) return false;
      if (!over && !target.existing) return false;
      if (dispatch) {
        const old = target.existing ? state.doc.nodeAt(target.from) : null;
        const marks = old ? old.marks : (state.doc.nodeAt(target.from)?.marks ?? state.selection.$from.marks());
        const made = over ? N.ruby.create({ rt: over }, schema.text(text), marks) : schema.text(text, marks);
        // Each change of furigana is a step of its own for Undo.
        const tr = PM.history.closeHistory(state.tr.replaceWith(target.from, target.to, made));
        dispatch(tr.setSelection(TextSelection.create(tr.doc, target.from + made.nodeSize)).scrollIntoView());
      }
      return true;
    };
  }

  // Clicking a reading opens the box for it.
  function readingClicks(onFurigana) {
    return new Plugin({
      props: {
        handleDOMEvents: {
          mousedown(view, event) {
            const reading = event.target instanceof Element ? event.target.closest("rt") : null;
            if (!reading || !view.dom.contains(reading) || event.button !== 0 || typeof onFurigana !== "function") return false;
            event.preventDefault();
            if (!view.editable) return true;
            const at = positionOf(view, reading.parentElement);
            if (at === null) return true;
            view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, at)));
            view.focus();
            onFurigana();
            return true;
          }
        }
      }
    });
  }

  // ---- Pasting -----------------------------------------------------------------------
  //
  // What another program put on the clipboard is cleaned before the editor
  // reads it with the schema (which keeps only text, bold, italic and the
  // rest of the marks, lists, headings, quotes, safe links and furigana).
  // It is read in a document that is never shown, so nothing in it runs or
  // loads. Word's lists, which it writes as paragraphs with a drawn bullet
  // or number, become real lists.

  const NEVER = "script, style, link, meta, base, title, iframe, frame, frameset, object, embed, applet, svg, math, template, "
    + "form, input, button, select, option, textarea, video, audio, source, track, canvas, noscript, map, area, dialog";

  function wordLists(root) {
    let run = null;
    for (const line of root.querySelectorAll("p[style]")) {
      const found = /mso-list:\s*l\d+\s+level(\d+)/i.exec(line.getAttribute("style"));
      if (!found) continue;
      const level = Number(found[1]);
      const drawn = line.querySelector("[style*='mso-list:Ignore' i], [style*='mso-list: Ignore' i]");
      const ordered = /^\(?[0-9a-z]{1,4}[.)]$/i.test((drawn?.textContent || "").trim());
      drawn?.remove();
      if (!run || line.previousElementSibling !== run.root) {
        const list = root.ownerDocument.createElement(ordered ? "ol" : "ul");
        line.before(list);
        run = { root: list, stack: [{ list, level: 1 }] };
      }
      let top = run.stack[run.stack.length - 1];
      while (level < top.level && run.stack.length > 1) {
        run.stack.pop();
        top = run.stack[run.stack.length - 1];
      }
      while (level > top.level && top.list.lastElementChild) {
        const inner = root.ownerDocument.createElement(ordered ? "ol" : "ul");
        top.list.lastElementChild.append(inner);
        run.stack.push({ list: inner, level: top.level + 1 });
        top = run.stack[run.stack.length - 1];
      }
      const item = root.ownerDocument.createElement("li");
      item.append(...line.childNodes);
      top.list.append(item);
      line.remove();
    }
  }

  // A start tag and its attributes, quoted values and all.
  const START_TAG = /<([a-z][^\s/>]*)((?:[\s/]+[^\s/>=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)[\s/]*>/gi;
  const ATTRIBUTE = /([\s/]+)([^\s/>=]+)(\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/g;

  function cleanPastedHTML(html) {
    // Event handlers come off before the HTML is read at all (the window
    // would complain about each one, though none could run), and a <base>
    // would ask to change where the window's links point. What these miss,
    // the pass over the read document below takes off.
    const text = String(html)
      .replace(/<base\b[^>]*>/gi, "")
      .replace(START_TAG, (tag, name, attributes) => (/[\s/]on/i.test(attributes)
        ? `<${name}${attributes.replace(ATTRIBUTE, (each, gap, key) => (/^on/i.test(key) ? "" : each))}>`
        : tag));
    // Read into a blank document of its own, never shown: nothing in it
    // runs or loads.
    const root = new DOMParser().parseFromString(text, "text/html").body;
    root.querySelectorAll(NEVER).forEach((node) => node.remove());
    // No event handlers, no links but safe ones, no pictures but the
    // learner's own: the editor reading what is left has nothing to run,
    // follow or load.
    for (const node of root.querySelectorAll("*")) {
      for (const { name } of [...node.attributes]) {
        if (/^on/i.test(name) || /^(srcdoc|formaction|xlink:href|ping|srcset)$/i.test(name)) node.removeAttribute(name);
      }
      if (node.hasAttribute("href") && !SAFE_LINK.test(node.getAttribute("href").trim())) node.removeAttribute("href");
      if (node.localName === "img" && !OWN_PICTURE.test(node.getAttribute("src") || "")) node.remove();
    }
    const comments = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
    const notes = [];
    for (let node = comments.nextNode(); node; node = comments.nextNode()) notes.push(node);
    notes.forEach((node) => node.remove());
    // A heading's own weight isn't bold the learner chose.
    root.querySelectorAll(":is(h1, h2, h3, h4, h5, h6), :is(h1, h2, h3, h4, h5, h6) [style]").forEach((node) => node.removeAttribute("style"));
    wordLists(root);
    // Blocks left with nothing in them (spacing lines, what held a frame or
    // a picture) don't become empty lines, innermost first.
    for (const node of [...root.querySelectorAll("p, div, figure, section, article, aside, header, footer, nav, span, li")].reverse()) {
      if (!node.textContent.trim() && !node.querySelector("img, br, hr")) node.remove();
    }
    return root.innerHTML;
  }

  // ---- Markdown keys ---------------------------------------------------------------
  //
  // At the start of a line: "# " Heading, "## " Sub-heading, "- " list,
  // "1. " numbered list, "[] " to-do, "> " quote, "---" divider; and
  // **bold** anywhere. A Japanese keyboard's full-width ＃ ＞ ［］ and
  // digits, and its wide space, work too.

  const SPACE = "[ \\u3000]";
  const wholeNumber = (text) => Number(String(text).replace(/[０-９]/g, (digit) => String(digit.charCodeAt(0) - 0xff10))) || 1;

  function markdownRules() {
    const { InputRule, inputRules, wrappingInputRule, textblockTypeInputRule } = PM.inputrules;
    const divider = new InputRule(/^(?:---|－－－)$/, (state, _match, start) => {
      const $start = state.doc.resolve(start);
      const paragraph = $start.parent;
      if (paragraph.type !== N.paragraph) return null;
      const container = $start.node(-1);
      const index = $start.index(-1);
      if (!container.canReplaceWith(index, index + 1, N.horizontal_rule)) return null;
      const from = $start.before();
      const to = $start.after();
      const tr = state.tr.replaceWith(from, to, [N.horizontal_rule.create(), N.paragraph.create()]);
      return tr.setSelection(TextSelection.create(tr.doc, from + 2));
    });
    const bold = new InputRule(/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*$/, (state, match, start, end) => {
      const tr = state.tr.replaceWith(start, end, schema.text(match[1], [M.strong.create()]));
      return tr.removeStoredMark(M.strong);
    });
    return inputRules({
      rules: [
        textblockTypeInputRule(new RegExp(`^[#＃]${SPACE}$`), N.heading, { level: 1 }),
        textblockTypeInputRule(new RegExp(`^(?:##|＃＃)${SPACE}$`), N.heading, { level: 2 }),
        wrappingInputRule(new RegExp(`^[-*－]${SPACE}$`), N.bullet_list),
        wrappingInputRule(new RegExp(`^([0-9０-９]+)[.．]${SPACE}$`), N.ordered_list,
          (match) => ({ order: wholeNumber(match[1]) }),
          (match, node) => node.childCount + node.attrs.order === wholeNumber(match[1])),
        wrappingInputRule(new RegExp(`^(?:\\[ ?\\]|［　?］)${SPACE}$`), N.todo_list),
        wrappingInputRule(new RegExp(`^[>＞]${SPACE}$`), N.blockquote),
        divider,
        bold
      ]
    });
  }

  // ---- Keys ---------------------------------------------------------------------

  function keys({ onLeaveTop, onBlockMenu, onFurigana }) {
    const { history, undo, redo } = PM.history;
    const { keymap } = PM.keymap;
    const { baseKeymap, toggleMark, chainCommands, exitCode } = PM.commands;
    const { undoInputRule } = PM.inputrules;
    // Up or Left at the very start of the page goes to whatever is above.
    const leaveTop = (state) => {
      const { empty, from } = state.selection;
      if (!empty || from !== Selection.atStart(state.doc).from || typeof onLeaveTop !== "function") return false;
      onLeaveTop();
      return true;
    };
    const lineBreak = (state, dispatch) => {
      if (dispatch) dispatch(state.tr.replaceSelectionWith(N.hard_break.create()).scrollIntoView());
      return true;
    };
    return [
      keymap({
        "Mod-z": undo, "Mod-y": redo, "Shift-Mod-z": redo,
        "Mod-b": toggleMark(M.strong), "Mod-i": toggleMark(M.em), "Mod-u": toggleMark(M.underline),
        "Shift-Mod-s": toggleMark(M.strike), "Mod-e": toggleMark(M.code), "Shift-Mod-h": toggleMark(M.highlight),
        Tab: indent, "Shift-Tab": outdent,
        Enter: enterInList,
        "Mod-Enter": toggleAt,
        "Shift-Enter": chainCommands(exitCode, lineBreak),
        Backspace: chainCommands(undoInputRule, backspaceAtStart),
        ArrowUp: leaveTop, ArrowLeft: leaveTop,
        "Alt-Shift-ArrowUp": moveBlock(-1), "Alt-Shift-ArrowDown": moveBlock(1),
        "Mod-d": duplicateBlock,
        "Mod-Shift-f": (state) => {
          if (typeof onFurigana !== "function" || !furiganaTarget(state)) return false;
          onFurigana();
          return true;
        },
        "Mod-/": (state) => {
          if (typeof onBlockMenu !== "function" || !blockAt(state)) return false;
          onBlockMenu(null);
          return true;
        }
      }),
      keymap(baseKeymap),
      history()
    ];
  }

  class NotesEditorError extends Error {
    constructor(message) {
      super(message);
      this.name = "NotesEditorError";
      this.code = "bad-doc";
    }
  }

  // A stored document as the editor's own, checked against the schema. A
  // document the editor can't read is refused, never silently emptied.
  function docFrom(json) {
    if (!json) return schema.topNodeType.createAndFill();
    try {
      const doc = schema.nodeFromJSON(json);
      doc.check();
      return doc;
    } catch (error) {
      throw new NotesEditorError(`This page's text can't be opened: ${error.message}`);
    }
  }

  // mount(element, options) puts an editor in element. Options:
  //   doc        the page's JSON (none: one empty paragraph)
  //   editable   false shows the page without letting it change
  //   onChange   called with the page's new JSON after each change
  //   onEdit     called after each change with { edit }: false when it only
  //              opened or folded a toggle. Cheaper than onChange on long
  //              pages, for a holder that reads json() only when it saves
  //   hint       the text shown in an empty page
  //   onLeaveTop called when Up or Left is pressed at the very start, so
  //              the holder can move the caret to whatever is above
  //   lineHint   the text shown on an empty line while the caret is on it
  //   onSlash    called with { query, plus, rect } as the "/" menu opens and
  //              its filter changes, and with null when it closes
  //   onSlashKey called with "ArrowUp", "ArrowDown", "Enter" or "Escape"
  //              while the "/" menu is open; true if the menu used it
  //   onBlockMenu called to open the block menu: with { x, y } for a right
  //              click, null for Ctrl+/ (open it at blockBox())
  //   onUpdate   called after every change, the caret's moves too
  //   onFurigana called to open the furigana box (Ctrl+Shift+F, a click on
  //              a reading): read furigana.target(), then furigana.set()
  //   links      Skoura's catalogue for links and cards: { find, open, icon }
  //              (see "Skoura links and cards"); links.redraw() once it loads
  //   pages      the notebook's pages, for sub-page blocks: { find, glyph,
  //              open, remove } (see "Sub-pages"); subpages.sync(ids) keeps
  //              the blocks in step with the pages inside this one
  function mount(element, {
    doc = null, editable = true, onChange = null, onEdit = null, hint = "", onLeaveTop = null,
    lineHint: lineText = "", onSlash = null, onSlashKey = null, onBlockMenu = null, onUpdate = null, onFurigana = null,
    links = null, pages = null, pictures = null
  } = {}) {
    const linking = linkViews(links);
    const picturing = pictureViews(pictures);
    const subpaging = subpageViews(pages);
    const state = EditorState.create({
      schema,
      doc: docFrom(doc),
      plugins: [
        markdownRules(),
        slashMenu({ onSlash, onSlashKey }),
        // Before the keys: Enter on a chosen link or card opens it.
        linking.plugin,
        subpaging.plugin,
        picturing.plugin,
        ...keys({ onLeaveTop, onBlockMenu, onFurigana }),
        clicks,
        rightClick(onBlockMenu),
        readingClicks(onFurigana),
        japanese,
        noDragging,
        picked,
        placeholder(hint),
        lineHint(lineText)
      ]
    });
    let canEdit = Boolean(editable);
    const view = new EditorView(element, {
      state,
      editable: () => canEdit,
      transformPastedHTML: cleanPastedHTML,
      // A screen reader hears it as the page's text, a box of many lines.
      attributes: { class: "notes-editor-text", role: "textbox", "aria-multiline": "true", "aria-label": "Page text" },
      dispatchTransaction(transaction) {
        view.updateState(view.state.apply(transaction));
        if (typeof onUpdate === "function") onUpdate();
        if (!transaction.docChanged) return;
        // Folding a toggle, or the sub-page blocks kept in step with the
        // page list, is saved but isn't the learner's edit.
        if (typeof onEdit === "function") onEdit({ edit: !transaction.getMeta(FOLD) && !transaction.getMeta(SUBPAGES) });
        if (typeof onChange === "function") onChange(view.state.doc.toJSON());
      }
    });
    // Puts the caret at text positions, kept inside the page.
    function select(anchor, head = anchor) {
      const size = view.state.doc.content.size;
      const clamp = (at) => Math.max(0, Math.min(size, Number.isSafeInteger(at) ? at : 0));
      const { doc: current } = view.state;
      let selection;
      try {
        selection = TextSelection.between(current.resolve(clamp(anchor)), current.resolve(clamp(head)));
      } catch {
        selection = Selection.atStart(current);
      }
      view.dispatch(view.state.tr.setSelection(selection));
    }
    const command = (run) => {
      if (!canEdit) return false;
      return run(view.state, (tr) => view.dispatch(tr));
    };
    const together = (build) => {
      if (!canEdit) return false;
      const run = runner(view.state);
      const done = build(run);
      if (done && run.tr.docChanged) view.dispatch(run.tr.scrollIntoView());
      return done;
    };
    // Where the block's first line is on screen: { top, bottom, left }.
    function lineBox(state = view.state) {
      const block = blockAt(state);
      if (!block) return null;
      const { node, pos } = block;
      if (!node.isAtom) {
        const { $from } = state.selection;
        const start = $from.parent.isTextblock ? $from.start() : pos + 1;
        try {
          const at = view.coordsAtPos(start);
          return { top: at.top, bottom: at.bottom, left: at.left };
        } catch {
          return null;
        }
      }
      const dom = view.nodeDOM(pos);
      if (!(dom instanceof Element)) return null;
      const box = dom.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, left: box.left };
    }
    const blocks = ({
      kinds: KINDS,
      turns: TURNS,
      // The caret's block: "text", "heading", "subheading", "bullets",
      // "numbers", "todos", "callout", "toggle", "quote", "divider" or "picture".
      kind: () => {
        const block = blockAt(view.state);
        return block ? kindOf(block) : null;
      },
      canMove: (direction) => moveBlock(direction)(view.state),
      turnInto: (kind) => together((run) => turn(run, kind)),
      move: (direction) => command(moveBlock(direction)),
      duplicate: () => command(duplicateBlock),
      // A sub-page's block goes only with its page (the holder asks first).
      remove() {
        const block = blockAt(view.state);
        if (block?.node.type === N.page_link) {
          if (canEdit && typeof pages?.remove === "function") pages.remove(block.node.attrs.id);
          return Boolean(canEdit);
        }
        return command(deleteBlock);
      },
      // Outlines the caret's block while a menu is open for it.
      pick(on = true) {
        const block = on ? blockAt(view.state) : null;
        view.dispatch(view.state.tr.setMeta(PICKED, block ? block.pos : null));
      },
      // The caret's block on screen: its first line, and the whole of it.
      lineBox: () => lineBox(),
      blockBox() {
        const block = blockAt(view.state);
        const dom = block && view.nodeDOM(block.pos);
        return dom instanceof Element ? dom.getBoundingClientRect() : null;
      },
      // The block at a height on screen, as a position for plus(at), and
      // where its first line is.
      lineAt(y) {
        const box = view.dom.getBoundingClientRect();
        if (y < box.top || y > box.bottom) return null;
        const found = view.posAtCoords({ left: box.left + 4, top: y });
        if (!found) return null;
        const { doc } = view.state;
        const atom = found.inside >= 0 ? doc.nodeAt(found.inside) : null;
        const selection = atom && atom.isAtom && atom.isBlock ? NodeSelection.create(doc, found.inside) : Selection.near(doc.resolve(found.pos));
        const state = view.state.apply(view.state.tr.setSelection(selection));
        const line = lineBox(state);
        return line && { at: selection.from, ...line };
      },
      // The "/" menu's choice: an empty line that is the whole of its block
      // becomes the kind; otherwise the kind goes in under the block.
      choose(kind) {
        const open = SLASH.getState(view.state);
        if (!KINDS.includes(kind) || !canEdit) return false;
        const run = runner(view.state);
        if (open) run.change((tr) => tr.delete(open.from, open.to));
        const done = emptyBlockLine(run.state)
          ? (kind === "divider" ? (flatten(run), shape(run, kind)) : turn(run, kind, { wholeList: false }))
          : addBelow(run, kind);
        view.dispatch(run.tr.setMeta(SLASH, null).scrollIntoView());
        return done;
      },
      // Closes the "/" menu, keeping what was typed; a "/" put in by the +
      // button goes again.
      closeSlash() {
        const open = SLASH.getState(view.state);
        if (!open) return;
        const tr = view.state.tr.setMeta(SLASH, null);
        if (open.plus && canEdit) tr.delete(open.from, open.to);
        view.dispatch(tr);
      },
      slashOpen: () => Boolean(SLASH.getState(view.state)),
      // Takes the "/" and what was typed after it away, and closes the menu
      // (for a choice that opens a box of its own).
      dropSlash() {
        const open = SLASH.getState(view.state);
        if (!open || !canEdit) return;
        view.dispatch(view.state.tr.delete(open.from, open.to).setMeta(SLASH, null));
      },
      // The + button: opens the "/" menu on the block's line if it is empty,
      // else on a new line under it. at: a position from lineAt(), or the caret.
      plus(at = null) {
        if (!canEdit) return false;
        const run = runner(view.state);
        if (Number.isSafeInteger(at)) {
          run.change((tr) => {
            const node = tr.doc.nodeAt(at);
            return tr.setSelection(node && node.isAtom && node.isBlock ? NodeSelection.create(tr.doc, at) : Selection.near(tr.doc.resolve(at)));
          });
        }
        if (!emptyBlockLine(run.state)) {
          const block = blockAt(run.state);
          addBelow(run, block && ITEMS.has(block.node.type) ? kindOf(block) : "text");
        }
        const from = run.state.selection.from;
        run.change((tr) => tr.insertText("/", from));
        view.dispatch(run.tr.setMeta(SLASH, { from, plus: true }).scrollIntoView());
        view.focus();
        return true;
      }
    });
    // Skoura links: the "@" menu's choice goes in as a chip, a card's as a
    // block; the "/" menu's Skoura choices open the "@" menu for one.
    Object.assign(blocks, {
      // A chip in place of the "@" and what was typed after it (or at the caret).
      link(ref) {
        const clean = cleanRef(ref);
        if (!clean || !canEdit) return false;
        const open = SLASH.getState(view.state);
        const { from, to } = open || view.state.selection;
        const tr = view.state.tr.replaceWith(from, to, [N.skoura_link.create({ ref: clean }), schema.text(" ")]).setMeta(SLASH, null);
        view.dispatch(tr.setSelection(TextSelection.create(tr.doc, from + 2)).scrollIntoView());
        return true;
      },
      // A card: in place of an empty line, else under the block the caret is
      // in. The caret goes to the line after it.
      card(ref) {
        const clean = cleanRef(ref);
        const name = Object.keys(CARD_TYPES).find((each) => CARD_TYPES[each].includes(clean?.type));
        if (!clean || !name || !canEdit) return false;
        const open = SLASH.getState(view.state);
        const run = runner(view.state);
        if (open) run.change((tr) => tr.delete(open.from, open.to));
        const node = N[name].create({ ref: clean });
        run.change((tr) => {
          const { $from } = tr.selection;
          let at = tr.selection.to;
          if ($from.depth > 0) {
            const top = $from.node(1);
            if (top.isTextblock && !top.content.size) {
              tr.replaceWith($from.before(1), $from.after(1), node);
              at = $from.before(1);
            } else {
              at = $from.after(1);
              tr.insert(at, node);
            }
          } else {
            tr.insert(at, node);
          }
          const after = at + node.nodeSize;
          const next = tr.doc.resolve(after).nodeAfter;
          if (!next || !next.isTextblock) tr.insert(after, N.paragraph.create());
          return tr.setSelection(TextSelection.create(tr.doc, after + 1));
        });
        view.dispatch(run.tr.setMeta(SLASH, null).scrollIntoView());
        return true;
      },
      // A sub-page's block, as a card goes in (the "/" menu's "Page").
      subpage(id) {
        if (!PAGE_ID.test(String(id)) || !canEdit) return false;
        const open = SLASH.getState(view.state);
        const run = runner(view.state);
        if (open) run.change((tr) => tr.delete(open.from, open.to));
        const node = N.page_link.create({ id });
        run.change((tr) => {
          const { $from } = tr.selection;
          let at = tr.selection.to;
          if ($from.depth > 0) {
            const top = $from.node(1);
            if (top.isTextblock && !top.content.size) {
              tr.replaceWith($from.before(1), $from.after(1), node);
              at = $from.before(1);
            } else {
              at = $from.after(1);
              tr.insert(at, node);
            }
          } else {
            tr.insert(at, node);
          }
          const after = at + node.nodeSize;
          const next = tr.doc.resolve(after).nodeAfter;
          if (!next || !next.isTextblock) tr.insert(after, N.paragraph.create());
          return tr.setSelection(TextSelection.create(tr.doc, after + 1));
        });
        view.dispatch(run.tr.setMeta(SLASH, null).scrollIntoView());
        return true;
      },
      // Pictures from files (the "/" menu's file picker): each kept, then
      // put where the caret is. -> a promise of how many were added.
      pictures(files) {
        if (!canEdit) return Promise.resolve(0);
        const open = SLASH.getState(view.state);
        if (open) view.dispatch(view.state.tr.delete(open.from, open.to).setMeta(SLASH, null));
        return picturing.add(view, [...files]);
      },
      // The "/" menu's "Link a lesson" or a card: the "/" and what follows it
      // become "@", and the "@" menu opens, for a card of that kind if card.
      startLink(card = null) {
        const open = SLASH.getState(view.state);
        if (!canEdit) return false;
        const { from, to } = open || view.state.selection;
        const tr = view.state.tr.insertText("@", from, to);
        view.dispatch(tr.setMeta(SLASH, { from, plus: Boolean(open?.plus), card }).scrollIntoView());
        view.focus();
        return true;
      }
    });
    Object.freeze(blocks);
    const furigana = Object.freeze({
      // What the box is for: { from, to, base, reading, existing } or null.
      target: () => furiganaTarget(view.state),
      // Puts furigana on the target; a reading with no text takes it off.
      set: (target, base, reading) => command(setFurigana(target, base, reading)),
      remove: (target) => command(setFurigana(target, target?.base, "")),
      // Where the target is on screen.
      box(target) {
        try {
          const start = view.coordsAtPos(target.from);
          const end = view.coordsAtPos(target.to);
          return { left: start.left, right: end.right, top: Math.min(start.top, end.top), bottom: Math.max(start.bottom, end.bottom) };
        } catch {
          return null;
        }
      }
    });
    return Object.freeze({
      view,
      blocks,
      furigana,
      // Draws every link and card again, once the catalogue has loaded.
      links: Object.freeze({ redraw: () => linking.redraw() }),
      subpages: Object.freeze({
        redraw: () => subpaging.redraw(),
        // The pages inside this one, in the page list's order: a block for
        // each that has none goes at the end of the page; a block for a
        // page no longer inside it (moved, in the Trash, gone) or a second
        // block for one page goes. true when the page changed.
        sync(ids) {
          const want = new Set(ids.filter((id) => PAGE_ID.test(String(id))));
          const tr = view.state.tr;
          const seen = new Set();
          const drop = [];
          tr.doc.descendants((node, pos) => {
            if (node.type === N.page_link) {
              if (!want.has(node.attrs.id) || seen.has(node.attrs.id)) drop.push([pos, node.nodeSize]);
              seen.add(node.attrs.id);
            }
            return node.isBlock && !node.isAtom;
          });
          for (const [pos, size] of drop.reverse()) tr.delete(pos, pos + size);
          if (!tr.doc.childCount) tr.insert(0, N.paragraph.create());
          const missing = ids.filter((id) => want.has(id) && !seen.has(id));
          if (missing.length) {
            // At the end, but above an empty last line, which stays last
            // for typing (an empty page gets one after them).
            const blocks = missing.map((id) => N.page_link.create({ id }));
            const last = tr.doc.lastChild;
            const size = tr.doc.content.size;
            if (last.type === N.paragraph && !last.content.size) tr.insert(size - last.nodeSize, blocks);
            else tr.insert(size, [...blocks, N.paragraph.create()]);
          }
          if (!tr.docChanged) return false;
          view.dispatch(tr.setMeta(SUBPAGES, true).setMeta("addToHistory", false));
          return true;
        }
      }),
      json: () => view.state.doc.toJSON(),
      focus: () => view.focus(),
      // Takes in any typing the editor hasn't read yet (it reads the page's
      // changes a moment later), so a save made right away has it too.
      settle() {
        if (!view.composing) view.domObserver.flush();
      },
      // Where the caret is: { anchor, head }.
      selection: () => ({ anchor: view.state.selection.anchor, head: view.state.selection.head }),
      select,
      focusStart() {
        view.dispatch(view.state.tr.setSelection(Selection.atStart(view.state.doc)));
        view.focus();
      },
      focusEnd() {
        view.dispatch(view.state.tr.setSelection(Selection.atEnd(view.state.doc)));
        view.focus();
      },
      setEditable(on) {
        canEdit = Boolean(on);
        view.setProps({});
      },
      destroy: () => view.destroy()
    });
  }

  root.NotesEditor = Object.freeze({ schema, mount, docFrom, cleanPastedHTML, NotesEditorError });
})(window);
