// The page list: search, Journal, Study plans, Favorites, the pages in their
// tree, the learner's own sections, Add a page and Trash.
//
// It only draws and listens. Every change goes to the actions it is given,
// which change the notebook and draw the list again:
//
//   NotesTree.create(holder, { actions, track })
//   tree.render({ notebook, current })   current: { kind, id, from } or null
//   tree.rename(id)                      start renaming a page in its row
//   tree.focus(id, from)                 put keyboard focus on a page's row
//   tree.choose(ids)                     the pages chosen together ([] clears)
//   tree.renameSection(id)               start renaming a section
//   tree.focusSection(id)                put keyboard focus on a section
//
// Pages, Favorites and each section are ARIA trees: arrows move and open or
// close, Enter opens, F2 renames, Delete moves to the Trash, Ctrl+D
// duplicates, Alt+Shift+Up/Down moves a page among its siblings, Shift+F10
// opens the row's menu. Ctrl+click (or Shift+click, Shift+arrows) chooses
// several pages, for the menu, Delete and moving.
//
// Pages move by dragging their row with the mouse: before or after another
// page, into one, or into a section. This is the page list's own moving,
// drawn by the page itself: nothing is handed to the system's drag and drop,
// so nothing (no picture, no icon) can be dragged out of Skoura or into it.

(function exposeNotesTree(root) {
  "use strict";

  const { el, button, lineIcon, pageGlyph, openMenu } = root.NotesUi;
  const Model = root.NotesModel;

  // How far the mouse moves before a press becomes a drag, and how long a
  // drag waits over a closed page before showing its sub-pages.
  const DRAG_START_PX = 5;
  const OPEN_WAIT_MS = 650;
  const EDGE_PX = 36;

  function create(holder, { actions, track = null }) {
    // Three parts: Search, Journal and Study plans stay at the top, Trash
    // at the bottom, and only the middle (Favorites, Pages, sections)
    // scrolls, with Skoura's slim scroll bar (track) beside it.
    const body = el("div", "notes-pages-body");
    const top = el("div", "notes-pages-top");
    const frame = el("div", "notes-pages-frame");
    const middle = el("div", "notes-pages-scroll");
    const foot = el("div", "notes-pages-foot");
    frame.append(middle);
    if (track) frame.append(track);
    body.append(top, frame, foot);
    holder.append(body);
    let state = { notebook: null, current: null };
    let renaming = null;
    // The pages chosen together, and where a Shift+click range starts.
    let chosen = [];
    let anchor = null;
    let drag = null;

    function title(page) {
      return page.title || "Untitled";
    }

    function placeRow(kind, label, icon, small = "") {
      const row = button("notes-row notes-place");
      row.dataset.place = kind;
      row.append(lineIcon(icon), el("span", "notes-row-label", label));
      if (small) row.append(el("small", "", small));
      const here = state.current?.kind === kind;
      row.classList.toggle("is-active", here);
      if (here) row.setAttribute("aria-current", "page");
      row.addEventListener("click", () => actions.openPlace(kind));
      return row;
    }

    // A page's row. In Pages and sections it has a caret slot (so every
    // title lines up) and its depth; in Favorites it is flat.
    function pageRow(id, { from, depth = 0, position, size }) {
      const { notebook, current } = state;
      const page = notebook.pages[id];
      const nested = from !== "favorites";
      const kids = nested ? Model.children(notebook, id) : [];
      const isOpen = kids.length > 0 && notebook.open.includes(id);

      const item = el("div", "notes-item");
      item.setAttribute("role", "none");
      const row = el("div", "notes-row notes-page-row");
      row.setAttribute("role", "treeitem");
      row.tabIndex = -1;
      row.dataset.id = id;
      row.dataset.from = from;
      row.style.setProperty("--notes-depth", String(depth));
      row.setAttribute("aria-level", String(depth + 1));
      row.setAttribute("aria-setsize", String(size));
      row.setAttribute("aria-posinset", String(position));
      const here = current?.kind === "page" && current.id === id && current.from === from;
      const picked = nested && chosen.includes(id);
      row.setAttribute("aria-selected", String(picked || (here && !chosen.length)));
      row.classList.toggle("is-active", here);
      row.classList.toggle("is-chosen", picked);
      if (kids.length) row.setAttribute("aria-expanded", String(isOpen));

      if (nested) {
        const caret = el("span", "notes-caret");
        if (kids.length) {
          caret.append(lineIcon(isOpen ? "down" : "right"));
          caret.addEventListener("click", (event) => {
            event.stopPropagation();
            actions.toggle(id, !isOpen);
          });
        }
        row.append(caret);
      }
      const label = el("span", "notes-row-label", title(page));
      label.classList.toggle("is-untitled", !page.title);
      row.append(pageGlyph(page), label);
      row.addEventListener("click", (event) => {
        if (renaming?.id === id) return;
        if (nested && (event.ctrlKey || event.metaKey)) return toggleChosen(id);
        if (nested && event.shiftKey) return chooseRange(id, from);
        anchor = { id, from };
        actions.open(id, from);
      });
      if (nested) row.addEventListener("pointerdown", (event) => pressed(event, id));

      item.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        showMenu(id, from, { x: event.clientX, y: event.clientY }, row);
      });
      // The "..." button shows only under the pointer, so it is made when
      // the pointer first comes over the row: a long list has thousands.
      item.addEventListener("pointerover", () => {
        const more = button("notes-more");
        more.tabIndex = -1;
        more.setAttribute("aria-hidden", "true");
        more.append(lineIcon("dots"));
        more.addEventListener("click", (event) => {
          event.stopPropagation();
          const box = more.getBoundingClientRect();
          showMenu(id, from, { x: box.left, y: box.bottom + 4, above: box.top - 4 }, row);
        });
        item.append(more);
      }, { once: true });
      item.append(row);
      return { item, kids, isOpen };
    }

    // One tree of pages: Pages itself (parent null) or a section's.
    function pagesTree(parent, name, from) {
      const { notebook } = state;
      const tree = el("div", "notes-tree");
      tree.setAttribute("role", "tree");
      tree.setAttribute("aria-label", name);
      tree.setAttribute("aria-multiselectable", "true");
      tree.dataset.parent = parent || "";
      const rows = [];
      const walk = (ids, depth) => {
        ids.forEach((id, index) => {
          rows.push({ id, depth, position: index + 1, size: ids.length });
          if (notebook.open.includes(id)) walk(Model.children(notebook, id), depth + 1);
        });
      };
      walk(Model.children(notebook, parent), 0);
      const now = Math.min(rows.length, rowsNow);
      rowsNow -= now;
      const draw = (part) => part.map(({ id, ...place }) => pageRow(id, { from, ...place }).item);
      tree.append(...draw(rows.slice(0, now)));
      if (now < rows.length) rowsLater.push(() => tree.append(...draw(rows.slice(now))));
      return tree;
    }

    function favoritesTree() {
      const { notebook } = state;
      const tree = el("div", "notes-tree");
      tree.setAttribute("role", "tree");
      tree.setAttribute("aria-label", "Favorites");
      notebook.favorites.forEach((id, index) => {
        tree.append(pageRow(id, { from: "favorites", position: index + 1, size: notebook.favorites.length }).item);
      });
      return tree;
    }

    // A group's heading: Pages, or one of the learner's sections, with a
    // + to add a page in it (and, for a section, its own menu) on hover.
    // A page dragged onto a heading goes to the top of that group.
    function groupHead(name, { section = null } = {}) {
      const head = el("div", "notes-group-head");
      head.dataset.group = section ? section.id : "";
      const label = el("span", "notes-group", name);
      head.append(label);
      const tools = el("span", "notes-group-tools");
      if (section) {
        head.dataset.section = section.id;
        label.tabIndex = 0;
        label.setAttribute("role", "button");
        label.setAttribute("aria-haspopup", "menu");
        label.setAttribute("aria-label", `${section.name}, section. Open its menu`);
        const more = button("notes-group-tool");
        more.setAttribute("aria-label", `${section.name}: section menu`);
        more.dataset.tooltip = "Section menu";
        more.append(lineIcon("dots"));
        more.addEventListener("click", () => {
          const box = more.getBoundingClientRect();
          sectionMenu(section, { x: box.left, y: box.bottom + 4, above: box.top - 4 }, more);
        });
        label.addEventListener("click", () => {
          const box = label.getBoundingClientRect();
          sectionMenu(section, { x: box.left, y: box.bottom + 4, above: box.top - 4 }, label);
        });
        label.addEventListener("keydown", (event) => {
          if (event.key === "F2") {
            event.preventDefault();
            renameSection(section.id);
          } else if (event.key === "Enter" || event.key === " " || event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey)) {
            event.preventDefault();
            const box = label.getBoundingClientRect();
            sectionMenu(section, { x: box.left, y: box.bottom + 4, above: box.top - 4 }, label);
          }
        });
        head.addEventListener("contextmenu", (event) => {
          event.preventDefault();
          sectionMenu(section, { x: event.clientX, y: event.clientY }, label);
        });
        tools.append(more);
      }
      const add = button("notes-group-tool");
      add.setAttribute("aria-label", `Add a page in ${name}`);
      add.dataset.tooltip = "Add a page";
      add.append(lineIcon("plus"));
      add.addEventListener("click", () => actions.add(section ? section.id : null));
      tools.append(add);
      head.append(tools);
      return head;
    }

    function addRow(label, run, { kind = "page" } = {}) {
      const row = button("notes-row notes-add");
      row.dataset.add = kind;
      row.append(lineIcon("plus"), el("span", "notes-row-label", label));
      row.addEventListener("click", run);
      return row;
    }

    // ---- Whether the list looks the same -------------------------------------
    //
    // Opening another page changes only which row is marked; drawing the
    // whole list again for that is slow in a big notebook.

    const sameList = (a = [], b = []) => a === b || (a.length === b.length && a.every((value, at) => value === b[at]));
    function samePage(a, b) {
      return a === b || (Boolean(a) && Boolean(b) && a.title === b.title && a.kind === b.kind && a.blank === b.blank
        && a.parentId === b.parentId && a.section === b.section && a.trashedAt === b.trashedAt && a.date === b.date
        && JSON.stringify(a.icon) === JSON.stringify(b.icon));
    }
    function looksSame(a, b) {
      if (!a || !b) return false;
      if (a === b) return true;
      const ids = Object.keys(a.pages);
      if (ids.length !== Object.keys(b.pages).length || !ids.every((id) => samePage(a.pages[id], b.pages[id]))) return false;
      const keys = Object.keys(a.order);
      if (keys.length !== Object.keys(b.order).length || !keys.every((key) => sameList(a.order[key], b.order[key]))) return false;
      const sections = a.sections || [];
      if (sections.length !== (b.sections || []).length || !sections.every((section, at) => section.id === b.sections[at].id && section.name === b.sections[at].name)) return false;
      return sameList(a.favorites, b.favorites) && sameList(a.open, b.open) && sameList(a.trash.map((entry) => entry.id), b.trash.map((entry) => entry.id));
    }

    // Only the marks: the open page or place, the chosen pages, and each
    // tree's Tab stop.
    function markCurrent() {
      const { current } = state;
      for (const row of body.querySelectorAll(".notes-place")) {
        const here = current?.kind === row.dataset.place;
        row.classList.toggle("is-active", here);
        if (here) row.setAttribute("aria-current", "page");
        else row.removeAttribute("aria-current");
      }
      for (const row of rows()) {
        const here = current?.kind === "page" && current.id === row.dataset.id && current.from === row.dataset.from;
        const picked = row.dataset.from !== "favorites" && chosen.includes(row.dataset.id);
        row.classList.toggle("is-active", here);
        row.classList.toggle("is-chosen", picked);
        row.setAttribute("aria-selected", String(picked || (here && !chosen.length)));
      }
      for (const tree of body.querySelectorAll('[role="tree"]')) {
        const inTree = [...tree.querySelectorAll('[role="treeitem"]')];
        const stop = inTree.find((row) => row.classList.contains("is-active")) || inTree[0];
        inTree.forEach((row) => { row.tabIndex = row === stop ? 0 : -1; });
      }
    }

    // The first time the list is drawn, only its first rows are made before
    // Notes shows; the rest follow straight after. A list of a thousand
    // pages would otherwise hold up the page.
    const FIRST_ROWS = 150;
    let rowsNow = Infinity;
    let rowsLater = [];
    let laterRun = 0;

    function render(next) {
      const before = state.notebook;
      state = next;
      const { notebook } = state;
      if (!drag?.active && !renaming && middle.childElementCount && looksSame(before, notebook)) {
        chosen = chosen.filter((id) => notebook.pages[id] && !Model.isInTrash(notebook, id));
        markCurrent();
        return;
      }
      chosen = chosen.filter((id) => notebook.pages[id] && !Model.isInTrash(notebook, id));
      const focused = body.contains(document.activeElement) ? document.activeElement : null;
      const keep = focused?.dataset.id
        ? { id: focused.dataset.id, from: focused.dataset.from }
        : focused?.dataset.place ? { place: focused.dataset.place }
          : focused?.dataset.add ? { add: focused.dataset.add, group: focused.closest("[data-group-body]")?.dataset.groupBody }
            : focused?.closest?.("[data-section]") ? { section: focused.closest("[data-section]").dataset.section } : null;
      renaming = null;
      laterRun += 1;
      rowsLater = [];
      rowsNow = middle.childElementCount ? Infinity : FIRST_ROWS;

      const search = button("notes-search");
      search.append(lineIcon("search"), el("span", "", "Search"), el("kbd", "", "Ctrl K"));
      search.addEventListener("click", () => actions.search());

      top.replaceChildren(search, placeRow("journal", "Journal", "journal", "Today"), placeRow("plans", "Study plans", "plan"));
      const parts = [];
      if (notebook.favorites.length) parts.push(el("span", "notes-group", "Favorites"), favoritesTree());

      const pagesGroup = el("div", "notes-group-body");
      pagesGroup.dataset.groupBody = "";
      pagesGroup.append(groupHead("Pages"));
      if (Model.children(notebook, null).length) pagesGroup.append(pagesTree(null, "Pages", "pages"));
      pagesGroup.append(addRow("Add a page", () => actions.add(null)));
      parts.push(pagesGroup);

      for (const section of notebook.sections || []) {
        const group = el("div", "notes-group-body");
        group.dataset.groupBody = section.id;
        group.append(groupHead(section.name, { section }));
        if (Model.children(notebook, section.id).length) group.append(pagesTree(section.id, section.name, "pages"));
        else group.append(addRow("Add a page", () => actions.add(section.id)));
        parts.push(group);
      }
      rowsNow = Infinity;
      const sectionsFull = (notebook.sections || []).length >= Model.LIMITS.sections;
      if (!sectionsFull) parts.push(addRow("Add a section", () => actions.addSection(), { kind: "section" }));

      const trashed = notebook.trash.length;
      foot.replaceChildren(placeRow("trash", "Trash", "trash", trashed ? String(trashed) : ""));
      middle.replaceChildren(...parts);

      // One stop per tree for Tab: the open page's row, or the first row.
      for (const tree of body.querySelectorAll('[role="tree"]')) {
        const rows = [...tree.querySelectorAll('[role="treeitem"]')];
        // A tree whose rows come straight after has none yet.
        const stop = rows.find((row) => row.classList.contains("is-active")) || rows[0];
        if (stop) stop.tabIndex = 0;
      }
      if (keep?.id) focus(keep.id, keep.from);
      else if (keep?.place) body.querySelector(`[data-place="${keep.place}"]`)?.focus();
      else if (keep?.add === "section") body.querySelector('[data-add="section"]')?.focus();
      else if (keep?.add) [...body.querySelectorAll("[data-group-body]")].find((group) => group.dataset.groupBody === (keep.group || ""))?.querySelector('[data-add="page"]')?.focus();
      else if (keep?.section) focusSection(keep.section);
      if (drag?.active) markDragged();
      if (rowsLater.length) {
        const run = laterRun;
        const later = rowsLater;
        rowsLater = [];
        // One tree at a time, so a click in between isn't kept waiting.
        const next = () => setTimeout(() => {
          if (run !== laterRun) return;
          later.shift()();
          if (later.length) next();
          else markCurrent();
        }, 0);
        requestAnimationFrame(next);
      }
    }

    // While dragging: the list says so, and the pages being moved fade.
    function markDragged() {
      body.classList.add("is-dragging");
      for (const row of rows()) row.classList.toggle("is-dragged", row.dataset.from !== "favorites" && drag.moving.has(row.dataset.id));
    }

    function rows() {
      return [...body.querySelectorAll('[role="treeitem"]')];
    }

    function rowFor(id, from = "pages") {
      return rows().find((row) => row.dataset.id === id && row.dataset.from === from) || null;
    }

    function focus(id, from = "pages") {
      const row = rowFor(id, from) || rowFor(id, from === "pages" ? "favorites" : "pages");
      if (!row) return;
      for (const other of row.closest('[role="tree"]').querySelectorAll('[role="treeitem"]')) other.tabIndex = -1;
      row.tabIndex = 0;
      row.focus({ preventScroll: true });
      row.scrollIntoView({ block: "nearest" });
    }

    function sectionHead(id) {
      return [...body.querySelectorAll("[data-section]")].find((head) => head.dataset.section === id) || null;
    }

    function focusSection(id) {
      sectionHead(id)?.querySelector(".notes-group")?.focus({ preventScroll: false });
    }

    // ---- Choosing several pages -----------------------------------------------

    function drawChosen() {
      for (const row of rows()) {
        if (row.dataset.from === "favorites") continue;
        const picked = chosen.includes(row.dataset.id);
        row.classList.toggle("is-chosen", picked);
        const here = row.classList.contains("is-active");
        row.setAttribute("aria-selected", String(picked || (here && !chosen.length)));
      }
    }

    // The open page counts as chosen once Ctrl+click starts a choice.
    function startChoice() {
      const { current } = state;
      if (chosen.length || current?.kind !== "page" || current.from === "favorites") return;
      if (rowFor(current.id, "pages")) chosen = [current.id];
    }

    function toggleChosen(id) {
      startChoice();
      chosen = chosen.includes(id) ? chosen.filter((item) => item !== id) : [...chosen, id];
      anchor = { id, from: "pages" };
      drawChosen();
      focus(id, "pages");
    }

    // Every row from the anchor to this one, in the order they show.
    function chooseRange(id, from) {
      const start = anchor && rowFor(anchor.id, "pages") ? anchor.id : state.current?.kind === "page" ? state.current.id : id;
      const list = rows().filter((row) => row.dataset.from !== "favorites").map((row) => row.dataset.id);
      const a = list.indexOf(start);
      const b = list.indexOf(id);
      if (a === -1 || b === -1) return toggleChosen(id);
      chosen = list.slice(Math.min(a, b), Math.max(a, b) + 1);
      anchor = { id: start, from };
      drawChosen();
      focus(id, from);
    }

    function choose(ids) {
      chosen = ids.slice();
      drawChosen();
    }

    // The pages a menu, a key or a drag acts on: all chosen when the row is
    // one of them, else that row's page.
    function targets(id, from) {
      return from !== "favorites" && chosen.length > 1 && chosen.includes(id) ? inShownOrder(chosen) : [id];
    }

    function inShownOrder(ids) {
      const order = rows().filter((row) => row.dataset.from !== "favorites").map((row) => row.dataset.id);
      return ids.slice().sort((left, right) => order.indexOf(left) - order.indexOf(right));
    }

    // ---- Menus --------------------------------------------------------------------

    function showMenu(id, from, at, returnTo) {
      const { notebook } = state;
      const ids = targets(id, from);
      const holderBox = holder.closest(".notes-area") || holder;
      if (ids.length > 1) {
        const allFavorites = ids.every((item) => notebook.favorites.includes(item));
        openMenu({
          holder: holderBox,
          label: `${ids.length} pages`,
          at,
          returnTo,
          items: [
            { heading: `${ids.length} pages` },
            { label: allFavorites ? "Remove from Favorites" : "Add to Favorites", icon: "star", onSelect: () => actions.favorite(ids, !allFavorites, from) },
            "separator",
            { label: "Duplicate", icon: "copy", hint: "Ctrl+D", keepFocus: true, onSelect: () => actions.duplicate(ids) },
            { label: "Move to…", icon: "move", keepFocus: true, onSelect: () => actions.moveTo(ids, from) },
            { label: "Move to Trash", icon: "trash", hint: "Del", keepFocus: true, onSelect: () => actions.trash(ids, from) }
          ]
        });
        return;
      }
      const favorite = notebook.favorites.includes(id);
      openMenu({
        holder: holderBox,
        label: title(notebook.pages[id]),
        at,
        returnTo,
        items: [
          { heading: "Page" },
          { label: favorite ? "Remove from Favorites" : "Add to Favorites", icon: "star", onSelect: () => actions.favorite(id, !favorite, from) },
          "separator",
          { label: "Duplicate", icon: "copy", hint: "Ctrl+D", keepFocus: true, onSelect: () => actions.duplicate(id) },
          { label: "Rename", icon: "rename", hint: "F2", keepFocus: true, onSelect: () => actions.rename(id, from) },
          { label: "Add a page inside", icon: "addInside", keepFocus: true, onSelect: () => actions.add(id) },
          { label: "Move to…", icon: "move", keepFocus: true, onSelect: () => actions.moveTo(id, from) },
          { label: "Move to Trash", icon: "trash", hint: "Del", keepFocus: true, onSelect: () => actions.trash(id, from) },
          ...(actions.beside ? ["separator", actions.besideReady
            ? { label: "Open beside Skoura", icon: "beside", onSelect: () => actions.beside(id) }
            : { label: "Open beside Skoura", icon: "beside", disabled: true, title: "Coming soon", onSelect: () => {} }] : []),
          "separator",
          { foot: ["Last edited", actions.lastEdited(id)] }
        ]
      });
    }

    function sectionMenu(section, at, returnTo) {
      const list = state.notebook.sections;
      const index = list.findIndex((each) => each.id === section.id);
      openMenu({
        holder: holder.closest(".notes-area") || holder,
        label: section.name,
        at,
        returnTo,
        items: [
          { heading: "Section" },
          { label: "Rename", icon: "rename", hint: "F2", keepFocus: true, onSelect: () => renameSection(section.id) },
          { label: "Add a page", icon: "plus", keepFocus: true, onSelect: () => actions.add(section.id) },
          { label: "Move up", icon: "up", disabled: index === 0, keepFocus: true, onSelect: () => actions.shiftSection(section.id, -1) },
          { label: "Move down", icon: "lower", disabled: index === list.length - 1, keepFocus: true, onSelect: () => actions.shiftSection(section.id, 1) },
          "separator",
          { label: "Delete section", icon: "trash", keepFocus: true, onSelect: () => actions.removeSection(section.id) }
        ]
      });
    }

    // ---- Renaming in the row ------------------------------------------------

    // An input in place of a label. finish(keep, value) runs once.
    function editInPlace(label, { value, placeholder, max, name, onDone }) {
      const input = el("input", "notes-rename");
      input.type = "text";
      input.value = value;
      input.placeholder = placeholder;
      input.maxLength = max;
      input.setAttribute("aria-label", name);
      input.spellcheck = false;
      label.replaceWith(input);
      let done = false;
      const finish = (keep) => {
        if (done) return;
        done = true;
        onDone(keep, input);
      };
      input.addEventListener("keydown", (event) => {
        event.stopPropagation();
        if (event.key === "Enter") {
          event.preventDefault();
          finish(true);
        } else if (event.key === "Escape") {
          event.preventDefault();
          finish(false);
        }
      });
      input.addEventListener("click", (event) => event.stopPropagation());
      input.addEventListener("pointerdown", (event) => event.stopPropagation());
      input.addEventListener("blur", () => finish(true));
      input.focus();
      input.select();
      return input;
    }

    function rename(id, from = "pages") {
      const row = rowFor(id, from) || rowFor(id, from === "pages" ? "favorites" : "pages");
      if (!row) return false;
      const label = row.querySelector(".notes-row-label");
      const page = state.notebook.pages[id];
      renaming = { id, from };
      editInPlace(label, {
        value: page.title,
        placeholder: "Untitled",
        max: Model.LIMITS.titleLength,
        name: "Page name",
        onDone(keep, input) {
          renaming = null;
          if (keep && input.value.trim() !== page.title) actions.renamed(id, input.value, row.dataset.from);
          else {
            input.replaceWith(label);
            focus(id, row.dataset.from);
          }
        }
      });
      return true;
    }

    // fresh: a section just made, named for the first time.
    function renameSection(id) {
      const head = sectionHead(id);
      const section = state.notebook.sections.find((each) => each.id === id);
      if (!head || !section) return false;
      const label = head.querySelector(".notes-group");
      editInPlace(label, {
        value: label.textContent,
        placeholder: "Name this section",
        max: Model.LIMITS.sectionName,
        name: "Section name",
        onDone(keep, input) {
          const name = input.value.trim();
          if (keep && name && name !== section.name) actions.renameSection(id, name);
          else {
            input.replaceWith(label);
            focusSection(id);
          }
        }
      }).classList.add("is-section");
      return true;
    }

    // ---- Dragging pages -------------------------------------------------------
    //
    // A press on a page row that moves a few pixels becomes a drag. A small
    // card with the page's name follows the mouse; a blue line shows where
    // the pages will go (before or after a row), a blue outline that they go
    // inside a page or a section. Escape cancels; letting go moves them.

    function pressed(event, id) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || renaming) return;
      if (event.target.closest(".notes-caret, .notes-rename")) return;
      const row = event.currentTarget;
      drag = { id, row, x: event.clientX, y: event.clientY, pointer: event.pointerId, active: false };
      window.addEventListener("pointermove", moved, true);
      window.addEventListener("pointerup", released, true);
      window.addEventListener("pointercancel", cancelDrag, true);
    }

    function beginDrag() {
      const { notebook } = state;
      drag.active = true;
      drag.ids = targets(drag.id, "pages");
      drag.moving = new Set(drag.ids.flatMap((id) => Model.branch(notebook, id)));
      const ghost = el("div", "notes-drag-ghost");
      ghost.setAttribute("aria-hidden", "true");
      if (drag.ids.length > 1) ghost.append(lineIcon("copy"), el("span", "", `${drag.ids.length} pages`));
      else ghost.append(pageGlyph(notebook.pages[drag.ids[0]]), el("span", "", title(notebook.pages[drag.ids[0]])));
      document.body.append(ghost);
      drag.ghost = ghost;
      drag.line = el("div", "notes-drop-line");
      drag.line.setAttribute("aria-hidden", "true");
      markDragged();
      document.addEventListener("keydown", dragKey, true);
      document.addEventListener("click", swallowClick, true);
      window.getSelection()?.removeAllRanges();
    }

    function moved(event) {
      if (!drag || event.pointerId !== drag.pointer) return;
      if (!drag.active) {
        if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_START_PX) return;
        beginDrag();
      }
      event.preventDefault();
      drag.ghost.style.transform = `translate(${event.clientX + 14}px, ${event.clientY + 10}px)`;
      drag.lastY = event.clientY;
      aim(event.clientX, event.clientY);
      edgeScroll(event.clientY);
    }

    // Where the pages would go with the mouse at x, y.
    function aim(x, y) {
      const under = document.elementFromPoint(x, y);
      let target = null;
      const row = under?.closest?.('.notes-page-row[data-from="pages"]');
      const head = under?.closest?.(".notes-group-head");
      const emptyAdd = under?.closest?.('[data-group-body] > .notes-add[data-add="page"]');
      if (row && body.contains(row) && !drag.moving.has(row.dataset.id)) {
        const box = row.getBoundingClientRect();
        const id = row.dataset.id;
        const page = state.notebook.pages[id];
        const parent = page.parentId || page.section || null;
        const part = (y - box.top) / box.height;
        const open = row.getAttribute("aria-expanded") === "true";
        if (part < 0.28) target = { parent, before: id, row, edge: "top" };
        else if (part > 0.72 && !open) target = { parent, after: id, row, edge: "bottom" };
        else if (part > 0.72 && open) {
          const first = Model.children(state.notebook, id).find((kid) => !drag.moving.has(kid));
          target = first ? { parent: id, before: first, row, edge: "bottom", depthUp: 1 } : { parent: id, row, inside: true };
        } else target = { parent: id, row, inside: true };
      } else if (head && body.contains(head)) {
        const parent = head.dataset.group || null;
        const first = Model.children(state.notebook, parent).find((kid) => !drag.moving.has(kid));
        target = first ? { parent, before: first, head } : { parent, head };
      } else if (emptyAdd && body.contains(emptyAdd)) {
        target = { parent: emptyAdd.closest("[data-group-body]").dataset.groupBody || null, head: emptyAdd };
      }
      showTarget(target);
      hoverOpen(target);
    }

    function showTarget(target) {
      drag.target = target;
      body.querySelectorAll(".is-drop-inside").forEach((each) => each.classList.remove("is-drop-inside"));
      drag.line.remove();
      if (!target) return;
      if (target.inside) {
        target.row.classList.add("is-drop-inside");
        return;
      }
      if (target.head) {
        target.head.classList.add("is-drop-inside");
        return;
      }
      const rowBox = target.row.getBoundingClientRect();
      const box = middle.getBoundingClientRect();
      const depth = Number(target.row.style.getPropertyValue("--notes-depth") || 0) + (target.depthUp || 0);
      drag.line.style.top = `${(target.edge === "top" ? rowBox.top : rowBox.bottom) - box.top + middle.scrollTop - 1}px`;
      drag.line.style.left = `${rowBox.left - box.left + 9 + depth * 18}px`;
      drag.line.style.width = `${Math.max(40, rowBox.width - 9 - depth * 18)}px`;
      middle.append(drag.line);
    }

    // Held over a closed page with sub-pages, the drag opens it.
    function hoverOpen(target) {
      const id = target?.inside ? target.row.dataset.id : null;
      if (id === drag.hovering) return;
      clearTimeout(drag.openTimer);
      drag.hovering = id;
      if (!id || target.row.getAttribute("aria-expanded") !== "false") return;
      drag.openTimer = setTimeout(() => {
        if (drag?.active && drag.hovering === id) actions.toggle(id, true);
      }, OPEN_WAIT_MS);
    }

    // Near the top or bottom of the list, it scrolls.
    function edgeScroll(y) {
      cancelAnimationFrame(drag.scrollFrame);
      const box = middle.getBoundingClientRect();
      const speed = y < box.top + EDGE_PX ? -(box.top + EDGE_PX - y) : y > box.bottom - EDGE_PX ? y - (box.bottom - EDGE_PX) : 0;
      if (!speed) return;
      const step = () => {
        if (!drag?.active) return;
        middle.scrollTop += Math.max(-14, Math.min(14, speed / 2));
        drag.scrollFrame = requestAnimationFrame(step);
      };
      drag.scrollFrame = requestAnimationFrame(step);
    }

    function released(event) {
      if (!drag || event.pointerId !== drag.pointer) return;
      const done = drag.active ? drag : null;
      endDrag();
      if (!done?.target) return;
      const { parent, before, after } = done.target;
      actions.place(done.ids, { parent: parent || null, before: before || null, after: after || null });
    }

    function cancelDrag() {
      endDrag();
    }

    function dragKey(event) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      endDrag();
    }

    // The click that ends a drag doesn't open the page under it.
    function swallowClick(event) {
      event.preventDefault();
      event.stopPropagation();
      document.removeEventListener("click", swallowClick, true);
    }

    function endDrag() {
      if (!drag) return;
      window.removeEventListener("pointermove", moved, true);
      window.removeEventListener("pointerup", released, true);
      window.removeEventListener("pointercancel", cancelDrag, true);
      document.removeEventListener("keydown", dragKey, true);
      if (drag.active) {
        clearTimeout(drag.openTimer);
        cancelAnimationFrame(drag.scrollFrame);
        drag.ghost.remove();
        drag.line.remove();
        body.classList.remove("is-dragging");
        body.querySelectorAll(".is-dragged").forEach((each) => each.classList.remove("is-dragged"));
        body.querySelectorAll(".is-drop-inside").forEach((each) => each.classList.remove("is-drop-inside"));
        // A click comes only when the press ended where it started.
        setTimeout(() => document.removeEventListener("click", swallowClick, true), 0);
      }
      drag = null;
    }

    // ---- Keys ---------------------------------------------------------------

    body.addEventListener("focusin", (event) => {
      const row = event.target.closest?.('[role="treeitem"]');
      if (!row) return;
      for (const other of row.closest('[role="tree"]').querySelectorAll('[role="treeitem"]')) other.tabIndex = other === row ? 0 : -1;
    });

    body.addEventListener("keydown", (event) => {
      const row = event.target.closest?.('[role="treeitem"]');
      if (!row || event.target !== row) return;
      const list = [...row.closest('[role="tree"]').querySelectorAll('[role="treeitem"]')];
      const index = list.indexOf(row);
      const { id, from } = row.dataset;
      const level = Number(row.getAttribute("aria-level"));
      const expanded = row.getAttribute("aria-expanded");
      const go = (target) => target && focus(target.dataset.id, target.dataset.from);
      let handled = true;
      if (event.altKey && event.shiftKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
        if (from !== "favorites") actions.shift(id, event.key === "ArrowUp" ? -1 : 1);
      } else if (event.shiftKey && !event.altKey && !event.ctrlKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
        const next = list[index + (event.key === "ArrowUp" ? -1 : 1)];
        if (next && from !== "favorites") {
          if (!anchor || !rowFor(anchor.id, "pages")) anchor = { id, from };
          chooseRange(next.dataset.id, from);
        }
      } else if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "d") {
        actions.duplicate(targets(id, from));
      } else if (event.altKey || event.ctrlKey || event.metaKey) {
        handled = false;
      } else if (event.key === "Escape" && chosen.length) choose([]);
      else if (event.key === "ArrowDown") go(list[index + 1]);
      else if (event.key === "ArrowUp") go(list[index - 1]);
      else if (event.key === "Home") go(list[0]);
      else if (event.key === "End") go(list[list.length - 1]);
      else if (event.key === "ArrowRight") {
        if (expanded === "false") actions.toggle(id, true);
        else if (expanded === "true") go(list[index + 1]);
      } else if (event.key === "ArrowLeft") {
        if (expanded === "true") actions.toggle(id, false);
        else if (level > 1) go(list.slice(0, index).reverse().find((other) => Number(other.getAttribute("aria-level")) === level - 1));
      } else if (event.key === "Enter" || event.key === " ") actions.open(id, from);
      else if (event.key === "F2") rename(id, from);
      else if (event.key === "Delete") actions.trash(targets(id, from), from);
      else if (event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey)) {
        const box = row.getBoundingClientRect();
        showMenu(id, from, { x: box.left + 24, y: box.bottom + 4, above: box.top - 4 }, row);
      } else handled = false;
      if (handled) {
        event.preventDefault();
        event.stopPropagation();
      }
    });

    return Object.freeze({ render, rename, focus, choose, renameSection, focusSection });
  }

  root.NotesTree = Object.freeze({ create });
})(window);
