// A study plan's table: Task (round tick + text), Section, Due, Status, and
// a row menu. notes-area.js shows it under the plan page's head and turns
// what the learner does into notebook changes.
//
// It is a grid: one cell at a time takes Tab, the arrows move between
// cells, Home and End go to a row's ends, Enter (or F2) changes the cell,
// Space ticks the task, Delete removes the row. Nothing is ever dragged.
//
//   NotesPlan.table(holder, { plan, today, readOnly, actions })
//     actions: rename(rowId, text, { isNew }), tick(rowId, on),
//              section(rowId, value), due(rowId, date | null),
//              status(rowId, value), remove(rowId), add(), sort(value),
//              menu({ items, at, returnTo, label })
//   NotesPlan.edit(holder, rowId): starts typing a row's task.

(function exposeNotesPlan(root) {
  "use strict";

  const { el, button, lineIcon } = root.NotesUi;
  const Model = root.NotesModel;
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];
  const SECTIONS = Object.freeze({
    grammar: { name: "Grammar", icon: "grammar" },
    kana: { name: "Kana", icon: "kana-blitz" },
    vocab: { name: "Vocab", icon: "vocab" },
    kanji: { name: "Kanji", icon: "kanji" },
    reading: { name: "Reading", icon: "reading" },
    exam: { name: "Exam", icon: "exam" }
  });
  const SECTION_ORDER = ["grammar", "kana", "vocab", "kanji", "reading", "exam"];
  const STATUS = Object.freeze({ todo: "To do", doing: "Doing", done: "Done" });
  const VIEWS = Object.freeze([["table", "Table"], ["board", "Board"], ["calendar", "Calendar"]]);
  const COLUMNS = ["task", "section", "due", "status", "more"];
  const SORTS = Object.freeze({ due: "Due", status: "Status" });
  const ICON = (name) => `../assets/icons/${name}.png`;

  // "21 Dec", with the year when it isn't this year's.
  function shortDate(date, today) {
    const [year, month, day] = date.split("-").map(Number);
    const text = `${day} ${MONTHS[month - 1]}`;
    return today && date.slice(0, 4) === today.slice(0, 4) ? text : `${text} ${year}`;
  }

  // "5 July 2027".
  function longDate(date) {
    const [year, month, day] = date.split("-").map(Number);
    return `${day} ${LONG_MONTHS[month - 1]} ${year}`;
  }

  function sectionLook(value) {
    const wrap = el("span", "notes-plan-section");
    const section = SECTIONS[value];
    if (!section) {
      wrap.classList.add("is-empty");
      wrap.append(el("span", "", "None"));
      return wrap;
    }
    const picture = el("img", "");
    picture.src = ICON(section.icon);
    picture.alt = "";
    picture.draggable = false;
    wrap.append(picture, el("span", "", section.name));
    return wrap;
  }

  // Done is a blue pill, Doing a sand one, To do plain text.
  function statusLook(value) {
    if (value === "done") return el("span", "grammar-pill is-primary", STATUS.done);
    if (value === "doing") return el("span", "grammar-pill is-soft", STATUS.doing);
    return el("span", "notes-plan-todo", STATUS.todo);
  }

  // The round tick: a blue disc with a check once done.
  function tickLook(on) {
    const tick = el("span", `notes-plan-tick${on ? " is-on" : ""}`);
    tick.setAttribute("aria-hidden", "true");
    if (on) tick.append(lineIcon("check"));
    return tick;
  }

  // ---- The table ------------------------------------------------------------------

  function table(holder, { plan, today, readOnly = false, actions }) {
    const focusedKey = holder.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const rovingKey = holder.querySelector('[data-key][tabindex="0"]')?.dataset.key || null;
    // A task being typed is never redrawn under the learner's fingers.
    if (holder.querySelector(".notes-plan-input")) return;
    const rows = Model.sortedTasks(plan);
    const grid = el("table", "notes-plan-table");
    grid.setAttribute("role", "grid");
    grid.setAttribute("aria-label", "Tasks");
    grid.setAttribute("aria-rowcount", String(rows.length + 1));

    const head = el("thead", "");
    const headRow = el("tr", "");
    headRow.setAttribute("role", "row");
    for (const column of COLUMNS) {
      const cell = el("th", `notes-plan-th is-${column}`);
      cell.setAttribute("role", "columnheader");
      cell.scope = "col";
      if (column === "more") {
        cell.append(el("span", "notes-plan-hidden", "Task menu"));
      } else if (SORTS[column]) {
        const on = plan.sort === column;
        cell.setAttribute("aria-sort", on ? "ascending" : "none");
        const sorter = button("notes-plan-sort", SORTS[column]);
        sorter.dataset.sort = column;
        sorter.classList.toggle("is-on", on);
        sorter.setAttribute("aria-label", on ? `Sorted by ${SORTS[column].toLowerCase()}. Show in your order` : `Sort by ${SORTS[column].toLowerCase()}`);
        if (on) sorter.append(lineIcon("down"));
        sorter.addEventListener("click", () => actions.sort(on ? null : column));
        cell.append(sorter);
      } else {
        cell.append(el("span", "notes-plan-th-text", column === "task" ? "Task" : "Section"));
      }
      headRow.append(cell);
    }
    head.append(headRow);

    const body = el("tbody", "");
    rows.forEach((row, index) => {
      const line = el("tr", `notes-plan-row${row.status === "done" ? " is-done" : ""}`);
      line.setAttribute("role", "row");
      line.setAttribute("aria-rowindex", String(index + 2));
      line.dataset.row = row.id;
      const named = row.task || "Untitled task";
      for (const column of COLUMNS) {
        const cell = el("td", `notes-plan-td is-${column}`);
        cell.setAttribute("role", "gridcell");
        const control = button(`notes-plan-cell is-${column}`);
        control.dataset.key = `${row.id}:${column}`;
        control.dataset.row = row.id;
        control.dataset.column = column;
        control.tabIndex = -1;
        if (column === "task") {
          const tick = tickLook(row.status === "done");
          tick.addEventListener("click", (event) => {
            event.stopPropagation();
            if (!readOnly) actions.tick(row.id, row.status !== "done");
          });
          const text = el("span", `notes-plan-text${row.task ? "" : " is-empty"}`, named);
          control.append(tick, text);
          control.setAttribute("aria-label", `${named}, ${row.status === "done" ? "done" : "not done"}`);
          control.setAttribute("aria-roledescription", "task");
        } else if (column === "section") {
          control.append(sectionLook(row.section));
          control.setAttribute("aria-haspopup", "menu");
          control.setAttribute("aria-label", `Section: ${SECTIONS[row.section]?.name || "none"}`);
        } else if (column === "due") {
          if (row.due) control.append(el("span", "", shortDate(row.due, today)));
          else control.append(el("span", "notes-plan-empty", "Add date"));
          control.classList.toggle("is-late", Boolean(row.due && row.due < today && row.status !== "done"));
          control.setAttribute("aria-label", `Due: ${row.due ? longDate(row.due) : "no date"}`);
        } else if (column === "status") {
          control.append(statusLook(row.status));
          control.setAttribute("aria-haspopup", "menu");
          control.setAttribute("aria-label", `Status: ${STATUS[row.status]}`);
        } else {
          control.append(lineIcon("dots"));
          control.setAttribute("aria-haspopup", "menu");
          control.setAttribute("aria-label", `Task menu: ${named}`);
        }
        if (readOnly && column !== "task") control.setAttribute("aria-disabled", "true");
        control.addEventListener("click", () => use(control));
        cell.append(control);
        line.append(cell);
      }
      body.append(line);
    });
    grid.append(head, body);

    const parts = [grid];
    if (!rows.length) {
      const none = el("p", "notes-plan-none", "No tasks yet. Add the first one below.");
      parts.push(none);
    }
    if (!readOnly) {
      const add = button("notes-plan-add");
      add.append(lineIcon("plus"), el("span", "", "New task"));
      add.addEventListener("click", () => actions.add());
      parts.push(add);
    }
    holder.replaceChildren(...parts);

    // One cell takes Tab: the one last used, or the first.
    const cells = [...holder.querySelectorAll("[data-key]")];
    const roving = cells.find((each) => each.dataset.key === (focusedKey || rovingKey)) || cells[0];
    if (roving) roving.tabIndex = 0;
    if (focusedKey) (cells.find((each) => each.dataset.key === focusedKey) || roving)?.focus({ preventScroll: true });

    // ---- What a cell does -----------------------------------------------------------

    function use(control) {
      setRoving(control);
      const { row: rowId, column } = control.dataset;
      const row = plan.rows.find((each) => each.id === rowId);
      if (!row) return;
      if (readOnly) return;
      if (column === "task") return editTask(control, row);
      if (column === "due") return editDue(control, row);
      const box = control.getBoundingClientRect();
      const at = { x: box.left, y: box.bottom + 4, above: box.top - 4 };
      if (column === "section") {
        actions.menu({
          label: "Section",
          at,
          returnTo: control,
          items: [
            ...SECTION_ORDER.map((value) => {
              const lead = el("img", "notes-plan-menu-icon");
              lead.src = ICON(SECTIONS[value].icon);
              lead.alt = "";
              lead.draggable = false;
              return { label: SECTIONS[value].name, lead, checked: row.section === value, onSelect: () => actions.section(rowId, value) };
            }),
            "separator",
            { label: "None", icon: "close", checked: !row.section, onSelect: () => actions.section(rowId, null) }
          ]
        });
      } else if (column === "status") {
        actions.menu({
          label: "Status",
          at,
          returnTo: control,
          items: Object.keys(STATUS).map((value) => ({ label: STATUS[value], checked: row.status === value, onSelect: () => actions.status(rowId, value) }))
        });
      } else if (column === "more") {
        actions.menu({
          label: "Task",
          at: { x: box.right - 236, y: box.bottom + 4, above: box.top - 4 },
          returnTo: control,
          items: [
            { label: "Rename", icon: "rename", keepFocus: true, onSelect: () => editTask(cellFor(rowId, "task"), row) },
            { label: row.status === "done" ? "Mark not done" : "Mark done", icon: "check", onSelect: () => actions.tick(rowId, row.status !== "done") },
            "separator",
            { label: "Delete task", icon: "trash", onSelect: () => actions.remove(rowId) }
          ]
        });
      }
    }

    function cellFor(rowId, column) {
      return holder.querySelector(`[data-key="${rowId}:${column}"]`);
    }

    function setRoving(control) {
      holder.querySelectorAll('[data-key][tabindex="0"]').forEach((each) => { each.tabIndex = -1; });
      control.tabIndex = 0;
    }

    // Typing a task's text in place: Enter or leaving keeps it, Escape
    // puts back what was there.
    function editTask(control, row, { isNew = false } = {}) {
      if (!control || readOnly) return;
      const input = el("input", "notes-plan-input");
      input.type = "text";
      input.value = row.task;
      input.maxLength = Model.LIMITS.taskLength;
      input.placeholder = "Name this task";
      input.setAttribute("aria-label", "Task");
      // The field stands in for the cell's button while it is typed in.
      control.hidden = true;
      control.classList.add("is-editing");
      control.after(input);
      input.focus();
      input.select();
      let done = false;
      const finish = (keep) => {
        if (done) return;
        done = true;
        const value = input.value;
        input.remove();
        control.hidden = false;
        control.classList.remove("is-editing");
        if (keep) actions.rename(row.id, value, { isNew });
        else if (isNew) actions.rename(row.id, "", { isNew });
        cellFor(row.id, "task")?.focus({ preventScroll: true });
      };
      input.addEventListener("keydown", (event) => {
        event.stopPropagation();
        if (event.isComposing) return;
        if (event.key === "Enter") {
          event.preventDefault();
          finish(true);
        } else if (event.key === "Escape") {
          event.preventDefault();
          finish(false);
        }
      });
      input.addEventListener("click", (event) => event.stopPropagation());
      input.addEventListener("blur", () => finish(true));
    }

    // A due date in Windows' own date field: choosing one keeps it, Escape
    // leaves it, and emptying the field takes the date off.
    function editDue(control, row) {
      if (readOnly) return;
      const input = el("input", "notes-plan-input is-date");
      input.type = "date";
      input.value = row.due || "";
      input.setAttribute("aria-label", "Due date");
      control.hidden = true;
      control.classList.add("is-editing");
      control.after(input);
      input.focus();
      let done = false;
      const finish = (keep) => {
        if (done) return;
        done = true;
        input.remove();
        control.hidden = false;
        control.classList.remove("is-editing");
        const value = input.value;
        if (keep && value !== (row.due || "")) actions.due(row.id, Model.isDate(value) ? value : null);
        else table(holder, { plan, today, readOnly, actions });
        cellFor(row.id, "due")?.focus({ preventScroll: true });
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
      input.addEventListener("blur", () => finish(true));
    }

    // ---- Keys -------------------------------------------------------------------------

    grid.addEventListener("keydown", (event) => {
      const control = event.target.closest?.("[data-key]");
      if (!control || control.classList.contains("is-editing")) return;
      const line = control.closest("tr");
      const lines = [...body.querySelectorAll("tr")];
      const rowAt = lines.indexOf(line);
      const columnAt = COLUMNS.indexOf(control.dataset.column);
      const go = (r, c) => {
        const target = lines[Math.max(0, Math.min(lines.length - 1, r))]?.querySelector(`[data-column="${COLUMNS[Math.max(0, Math.min(COLUMNS.length - 1, c))]}"]`);
        if (!target) return;
        setRoving(target);
        target.focus();
      };
      const keys = {
        ArrowDown: () => go(rowAt + 1, columnAt),
        ArrowUp: () => go(rowAt - 1, columnAt),
        ArrowRight: () => go(rowAt, columnAt + 1),
        ArrowLeft: () => go(rowAt, columnAt - 1),
        Home: () => go(event.ctrlKey ? 0 : rowAt, 0),
        End: () => go(event.ctrlKey ? lines.length - 1 : rowAt, COLUMNS.length - 1),
        F2: () => use(control),
        " ": () => {
          if (control.dataset.column !== "task") return use(control);
          const row = plan.rows.find((each) => each.id === control.dataset.row);
          if (row && !readOnly) actions.tick(row.id, row.status !== "done");
        },
        Delete: () => { if (!readOnly) actions.remove(control.dataset.row); }
      };
      const run = keys[event.key];
      if (!run) return;
      event.preventDefault();
      run();
    });

    return { edit: (rowId, options) => editTask(cellFor(rowId, "task"), plan.rows.find((each) => each.id === rowId), options) };
  }

  // ---- The plan's properties ---------------------------------------------------------

  // The Exam date value: the date, or "Add a date"; a date field to change it.
  function examDate({ date, readOnly, onChange }) {
    const value = el("dd", "notes-plan-exam");
    const show = () => {
      const pick = button("notes-plan-exam-button");
      pick.append(el("span", date ? "" : "notes-prop-empty", date ? longDate(date) : readOnly ? "None" : "Add a date"));
      pick.setAttribute("aria-label", date ? `Exam date: ${longDate(date)}. Change it` : "Add an exam date");
      if (readOnly) pick.setAttribute("aria-disabled", "true");
      else pick.addEventListener("click", edit);
      value.replaceChildren(pick);
      return pick;
    };
    const edit = () => {
      const input = el("input", "notes-plan-input is-date");
      input.type = "date";
      input.value = date || "";
      input.setAttribute("aria-label", "Exam date");
      value.replaceChildren(input);
      input.focus();
      let done = false;
      const finish = (keep) => {
        if (done) return;
        done = true;
        const next = Model.isDate(input.value) ? input.value : null;
        // The field goes first, so the page draws the new date in its place.
        const pick = show();
        if (keep && next !== date) onChange(next);
        else pick.focus();
      };
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          finish(true);
        } else if (event.key === "Escape") {
          event.preventDefault();
          finish(false);
        }
      });
      input.addEventListener("blur", () => finish(true));
    };
    show();
    return value;
  }

  function progressValue(plan) {
    const { done, total } = Model.planProgress(plan);
    const value = el("dd", "notes-plan-progress");
    const bar = el("span", `grammar-progress${total && done === total ? " is-done" : ""}`);
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", "Tasks done");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", String(total));
    bar.setAttribute("aria-valuenow", String(done));
    const fill = el("span", "");
    fill.style.width = `${total ? Math.round((done / total) * 100) : 0}%`;
    bar.append(fill);
    value.append(bar, el("span", "", total ? `${done} of ${total} done` : "No tasks yet"));
    return value;
  }

  // The Table · Board · Calendar switch and "Fill from my progress".
  // onView(view), onFill().
  function viewHead({ view = "table", readOnly = false, onView, onFill }) {
    const row = el("div", "notes-plan-head");
    const views = el("div", "kh-segmented");
    views.setAttribute("role", "group");
    views.setAttribute("aria-label", "View");
    for (const [value, text] of VIEWS) {
      const segment = button("kh-segment", text);
      segment.dataset.view = value;
      segment.setAttribute("aria-pressed", String(value === view));
      segment.addEventListener("click", () => {
        if (value !== view) onView(value);
      });
      views.append(segment);
    }
    const fill = button("button kh-button-outline notes-plan-fill", "Fill from my progress");
    if (readOnly) fill.setAttribute("aria-disabled", "true");
    else fill.addEventListener("click", () => onFill());
    fill.setAttribute("aria-haspopup", "dialog");
    row.append(views, fill);
    return row;
  }

  // ---- What a task's menu offers on the board and the calendar ----------------------

  function moveItems(row, actions) {
    return Object.keys(STATUS).filter((value) => value !== row.status).map((value) => ({
      label: `Move to ${STATUS[value]}`,
      icon: "move",
      onSelect: () => actions.status(row.id, value)
    }));
  }

  function taskName(row) {
    return row.task || "Untitled task";
  }

  // Typing a task's name in place of an element (a board card's face): Enter
  // or leaving keeps it, Escape leaves it as it was. done(value | null).
  function nameField(face, row, done) {
    const input = el("input", "notes-plan-input");
    input.type = "text";
    input.value = row.task;
    input.maxLength = Model.LIMITS.taskLength;
    input.placeholder = "Name this task";
    input.setAttribute("aria-label", "Task");
    face.hidden = true;
    face.after(input);
    input.focus();
    input.select();
    let over = false;
    const finish = (keep) => {
      if (over) return;
      over = true;
      const value = input.value;
      input.remove();
      face.hidden = false;
      done(keep ? value : null);
    };
    input.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.isComposing) return;
      if (event.key === "Enter") {
        event.preventDefault();
        finish(true);
      } else if (event.key === "Escape") {
        event.preventDefault();
        finish(false);
      }
    });
    input.addEventListener("blur", () => finish(true));
  }

  // ---- The board ------------------------------------------------------------------------
  //
  // To do, Doing and Done, side by side; each task a card. A card moves from
  // its menu (Move to…) or with Alt+← and Alt+→, never by dragging. The
  // arrows go between cards, Enter (or F2) names the task, Space ticks it,
  // Delete removes it, Shift+F10 opens its menu.
  //
  //   NotesPlan.board(holder, { plan, today, readOnly, actions })
  //     actions: rename(rowId, text, { isNew }), tick(rowId, on),
  //              status(rowId, value), remove(rowId), add(status), menu(...)

  function board(holder, { plan, today, readOnly = false, actions }) {
    if (holder.querySelector(".notes-plan-input")) return { edit() {} };
    const focusedRow = holder.contains(document.activeElement) ? document.activeElement.closest("[data-row]")?.dataset.row : null;
    const focusedAdd = holder.contains(document.activeElement) ? document.activeElement.dataset.add : null;
    const rovingRow = holder.querySelector('.notes-board-face[tabindex="0"]')?.closest("[data-row]")?.dataset.row || null;
    const rows = Model.sortedTasks(plan);
    const wrap = el("div", "notes-board");
    wrap.setAttribute("aria-label", "Board");
    wrap.setAttribute("role", "group");
    const columns = Object.keys(STATUS).map((status) => {
      const tasks = rows.filter((row) => row.status === status);
      const column = el("section", "notes-board-col");
      column.dataset.status = status;
      const headId = `notesBoard-${status}`;
      column.setAttribute("aria-labelledby", headId);
      const head = el("h3", "notes-board-head");
      head.id = headId;
      head.append(el("span", "", STATUS[status]), el("span", "notes-board-count", String(tasks.length)));
      head.setAttribute("aria-label", `${STATUS[status]}, ${tasks.length === 1 ? "1 task" : `${tasks.length} tasks`}`);
      const list = el("ul", "notes-board-list");
      for (const row of tasks) list.append(card(row));
      column.append(head, list);
      if (!readOnly) {
        const add = button("notes-plan-add notes-board-add");
        add.dataset.add = status;
        add.append(lineIcon("plus"), el("span", "", "New task"));
        add.setAttribute("aria-label", `New task in ${STATUS[status]}`);
        add.addEventListener("click", () => actions.add(status));
        column.append(add);
      }
      return column;
    });
    wrap.append(...columns);
    holder.replaceChildren(wrap);

    const faces = [...holder.querySelectorAll(".notes-board-face")];
    const keep = faces.find((face) => face.closest("[data-row]").dataset.row === (focusedRow || rovingRow)) || faces[0];
    if (keep) keep.tabIndex = 0;
    if (focusedRow) keep?.focus({ preventScroll: true });
    else if (focusedAdd) holder.querySelector(`[data-add="${focusedAdd}"]`)?.focus({ preventScroll: true });

    function card(row) {
      const item = el("li", `notes-board-card${row.status === "done" ? " is-done" : ""}`);
      item.dataset.row = row.id;
      const face = button("notes-board-face");
      face.tabIndex = -1;
      const top = el("span", "notes-board-task");
      const tick = tickLook(row.status === "done");
      tick.addEventListener("click", (event) => {
        event.stopPropagation();
        if (!readOnly) actions.tick(row.id, row.status !== "done");
      });
      top.append(tick, el("span", `notes-plan-text${row.task ? "" : " is-empty"}`, taskName(row)));
      const meta = el("span", "notes-board-meta");
      meta.append(sectionLook(row.section));
      if (row.due) {
        const due = el("span", `notes-board-due${row.due < today && row.status !== "done" ? " is-late" : ""}`, shortDate(row.due, today));
        meta.append(due);
      }
      face.append(top, meta);
      const said = [taskName(row), STATUS[row.status]];
      if (SECTIONS[row.section]) said.push(SECTIONS[row.section].name);
      if (row.due) said.push(`due ${longDate(row.due)}`);
      face.setAttribute("aria-label", said.join(", "));
      face.setAttribute("aria-keyshortcuts", "Alt+ArrowLeft Alt+ArrowRight");
      face.addEventListener("click", () => {
        setRoving(face);
        if (!readOnly) edit(row.id);
      });
      face.addEventListener("keydown", (event) => keys(event, face, row));
      item.append(face);
      if (!readOnly) {
        const more = button("notes-board-more");
        more.tabIndex = -1;
        more.append(lineIcon("dots"));
        more.setAttribute("aria-label", `Task menu: ${taskName(row)}`);
        more.setAttribute("aria-haspopup", "menu");
        more.addEventListener("click", () => openCardMenu(row, more, face));
        item.append(more);
      }
      return item;
    }

    function openCardMenu(row, anchor, face) {
      const box = anchor.getBoundingClientRect();
      actions.menu({
        label: "Task",
        at: { x: box.right - 236, y: box.bottom + 4, above: box.top - 4 },
        returnTo: face,
        items: [
          ...moveItems(row, actions),
          "separator",
          { label: "Edit", icon: "rename", keepFocus: true, onSelect: () => edit(row.id) },
          { label: "Delete", icon: "trash", onSelect: () => actions.remove(row.id) }
        ]
      });
    }

    function setRoving(face) {
      holder.querySelectorAll('.notes-board-face[tabindex="0"]').forEach((each) => { each.tabIndex = -1; });
      face.tabIndex = 0;
    }

    function keys(event, face, row) {
      const columnsNow = [...holder.querySelectorAll(".notes-board-col")];
      const column = face.closest(".notes-board-col");
      const at = columnsNow.indexOf(column);
      const inColumn = [...column.querySelectorAll(".notes-board-face")];
      const index = inColumn.indexOf(face);
      const go = (target) => {
        if (!target) return;
        setRoving(target);
        target.focus();
      };
      const across = (by) => {
        for (let next = at + by; next >= 0 && next < columnsNow.length; next += by) {
          const there = [...columnsNow[next].querySelectorAll(".notes-board-face")];
          if (there.length) return go(there[Math.min(index, there.length - 1)]);
        }
      };
      const statuses = Object.keys(STATUS);
      const step = (by) => {
        const next = statuses[statuses.indexOf(row.status) + by];
        if (next && !readOnly) actions.status(row.id, next);
      };
      const map = {
        ArrowDown: () => go(inColumn[index + 1]),
        ArrowUp: () => go(inColumn[index - 1]),
        ArrowRight: () => (event.altKey ? step(1) : across(1)),
        ArrowLeft: () => (event.altKey ? step(-1) : across(-1)),
        Home: () => go(inColumn[0]),
        End: () => go(inColumn[inColumn.length - 1]),
        Enter: () => { if (!readOnly) edit(row.id); },
        F2: () => { if (!readOnly) edit(row.id); },
        " ": () => { if (!readOnly) actions.tick(row.id, row.status !== "done"); },
        Delete: () => { if (!readOnly) actions.remove(row.id); },
        ContextMenu: () => { if (!readOnly) openCardMenu(row, face.parentElement.querySelector(".notes-board-more") || face, face); }
      };
      const name = event.key === "F10" && event.shiftKey ? "ContextMenu" : event.key;
      const run = map[name];
      if (!run || (event.altKey && !["ArrowLeft", "ArrowRight"].includes(name))) return;
      event.preventDefault();
      run();
    }

    function edit(rowId, { isNew = false } = {}) {
      const item = holder.querySelector(`.notes-board-card[data-row="${rowId}"]`);
      const row = plan.rows.find((each) => each.id === rowId);
      if (!item || !row || readOnly) return;
      const face = item.querySelector(".notes-board-face");
      item.classList.add("is-editing");
      nameField(face, row, (value) => {
        item.classList.remove("is-editing");
        face.focus({ preventScroll: true });
        if (value !== null || isNew) actions.rename(rowId, value ?? "", { isNew });
      });
    }

    return { edit };
  }

  // ---- The calendar -----------------------------------------------------------------------
  //
  // A month of whole weeks, each task on its due day as a small chip (its
  // section's icon and name); a day with tasks is a tinted tile, today has a
  // blue outline. A chip's menu moves the task or deletes it.
  //
  //   NotesPlan.calendar(holder, { plan, today, month, readOnly, actions })
  //     actions: month(value), status(rowId, value), remove(rowId),
  //              showInTable(rowId), menu(...)

  const CHIPS_SHOWN = 3;

  function calendar(holder, { plan, today, month, readOnly = false, actions }) {
    const Journal = root.NotesJournal;
    const focusedKey = holder.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const byDay = new Map();
    for (const row of Model.sortedTasks(plan, "due")) {
      if (!row.due) continue;
      byDay.set(row.due, [...(byDay.get(row.due) || []), row]);
    }
    const wrap = el("div", "notes-plan-calendar");
    const head = el("div", "notes-plan-cal-head");
    const title = el("h2", "notes-plan-cal-title", Journal.monthLabel(month));
    title.id = "notesPlanMonth";
    const nav = el("div", "notes-journal-nav");
    const back = button("calendar-month-arrow", "‹");
    back.dataset.key = "back";
    back.setAttribute("aria-label", "Previous month");
    back.addEventListener("click", () => actions.month(Journal.shiftMonth(month, -1)));
    const now = button("button settings-button", "Today");
    now.dataset.key = "today";
    now.setAttribute("aria-label", "This month");
    now.addEventListener("click", () => actions.month(Journal.monthOf(today)));
    const next = button("calendar-month-arrow", "›");
    next.dataset.key = "next";
    next.setAttribute("aria-label", "Next month");
    next.addEventListener("click", () => actions.month(Journal.shiftMonth(month, 1)));
    nav.append(back, now, next);
    head.append(title, nav);
    const names = el("div", "notes-journal-weekdays");
    names.setAttribute("aria-hidden", "true");
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach((name) => names.append(el("span", "", name)));
    const grid = el("div", "notes-journal-grid notes-plan-cal-grid");
    grid.setAttribute("role", "list");
    grid.setAttribute("aria-labelledby", "notesPlanMonth");
    for (const { date, inMonth } of Journal.monthDays(month)) {
      const number = String(Number(date.slice(8)));
      if (!inMonth) {
        const out = el("span", "notes-journal-day notes-plan-day is-out");
        out.setAttribute("aria-hidden", "true");
        out.append(el("span", "notes-journal-number", number));
        grid.append(out);
        continue;
      }
      const tasks = byDay.get(date) || [];
      const tile = el("div", "notes-journal-day notes-plan-day");
      tile.setAttribute("role", "listitem");
      tile.dataset.date = date;
      tile.classList.toggle("is-page", tasks.length > 0);
      tile.classList.toggle("is-today", date === today);
      const said = [Journal.label(date, today)];
      if (date === today) said.push("today");
      said.push(tasks.length ? (tasks.length === 1 ? "1 task" : `${tasks.length} tasks`) : "no tasks");
      tile.setAttribute("aria-label", said.join(", "));
      tile.append(el("span", "notes-journal-number", number));
      tasks.slice(0, tasks.length > CHIPS_SHOWN ? CHIPS_SHOWN - 1 : CHIPS_SHOWN).forEach((row) => tile.append(chip(row)));
      if (tasks.length > CHIPS_SHOWN) {
        const more = el("span", "notes-plan-chip-more", `+${tasks.length - CHIPS_SHOWN + 1} more`);
        more.dataset.tooltip = tasks.slice(CHIPS_SHOWN - 1).map(taskName).join(", ");
        tile.append(more);
      }
      grid.append(tile);
    }
    wrap.append(head, names, grid);
    const undated = plan.rows.filter((row) => !row.due).length;
    if (undated) {
      wrap.append(el("p", "notes-plan-undated", undated === 1
        ? "1 task has no due date. It's in the table."
        : `${undated} tasks have no due date. They're in the table.`));
    }
    holder.replaceChildren(wrap);
    if (focusedKey) holder.querySelector(`[data-key="${focusedKey}"]`)?.focus({ preventScroll: true });

    function chip(row) {
      const look = SECTIONS[row.section];
      const item = button(`notes-plan-chip${row.status === "done" ? " is-done" : ""}`);
      item.dataset.key = `chip:${row.id}`;
      item.dataset.row = row.id;
      if (look) {
        const picture = el("img", "");
        picture.src = ICON(look.icon);
        picture.alt = "";
        picture.draggable = false;
        item.append(picture);
      }
      item.append(el("span", "", taskName(row)));
      item.setAttribute("aria-label", [taskName(row), STATUS[row.status], look?.name].filter(Boolean).join(", "));
      item.setAttribute("aria-haspopup", "menu");
      item.addEventListener("click", () => {
        const box = item.getBoundingClientRect();
        actions.menu({
          label: "Task",
          at: { x: box.left, y: box.bottom + 4, above: box.top - 4 },
          returnTo: item,
          items: [
            ...(readOnly ? [] : moveItems(row, actions)),
            ...(readOnly ? [] : ["separator"]),
            { label: "Show in table", icon: "plan", onSelect: () => actions.showInTable(row.id) },
            ...(readOnly ? [] : [{ label: "Delete", icon: "trash", onSelect: () => actions.remove(row.id) }])
          ]
        });
      });
      return item;
    }

    return { edit() {} };
  }

  // ---- Fill from my progress ---------------------------------------------------------------
  //
  // The suggestions (NotesFill.suggest) in a narrow sheet, each with a round
  // tick, all ticked at first. Nothing is added until Add is chosen.
  // Resolves the ticked items, or null when the sheet is left.

  const WHY = Object.freeze({
    "no-date": "Add an exam date to this plan to spread these over the days before it. Until then they have no due dates.",
    past: "This plan's exam date has passed, so these have no due dates. Change it to spread them over the days before the next one."
  });

  function fillSheet(holder, { result, today }) {
    const dialog = el("dialog", "settings-dialog settings-sheet notes-fill");
    dialog.setAttribute("aria-labelledby", "notesFillTitle");
    const head = el("div", "settings-sheet-head");
    const words = el("div");
    const heading = el("h2", "", "Fill from my progress");
    heading.id = "notesFillTitle";
    words.append(heading, el("p", "", result.items.length
      ? "Suggested from what you've done in Skoura. Tick the ones to add."
      : "Nothing to suggest: every section is done, or its tasks are already in this plan."));
    head.append(words);
    dialog.append(head);
    if (result.why && result.items.length) dialog.append(el("p", "settings-sheet-text notes-fill-why", WHY[result.why]));
    const list = el("div", "notes-fill-list");
    const picked = new Set(result.items.map((item) => item.key));
    for (const item of result.items) {
      const row = el("label", "notes-fill-row");
      const box = el("input", "notes-fill-check");
      box.type = "checkbox";
      box.checked = true;
      box.dataset.key = item.key;
      const tick = tickLook(true);
      box.addEventListener("change", () => {
        if (box.checked) picked.add(item.key);
        else picked.delete(item.key);
        row.querySelector(".notes-plan-tick").replaceWith(tickLook(box.checked));
        count();
      });
      const look = SECTIONS[item.section];
      const picture = el("img", "notes-fill-icon");
      picture.src = ICON(look.icon);
      picture.alt = "";
      picture.draggable = false;
      const copy = el("span", "notes-fill-copy");
      copy.append(el("strong", "", item.task), el("small", "", item.left));
      row.append(box, tick, picture, copy);
      if (item.due) row.append(el("em", "notes-fill-due", shortDate(item.due, today)));
      list.append(row);
    }
    if (result.items.length) dialog.append(list);
    const actions = el("div", "settings-sheet-actions");
    const no = button("button settings-button", result.items.length ? "Cancel" : "Close");
    const yes = button("button settings-button-primary notes-fill-add");
    actions.append(no);
    if (result.items.length) actions.append(yes);
    dialog.append(actions);
    function count() {
      const many = picked.size;
      yes.textContent = many ? `Add ${many === 1 ? "1 task" : `${many} tasks`}` : "Add tasks";
      yes.disabled = !many;
    }
    count();
    holder.append(dialog);
    return new Promise((resolve) => {
      let answer = null;
      no.addEventListener("click", () => dialog.close());
      yes.addEventListener("click", () => {
        answer = result.items.filter((item) => picked.has(item.key));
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
      (list.querySelector("input") || no).focus();
    });
  }

  // ---- The Study plans list -----------------------------------------------------------

  // Every plan: its icon, name, progress and exam date. onOpen(id).
  function list({ notebook, glyphFor, onOpen }) {
    const ids = Model.plans(notebook);
    if (!ids.length) return el("p", "notes-place-lead", "No study plans yet. Create one to plan what to study before your exam.");
    const box = el("ul", "kh-card notes-plan-list");
    for (const id of ids) {
      const page = notebook.pages[id];
      const item = el("li", "");
      const open = button("notes-plan-list-row");
      const copy = el("span", "notes-plan-list-copy");
      copy.append(el("strong", "", page.title || "Untitled"));
      const { done, total } = Model.planProgress(page.plan);
      const facts = [total ? `${done} of ${total} done` : "No tasks yet"];
      if (page.plan.examDate) facts.push(`Exam ${longDate(page.plan.examDate)}`);
      copy.append(el("small", "", facts.join(" · ")));
      open.append(glyphFor(page), copy);
      open.addEventListener("click", () => onOpen(id));
      item.append(open);
      box.append(item);
    }
    return box;
  }

  root.NotesPlan = Object.freeze({ table, board, calendar, fillSheet, examDate, progressValue, viewHead, list, shortDate, longDate, SECTIONS, STATUS, VIEWS });
})(window);
