// Small pieces every part of Notes draws with: elements, line icons, the
// stacked-card page glyph, menus and the note that offers Undo.
//
// Runs in Skoura's own window and in the Notes window, so it uses nothing of
// Skoura's but its stylesheets.

(function exposeNotesUi(root) {
  "use strict";

  const SVG = "http://www.w3.org/2000/svg";

  // Drawn like Skoura's other line icons: a 24 px box, round caps, no fill.
  const SHAPES = Object.freeze({
    search: [["circle", { cx: 11, cy: 11, r: 6.5 }], ["path", { d: "M16 16l4 4" }]],
    journal: [["rect", { x: 4, y: 5, width: 16, height: 15, rx: 3 }], ["path", { d: "M4 10h16M9 3v4M15 3v4" }]],
    plan: [["path", { d: "M10 6.5h10M10 12h10M10 17.5h10" }], ["path", { d: "M4 6.5l1.3 1.3L7.8 5.3M4 12l1.3 1.3 2.5-2.5" }], ["circle", { cx: 5.6, cy: 17.5, r: 1 }]],
    trash: [["path", { d: "M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" }]],
    plus: [["path", { d: "M12 5v14M5 12h14" }]],
    down: [["path", { d: "M6 9l6 6 6-6" }]],
    right: [["path", { d: "M9 6l6 6-6 6" }]],
    dots: [["circle", { cx: 6, cy: 12, r: 1.3 }], ["circle", { cx: 12, cy: 12, r: 1.3 }], ["circle", { cx: 18, cy: 12, r: 1.3 }]],
    beside: [["path", { d: "M14 4h6v6" }], ["path", { d: "M20 4l-8.5 8.5" }], ["path", { d: "M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" }]],
    star: [["path", { d: "M12 4l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4 7.2 18.9l.9-5.4L4.2 9.7l5.4-.8z" }]],
    rename: [["path", { d: "M4 20h4L19 9l-4-4L4 16z" }], ["path", { d: "M13.5 6.5l4 4" }]],
    addInside: [["rect", { x: 4, y: 4, width: 16, height: 16, rx: 3 }], ["path", { d: "M12 8.5v7M8.5 12h7" }]],
    move: [["path", { d: "M5 12h12M13 7l5 5-5 5" }]],
    copy: [["rect", { x: 8, y: 8, width: 12, height: 12, rx: 2.5 }], ["path", { d: "M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" }]],
    lesson: [["path", { d: "M4 6h16M4 12h10M4 18h7" }]],
    tag: [["path", { d: "M4 12l8-8h7v7l-8 8z" }], ["circle", { cx: 15, cy: 8, r: 1.3 }]],
    clock: [["circle", { cx: 12, cy: 12, r: 8 }], ["path", { d: "M12 7.5V12l3 2" }]],
    file: [["path", { d: "M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z" }], ["path", { d: "M14 3.5V8h4" }], ["path", { d: "M9.5 13h5M9.5 16.5h5" }]],
    page: [["path", { d: "M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z" }], ["path", { d: "M14 3.5V8h4" }]],
    section: [["rect", { x: 4, y: 5, width: 16, height: 14, rx: 3 }], ["path", { d: "M4 10h16" }]],
    close: [["path", { d: "M7 7l10 10M17 7L7 17" }]],
    hidePages: [["path", { d: "M11.5 7l-5 5 5 5" }], ["path", { d: "M18 7l-5 5 5 5" }]],
    showPages: [["path", { d: "M6 7l5 5-5 5" }], ["path", { d: "M12.5 7l5 5-5 5" }]],
    turn: [["path", { d: "M4 9a6 6 0 0 1 10.5-4M20 15a6 6 0 0 1-10.5 4" }], ["path", { d: "M14 2.5l.5 2.5-2.5.6M10 21.5l-.5-2.5 2.5-.6" }]],
    up: [["path", { d: "M12 19V5M6 11l6-6 6 6" }]],
    lower: [["path", { d: "M12 5v14M6 13l6 6 6-6" }]],
    check: [["path", { d: "M5 12.5l4.5 4.5L19 7.5" }]],
    bullets: [["circle", { cx: 5.5, cy: 7, r: 1 }], ["circle", { cx: 5.5, cy: 12, r: 1 }], ["circle", { cx: 5.5, cy: 17, r: 1 }], ["path", { d: "M10 7h10M10 12h10M10 17h10" }]],
    todo: [["rect", { x: 4, y: 4, width: 16, height: 16, rx: 4 }], ["path", { d: "M8.5 12.2l2.4 2.4 4.8-4.8" }]],
    divider: [["path", { d: "M4 12h16" }]],
    picture: [["rect", { x: 4, y: 5, width: 16, height: 14, rx: 2.5 }], ["circle", { cx: 9, cy: 10, r: 1.6 }], ["path", { d: "M5 17l4.5-4.5 3 3 2.5-2.5L19.5 17.5" }]],
    chart: [["path", { d: "M4 18V6M4 18h16" }], ["path", { d: "M8 14l3-3 3 2 5-5" }]]
  });

  function el(tag, className = "", text = null) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== null) element.textContent = text;
    return element;
  }

  function button(className, text = null) {
    const element = el("button", className, text);
    element.type = "button";
    return element;
  }

  // Each icon is drawn once, then copied: a long page list has thousands.
  const drawnIcons = new Map();
  function lineIcon(name, className = "notes-line") {
    const key = `${name} ${className}`;
    let drawn = drawnIcons.get(key);
    if (!drawn) {
      drawn = document.createElementNS(SVG, "svg");
      drawn.setAttribute("class", className);
      drawn.setAttribute("viewBox", "0 0 24 24");
      drawn.setAttribute("aria-hidden", "true");
      for (const [tag, attributes] of SHAPES[name]) {
        const shape = document.createElementNS(SVG, tag);
        for (const [attribute, value] of Object.entries(attributes)) shape.setAttribute(attribute, String(value));
        drawn.append(shape);
      }
      drawnIcons.set(key, drawn);
    }
    return drawn.cloneNode(true);
  }

  // One character on Skoura's white-and-blue stacked cards, the art of the
  // section icons. It is decoration: the page's title names it.
  function glyph(character, size = "") {
    const outer = el("span", `notes-glyph${size ? ` is-${size}` : ""}`);
    outer.setAttribute("aria-hidden", "true");
    const card = el("span", "", character);
    card.lang = "ja";
    outer.append(card);
    return outer;
  }

  // A bundled icon by name (src/vendor/notes-icons.js), in black on the card.
  function symbol(name, size = "") {
    const d = root.NotesIcons?.paths?.[name];
    if (!d) return null;
    const outer = el("span", `notes-glyph is-symbol${size ? ` is-${size}` : ""}`);
    outer.setAttribute("aria-hidden", "true");
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 256 256");
    svg.setAttribute("focusable", "false");
    const shape = document.createElementNS(SVG, "path");
    shape.setAttribute("d", d);
    svg.append(shape);
    outer.append(svg);
    return outer;
  }

  // A page with no icon of its own: a plain file, with lines once it has
  // text in it.
  function plainPage(page, size = "") {
    const outer = el("span", `notes-glyph is-plain${size ? ` is-${size}` : ""}`);
    outer.setAttribute("aria-hidden", "true");
    outer.append(lineIcon(page?.kind === "plan" ? "plan" : page?.blank === true ? "page" : "file"));
    return outer;
  }

  // A page's icon: its chosen icon or letter, else a plain file (a study
  // plan's list).
  function pageGlyph(page, size = "") {
    // A journal day without its own icon shows its weekday's kanji.
    if (!page?.icon && page?.kind !== "journal") return plainPage(page, size);
    const name = root.NotesModel.iconSymbol(page);
    return (name && symbol(name, size)) || glyph(root.NotesModel.iconGlyph(page), size);
  }

  // ---- Menus ------------------------------------------------------------------
  //
  // Today's task menu, with Skoura's blue hover. Opened at a point (a right
  // click) or under a button; arrows move, Enter chooses, Escape closes and
  // gives focus back.

  let openMenuNow = null;

  function closeMenu({ restoreFocus = true } = {}) {
    if (!openMenuNow) return;
    const { menu, returnTo, stopListening, onClose } = openMenuNow;
    openMenuNow = null;
    stopListening();
    menu.remove();
    onClose?.();
    if (restoreFocus && returnTo?.isConnected) returnTo.focus({ preventScroll: true });
  }

  // items: [{ label, icon, lead, hint, checked, onSelect, disabled, title, keepFocus }
  //         | "separator" | { heading } | { foot: [label, value] }]
  // heading: a small grey line naming what the menu is for. foot: a quiet
  // line at the bottom (when the page was last edited).
  // lead: an element drawn in place of the icon. hint: a key shown at the
  // end. checked: true or false makes it one of a set, ticked when true.
  // onClose() is called however the menu closes.
  function openMenu({ holder, label, items, at, returnTo, onClose = null }) {
    closeMenu({ restoreFocus: false });
    const menu = el("div", "task-menu notes-menu");
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", label);
    const choices = [];
    for (const item of items) {
      if (item === "separator") {
        const line = el("div", "notes-menu-line");
        line.setAttribute("role", "separator");
        menu.append(line);
        continue;
      }
      if (item.heading) {
        const heading = el("div", "notes-menu-heading", item.heading);
        heading.setAttribute("role", "presentation");
        menu.append(heading);
        continue;
      }
      if (item.foot) {
        const foot = el("div", "notes-menu-foot");
        foot.setAttribute("role", "presentation");
        foot.append(el("span", "", item.foot[0]), el("span", "", item.foot[1]));
        menu.append(foot);
        continue;
      }
      const choice = button("notes-menu-item");
      choice.setAttribute("role", typeof item.checked === "boolean" ? "menuitemradio" : "menuitem");
      if (typeof item.checked === "boolean") choice.setAttribute("aria-checked", String(item.checked));
      choice.tabIndex = -1;
      if (item.lead) choice.append(item.lead);
      else if (item.icon) choice.append(lineIcon(item.icon));
      choice.append(el("span", "notes-menu-name", item.label));
      if (item.hint) {
        const hint = el("span", "notes-menu-hint", item.hint);
        hint.setAttribute("aria-hidden", "true");
        choice.append(hint);
      }
      if (item.checked === true) choice.append(lineIcon("check", "notes-line notes-menu-tick"));
      if (item.disabled) {
        choice.setAttribute("aria-disabled", "true");
        if (item.title) choice.title = item.title;
      }
      choice.addEventListener("click", () => {
        if (item.disabled) return;
        closeMenu({ restoreFocus: !item.keepFocus });
        item.onSelect();
      });
      choices.push(choice);
      menu.append(choice);
    }
    holder.append(menu);

    // Where it opens: below or beside the point, kept inside the window.
    const box = menu.getBoundingClientRect();
    const left = Math.max(8, Math.min(at.x, innerWidth - box.width - 8));
    const top = at.y + box.height + 8 > innerHeight ? Math.max(8, (at.above ?? at.y) - box.height) : at.y;
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;

    const move = (from, step) => {
      const index = choices.indexOf(from);
      const next = choices[(index + step + choices.length) % choices.length];
      next.focus();
    };
    menu.addEventListener("keydown", (event) => {
      const current = document.activeElement;
      if (event.key === "ArrowDown") move(current, 1);
      else if (event.key === "ArrowUp") move(current, -1);
      else if (event.key === "Home") choices[0].focus();
      else if (event.key === "End") choices[choices.length - 1].focus();
      else if (event.key === "Escape") closeMenu();
      else if (event.key === "Tab") closeMenu();
      else return;
      event.preventDefault();
      event.stopPropagation();
    });
    const outside = (event) => {
      if (!menu.contains(event.target)) closeMenu({ restoreFocus: false });
    };
    const away = () => closeMenu({ restoreFocus: false });
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("blur", away);
    window.addEventListener("resize", away);
    openMenuNow = {
      onClose,
      menu,
      returnTo,
      stopListening() {
        document.removeEventListener("pointerdown", outside, true);
        window.removeEventListener("blur", away);
        window.removeEventListener("resize", away);
      }
    };
    choices[0]?.focus();
    return menu;
  }

  // ---- The note that offers Undo ------------------------------------------------
  //
  // Today's floating hand-off note: what happened, the page, and Undo.

  function createNote(holder) {
    const note = el("div", "task-handoff notes-note");
    note.setAttribute("role", "status");
    note.setAttribute("aria-live", "polite");
    note.setAttribute("aria-atomic", "true");
    note.hidden = true;
    const body = el("div", "task-handoff-body");
    const done = el("span", "task-handoff-done");
    const name = el("strong", "task-handoff-next");
    body.append(done, name);
    const actions = el("div", "task-handoff-actions");
    const undo = button("button button-secondary button-compact", "Undo");
    actions.append(undo);
    note.append(body, actions);
    holder.append(note);

    let timer = 0;
    let onUndo = null;
    function hide() {
      clearTimeout(timer);
      note.hidden = true;
      onUndo = null;
    }
    undo.addEventListener("click", () => {
      const run = onUndo;
      hide();
      run?.();
    });
    function show({ title, text, undo: undoIt = null, seconds = 8 }) {
      clearTimeout(timer);
      done.textContent = title;
      done.classList.toggle("is-problem", !undoIt);
      name.textContent = text;
      onUndo = undoIt;
      actions.hidden = !undoIt;
      note.hidden = false;
      timer = setTimeout(hide, seconds * 1000);
    }
    return Object.freeze({ show, hide, element: note });
  }

  // A question before something is done, in Skoura's own confirm sheet
  // (the routine's "Change today's routine tasks?"). Resolves true when the
  // main button is chosen; Escape, Cancel or a click outside resolve false.
  let asked = 0;
  // danger: the answer can't be undone, so Yes is red and the keyboard
  // starts on No.
  function confirm(holder, { title, subtitle = "", text = "", accept, cancel = "Cancel", danger = false }) {
    asked += 1;
    const dialog = el("dialog", "settings-dialog settings-sheet is-narrow notes-confirm");
    dialog.setAttribute("aria-labelledby", `notesConfirm${asked}`);
    const head = el("div", "settings-sheet-head");
    const words = el("div");
    const heading = el("h2", "", title);
    heading.id = `notesConfirm${asked}`;
    words.append(heading);
    if (subtitle) words.append(el("p", "", subtitle));
    head.append(words);
    dialog.append(head);
    if (text) dialog.append(el("p", "settings-sheet-text", text));
    const actions = el("div", "settings-sheet-actions");
    const no = button("button settings-button", cancel);
    const yes = button(danger ? "button settings-button is-danger-fill" : "button settings-button-primary", accept);
    actions.append(no, yes);
    dialog.append(actions);
    holder.append(dialog);
    return new Promise((resolve) => {
      let answer = false;
      no.addEventListener("click", () => dialog.close());
      yes.addEventListener("click", () => {
        answer = true;
        dialog.close();
      });
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
      });
      dialog.addEventListener("close", () => {
        dialog.remove();
        resolve(answer);
      });
      dialog.showModal();
      (danger ? no : yes).focus();
    });
  }

  root.NotesUi = Object.freeze({ el, button, lineIcon, glyph, symbol, pageGlyph, openMenu, closeMenu, createNote, confirm });
})(window);
