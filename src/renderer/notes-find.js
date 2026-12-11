// Search: a centred panel with one big field, and what matches it grouped
// under Pages, Journal and Study plans.
//
//   NotesFind.open(holder, { search, recent, describe, onOpen, onClose })
//     search(query)  -> results from NotesSearch's index.search
//     recent()       -> the ids shown before anything is typed
//     describe(id)   -> { page, where } (where: the page's folder, or "")
//     onOpen(id)     the chosen page
//
// Typing searches at once; arrows move, Enter opens, Escape closes.

(function exposeNotesFind(root) {
  "use strict";

  const { el, lineIcon, pageGlyph } = root.NotesUi;
  const GROUP_NAMES = Object.freeze({ pages: "Pages", journal: "Journal", plans: "Study plans" });
  const GROUP_ICONS = Object.freeze({ journal: "journal", plans: "plan" });

  let counter = 0;

  // Text with its matches marked, built from text nodes.
  function marked(text, marks = []) {
    const parts = [];
    let at = 0;
    for (const [from, to] of marks) {
      if (from > at) parts.push(document.createTextNode(text.slice(at, from)));
      parts.push(el("mark", "", text.slice(from, to)));
      at = to;
    }
    if (at < text.length) parts.push(document.createTextNode(text.slice(at)));
    return parts;
  }

  function open(holder, { search, recent, describe, onOpen, onClose = () => {} }) {
    counter += 1;
    const base = `notes-find-${counter}`;
    const dialog = el("dialog", "settings-dialog notes-move notes-find");
    dialog.setAttribute("aria-label", "Search your notes");
    const field = el("div", "notes-move-field");
    const label = el("label", "grammar-search");
    const input = el("input");
    input.type = "search";
    input.placeholder = "Search your notes";
    input.setAttribute("aria-label", "Search your notes");
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-expanded", "true");
    input.setAttribute("aria-controls", `${base}-list`);
    input.setAttribute("aria-autocomplete", "list");
    input.spellcheck = false;
    input.autocomplete = "off";
    // Skoura's dialogs give the keyboard to their autofocus control.
    input.autofocus = true;
    label.append(input);
    field.append(label);
    const list = el("div", "notes-move-list notes-find-list");
    list.id = `${base}-list`;
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "Results");
    const none = el("div", "notes-find-none");
    none.setAttribute("role", "status");
    none.hidden = true;
    const keys = el("div", "notes-keys");
    for (const [key, what] of [["↑↓", "move"], ["Enter", "open"], ["Esc", "close"]]) {
      const part = el("span");
      part.append(el("kbd", "", key), document.createTextNode(what));
      keys.append(part);
    }
    dialog.append(field, list, none, keys);
    holder.append(dialog);

    let options = [];
    let active = -1;

    function setActive(index) {
      active = index;
      options.forEach(({ option }, at) => {
        option.classList.toggle("is-active", at === index);
        option.setAttribute("aria-selected", String(at === index));
      });
      if (options[index]) {
        input.setAttribute("aria-activedescendant", options[index].option.id);
        options[index].option.scrollIntoView({ block: "nearest" });
      } else {
        input.removeAttribute("aria-activedescendant");
      }
    }

    function choose(entry) {
      if (!entry) return;
      close();
      onOpen(entry.id);
    }

    function optionFor(result, index) {
      const { page, where } = describe(result.id);
      const option = el("div", "notes-move-option notes-find-option");
      option.id = `${base}-option-${index}`;
      option.setAttribute("role", "option");
      option.dataset.id = result.id;
      if (GROUP_ICONS[result.group] && !page?.icon?.glyph) {
        const icon = el("span", "notes-move-top");
        icon.append(lineIcon(GROUP_ICONS[result.group]));
        option.append(icon);
      } else {
        option.append(pageGlyph(page));
      }
      const copy = el("span", "notes-move-copy");
      const title = el("strong");
      title.append(...marked(result.title, result.marks));
      copy.append(title);
      if (result.snippet?.text) {
        const small = el("small");
        small.append(...marked(result.snippet.text, result.snippet.marks));
        copy.append(small);
      }
      option.append(copy);
      if (where) option.append(el("em", "", where));
      option.addEventListener("mousedown", (event) => event.preventDefault());
      option.addEventListener("click", () => choose(result));
      return option;
    }

    function draw() {
      const query = input.value.trim();
      const results = query ? search(query) : recent().map((id) => ({ ...describe(id).result, id }));
      const parts = [];
      options = [];
      let group = null;
      results.forEach((result) => {
        const heading = query ? GROUP_NAMES[result.group] : "Recent";
        if (heading !== group) {
          group = heading;
          const name = el("span", "notes-group notes-find-group", heading);
          name.setAttribute("role", "presentation");
          parts.push(name);
        }
        const option = optionFor(result, options.length);
        options.push({ option, id: result.id });
        parts.push(option);
      });
      list.replaceChildren(...parts);
      list.hidden = !options.length;
      none.hidden = Boolean(options.length) || !query;
      if (!options.length && query) {
        none.replaceChildren(el("strong", "", `Nothing matches “${query}”.`), el("span", "", "Search looks in titles, text and furigana readings."));
      } else {
        none.replaceChildren();
      }
      setActive(options.length ? 0 : -1);
    }

    function step(by) {
      if (!options.length) return;
      setActive((active + by + options.length) % options.length);
    }

    input.addEventListener("input", draw);
    input.addEventListener("keydown", (event) => {
      if (event.isComposing) return;
      if (event.key === "ArrowDown") step(1);
      else if (event.key === "ArrowUp") step(-1);
      else if (event.key === "Home" && event.ctrlKey) setActive(options.length ? 0 : -1);
      else if (event.key === "End" && event.ctrlKey) setActive(options.length - 1);
      else if (event.key === "Enter") choose(options[active]);
      // A search field would clear itself first; Escape closes at once.
      else if (event.key === "Escape") dialog.close();
      else return;
      event.preventDefault();
    });

    let closed = false;
    function close() {
      if (closed) return;
      closed = true;
      if (dialog.open) dialog.close();
      dialog.remove();
    }
    dialog.addEventListener("close", () => {
      const wasOpen = !closed;
      closed = true;
      dialog.remove();
      if (wasOpen) onClose();
    });
    // A click on the backdrop (outside the card) closes it.
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
      if (!inside) dialog.close();
    });

    draw();
    dialog.showModal();
    input.focus();
    // A dialog closed from outside (another part of Skoura closing every
    // open dialog) is no longer open, even before its close event comes.
    return Object.freeze({ close, isOpen: () => !closed && dialog.open });
  }

  root.NotesFind = Object.freeze({ open });
})(window);
