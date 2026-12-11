// "Move to…": a list of places a page can go, instead of dragging it.
//
//   NotesMove.open(holder, { notebook, ids, onMove, onClose })
//     ids                the page or pages to move
//     onMove(parentId)   null for Pages, a section's id for that section
//
// The page's own sub-pages aren't offered (a page can't go inside itself).
// Type to find a page; arrows move, Enter moves it there, Escape cancels.

(function exposeNotesMove(root) {
  "use strict";

  const { el, lineIcon, pageGlyph } = root.NotesUi;
  const Model = root.NotesModel;

  let counter = 0;

  function fold(text) {
    return String(text || "").normalize("NFKC").toLocaleLowerCase();
  }

  function open(holder, { notebook, ids, onMove, onClose = () => {} }) {
    const page = notebook.pages[ids[0]];
    const pageTitle = ids.length > 1 ? `${ids.length} pages` : `“${page.title || "Untitled"}”`;
    const own = new Set(ids.flatMap((id) => Model.branch(notebook, id)));
    const titleOf = (pageId) => notebook.pages[pageId].title || "Untitled";

    // Every place, in tree order: Pages and its pages, then each section and
    // its pages, leaving out the pages being moved and everything in them.
    const places = [];
    const walk = (parentId, where) => {
      for (const child of Model.children(notebook, parentId)) {
        if (own.has(child)) continue;
        places.push({
          parentId: child,
          name: titleOf(child),
          note: parentId && !Model.isSection(notebook, parentId) ? `Inside ${titleOf(parentId)}` : where,
          page: notebook.pages[child]
        });
        walk(child, where);
      }
    };
    places.push({ parentId: null, name: "Pages", note: "The top of Pages", icon: "addInside" });
    walk(null, "");
    for (const section of notebook.sections || []) {
      places.push({ parentId: section.id, name: section.name, note: "A section", icon: "addInside" });
      walk(section.id, `In ${section.name}`);
    }
    // Where they are now, when they all share one place.
    const homes = new Set(ids.map((id) => {
      const key = Model.topKey(notebook.pages[id]);
      return key === "root" ? null : key;
    }));
    const here = homes.size === 1 ? [...homes][0] : undefined;

    counter += 1;
    const base = `notes-move-${counter}`;
    const dialog = el("dialog", "settings-dialog notes-move");
    dialog.setAttribute("aria-labelledby", `${base}-title`);
    const heading = el("h2", "notes-move-title", `Move ${pageTitle} to…`);
    heading.id = `${base}-title`;
    const field = el("div", "notes-move-field");
    const label = el("label", "grammar-search");
    const input = el("input");
    input.type = "search";
    input.placeholder = "Find a page";
    input.setAttribute("aria-label", "Find a page");
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-expanded", "true");
    input.setAttribute("aria-controls", `${base}-list`);
    input.setAttribute("aria-autocomplete", "list");
    input.spellcheck = false;
    // Skoura's dialogs give the keyboard to their autofocus control.
    input.autofocus = true;
    label.append(input);
    field.append(label);
    const list = el("div", "notes-move-list");
    list.id = `${base}-list`;
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "Places");
    const none = el("p", "notes-move-none");
    none.hidden = true;
    const keys = el("div", "notes-keys");
    for (const [key, what] of [["↑↓", "move"], ["Enter", "move it here"], ["Esc", "cancel"]]) {
      const part = el("span");
      part.append(el("kbd", "", key), document.createTextNode(what));
      keys.append(part);
    }
    dialog.append(heading, field, list, none, keys);
    holder.append(dialog);

    let shown = [];
    let active = -1;

    function setActive(index) {
      const options = [...list.children];
      active = index;
      options.forEach((option, at) => {
        option.classList.toggle("is-active", at === index);
        option.setAttribute("aria-selected", String(at === index));
      });
      if (options[index]) {
        input.setAttribute("aria-activedescendant", options[index].id);
        options[index].scrollIntoView({ block: "nearest" });
      } else {
        input.removeAttribute("aria-activedescendant");
      }
    }

    function choose(place) {
      if (!place || place.parentId === here) return;
      close();
      onMove(place.parentId);
    }

    function draw() {
      const query = fold(input.value.trim());
      shown = places.filter((place) => (query ? place.parentId && fold(place.name).includes(query) : true));
      const options = shown.map((place, index) => {
        const option = el("div", "notes-move-option");
        option.id = `${base}-option-${index}`;
        option.setAttribute("role", "option");
        option.append(place.page ? pageGlyph(place.page) : el("span", "notes-move-top"));
        if (!place.page) option.lastChild.append(lineIcon(place.icon));
        const copy = el("span", "notes-move-copy");
        copy.append(el("strong", "", place.name));
        if (place.note) copy.append(el("small", "", place.note));
        option.append(copy);
        if (place.parentId === here) {
          option.classList.add("is-here");
          option.setAttribute("aria-disabled", "true");
          option.append(el("em", "", "Here now"));
        }
        option.addEventListener("mousedown", (event) => event.preventDefault());
        option.addEventListener("click", () => choose(place));
        return option;
      });
      list.replaceChildren(...options);
      none.hidden = shown.length > 0;
      none.textContent = shown.length ? "" : `Nothing matches “${input.value.trim()}”.`;
      setActive(shown.findIndex((place) => place.parentId !== here));
    }

    function step(by) {
      if (!shown.length) return;
      let next = active;
      for (let tries = 0; tries < shown.length; tries += 1) {
        next = (next + by + shown.length) % shown.length;
        if (shown[next].parentId !== here) break;
      }
      setActive(next);
    }

    input.addEventListener("input", draw);
    input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") step(1);
      else if (event.key === "ArrowUp") step(-1);
      else if (event.key === "Enter") choose(shown[active]);
      // A search field would clear itself first; Escape cancels at once.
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
    // A click on the backdrop (outside the card) cancels.
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
      if (!inside) dialog.close();
    });

    draw();
    dialog.showModal();
    input.focus();
    return Object.freeze({ close });
  }

  root.NotesMove = Object.freeze({ open });
})(window);
