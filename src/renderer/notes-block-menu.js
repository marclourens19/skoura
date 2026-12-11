// The menus that make and change a page's blocks: the "/" menu at the caret,
// the "@" menu of Skoura links (lessons, units, tests, kana rows, kanji,
// words, books, the Exam), the + button beside the line, the block menu (a
// right click on a block, or Ctrl+/) with Turn into, Move up, Move down,
// Duplicate and Delete, and the furigana box (Ctrl+Shift+F, "/" Furigana,
// or a click on a reading).
//
// Runs in Skoura's own window and in the Notes window, so it uses nothing of
// Skoura's but its stylesheets. Nothing here can be dragged: blocks move
// with the block menu or Alt+Shift+Up and Down.

(function exposeNotesBlockMenu(root) {
  "use strict";

  // What each block is called, the line under its name in the "/" menu, its
  // tile, and other words it is found by.
  const BLOCKS = Object.freeze([
    { kind: "text", name: "Text", line: "Just start writing", mark: "Aa", words: "text paragraph plain words" },
    { kind: "heading", name: "Heading", line: "A section title", mark: "H", words: "heading title h1 big" },
    { kind: "subheading", name: "Sub-heading", line: "A smaller title", mark: "H", small: true, words: "sub-heading subheading h2 small title" },
    { kind: "bullets", name: "Bulleted list", line: "A simple list", icon: "bullets", words: "bulleted list bullets points ul" },
    { kind: "numbers", name: "Numbered list", line: "Steps in order", mark: "1.", words: "numbered list numbers ordered steps ol" },
    { kind: "todos", name: "To-do", line: "Tick it off when it's done", icon: "todo", words: "to-do todo task tick check box" },
    { kind: "callout", name: "Callout", line: "Make something stand out", mark: "!", words: "callout note important stand out" },
    { kind: "toggle", name: "Toggle", line: "Hide the details inside", icon: "right", words: "toggle fold hide details collapse" },
    { kind: "quote", name: "Quote", line: "Someone else's words", mark: "“", words: "quote quotation citation" },
    { kind: "divider", name: "Divider", line: "A line between parts", icon: "divider", words: "divider line rule separator hr" },
    { kind: "page", name: "Page", line: "A new page inside this one", icon: "page", words: "page sub-page subpage inside nested child" },
    { kind: "picture", name: "Picture", line: "One of your own, from your computer", icon: "picture", words: "picture image photo screenshot file upload" },
    { kind: "link", group: "Skoura", name: "Link a lesson", line: "Or a unit, kana row, kanji, word or book", mark: "@", words: "link lesson mention skoura unit test kana kanji word book exam" },
    { kind: "lesson_card", group: "Skoura", name: "Lesson card", line: "A bigger link to one lesson", mark: "文", japanese: true, words: "lesson card grammar" },
    { kind: "word_card", group: "Skoura", name: "Word card", line: "A word with its reading and meaning", mark: "語", japanese: true, words: "word card vocab vocabulary" },
    { kind: "kanji_card", group: "Skoura", name: "Kanji card", line: "A kanji with its readings and meaning", mark: "漢", japanese: true, words: "kanji card character" },
    { kind: "furigana", group: "Skoura", name: "Furigana", line: "Readings over kanji", mark: "あ", japanese: true, words: "furigana reading ruby kanji yomi" }
  ]);
  // What each card block may show, for the "@" menu opened for one.
  const CARD_SHOWS = Object.freeze({ lesson_card: ["grammar-lesson"], word_card: ["word"], kanji_card: ["kanji"] });
  const LINK_KINDS = new Set(["link", ...Object.keys(CARD_SHOWS)]);
  const FIRST_GROUP = "Basic blocks";
  const byKind = Object.fromEntries(BLOCKS.map((block) => [block.kind, block]));

  // The blocks whose name or words have what was typed, names first.
  function matching(query) {
    const wanted = query.trim().toLowerCase();
    if (!wanted) return BLOCKS.slice();
    const named = BLOCKS.filter((block) => block.name.toLowerCase().startsWith(wanted));
    const found = BLOCKS.filter((block) => !named.includes(block)
      && (block.name.toLowerCase().includes(wanted) || block.words.split(" ").some((word) => word.startsWith(wanted))));
    return [...named, ...found];
  }

  // A block's sand tile: its letter or its line icon.
  function tile(block, className = "notes-slash-mark") {
    const { el, lineIcon } = root.NotesUi;
    const mark = el("span", `${className}${block.small ? " is-small" : ""}`);
    mark.setAttribute("aria-hidden", "true");
    if (block.icon) mark.append(lineIcon(block.icon));
    else mark.textContent = block.mark;
    if (block.japanese) mark.lang = "ja";
    return mark;
  }

  // create({ blocks, page, holder, links }): blocks holds the editor and the
  // + button, page is where the pointer is followed, holder takes the menus;
  // links gives Skoura's catalogue: { entries() (null while it loads),
  // load() -> promise, icon(type) }. newPage() makes a page inside this
  // one, for the "Page" choice; addPictures() opens the file picker, for
  // "Picture". Give the result's handlers to
  // NotesEditor.mount, then attach(editor).
  function create({ blocks, page, holder, links = null, newPage = null, addPictures = null }) {
    const { el, button, lineIcon, openMenu } = root.NotesUi;
    let editor = null;
    let shownFor = null;
    // What the open menu offers: { key, name, line, group, tile(), pick() }.
    let found = [];
    let trigger = "/";
    let active = 0;
    let hovered = null;

    // ---- The "/" menu ----------------------------------------------------------

    const slash = el("div", "kh-card notes-slash");
    slash.id = `notesSlash${Math.random().toString(36).slice(2, 8)}`;
    slash.setAttribute("role", "listbox");
    slash.setAttribute("aria-label", "Blocks");
    slash.hidden = true;
    const list = el("div", "notes-slash-list");
    const foot = el("p", "notes-slash-foot", "");
    foot.setAttribute("aria-hidden", "true");
    slash.append(list, foot);
    holder.append(slash);
    // The menu takes clicks without taking the caret from the page.
    slash.addEventListener("pointerdown", (event) => event.preventDefault());
    slash.addEventListener("mousedown", (event) => event.preventDefault());

    // A "/" menu choice.
    const blockChoice = (block) => ({
      key: block.kind, name: block.name, line: block.line, group: block.group || FIRST_GROUP,
      tile: () => tile(block), pick: () => choose(block.kind)
    });

    // An "@" menu choice: a Skoura link, or a card of that kind.
    const japanese = (text) => /[\u3040-\u30ff\u3400-\u9fff]/.test(text);
    function linkChoice(entry, card) {
      const ref = { type: entry.type, id: entry.id, label: entry.label };
      const group = root.SkouraLinks.GROUPS.find((each) => each.types.includes(entry.type))?.name || "Skoura";
      return {
        key: `${entry.type}:${entry.id}`, name: entry.label, line: entry.hint, group, ref,
        tile() {
          const mark = el("span", "notes-slash-mark is-icon");
          mark.setAttribute("aria-hidden", "true");
          const picture = el("img", "");
          picture.src = links.icon(entry.type);
          picture.alt = "";
          picture.draggable = false;
          mark.append(picture);
          return mark;
        },
        pick() {
          hideSlash();
          if (card) editor?.blocks.card(ref);
          else editor?.blocks.link(ref);
          editor?.focus();
        }
      };
    }

    // What the open menu offers, or null while Skoura's catalogue loads. With
    // nothing typed, "@" shows a few of each kind; typing searches them all.
    function choicesFor(open) {
      // Page is offered only where a page can hold pages (not a journal day).
      if (open.trigger !== "@") return matching(open.query).filter((block) => block.kind !== "page" || typeof newPage === "function").map(blockChoice);
      const entries = links?.entries();
      if (!entries) {
        links?.load().then(() => {
          if (shownFor === open) onSlash(open);
        }, () => {});
        return null;
      }
      const types = open.card ? CARD_SHOWS[open.card] : null;
      const { GROUPS, search } = root.SkouraLinks;
      const groupOf = (entry) => GROUPS.findIndex((group) => group.types.includes(entry.type));
      const chosen = open.query.trim()
        ? search(entries, open.query, { types, limit: 30 })
        : GROUPS.flatMap((group) => entries.filter((entry) => group.types.includes(entry.type) && (!types || types.includes(entry.type))).slice(0, types ? 8 : 3));
      // Each kind under its name, the kind with the best match first, and
      // best first within it, so the best match is the one chosen.
      const firstAt = new Map();
      chosen.forEach((entry, index) => {
        if (!firstAt.has(groupOf(entry))) firstAt.set(groupOf(entry), index);
      });
      const rank = (entry) => firstAt.get(groupOf(entry));
      return chosen.map((entry, index) => ({ entry, index }))
        .sort((left, right) => rank(left.entry) - rank(right.entry) || left.index - right.index)
        .map(({ entry }) => linkChoice(entry, open.card));
    }

    function drawChoices() {
      list.replaceChildren();
      let group = null;
      if (!found.length) {
        // The catalogue is still on its way.
        const wait = el("p", "notes-slash-wait", "Finding Skoura's lessons…");
        wait.setAttribute("role", "status");
        list.append(wait);
        return;
      }
      found.forEach((choice, index) => {
        // Each group under its name: Basic blocks, then Skoura.
        if (choice.group !== group) {
          group = choice.group;
          const label = el("span", "notes-slash-label", group);
          label.setAttribute("role", "presentation");
          list.append(label);
        }
        const option = el("div", `notes-slash-item${index === active ? " is-active" : ""}`);
        option.id = trigger === "@" ? `${slash.id}-link-${index}` : `${slash.id}-${choice.key}`;
        if (trigger === "/") option.dataset.kind = choice.key;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", String(index === active));
        const words = el("span", "notes-slash-words");
        const name = el("strong", "", choice.name);
        if (japanese(choice.name)) name.lang = "ja";
        const line = el("small", "", choice.line || "");
        if (japanese(choice.line || "")) line.lang = "ja";
        words.append(name, line);
        option.append(choice.tile(), words);
        option.addEventListener("pointermove", () => {
          if (active !== index) setActive(index);
        });
        option.addEventListener("click", () => choice.pick());
        list.append(option);
      });
    }

    function setActive(index) {
      if (!found.length) return;
      active = (index + found.length) % found.length;
      const options = [...list.querySelectorAll("[role=option]")];
      options.forEach((option, at) => {
        option.classList.toggle("is-active", at === active);
        option.setAttribute("aria-selected", String(at === active));
      });
      const current = options[active];
      current?.scrollIntoView({ block: "nearest" });
      editor?.view.dom.setAttribute("aria-activedescendant", current ? current.id : "");
    }

    function place(rect) {
      slash.style.left = "0px";
      slash.style.top = "0px";
      const box = slash.getBoundingClientRect();
      const left = Math.max(8, Math.min(rect.left - 10, innerWidth - box.width - 8));
      const below = rect.bottom + 6;
      const top = below + box.height + 8 > innerHeight ? Math.max(8, rect.top - box.height - 6) : below;
      slash.style.left = `${Math.round(left)}px`;
      slash.style.top = `${Math.round(top)}px`;
    }

    function hideSlash() {
      slash.hidden = true;
      shownFor = null;
      const dom = editor?.view.dom;
      if (dom) {
        dom.removeAttribute("aria-activedescendant");
        dom.removeAttribute("aria-controls");
        dom.removeAttribute("aria-expanded");
      }
    }

    // The editor's "/" news: where it is and what follows it.
    function onSlash(open) {
      if (!open) {
        hideSlash();
        return;
      }
      const before = `${trigger}${found.map((choice) => choice.key).join()}`;
      const choices = choicesFor(open);
      if (choices && !choices.length) {
        // Nothing has that name: the "/" or "@" stays as text.
        hideSlash();
        queueMicrotask(() => editor?.blocks.closeSlash());
        return;
      }
      trigger = open.trigger === "@" ? "@" : "/";
      found = choices || [];
      slash.setAttribute("aria-label", trigger === "@" ? "Skoura links" : "Blocks");
      foot.textContent = trigger === "@" ? "Type to search Skoura · Esc to close" : "Type to filter · Esc to close";
      if (shownFor === null || `${trigger}${found.map((choice) => choice.key).join()}` !== before) {
        active = 0;
        drawChoices();
      }
      slash.hidden = false;
      shownFor = open;
      place(open.rect);
      const dom = editor?.view.dom;
      if (dom) {
        dom.setAttribute("aria-controls", slash.id);
        dom.setAttribute("aria-expanded", "true");
      }
      setActive(active);
    }

    function onSlashKey(key) {
      if (slash.hidden) return false;
      if (key === "ArrowDown") setActive(active + 1);
      else if (key === "ArrowUp") setActive(active - 1);
      // While the catalogue loads, Enter waits with the menu.
      else if (key === "Enter") found[active]?.pick();
      else if (key === "Escape") editor?.blocks.closeSlash();
      else return false;
      return true;
    }

    function choose(kind) {
      if (LINK_KINDS.has(kind)) {
        // The "@" menu takes over, for a link or for this kind of card.
        editor?.blocks.startLink(kind === "link" ? null : kind);
        return;
      }
      hideSlash();
      if (kind === "page") {
        if (typeof newPage === "function") newPage();
        else editor?.blocks.closeSlash();
        return;
      }
      if (kind === "picture") {
        editor?.blocks.dropSlash();
        if (typeof addPictures === "function") addPictures();
        return;
      }
      if (kind === "furigana") {
        editor?.blocks.dropSlash();
        openFurigana();
        return;
      }
      editor?.blocks.choose(kind);
      editor?.focus();
    }

    // ---- The furigana box ---------------------------------------------------------
    //
    // The kanji (the selected text, filled in) and its reading. Enter keeps
    // it, Escape or a click outside leaves it; Remove takes furigana off.

    let furiganaBox = null;
    function closeFurigana({ backToPage = true } = {}) {
      if (!furiganaBox) return;
      const { card, stop } = furiganaBox;
      furiganaBox = null;
      stop();
      card.remove();
      if (backToPage) editor?.focus();
    }

    function openFurigana() {
      if (!editor) return false;
      closeFurigana({ backToPage: false });
      const target = editor.furigana.target();
      if (!target) return false;
      const card = el("div", "kh-card notes-furigana");
      card.setAttribute("role", "dialog");
      card.setAttribute("aria-label", target.existing ? "Change furigana" : "Add furigana");
      const field = (name, value, hint) => {
        const label = el("label", "notes-furigana-field");
        label.append(el("span", "notes-furigana-name", name));
        const input = el("input", "notes-icons-field");
        input.type = "text";
        input.lang = "ja";
        input.value = value;
        input.placeholder = hint;
        input.maxLength = 40;
        input.spellcheck = false;
        label.append(input);
        return { label, input };
      };
      const base = field("Kanji", target.base, "漢字");
      const reading = field("Reading", target.reading, "かんじ");
      const actions = el("div", "notes-furigana-actions");
      const remove = button("button settings-button", "Remove");
      remove.hidden = !target.existing;
      const keep = button("button settings-button-primary", target.existing ? "Save" : "Add");
      actions.append(remove, keep);
      card.append(base.label, reading.label, actions);
      holder.append(card);

      // Under the text it is for, kept inside the window.
      const box = editor.furigana.box(target) || editor.blocks.lineBox();
      const size = card.getBoundingClientRect();
      const left = Math.max(8, Math.min((box?.left ?? 8) - 6, innerWidth - size.width - 8));
      const below = (box?.bottom ?? 8) + 8;
      card.style.left = `${Math.round(left)}px`;
      card.style.top = `${Math.round(below + size.height + 8 > innerHeight ? Math.max(8, (box?.top ?? 8) - size.height - 8) : below)}px`;

      function save() {
        const text = base.input.value.trim();
        const over = reading.input.value.trim();
        base.input.toggleAttribute("aria-invalid", !text);
        if (!text) {
          base.input.focus();
          return;
        }
        if (!over && !target.existing) {
          reading.input.setAttribute("aria-invalid", "true");
          reading.input.focus();
          return;
        }
        closeFurigana();
        editor.furigana.set(target, text, over);
      }
      keep.addEventListener("click", save);
      remove.addEventListener("click", () => {
        closeFurigana();
        editor.furigana.remove(target);
      });
      card.addEventListener("keydown", (event) => {
        // A Japanese keyboard's Enter that confirms a word isn't a save.
        if (event.isComposing || event.keyCode === 229) return;
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) save();
        else if (event.key === "Escape") closeFurigana();
        else return;
        event.preventDefault();
        event.stopPropagation();
      });
      for (const { input } of [base, reading]) input.addEventListener("input", () => input.removeAttribute("aria-invalid"));
      const outside = (event) => {
        if (!card.contains(event.target)) closeFurigana({ backToPage: false });
      };
      document.addEventListener("pointerdown", outside, true);
      furiganaBox = { card, stop: () => document.removeEventListener("pointerdown", outside, true) };
      (target.base ? reading.input : base.input).focus();
      return true;
    }

    // ---- The + button -----------------------------------------------------------

    const plus = button("notes-plus");
    plus.tabIndex = -1;
    plus.setAttribute("aria-label", "Add a block");
    plus.dataset.tooltip = "Add a block";
    plus.append(lineIcon("plus"));
    plus.hidden = true;
    blocks.append(plus);
    plus.addEventListener("mousedown", (event) => event.preventDefault());
    plus.addEventListener("click", () => {
      if (!editor) return;
      editor.blocks.plus(hovered ? hovered.at : null);
      hovered = null;
    });

    // Beside the line the pointer is on, else the caret's line.
    let queued = 0;
    function placePlus() {
      queued = 0;
      if (!editor || !editor.view.editable) {
        plus.hidden = true;
        return;
      }
      const focused = editor.view.hasFocus();
      const line = hovered || (focused ? editor.blocks.lineBox() : null);
      if (!line) {
        plus.hidden = true;
        return;
      }
      const frame = blocks.getBoundingClientRect();
      const height = Math.max(26, line.bottom - line.top);
      plus.style.top = `${Math.round(line.top - frame.top + (height - 26) / 2)}px`;
      plus.hidden = false;
    }
    const soon = () => {
      if (!queued) queued = requestAnimationFrame(placePlus);
    };
    page.addEventListener("mousemove", (event) => {
      if (!editor || plus.contains(event.target)) return;
      hovered = editor.blocks.lineAt(event.clientY);
      soon();
    });
    page.addEventListener("mouseleave", () => {
      hovered = null;
      soon();
    });
    const resized = new ResizeObserver(soon);
    resized.observe(blocks);

    // ---- The block menu ---------------------------------------------------------

    function menuPoint(point) {
      if (point) return { x: point.x, y: point.y };
      const line = editor.blocks.lineBox();
      if (!line) return { x: blocks.getBoundingClientRect().left, y: blocks.getBoundingClientRect().top };
      return { x: line.left, y: line.bottom + 6, above: line.top - 6 };
    }

    function onBlockMenu(point) {
      if (!editor) return;
      const at = menuPoint(point);
      const kind = editor.blocks.kind();
      const canTurn = editor.blocks.turns.includes(kind);
      const subpage = kind === "subpage";
      editor.blocks.pick(true);
      openMenu({
        holder,
        label: "Block",
        at,
        returnTo: editor.view.dom,
        onClose: () => editor?.blocks.pick(false),
        items: [
          {
            label: "Turn into", icon: "turn", hint: "›", keepFocus: true, disabled: !canTurn,
            title: subpage ? "A page inside this one stays a page" : "A divider or picture stays as it is",
            onSelect: () => openTurnInto(at)
          },
          "separator",
          { label: "Move up", icon: "up", hint: "Alt+Shift+↑", disabled: !editor.blocks.canMove(-1), onSelect: () => editor.blocks.move(-1) },
          { label: "Move down", icon: "lower", hint: "Alt+Shift+↓", disabled: !editor.blocks.canMove(1), onSelect: () => editor.blocks.move(1) },
          { label: "Duplicate", icon: "copy", hint: "Ctrl+D", disabled: subpage, title: subpage ? "Duplicate the page from the page list" : "", onSelect: () => editor.blocks.duplicate() },
          "separator",
          { label: subpage ? "Move page to Trash" : "Delete", icon: "trash", keepFocus: subpage, onSelect: () => editor.blocks.remove() }
        ]
      });
    }

    function openTurnInto(at) {
      const kind = editor.blocks.kind();
      editor.blocks.pick(true);
      openMenu({
        holder,
        label: "Turn into",
        at,
        returnTo: editor.view.dom,
        onClose: () => editor?.blocks.pick(false),
        items: editor.blocks.turns.map((each) => ({
          label: byKind[each].name,
          lead: tile(byKind[each], "notes-menu-mark"),
          checked: each === kind,
          onSelect: () => editor.blocks.turnInto(each)
        }))
      });
    }

    return Object.freeze({
      // Give these to NotesEditor.mount.
      handlers: Object.freeze({
        lineHint: links ? "Type / for blocks, @ to link a lesson" : "Type / for blocks",
        onSlash,
        onSlashKey,
        onBlockMenu,
        onUpdate: soon,
        onFurigana: () => openFurigana()
      }),
      attach(mounted) {
        editor = mounted;
        mounted.view.dom.addEventListener("focus", soon);
        mounted.view.dom.addEventListener("blur", soon);
        soon();
      },
      destroy() {
        closeFurigana({ backToPage: false });
        resized.disconnect();
        if (queued) cancelAnimationFrame(queued);
        slash.remove();
        plus.remove();
        editor = null;
      }
    });
  }

  root.NotesBlockMenu = Object.freeze({ create, matching, BLOCKS });
})(window);
