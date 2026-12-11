// The journal's own pieces: days and months, the head with ‹ Today › and
// the Day · Month switch, the month calendar, and the day's study line.
// notes-area.js shows them; a journal day's text is an ordinary page.
//
// Days are "yyyy-mm-dd" strings, worked out with UTC dates so a clock change
// never moves one. "Today" is always Skoura's: host.todayStudy().date.

(function exposeNotesJournal(root) {
  "use strict";

  const { el, button } = root.NotesUi;
  const Model = root.NotesModel;
  const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];
  const SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const SNIPPET = 90;
  const ICON = (name) => `../assets/icons/${name}.png`;
  // What each section's figure counts.
  const STUDY = Object.freeze({
    kana: { icon: "kana-blitz", one: "kana", many: "kana", by: "items" },
    vocab: { icon: "vocab", one: "word", many: "words", by: "items" },
    kanji: { icon: "kanji", one: "kanji", many: "kanji", by: "items" },
    grammar: { icon: "grammar", one: "question", many: "questions", by: "answers" }
  });

  const parts = (date) => date.split("-").map(Number);
  const utc = (date) => {
    const [year, month, day] = parts(date);
    return new Date(Date.UTC(year, month - 1, day));
  };
  const key = (time) => time.toISOString().slice(0, 10);

  function shift(date, days) {
    const time = utc(date);
    time.setUTCDate(time.getUTCDate() + days);
    return key(time);
  }

  // "yyyy-mm" of a day; a month moved by some months.
  const monthOf = (date) => date.slice(0, 7);
  function shiftMonth(month, by) {
    const [year, number] = month.split("-").map(Number);
    return key(new Date(Date.UTC(year, number - 1 + by, 1))).slice(0, 7);
  }

  // "Monday 7 December", with the year only when it isn't this year's.
  function label(date, today) {
    const time = utc(date);
    const text = `${WEEKDAYS[time.getUTCDay()]} ${time.getUTCDate()} ${MONTHS[time.getUTCMonth()]}`;
    return today && date.slice(0, 4) === today.slice(0, 4) ? text : `${text} ${time.getUTCFullYear()}`;
  }

  function monthLabel(month) {
    const [year, number] = month.split("-").map(Number);
    return `${MONTHS[number - 1]} ${year}`;
  }

  // Whole Monday-to-Sunday weeks covering the month.
  function monthDays(month) {
    const first = `${month}-01`;
    const start = shift(first, -((utc(first).getUTCDay() + 6) % 7));
    const last = shift(`${shiftMonth(month, 1)}-01`, -1);
    const days = [];
    for (let day = start; day <= last || days.length % 7; day = shift(day, 1)) {
      days.push({ date: day, inMonth: monthOf(day) === month });
    }
    return days;
  }

  // The start of a page's text, on one line: words, furigana's base text and
  // a Skoura link's name; blocks run on with a space.
  function snippet(doc, max = SNIPPET) {
    const words = [];
    let length = 0;
    const add = (text) => {
      words.push(text);
      length += text.length;
    };
    const walk = (node) => {
      if (length > max || !node || typeof node !== "object") return;
      if (node.type === "text") return add(typeof node.text === "string" ? node.text : "");
      if (node.type === "hard_break") return add(" ");
      if (node.type === "skoura_link") return add(String(node.attrs?.ref?.label || ""));
      (Array.isArray(node.content) ? node.content : []).forEach(walk);
      if (node.type !== "ruby") add(" ");
    };
    walk(doc);
    const text = words.join("").replace(/\s+/g, " ").trim();
    const chars = Array.from(text);
    return chars.length > max ? `${chars.slice(0, max).join("").trimEnd()}…` : text;
  }

  // ---- The head: ‹ Today › and Day · Month -----------------------------------
  //
  // { mode: "day" | "month", canBack, canNext, onStep(by), onToday(),
  //   onMode(mode) }

  function head({ mode, canBack = true, canNext = true, onStep, onToday, onMode }) {
    const row = el("div", "notes-journal-head");
    const nav = el("div", "notes-journal-nav");
    const what = mode === "month" ? "month" : "day";
    const back = button("calendar-month-arrow", "‹");
    back.setAttribute("aria-label", `Previous ${what}`);
    const next = button("calendar-month-arrow", "›");
    next.setAttribute("aria-label", `Next ${what}`);
    const today = button("button settings-button", "Today");
    back.disabled = !canBack;
    next.disabled = !canNext;
    back.addEventListener("click", () => onStep(-1));
    next.addEventListener("click", () => onStep(1));
    today.addEventListener("click", () => onToday());
    nav.append(back, today, next);
    const views = el("div", "kh-segmented");
    views.setAttribute("role", "group");
    views.setAttribute("aria-label", "Journal view");
    for (const [value, text] of [["day", "Day"], ["month", "Month"]]) {
      const segment = button("kh-segment", text);
      segment.dataset.view = value;
      segment.setAttribute("aria-pressed", String(mode === value));
      segment.addEventListener("click", () => { if (mode !== value) onMode(value); });
      views.append(segment);
    }
    row.append(nav, views);
    return row;
  }

  // ---- The month ----------------------------------------------------------------
  //
  // { month, today, pages: Map(date -> { snippet }), canOpen(date), onOpen(date) }

  function month({ month: shown, today, pages, canOpen, onOpen }) {
    const wrap = el("div", "notes-journal-month");
    const title = el("h2", "notes-journal-month-title", monthLabel(shown));
    const names = el("div", "notes-journal-weekdays");
    names.setAttribute("aria-hidden", "true");
    SHORT_DAYS.forEach((name) => names.append(el("span", "", name)));
    const grid = el("div", "notes-journal-grid");
    for (const { date, inMonth } of monthDays(shown)) {
      const number = Number(date.slice(8));
      if (!inMonth) {
        const out = el("span", "notes-journal-day is-out");
        out.setAttribute("aria-hidden", "true");
        out.append(el("span", "notes-journal-number", String(number)));
        grid.append(out);
        continue;
      }
      const page = pages.get(date);
      const open = canOpen(date);
      const cell = open ? button("notes-journal-day") : el("span", "notes-journal-day");
      cell.dataset.date = date;
      cell.classList.toggle("is-page", Boolean(page));
      cell.classList.toggle("is-today", date === today);
      cell.classList.toggle("is-future", date > today);
      cell.append(el("span", "notes-journal-number", String(number)));
      if (page?.snippet) cell.append(el("span", "notes-journal-snippet", page.snippet));
      const said = [label(date, today)];
      if (date === today) said.push("today");
      said.push(page ? "has a page" : "no page");
      if (open) {
        cell.setAttribute("aria-label", said.join(", "));
        if (date === today) cell.setAttribute("aria-current", "date");
        cell.addEventListener("click", () => onOpen(date));
      }
      grid.append(cell);
    }
    wrap.append(title, names, grid);
    return wrap;
  }

  // ---- The day's study ----------------------------------------------------------
  //
  // The "Studied" value from the store's studyDay answer, or null when it
  // can't be read (the row is left out then).

  function minutes(value) {
    if (value < 60) return `${value} min`;
    const hours = Math.floor(value / 60);
    const rest = value % 60;
    return rest ? `${hours} h ${rest} min` : `${hours} h`;
  }

  function studyValue(result) {
    if (!result?.ok) return null;
    const value = el("dd", "notes-journal-study");
    const items = [];
    const sections = Array.isArray(result.sections) ? result.sections : [];
    if (result.minutes > 0) items.push(el("span", "", minutes(result.minutes)));
    for (const entry of sections) {
      const kind = STUDY[entry.section];
      if (!kind) continue;
      const count = Number(entry[kind.by]) || 0;
      if (!count) continue;
      const item = el("span", "");
      const picture = el("img", "");
      picture.src = ICON(kind.icon);
      picture.alt = "";
      picture.draggable = false;
      item.append(picture, el("span", "", `${count} ${count === 1 ? kind.one : kind.many}`));
      item.setAttribute("aria-label", `${entry.section[0].toUpperCase()}${entry.section.slice(1)}: ${count} ${count === 1 ? kind.one : kind.many}`);
      items.push(item);
    }
    if (result.tasks > 0) {
      const item = el("span", "");
      const picture = el("img", "");
      picture.src = ICON("dashboard");
      picture.alt = "";
      picture.draggable = false;
      item.append(picture, el("span", "", `${result.tasks} Today ${result.tasks === 1 ? "task" : "tasks"}`));
      items.push(item);
    }
    if (!items.length) {
      value.append(el("span", "notes-prop-empty", "Nothing recorded"));
      return value;
    }
    items.forEach((item, index) => {
      if (index) {
        const dot = el("i", "", "·");
        dot.setAttribute("aria-hidden", "true");
        value.append(dot);
      }
      value.append(item);
    });
    return value;
  }

  // The line under a blank day, until it is written in.
  function keptLine(isToday) {
    return el("p", "notes-journal-kept", isToday
      ? "Today's page is kept once you write in it."
      : "This day's page is kept once you write in it.");
  }

  const isDay = (value) => Model.isDate(value);

  root.NotesJournal = Object.freeze({
    shift, monthOf, shiftMonth, label, monthLabel, monthDays, snippet, minutes, isDay,
    head, month, studyValue, keptLine
  });
})(window);
