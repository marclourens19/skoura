// Grammar controller: resources, the personal log and its editor, the
// dictionary and its entries, and the section's tabs.

const n5Grammar = window.N5GrammarData;
if (!n5Grammar) throw new Error("N5 grammar library data did not load.");

// ---- Shared pieces ----------------------------------------------------------

const GRAMMAR_SVG_NS = "http://www.w3.org/2000/svg";
const GRAMMAR_ICON_PATHS = Object.freeze({
  play: "M9 7.5v9l7.5-4.5z",
  book: "M4.5 5.5c2.5-1 5-1 7.5.5v13c-2.5-1.5-5-1.5-7.5-.5zM19.5 5.5c-2.5-1-5-1-7.5.5v13c2.5-1.5 5-1.5 7.5-.5z",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20",
  plus: "M12 5v14M5 12h14",
  edit: "M5 19l1-4 9.5-9.5 3 3L9 18zM13.5 7.5l3 3",
  bookmark: "M7 4.5h10v15l-5-3.5-5 3.5z",
  external: "M10 5H5.5v13.5H19V14M14 5h5v5M19 5l-8 8",
  check: "M5 12.5l4.5 4.5L19 7.5"
});

function grammarIcon(name) {
  const svg = document.createElementNS(GRAMMAR_SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("class", "grammar-icon");
  const path = document.createElementNS(GRAMMAR_SVG_NS, "path");
  path.setAttribute("d", GRAMMAR_ICON_PATHS[name]);
  svg.append(path);
  return svg;
}

function grammarNode(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function grammarButton(className, text, onClick) {
  const button = grammarNode("button", className, text);
  button.type = "button";
  if (onClick) button.addEventListener("click", onClick);
  return button;
}

// A filter or toggle that redraws its own list would drop keyboard focus to
// the page. Such controls carry data-focus-key; the redraw puts focus back on
// the control with the same key, or on `fallback` when it has gone.
function grammarRedrawKeepingFocus(redraw, fallback = "") {
  const key = document.activeElement?.closest?.("[data-focus-key]")?.dataset.focusKey;
  redraw();
  if (!key) return;
  const target = document.querySelector(`[data-focus-key="${CSS.escape(key)}"]`)
    || (fallback && document.querySelector(fallback));
  target?.focus({ preventScroll: true });
}

// Dictionary text with furigana, written as [漢字|かんじ] (see the FURIGANA
// table in n5-grammar-data.js). Furigana are always shown; screen readers
// skip them because they read the kanji aloud.
function renderGrammarFurigana(element, markup) {
  const text = String(markup);
  const nodes = [];
  let last = 0;
  for (const match of text.matchAll(/\[([^|\]]+)\|([^\]]+)\]/g)) {
    if (match.index > last) nodes.push(document.createTextNode(text.slice(last, match.index)));
    const ruby = document.createElement("ruby");
    const base = document.createElement("rb");
    const reading = document.createElement("rt");
    base.textContent = match[1];
    reading.textContent = match[2];
    reading.setAttribute("aria-hidden", "true");
    ruby.append(base, reading);
    nodes.push(ruby);
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(document.createTextNode(text.slice(last)));
  element.replaceChildren(...nodes);
  return element;
}

// A pattern as the entry's big title. Patterns such as ました・ませんでした
// may wrap only after a ・ or at a space, never inside a word: each word is
// its own unbreakable span (a ・ stays with the word before it), and
// fitGrammarPatternTitle sizes the title so the longest word fits.
function renderGrammarPatternTitle(element, markup) {
  const nodes = [];
  const parts = String(markup).split("・");
  parts.forEach((part, partIndex) => {
    const words = part.split(/(\s+)/).filter(Boolean);
    words.forEach((word, wordIndex) => {
      if (/^\s+$/.test(word)) { nodes.push(document.createTextNode(" ")); return; }
      const span = renderGrammarFurigana(document.createElement("span"), word);
      span.className = "grammar-detail-word";
      if (partIndex < parts.length - 1 && wordIndex === words.length - 1) span.append("・");
      nodes.push(span);
    });
    if (partIndex < parts.length - 1) nodes.push(document.createElement("wbr"));
  });
  element.replaceChildren(...nodes);
  return element;
}

// Once the entry is open: step the title down until no word overflows. Only
// a word too long even at 20px may break inside itself.
function fitGrammarPatternTitle() {
  const title = elements.grammarDetailPattern;
  if (!elements.grammarDetailDialog.open || !title.clientWidth) return;
  title.style.fontSize = "";
  title.classList.remove("is-squeezed");
  let size = parseFloat(getComputedStyle(title).fontSize);
  while (title.scrollWidth > title.clientWidth + 1 && size > 20) {
    size -= 2;
    title.style.fontSize = `${size}px`;
  }
  if (title.scrollWidth > title.clientWidth + 1) title.classList.add("is-squeezed");
}

// The lessons load on demand. Until they have, tiles are drawn without their
// lesson colour, and the page is drawn again once they arrive.
let grammarLessonsLoading = null;
function grammarLessonsApi(redraw) {
  if (window.GrammarLessonsController) return window.GrammarLessonsController;
  if (!grammarLessonsLoading) {
    grammarLessonsLoading = ensureGrammarLessonsFeature().catch(() => null);
  }
  if (redraw) grammarLessonsLoading.then((api) => { if (api) redraw(); });
  return null;
}

const grammarPatternCore = (text) => String(text || "").replace(/[〜～~]/g, "").trim();

// The dictionary point a learner's pattern names, if any.
function grammarPointForPattern(pattern) {
  const core = grammarPatternCore(pattern);
  if (!core) return null;
  return n5Grammar.POINTS.find((point) => grammarPatternCore(point.pattern) === core) || null;
}

// The learner's example with the pattern picked out, as text nodes.
function grammarHighlightedExample(element, example, pattern) {
  const core = grammarPatternCore(pattern);
  const text = String(example || "");
  const at = core ? text.indexOf(core) : -1;
  if (at < 0) {
    element.textContent = text;
    return element;
  }
  const mark = grammarNode("mark", "grammar-log-mark", core);
  element.replaceChildren(text.slice(0, at), mark, text.slice(at + core.length));
  return element;
}

async function openGrammarResource(url) {
  if (window.desktop?.openExternal) {
    await window.desktop.openExternal(url);
  } else {
    window.open(url, "_blank", "noopener");
  }
}

// A YouTube search is used for video guides rather than a fixed video: a
// search always lands on the creator's current videos for that point.
function youtubeSearch(query) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

// ---- Resources ----------------------------------------------------------------

// The guides, each described for what it is and is not. Links and prices
// were checked on 29 November 2026.
const GRAMMAR_GUIDES = Object.freeze([
  {
    id: "tokini-andy", name: "ToKini Andy", kind: "video", label: "Video lessons",
    description: "Short videos that follow the Genki textbook chapters. A gentler, more conventional take; a good second view next to Cure Dolly.",
    tags: ["Free", "Beginner"], free: true, best: "Best for a second explanation", action: "Watch",
    url: "https://www.youtube.com/@ToKiniAndy"
  },
  {
    id: "cure-dolly", name: "Cure Dolly", kind: "video", label: "Video course",
    description: "A full grammar series with a distinct style that reframes the standard terms. Loved by many; pair it with another view if it clashes with what you hear elsewhere.",
    tags: ["Free", "Beginner to intermediate"], free: true, best: "Best watched in order", action: "Watch",
    url: youtubeSearch("Cure Dolly Japanese from Scratch")
  },
  {
    id: "tae-kim", name: "Tae Kim's Guide", kind: "written", label: "Written reference",
    description: "A written grammar guide. Use it like a dictionary you look a point up in when you hit it, not a course to read front to back.",
    tags: ["Free", "Beginner"], free: true, best: "Best for looking up one point", action: "Read",
    url: "https://guidetojapanese.org/learn/grammar"
  },
  {
    id: "jlpt-sensei", name: "JLPT Sensei", kind: "written", label: "Written reference",
    description: "One page per N5 grammar point with plenty of example sentences. Lines up neatly with Skoura's dictionary.",
    tags: ["Free", "Beginner"], free: true, best: "Best for more examples", action: "Read",
    url: "https://jlptsensei.com/jlpt-n5-grammar-list/"
  },
  {
    id: "imabi", name: "IMABI", kind: "written", label: "Written reference",
    description: "Very detailed lessons on how the grammar really works. Use it when another explanation feels too short; not a first stop.",
    tags: ["Free", "Go deeper"], free: true, best: "Best when you want the why", action: "Read",
    url: "https://imabi.org/"
  },
  {
    id: "bunpro", name: "Bunpro", kind: "drill", label: "Drill app",
    description: "Spaced-repetition grammar drills, a few minutes a day. For when you want an app that keeps you practicing.",
    tags: ["Free plan", "30-day Premium trial"], free: false, best: "Best as a daily habit", action: "Visit",
    url: "https://bunpro.jp/"
  },
  {
    id: "textbooks", name: "Genki or Minna no Nihongo", kind: "textbook", label: "Textbook",
    description: "Classic structured textbooks with exercises, if you want a book to work through alongside the app.",
    tags: ["Paid", "Beginner"], free: false, best: "Best for structured study", wide: true,
    links: [["Genki", "https://genki3.japantimes.co.jp/en/"], ["Minna no Nihongo", "https://www.3anet.co.jp/np/en/"]]
  }
]);

const GRAMMAR_GUIDE_KINDS = Object.freeze([
  ["all", "All"], ["video", "Video"], ["written", "Written"], ["drill", "Drill app"], ["textbook", "Textbook"]
]);


const GRAMMAR_TOOLS = Object.freeze([
  { id: "jisho", mark: "辞", reading: "じ", title: "Jisho", text: "Look up any word you meet in an example.", url: "https://jisho.org/" },
  { id: "keyboard", mark: "あ", title: "Set up a Japanese keyboard", text: "So you can type your own examples in My log. A short Skoura guide." },
  { id: "tatoeba", mark: "例", reading: "れい", title: "Tatoeba", text: "Search real sentences that use a pattern.", url: "https://tatoeba.org/en/" }
]);

let grammarGuideKind = "all";
let grammarGuideFreeOnly = false;

function makeGuideCard(guide) {
  const card = grammarNode("article", `grammar-resource-card${guide.wide ? " is-wide" : ""}`);
  card.dataset.guide = guide.id;
  const top = grammarNode("div", "grammar-resource-top");
  top.append(grammarNode("span", "grammar-resource-kind", guide.label));
  const title = grammarNode("h3", "grammar-resource-name", guide.name);
  const desc = grammarNode("p", "grammar-resource-desc", guide.description);
  const tags = grammarNode("ul", "grammar-resource-tags");
  tags.setAttribute("aria-label", "About");
  guide.tags.forEach((tag) => {
    // Only a guide that is free outright gets the free style ("Free plan" is
    // a paid app's free tier, and Free only leaves it out).
    const item = grammarNode("li", tag === "Free" ? "is-free" : /Paid/.test(tag) ? "is-paid" : "", tag);
    tags.append(item);
  });
  const foot = grammarNode("div", "grammar-resource-action");
  foot.append(grammarNode("span", "grammar-resource-best", guide.best));
  const links = guide.links || [[guide.action, guide.url]];
  links.forEach(([label, url]) => {
    const open = grammarButton("button grammar-button-outline grammar-resource-open", label, () => openGrammarResource(url));
    open.append(grammarIcon("external"));
    open.setAttribute("aria-label", `${label}: ${guide.links ? "" : `${guide.name}, `}opens in your browser`);
    foot.append(open);
  });
  card.append(top, title, desc, tags, foot);
  return card;
}

function renderGrammarResources() {
  const sections = [];

  // The guides, with a filter by kind and for free ones.
  const guides = grammarNode("section", "grammar-group");
  guides.setAttribute("aria-labelledby", "grammarGuidesTitle");
  const head = grammarNode("div", "grammar-section-head");
  const headCopy = grammarNode("div");
  const headTitle = grammarNode("h2", "grammar-group-title", "Trusted guides");
  headTitle.id = "grammarGuidesTitle";
  headCopy.append(headTitle, grammarNode("p", "grammar-group-note", "When a lesson doesn't click, hear the same point explained another way."));
  const filters = grammarNode("div", "grammar-section-filters");
  const kinds = grammarNode("div", "grammar-segmented");
  kinds.setAttribute("role", "group");
  kinds.setAttribute("aria-label", "Kind of guide");
  GRAMMAR_GUIDE_KINDS.forEach(([id, label]) => {
    // Counts follow the Free only switch, so they match what shows.
    const count = GRAMMAR_GUIDES.filter((guide) => (id === "all" || guide.kind === id) && (!grammarGuideFreeOnly || guide.free)).length;
    const button = grammarButton("grammar-segment", "", () => { grammarGuideKind = id; grammarRedrawKeepingFocus(renderGrammarResources); });
    button.dataset.focusKey = `guide-kind-${id}`;
    button.setAttribute("aria-pressed", String(grammarGuideKind === id));
    button.append(label, grammarNode("span", "grammar-segment-count", String(count)));
    kinds.append(button);
  });
  const freeOnly = grammarNode("label", "grammar-switch");
  const freeInput = grammarNode("input");
  freeInput.type = "checkbox";
  freeInput.checked = grammarGuideFreeOnly;
  freeInput.dataset.focusKey = "guide-free-only";
  freeInput.addEventListener("change", () => { grammarGuideFreeOnly = freeInput.checked; grammarRedrawKeepingFocus(renderGrammarResources); });
  freeOnly.append(freeInput, grammarNode("span", "grammar-switch-track"), grammarNode("span", "", "Free only"));
  filters.append(kinds, freeOnly);
  head.append(headCopy, filters);
  const grid = grammarNode("div", "grammar-resource-grid");
  const shown = GRAMMAR_GUIDES.filter((guide) => (grammarGuideKind === "all" || guide.kind === grammarGuideKind) && (!grammarGuideFreeOnly || guide.free));
  grid.append(...shown.map(makeGuideCard));
  if (!shown.length) grid.append(grammarNode("p", "grammar-group-note", "No guides match those filters."));
  guides.append(head, grid);
  sections.push(guides);

  // Handy tools.
  const tools = grammarNode("section", "grammar-group");
  tools.setAttribute("aria-labelledby", "grammarToolsTitle");
  const toolsHead = grammarNode("div");
  const toolsTitle = grammarNode("h2", "grammar-group-title", "Handy tools");
  toolsTitle.id = "grammarToolsTitle";
  toolsHead.append(toolsTitle, grammarNode("p", "grammar-group-note", "Things you'll reach for while studying grammar."));
  const toolGrid = grammarNode("div", "grammar-tool-grid");
  GRAMMAR_TOOLS.forEach((tool) => {
    const button = grammarButton(`grammar-tool is-${tool.id}`, "", () => {
      if (tool.url) openGrammarResource(tool.url);
      else elements.grammarKeyboardDialog.showModal();
    });
    const mark = grammarNode("span", "grammar-tool-mark");
    mark.lang = "ja";
    mark.setAttribute("aria-hidden", "true");
    if (tool.reading) renderGrammarFurigana(mark, `[${tool.mark}|${tool.reading}]`);
    else mark.textContent = tool.mark;
    const copy = grammarNode("span", "grammar-tool-copy");
    copy.append(grammarNode("strong", "", tool.title), grammarNode("span", "", tool.text));
    button.append(mark, copy);
    if (tool.url) button.setAttribute("aria-label", `${tool.title}: ${tool.text} Opens in your browser.`);
    toolGrid.append(button);
  });
  tools.append(toolsHead, toolGrid);
  sections.push(tools);

  // How to study from a guide.
  const study = grammarNode("section", "grammar-study-banner");
  study.setAttribute("aria-labelledby", "grammarStudyTitle");
  const studyHead = grammarNode("div", "grammar-study-head");
  const studyCopy = grammarNode("div");
  const studyTitle = grammarNode("h2", "", "One point at a time, then make it yours");
  studyTitle.id = "grammarStudyTitle";
  studyCopy.append(grammarNode("span", "grammar-study-eyebrow", "How to study from a guide"), studyTitle);
  studyHead.append(studyCopy, grammarButton("button grammar-button-highlight", "Open my log", () => setGrammarMode("log")));
  const steps = grammarNode("ol", "grammar-study-steps");
  [
    ["Pick one point", "Every dictionary entry has links to look it up in each guide."],
    ["Read or watch it", "Stop when you can explain it to yourself."],
    ["Write your own example", "Save it to My log, with the guide you used."]
  ].forEach(([title, text], index) => {
    const step = grammarNode("li", "grammar-study-step");
    step.append(grammarNode("span", "grammar-study-number", String(index + 1)), grammarNode("strong", "", title), grammarNode("span", "", text));
    steps.append(step);
  });
  study.append(studyHead, steps);
  sections.push(study);

  elements.grammarResources.replaceChildren(...sections);
}

// ---- The personal grammar log -----------------------------------------------

let grammarSearchQuery = "";
let grammarLogFilter = "all";
let editingGrammarId = null;
let grammarEntryConfidence = "fuzzy";
let grammarFuzzyQueue = [];
let grammarFuzzyTotal = 0;

function saveGrammarEntries() {
  saveJson(GRAMMAR_LOG_KEY, { entries: grammarEntries });
}

function setGrammarConfidence(value) {
  grammarEntryConfidence = value === "solid" ? "solid" : "fuzzy";
  elements.grammarEntryFuzzy.classList.toggle("active", grammarEntryConfidence === "fuzzy");
  elements.grammarEntrySolid.classList.toggle("active", grammarEntryConfidence === "solid");
  elements.grammarEntryFuzzy.setAttribute("aria-pressed", String(grammarEntryConfidence === "fuzzy"));
  elements.grammarEntrySolid.setAttribute("aria-pressed", String(grammarEntryConfidence === "solid"));
  updateGrammarEntryPreview();
}

function setGrammarEntrySource(id) {
  elements.grammarEntrySource.value = grammarLog.SOURCES.some((source) => source.id === id) ? id : "other";
  elements.grammarEntrySources.querySelectorAll("[data-source]").forEach((chip) => {
    const on = chip.dataset.source === elements.grammarEntrySource.value;
    chip.classList.toggle("active", on);
    chip.setAttribute("aria-checked", String(on));
    chip.tabIndex = on ? 0 : -1;
  });
  updateGrammarEntryPreview();
}

// A log tile: the pattern on the left (in its lesson's colour when a lesson
// teaches it), the learner's example, note and source on the right.
function makeGrammarLogCard(entry, { preview = false, lessons = null } = {}) {
  const card = grammarNode(preview ? "div" : "article", `grammar-log-card is-${entry.confidence}`);
  const point = grammarPointForPattern(entry.pattern);
  const lesson = point && lessons ? lessons.pointLesson(point.id) : null;
  const side = grammarNode("div", "grammar-log-side");
  if (lesson) side.dataset.colour = lesson.colour;
  const pattern = grammarNode("strong", "grammar-log-pattern", entry.pattern);
  pattern.lang = "ja";
  pattern.dataset.length = String(Math.min(5, [...entry.pattern].length || 1));
  side.append(pattern);
  if (lesson && entry.source === "skoura-lesson") side.append(grammarNode("span", "grammar-log-lesson", `Lesson ${lesson.position}`));
  const body = grammarNode("div", "grammar-log-body");
  if (entry.example) {
    const example = grammarHighlightedExample(grammarNode("p", "grammar-log-example"), entry.example, entry.pattern);
    example.lang = "ja";
    body.append(example);
  }
  if (entry.note) body.append(grammarNode("p", "grammar-log-note", entry.note));
  const foot = grammarNode("div", "grammar-log-foot");
  foot.append(grammarNode("span", "grammar-log-source", grammarLog.sourceLabel(entry.source)));
  if (preview) {
    foot.append(grammarNode("span", `grammar-log-confidence is-${entry.confidence}`, entry.confidence === "solid" ? "Feels solid" : "Still fuzzy"));
  } else {
    const toggle = grammarNode("div", "grammar-log-toggle");
    toggle.setAttribute("role", "group");
    toggle.setAttribute("aria-label", `How ${entry.pattern} feels`);
    [["fuzzy", "Fuzzy"], ["solid", "Solid"]].forEach(([value, label]) => {
      const button = grammarButton(`grammar-log-toggle-option is-${value}`, label, () => {
        if (entry.confidence === value) return;
        grammarEntries = grammarLog.upsertEntry(grammarEntries, { ...entry, confidence: value });
        saveGrammarEntries();
        // A card filtered out by its new state hands focus to the filters.
        grammarRedrawKeepingFocus(renderGrammarLog, "[data-focus-key^='log-filter-'][aria-pressed='true']");
      });
      button.dataset.focusKey = `log-toggle-${entry.id}-${value}`;
      button.setAttribute("aria-pressed", String(entry.confidence === value));
      toggle.append(button);
    });
    foot.append(toggle);
    const edit = grammarButton("grammar-log-edit", "", () => openGrammarEntry(entry));
    edit.setAttribute("aria-label", `Edit ${entry.pattern}`);
    edit.append(grammarIcon("edit"));
    card.append(edit);
  }
  body.append(foot);
  card.prepend(side, body);
  return card;
}

function updateGrammarEntryPreview() {
  const draft = {
    pattern: elements.grammarEntryPattern.value.trim() || "〜",
    example: elements.grammarEntryExample.value.trim(),
    note: elements.grammarEntryNote.value.trim(),
    source: elements.grammarEntrySource.value,
    confidence: grammarEntryConfidence
  };
  const card = makeGrammarLogCard(draft, { preview: true, lessons: grammarLessonsApi() });
  card.classList.add("is-preview");
  elements.grammarEntryPreview.replaceWith(card);
  card.id = "grammarEntryPreview";
  elements.grammarEntryPreview = card;
  elements.grammarEntryNoteCount.textContent = `${elements.grammarEntryNote.value.length} / ${elements.grammarEntryNote.maxLength}`;
  if (elements.grammarEntryPattern.value.trim()) hideGrammarPatternError();
  const point = grammarPointForPattern(elements.grammarEntryPattern.value);
  // A pattern already in the log is fine to add again; the hint just says so.
  const typed = elements.grammarEntryPattern.value.trim();
  // Patterns compare without 〜 and spaces, as the Dictionary does: 〜たい and たい are one.
  const twin = typed && grammarEntries.find((item) => item.id !== editingGrammarId && grammarPatternCore(item.pattern) === grammarPatternCore(typed));
  elements.grammarEntryMatch.hidden = !point && !twin;
  if (twin && !point) {
    const strong = grammarNode("strong", "", typed);
    strong.lang = "ja";
    elements.grammarEntryMatch.replaceChildren("You already have ", strong, " in your log.");
  }
  if (point) {
    const link = grammarButton("grammar-entry-match-link", "", () => openGrammarDetail(point.id));
    const pattern = grammarNode("strong");
    pattern.lang = "ja";
    renderGrammarFurigana(pattern, point.furigana.pattern);
    link.append(pattern, ` · ${point.meaning}`);
    elements.grammarEntryMatch.replaceChildren("Matches ", link, " in the dictionary", twin ? ", and it's already in your log." : "");
  }
}

function openGrammarEntry(entry, { title = "" } = {}) {
  editingGrammarId = entry?.id || null;
  elements.grammarEntryTitle.textContent = title || (entry?.id ? "Edit grammar point" : "Add a grammar point");
  elements.grammarEntryPattern.value = entry?.pattern || "";
  elements.grammarEntryExample.value = entry?.example || "";
  elements.grammarEntryNote.value = entry?.note || "";
  setGrammarEntrySource(entry?.source || "other");
  setGrammarConfidence(entry?.confidence || "fuzzy");
  elements.grammarEntryDelete.hidden = !entry?.id;
  hideGrammarPatternError();
  resetGrammarEntryDelete();
  updateGrammarEntryPreview();
  if (typeof elements.grammarEntryDialog.showModal === "function" && !elements.grammarEntryDialog.open) elements.grammarEntryDialog.showModal();
  requestAnimationFrame(() => (entry?.id ? elements.grammarEntryExample : elements.grammarEntryPattern).focus());
}

function saveGrammarEntryFromDialog() {
  const pattern = elements.grammarEntryPattern.value.trim();
  if (!pattern) {
    elements.grammarEntryPatternError.hidden = false;
    elements.grammarEntryPattern.setAttribute("aria-describedby", "grammarEntryPatternError");
    elements.grammarEntryPattern.focus();
    return false;
  }
  const draft = {
    id: editingGrammarId || undefined,
    pattern,
    example: elements.grammarEntryExample.value,
    note: elements.grammarEntryNote.value,
    source: elements.grammarEntrySource.value,
    confidence: grammarEntryConfidence
  };
  const entry = editingGrammarId
    ? { ...grammarEntries.find((item) => item.id === editingGrammarId), ...draft }
    : grammarLog.makeEntry(draft);
  // Never let a normalisation-rejected entry close the dialog as if it saved.
  if (!grammarLog.normaliseEntry(entry)) {
    elements.grammarEntryPattern.focus();
    return false;
  }
  grammarEntries = grammarLog.upsertEntry(grammarEntries, entry);
  editingGrammarId = null;
  saveGrammarEntries();
  renderGrammarLog();
  return true;
}

function deleteGrammarEntry() {
  if (!editingGrammarId) return;
  grammarEntries = grammarLog.removeEntry(grammarEntries, editingGrammarId);
  editingGrammarId = null;
  saveGrammarEntries();
  renderGrammarLog();
}

// Review fuzzy ones: each fuzzy entry opens in turn for a fresh example.
function reviewNextFuzzy() {
  const next = grammarFuzzyQueue.shift();
  const entry = next && grammarEntries.find((item) => item.id === next);
  if (!entry) {
    grammarFuzzyQueue = [];
    return false;
  }
  // Counted against the review as it started, so marking one solid doesn't
  // shrink the total: 1 of 3, 2 of 3, 3 of 3.
  const done = grammarFuzzyTotal - grammarFuzzyQueue.length;
  openGrammarEntry(entry, { title: `Fuzzy ${done} of ${grammarFuzzyTotal}: write a fresh example` });
  return true;
}

function startFuzzyReview() {
  grammarFuzzyQueue = grammarEntries.filter((entry) => entry.confidence === "fuzzy").map((entry) => entry.id);
  grammarFuzzyTotal = grammarFuzzyQueue.length;
  reviewNextFuzzy();
}

function makeGrammarLogEmpty(lessons) {
  const empty = grammarNode("section", "grammar-log-empty");
  empty.setAttribute("aria-labelledby", "grammarLogEmptyTitle");
  const art = grammarNode("div", "grammar-log-empty-art");
  art.setAttribute("aria-hidden", "true");
  art.append(grammarNode("span", "is-ghost", "は"), grammarNode("span", "is-add"), grammarNode("span", "is-ghost", "も"));
  art.children[1].append(grammarIcon("plus"));
  const title = grammarNode("strong", "", "Start your grammar log");
  title.id = "grammarLogEmptyTitle";
  const copy = grammarNode("p", "", "Each pattern you save becomes a tile with your own example sentence. Mark it fuzzy or solid, and come back to the fuzzy ones.");
  const actions = grammarNode("div", "grammar-log-empty-actions");
  const fromDictionary = grammarButton("button grammar-button-primary", "Save from the dictionary", () => setGrammarMode("library"));
  fromDictionary.id = "grammarLogFromDictionary";
  const write = grammarButton("button grammar-button-outline", "Write one yourself", () => openGrammarEntry(null));
  write.id = "grammarLogWrite";
  actions.append(fromDictionary, write);
  empty.append(art, title, copy, actions);
  const sections = [empty];
  const done = lessons ? lessons.completedLessons().slice(0, 4) : [];
  if (done.length) {
    const firsts = grammarNode("section", "grammar-log-firsts");
    firsts.setAttribute("aria-labelledby", "grammarLogFirstsTitle");
    const head = grammarNode("h3", "grammar-group-title", "Good first ones to save");
    head.id = "grammarLogFirstsTitle";
    const list = grammarNode("div", "grammar-log-first-list");
    done.forEach((lesson) => {
      const point = n5Grammar.pointById(lesson.pointId);
      if (!point) return;
      const button = grammarButton("grammar-log-first", "", () => openGrammarEntry({
        pattern: point.pattern, example: point.example.japanese, note: point.meaning, source: "skoura-lesson", confidence: "fuzzy"
      }));
      const glyph = grammarNode("span", "grammar-log-first-glyph");
      glyph.dataset.colour = lesson.colour;
      glyph.lang = "ja";
      lessons.renderMarkup(glyph, lesson.glyph);
      button.append(glyph, grammarNode("span", "", `From Lesson ${lesson.position}`), grammarIcon("plus"));
      button.setAttribute("aria-label", `Save ${point.pattern} from Lesson ${lesson.position}`);
      list.append(button);
    });
    firsts.append(head, list, grammarNode("p", "grammar-group-note", "You've finished these lessons. Adding one opens it with the dictionary's example filled in, ready for your own."));
    sections.push(firsts);
  }
  return sections;
}

function renderGrammarLog() {
  const content = elements.grammarLogContent;
  const lessons = grammarLessonsApi(() => { if (grammarMode === "log") renderGrammarLog(); });
  if (!grammarEntries.length) {
    content.replaceChildren(...makeGrammarLogEmpty(lessons));
    return;
  }
  const fuzzy = grammarEntries.filter((entry) => entry.confidence === "fuzzy");
  const sections = [];
  const banner = grammarNode("section", "grammar-log-banner");
  banner.setAttribute("aria-labelledby", "grammarLogBannerTitle");
  const bannerCopy = grammarNode("div", "grammar-log-banner-copy");
  const chips = grammarNode("div", "grammar-log-banner-chips");
  chips.setAttribute("aria-hidden", "true");
  fuzzy.slice(0, 5).forEach((entry) => {
    const chip = grammarNode("span", "", entry.pattern);
    chip.lang = "ja";
    chips.append(chip);
  });
  const bannerTitle = grammarNode("h2", "", fuzzy.length
    ? `${fuzzy.length} ${fuzzy.length === 1 ? "pattern still feels" : "patterns still feel"} fuzzy`
    : "Everything in your log feels solid");
  bannerTitle.id = "grammarLogBannerTitle";
  bannerCopy.append(...(fuzzy.length ? [chips] : []), bannerTitle, grammarNode("p", "", fuzzy.length
    ? "Go through them one at a time and write a fresh example for each."
    : "Add a new pattern when you meet one, or mark one fuzzy again if it slips."));
  banner.append(bannerCopy);
  if (fuzzy.length) {
    const review = grammarButton("button grammar-button-highlight", "Review fuzzy ones", startFuzzyReview);
    review.id = "grammarLogReviewFuzzy";
    banner.append(review);
  }
  sections.push(banner);

  const bar = grammarNode("div", "grammar-log-bar");
  const searchLabel = grammarNode("label", "grammar-search");
  const search = grammarNode("input", "grammar-log-search");
  search.type = "search";
  search.placeholder = "Search patterns, examples or notes";
  search.setAttribute("aria-label", "Search my log");
  search.value = grammarSearchQuery;
  search.addEventListener("input", () => {
    grammarSearchQuery = search.value;
    renderGrammarResultList();
  });
  searchLabel.append(search);
  const filters = grammarNode("div", "grammar-segmented");
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Show");
  [["all", "All", grammarEntries.length], ["fuzzy", "Still fuzzy", fuzzy.length], ["solid", "Feels solid", grammarEntries.length - fuzzy.length]].forEach(([id, label, count]) => {
    const button = grammarButton("grammar-segment", "", () => { grammarLogFilter = id; grammarRedrawKeepingFocus(renderGrammarLog); });
    button.dataset.filter = id;
    button.dataset.focusKey = `log-filter-${id}`;
    button.setAttribute("aria-pressed", String(grammarLogFilter === id));
    button.append(label, grammarNode("span", "grammar-segment-count", String(count)));
    filters.append(button);
  });
  const add = grammarButton("button grammar-button-primary grammar-log-add", "", () => openGrammarEntry(null));
  add.append(grammarIcon("plus"), grammarNode("span", "", "Add a point"));
  bar.append(searchLabel, filters, add);
  sections.push(bar);

  const listWrap = grammarNode("div", "grammar-log-list");
  listWrap.id = "grammarResultList";
  sections.push(listWrap);
  content.replaceChildren(...sections);
  renderGrammarResultList();
}

function renderGrammarResultList() {
  const listWrap = document.querySelector("#grammarResultList");
  if (!listWrap) return;
  const lessons = grammarLessonsApi();
  const matches = grammarLog.searchEntries(grammarEntries, grammarSearchQuery)
    .filter((entry) => grammarLogFilter === "all" || entry.confidence === grammarLogFilter);
  if (!matches.length) {
    listWrap.replaceChildren(grammarNode("p", "grammar-log-none", "No grammar points match that search."));
    return;
  }
  listWrap.replaceChildren(...matches.map((entry) => makeGrammarLogCard(entry, { lessons })));
}

// ---- N5 Grammar Foundation dictionary ---------------------------------------

const GRAMMAR_LIBRARY_PAGE = 30;
let grammarLibraryCategory = "all";
let grammarLibraryQuery = "";
let grammarLibraryShow = "everything";
let grammarLibraryLimit = GRAMMAR_LIBRARY_PAGE;
let grammarDetailPointId = "";

const grammarLoggedPatterns = () => new Set(grammarEntries.map((entry) => grammarPatternCore(entry.pattern)));

// Only points from completed lessons appear, so the dictionary fills up as
// lessons are completed.
function grammarLearnedPoints(lessons) {
  const learned = new Set(lessons ? lessons.learnedPointIds() : []);
  return n5Grammar.POINTS.filter((point) => learned.has(point.id));
}

function renderGrammarLibraryNavigation(learned) {
  const sources = [
    { id: "all", label: "All", count: learned.length },
    ...n5Grammar.CATEGORIES.map((category) => ({ ...category, count: learned.filter((point) => point.categoryId === category.id).length }))
      .filter((category) => category.count > 0)
  ];
  elements.grammarLibraryCategories.replaceChildren(...sources.map((source) => {
    const button = grammarButton("grammar-library-category", "", () => {
      grammarLibraryCategory = source.id;
      grammarLibraryLimit = GRAMMAR_LIBRARY_PAGE;
      grammarRedrawKeepingFocus(renderGrammarLibrary);
    });
    button.dataset.focusKey = `library-category-${source.id}`;
    const active = source.id === grammarLibraryCategory;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
    button.append(grammarNode("span", "", source.label), grammarNode("span", "grammar-library-category-count", String(source.count)));
    return button;
  }));
}

function makeGrammarLibraryPoint(point, { lessons, logged }) {
  const button = grammarButton("grammar-library-point", "", () => openGrammarDetail(point.id));
  button.dataset.pointId = point.id;
  const lesson = lessons?.pointLesson(point.id) || null;
  const inLog = logged.has(grammarPatternCore(point.pattern));
  button.setAttribute("aria-label", `${point.pattern}: ${point.meaning}${lesson ? `, taught in Lesson ${lesson.position}` : ""}${inLog ? ", in your log" : ""}`);
  const side = grammarNode("span", "grammar-library-point-side");
  if (lesson) side.dataset.colour = lesson.colour;
  const pattern = grammarNode("strong", "grammar-library-point-pattern");
  pattern.lang = "ja";
  pattern.dataset.length = String(Math.min(4, [...grammarPatternCore(point.pattern)].length || 1));
  renderGrammarFurigana(pattern, point.furigana.pattern);
  side.append(pattern);
  const body = grammarNode("span", "grammar-library-point-body");
  const meaning = grammarNode("span", "grammar-library-point-meaning", point.meaning);
  const formation = grammarNode("span", "grammar-library-point-formation");
  renderGrammarFurigana(formation, point.furigana.formation);
  const where = grammarNode("span", "grammar-library-point-where", lesson ? `Lesson ${lesson.position}` : n5Grammar.categoryById(point.categoryId)?.label || "");
  if (lesson) where.dataset.colour = lesson.colour;
  body.append(meaning, formation, where);
  button.append(side, body);
  if (inLog) {
    const mark = grammarNode("span", "grammar-library-point-logged");
    mark.append(grammarIcon("bookmark"));
    button.append(mark);
  }
  return button;
}

function renderGrammarLibrary() {
  const lessons = grammarLessonsApi(() => { if (grammarMode === "library") renderGrammarLibrary(); });
  const learned = grammarLearnedPoints(lessons);
  if (grammarLibraryCategory !== "all" && !learned.some((point) => point.categoryId === grammarLibraryCategory)) grammarLibraryCategory = "all";
  const logged = grammarLoggedPatterns();
  const allowed = new Set(learned.map((point) => point.id));
  const points = n5Grammar.pointsForCategory(grammarLibraryCategory, grammarLibraryQuery)
    .filter((point) => allowed.has(point.id))
    .filter((point) => grammarLibraryShow !== "log" || logged.has(grammarPatternCore(point.pattern)));
  renderGrammarLibraryNavigation(learned);
  elements.grammarLibraryTotal.textContent = String(learned.length);
  elements.grammarLibraryDescription.replaceChildren();
  if (grammarLibraryQuery) {
    elements.grammarLibraryDescription.textContent = `${points.length} matching ${points.length === 1 ? "point" : "points"}.`;
  } else {
    const mark = grammarNode("span", "grammar-library-legend-mark");
    mark.append(grammarIcon("bookmark"));
    elements.grammarLibraryDescription.append(`Points from the lessons you've completed, ${learned.length} of ${n5Grammar.POINTS.length}. `, mark, " means it's in your log.");
  }
  elements.grammarLibraryFilters.replaceChildren(...[["everything", "Everything"], ["log", "In my log"]].map(([id, label]) => {
    const button = grammarButton("grammar-segment", label, () => {
      grammarLibraryShow = id;
      grammarLibraryLimit = GRAMMAR_LIBRARY_PAGE;
      grammarRedrawKeepingFocus(renderGrammarLibrary);
    });
    button.dataset.focusKey = `library-show-${id}`;
    button.setAttribute("aria-pressed", String(grammarLibraryShow === id));
    return button;
  }));

  if (!points.length) {
    const empty = grammarNode("div", "grammar-library-empty");
    if (!learned.length) {
      empty.append(grammarNode("strong", "", "Your dictionary fills up as you learn"),
        grammarNode("p", "", "Complete a lesson and the grammar it teaches appears here, ready to look up."),
        grammarButton("button grammar-button-primary", "Go to lessons", () => setGrammarMode("lessons")));
    } else {
      // A search that only finds points from lessons not yet done says so,
      // rather than that nothing matches.
      const ahead = grammarLibraryQuery && grammarLibraryShow !== "log"
        ? n5Grammar.pointsForCategory("all", grammarLibraryQuery).filter((point) => !allowed.has(point.id)).length
        : 0;
      if (ahead) {
        empty.append(grammarNode("strong", "", `Not in your dictionary yet`),
          grammarNode("p", "", `${ahead} ${ahead === 1 ? "point matches" : "points match"}, from lessons you haven't completed. Complete those lessons and they appear here.`));
      } else {
        empty.append(grammarNode("strong", "", "No grammar points found"), grammarNode("p", "", "Try a pattern, English meaning, formation, or example word."));
      }
    }
    elements.grammarLibraryPoints.replaceChildren(empty);
  } else {
    elements.grammarLibraryPoints.replaceChildren(...points.slice(0, grammarLibraryLimit).map((point) => makeGrammarLibraryPoint(point, { lessons, logged })));
  }
  const rest = points.length - grammarLibraryLimit;
  elements.grammarLibraryMore.hidden = rest <= 0;
  elements.grammarLibraryMore.textContent = `Show more (${Math.max(0, rest)})`;
  requestAnimationFrame(updateGrammarScrollbar);
}

// How it attaches, as chips: "Noun or な-adjective + だ".
function renderGrammarFormation(element, markup) {
  const parts = String(markup).split(" + ");
  const nodes = [];
  parts.forEach((part, index) => {
    if (index) nodes.push(grammarNode("span", "grammar-formation-join", "+"));
    part.split(" / ").forEach((option, optionIndex) => {
      if (optionIndex) nodes.push(grammarNode("span", "grammar-formation-or", "or"));
      const chip = grammarNode("span", "grammar-formation-chip");
      chip.lang = "ja";
      renderGrammarFurigana(chip, option);
      nodes.push(chip);
    });
  });
  element.replaceChildren(...nodes);
}

// Each guide's take on the point: a search of the video guides, and the
// written guides' grammar lists.
function grammarGuideLinks(point) {
  const core = grammarPatternCore(point.pattern);
  return [
    ["ToKini Andy", "Video", youtubeSearch(`ToKini Andy ${core} Japanese grammar`)],
    ["Cure Dolly", "Video", youtubeSearch(`Cure Dolly ${core}`)],
    ["Tae Kim's Guide", "Written", "https://guidetojapanese.org/learn/grammar"],
    ["JLPT Sensei", "More examples", "https://jlptsensei.com/jlpt-n5-grammar-list/"]
  ];
}

function openGrammarDetail(pointId) {
  const point = n5Grammar.pointById(pointId);
  if (!point) return;
  grammarDetailPointId = point.id;
  const category = n5Grammar.categoryById(point.categoryId);
  const existing = grammarEntries.find((entry) => grammarPatternCore(entry.pattern) === grammarPatternCore(point.pattern));

  elements.grammarDetailCategory.textContent = category?.label || n5Grammar.SYLLABUS_NAME;
  elements.grammarDetailNumber.textContent = `N5 · ${String(point.order).padStart(3, "0")}`;
  renderGrammarPatternTitle(elements.grammarDetailPattern, point.furigana.pattern);
  elements.grammarDetailPattern.dataset.length = String(Math.min(4, [...grammarPatternCore(point.pattern)].length || 1));
  elements.grammarDetailMeaning.textContent = point.meaning;
  const side = elements.grammarDetailDialog.querySelector(".grammar-detail-side");
  const taught = grammarLessonsApi()?.pointLesson(point.id);
  if (taught) side.dataset.colour = taught.colour;
  else delete side.dataset.colour;
  renderGrammarFormation(elements.grammarDetailFormation, point.furigana.formation);
  renderGrammarFurigana(elements.grammarDetailNote, point.furigana.note);
  renderGrammarFurigana(elements.grammarDetailJapanese, point.furigana.example);
  elements.grammarDetailEnglish.textContent = point.example.english;
  elements.grammarDetailGuides.replaceChildren(...grammarGuideLinks(point).map(([name, kind, url]) => {
    const link = grammarButton("grammar-detail-guide", "", () => openGrammarResource(url));
    const copy = grammarNode("span", "grammar-detail-guide-copy");
    copy.append(grammarNode("strong", "", name), grammarNode("span", "", kind));
    link.append(copy);
    link.setAttribute("aria-label", `${name}, ${kind}: opens in your browser`);
    return link;
  }));
  renderGrammarDetailRelated(point);
  elements.grammarDetailMoreExamples.replaceChildren();
  elements.grammarDetailLessons.hidden = true;
  elements.grammarDetailKanji.hidden = true;
  updateGrammarDetailLayout();
  renderGrammarDetailLessons(point.id);
  elements.grammarDetailLogState.hidden = !existing;
  if (existing) {
    elements.grammarDetailLogState.replaceChildren(grammarIcon("bookmark"), `In my log · ${existing.confidence === "solid" ? "feels solid" : "still fuzzy"}`);
  }
  elements.grammarDetailSave.textContent = existing ? "Open in my log" : "Save to my log";
  if (!elements.grammarDetailDialog.open) elements.grammarDetailDialog.showModal();
  fitGrammarPatternTitle();
  placeGrammarDetailGuides();
  requestAnimationFrame(() => elements.grammarDetailClose.focus());
}

// Points that are easy to confuse with each other. Each group is one teaching
// family; authored practice challenges add the contrasts they test.
const GRAMMAR_RELATED_GROUPS = [
  ["polite-masu", "polite-past"],
  ["kore", "sore", "are", "dore"],
  ["kono", "sono", "ano", "dono"],
  ["koko", "soko", "asoko", "doko"],
  ["kore", "kono", "koko"],
  ["sore", "sono", "soko"],
  ["are", "ano", "asoko"],
  ["dore", "dono", "doko"],
  ["topic-wa", "subject-ga"],
  ["copula-da", "copula-desu"],
  ["de-location", "ni-core"],
  ["kara-reason", "node-reason"],
  ["kedo", "ga-contrast", "keredomo"],
  ["ageru", "kureru", "morau"],
  ["mou", "mada"],
  ["suki", "kirai"],
  ["i-adjective", "na-adjective"],
  ["ga-aru", "ga-iru"],
  ["naze", "doushite", "nande"]
];

function grammarRelatedPointIds(pointId) {
  const related = [];
  const add = (id) => {
    if (id !== pointId && !related.includes(id) && n5Grammar.pointById(id)) related.push(id);
  };
  GRAMMAR_RELATED_GROUPS.filter((group) => group.includes(pointId)).forEach((group) => group.forEach(add));
  // Points taught together in one focused lesson (four points or fewer) are
  // related too; an overview lesson teaching a whole family would list it all.
  window.GrammarLessonsData?.LESSONS?.filter((lesson) => lesson.pointIds.includes(pointId) && lesson.pointIds.length <= 4)
    .forEach((lesson) => lesson.pointIds.forEach(add));
  return related.slice(0, 8);
}

function makeGrammarDetailLink(strongNode, detail) {
  const button = grammarButton("grammar-detail-link");
  const note = grammarNode("span", "", detail);
  button.append(strongNode, note);
  return button;
}

// An entry with no lessons and no related points has nothing for its right
// column, so it narrows to one column that fits its text.
function updateGrammarDetailLayout() {
  const empty = elements.grammarDetailLessons.hidden && elements.grammarDetailRelated.hidden;
  elements.grammarDetailDialog.classList.toggle("is-single-column", empty);
  fitGrammarPatternTitle();
  placeGrammarDetailGuides();
}

// The guide links go under whichever column is shorter, so an entry with
// many examples or many lessons usually fits the dialog without scrolling
// (a small window scrolls inside the entry).
function placeGrammarDetailGuides() {
  const guides = elements.grammarDetailGuides.closest(".grammar-detail-section");
  const [first, second] = elements.grammarDetailDialog.querySelectorAll(".grammar-detail-column");
  if (!guides || !first || !second) return;
  const sideBySide = getComputedStyle(first.parentElement).gridTemplateColumns.trim().split(/\s+/).length > 1;
  if (!sideBySide || !elements.grammarDetailDialog.open) {
    second.append(guides);
    return;
  }
  guides.remove();
  // Grid columns stretch to the same height, so measure where each one's
  // visible content ends instead.
  const contentBottom = (column) => [...column.children]
    .filter((child) => !child.hidden)
    .reduce((bottom, child) => Math.max(bottom, child.getBoundingClientRect().bottom), column.getBoundingClientRect().top + parseFloat(getComputedStyle(column).paddingTop));
  (contentBottom(first) <= contentBottom(second) ? first : second).append(guides);
}

function renderGrammarDetailRelated(point) {
  const lessons = grammarLessonsApi();
  const learned = new Set(lessons ? lessons.learnedPointIds() : []);
  const relatedIds = grammarRelatedPointIds(point.id).filter((id) => learned.has(id));
  elements.grammarDetailRelated.hidden = relatedIds.length === 0;
  elements.grammarDetailRelatedList.replaceChildren(...relatedIds.map((id) => {
    const related = n5Grammar.pointById(id);
    const pattern = grammarNode("strong");
    pattern.lang = "ja";
    renderGrammarFurigana(pattern, related.furigana.pattern);
    const lesson = lessons?.pointLesson(id);
    const button = makeGrammarDetailLink(pattern, lesson ? `${related.meaning} · Lesson ${lesson.position}` : related.meaning);
    if (lesson) button.dataset.colour = lesson.colour;
    button.dataset.pointId = related.id;
    button.addEventListener("click", () => openGrammarDetail(related.id));
    return button;
  }));
}

// Lessons and their examples load on demand, so this part of an entry fills
// in a moment after the rest.
async function renderGrammarDetailLessons(pointId) {
  let lessonsController = null;
  try {
    lessonsController = await ensureGrammarLessonsFeature();
  } catch {
    return;
  }
  if (grammarDetailPointId !== pointId || !lessonsController) return;
  // Lesson examples add to the entry's own example, without repeating it.
  // Sentences are compared as read, so 写真を撮る and しゃしんをとる count as
  // one. Two-line dialogues stay in their lessons; the entry lists the
  // shortest single lines, so it usually fits without scrolling.
  const asRead = (markup) => String(markup || "").replace(/\[([^|\]]+)\|([^\]]+)\]/g, "$2").replace(/[{}\s　。、！？!?.,]/g, "");
  const seen = new Set([asRead(n5Grammar.pointById(pointId)?.furigana.example)]);
  const examples = lessonsController.examplesForPoint(pointId).filter((example) => {
    const key = asRead(example.ja);
    if (seen.has(key) || example.plain.includes("\n")) return false;
    seen.add(key);
    return true;
  }).sort((left, right) => (left.plain.length + left.en.length) - (right.plain.length + right.en.length)).slice(0, 3);
  elements.grammarDetailMoreExamples.replaceChildren(...examples.map((example) => {
    const row = document.createElement("div");
    row.className = "grammar-detail-example-row";
    const japanese = document.createElement("p");
    japanese.lang = "ja";
    // Lesson key marks are left out: highlights belong to their lessons.
    lessonsController.renderMarkup(japanese, example.ja.replace(/[{}]/g, ""));
    const english = document.createElement("p");
    // A lesson may quote its translation; the dictionary lists it plainly.
    english.textContent = example.en.replace(/^"(.*)"$/, "$1");
    row.append(japanese, english);
    const listen = lessonsController.listenSlot?.(example.ja, example.say);
    if (listen) {
      row.classList.add("has-listen");
      row.append(listen);
    }
    return row;
  }));
  // The entry's own example can be heard too.
  const point = n5Grammar.pointById(pointId);
  const own = elements.grammarDetailJapanese.parentElement;
  own.querySelector(".grammar-listen-slot")?.remove();
  const ownListen = point && lessonsController.listenSlot?.(point.furigana.example, point.furigana.say);
  if (ownListen) {
    own.classList.add("has-listen");
    own.append(ownListen);
  }
  lessonsController.fillListenSlots?.(elements.grammarDetailDialog);
  const linked = lessonsController.lessonsForPoint(pointId);
  elements.grammarDetailLessons.hidden = linked.length === 0;
  updateGrammarDetailLayout();
  elements.grammarDetailLessonList.replaceChildren(...linked.map((lesson) => {
    const title = document.createElement("strong");
    lessonsController.renderMarkup(title, lesson.title);
    const state = lesson.unlocked ? (lesson.completed ? "Completed" : "Open") : "Locked";
    const button = makeGrammarDetailLink(title, `Lesson ${lesson.position} · ${state}`);
    button.dataset.lessonId = lesson.id;
    button.disabled = !lesson.unlocked;
    button.addEventListener("click", async () => {
      if (elements.grammarDetailDialog.open) elements.grammarDetailDialog.close();
      await setGrammarMode("lessons");
      lessonsController.openLesson(lesson.id);
    });
    return button;
  }));
  // The N5 course kanji this point's lessons write for the first time, up to
  // four, one row, so the entry still fits without scrolling. Each opens its
  // Kanji entry.
  const kanji = lessonsController.kanjiForPoint(pointId).filter((character) => KanjiSrs.levelOf(character) > 0).slice(0, 4);
  elements.grammarDetailKanji.hidden = kanji.length === 0;
  elements.grammarDetailKanjiList.replaceChildren(...kanji.map((character) => {
    const button = grammarButton("grammar-formation-chip", character);
    button.lang = "ja";
    button.dataset.detailKanji = character;
    button.setAttribute("aria-label", `${character}: open its Kanji entry, level ${KanjiSrs.levelOf(character)}`);
    button.addEventListener("click", () => {
      if (elements.grammarDetailDialog.open) elements.grammarDetailDialog.close();
      lessonsController.openKanjiEntry(character);
    });
    return button;
  }));
}

async function renderGrammarLessons() {
  elements.grammarLessonsPage.setAttribute("aria-busy", "true");
  try {
    const lessonsController = await ensureGrammarLessonsFeature();
    if (grammarMode === "lessons") lessonsController.render();
  } catch {
    const failure = document.createElement("p");
    failure.className = "grammar-lessons-empty";
    failure.textContent = "Lessons could not load. Restart Skoura and try again.";
    elements.grammarLessonsPage.replaceChildren(failure);
  } finally {
    elements.grammarLessonsPage.removeAttribute("aria-busy");
  }
  requestAnimationFrame(updateGrammarScrollbar);
}

function saveGrammarDetailToLog() {
  const point = n5Grammar.pointById(grammarDetailPointId);
  if (!point) return;
  // The same match the entry uses for "In my log", so "Open in my log" opens it.
  const existing = grammarEntries.find((entry) => grammarPatternCore(entry.pattern) === grammarPatternCore(point.pattern));
  if (elements.grammarDetailDialog.open) elements.grammarDetailDialog.close();
  openGrammarEntry(existing || {
    pattern: point.pattern,
    example: point.example.japanese,
    note: `${point.meaning}. ${point.note}`,
    source: "skoura-library",
    confidence: "fuzzy"
  });
}

let grammarMode = "lessons";

// Where the Lessons page was left: coming back from another tab (or another
// section) to the same unchanged page keeps it as it was, at the same place,
// instead of drawing it afresh at the top with its answered checks cleared.
let grammarLessonsPlace = null;
function rememberGrammarLessonsPlace() {
  if (grammarMode !== "lessons" || elements.grammarLessonsPage.hidden || !elements.grammarLessonsPage.childElementCount) return;
  const key = window.GrammarLessonsController?.placeKey?.();
  if (key) grammarLessonsPlace = { key, top: elements.grammarScroll.scrollTop };
}

function setGrammarMode(mode) {
  rememberGrammarLessonsPlace();
  grammarMode = ["lessons", "resources", "log", "library"].includes(mode) ? mode : "lessons";
  const views = [
    ["lessons", elements.grammarLessonsTab, elements.grammarLessonsPage],
    ["resources", elements.grammarResourcesTab, elements.grammarResourcesPage],
    ["log", elements.grammarLogTab, elements.grammarLogPage],
    ["library", elements.grammarLibraryTab, elements.grammarLibraryPage]
  ];
  views.forEach(([id, tab, page]) => {
    const active = grammarMode === id;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    page.hidden = !active;
  });
  let ready = null;
  const place = grammarLessonsPlace;
  const keep = grammarMode === "lessons" && place && elements.grammarLessonsPage.childElementCount
    && window.GrammarLessonsController?.placeKey?.() === place.key;
  if (keep) {
    elements.grammarScroll.scrollTop = place.top;
    requestAnimationFrame(updateGrammarScrollbar);
    return Promise.resolve();
  }
  if (grammarMode === "lessons") ready = renderGrammarLessons();
  else if (grammarMode === "resources") renderGrammarResources();
  else if (grammarMode === "log") renderGrammarLog();
  else renderGrammarLibrary();
  elements.grammarScroll.scrollTop = 0;
  requestAnimationFrame(updateGrammarScrollbar);
  return ready || Promise.resolve();
}

// Where from: one chip per source, chosen like radio buttons.
elements.grammarEntrySources.replaceChildren(...grammarLog.SOURCES.map((source) => {
  const chip = grammarButton("grammar-chip", source.label, () => setGrammarEntrySource(source.id));
  chip.dataset.source = source.id;
  chip.setAttribute("role", "radio");
  return chip;
}));
elements.grammarEntrySources.addEventListener("keydown", (event) => {
  if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(event.key)) return;
  const chips = [...elements.grammarEntrySources.querySelectorAll("[data-source]")];
  const index = chips.findIndex((chip) => chip.dataset.source === elements.grammarEntrySource.value);
  const next = chips[(index + (event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : chips.length - 1)) % chips.length];
  event.preventDefault();
  setGrammarEntrySource(next.dataset.source);
  next.focus();
});
[elements.grammarEntryPattern, elements.grammarEntryExample, elements.grammarEntryNote].forEach((field) => field.addEventListener("input", updateGrammarEntryPreview));
elements.grammarLibraryMore.addEventListener("click", () => {
  grammarLibraryLimit += GRAMMAR_LIBRARY_PAGE;
  renderGrammarLibrary();
});
elements.grammarKeyboardClose.addEventListener("click", () => elements.grammarKeyboardDialog.close());
elements.grammarKeyboardHelp.addEventListener("click", () => openGrammarResource("https://support.microsoft.com/en-us/windows/microsoft-japanese-ime-da40471d-6b91-4042-ae8b-713a96476916"));

elements.grammarResourcesTab.addEventListener("click", () => setGrammarMode("resources"));
elements.grammarLessonsTab.addEventListener("click", () => setGrammarMode("lessons"));
elements.grammarLogTab.addEventListener("click", () => setGrammarMode("log"));
elements.grammarLibraryTab.addEventListener("click", () => setGrammarMode("library"));
elements.grammarLibrarySearch.addEventListener("input", () => {
  grammarLibraryQuery = elements.grammarLibrarySearch.value.trim();
  grammarLibraryLimit = GRAMMAR_LIBRARY_PAGE;
  renderGrammarLibrary();
});
elements.grammarDetailClose.addEventListener("click", () => elements.grammarDetailDialog.close());
elements.grammarDetailSave.addEventListener("click", saveGrammarDetailToLog);
elements.grammarEntryFuzzy.addEventListener("click", () => setGrammarConfidence("fuzzy"));
elements.grammarEntrySolid.addEventListener("click", () => setGrammarConfidence("solid"));
elements.grammarEntryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!saveGrammarEntryFromDialog()) return;
  elements.grammarEntryDialog.close();
  if (grammarFuzzyQueue.length) reviewNextFuzzy();
});
elements.grammarEntryCancel.addEventListener("click", () => {
  editingGrammarId = null;
  grammarFuzzyQueue = [];
  elements.grammarEntryDialog.close();
});
function hideGrammarPatternError() {
  elements.grammarEntryPatternError.hidden = true;
  elements.grammarEntryPattern.removeAttribute("aria-describedby");
}

// Delete asks once: the first click turns the button into a confirmation.
function resetGrammarEntryDelete() {
  delete elements.grammarEntryDelete.dataset.confirm;
  elements.grammarEntryDelete.textContent = "Delete";
}
elements.grammarEntryDelete.addEventListener("click", () => {
  if (!elements.grammarEntryDelete.dataset.confirm) {
    elements.grammarEntryDelete.dataset.confirm = "true";
    elements.grammarEntryDelete.textContent = "Delete this point?";
    return;
  }
  resetGrammarEntryDelete();
  deleteGrammarEntry();
  elements.grammarEntryDialog.close();
});
elements.grammarEntryDialog.addEventListener("cancel", () => {
  editingGrammarId = null;
  grammarFuzzyQueue = [];
});
// The dialog hands focus back to the button that opened it. When the log was
// redrawn meanwhile (the fuzzy review's button goes once nothing is fuzzy),
// focus lands on My log's Review or Add button instead of the page.
elements.grammarEntryDialog.addEventListener("close", () => {
  requestAnimationFrame(() => {
    if (elements.grammarEntryDialog.open || grammarMode !== "log") return;
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    document.querySelector("#grammarLogReviewFuzzy, .grammar-log-add")?.focus({ preventScroll: true });
  });
});

registerRendererController("grammar", {
  elements: ownRendererElements({ prefixes: ["grammar"] }),
  render: () => setGrammarMode(grammarMode),
  activate: () => setGrammarMode(grammarMode),
  deactivate: () => rememberGrammarLessonsPlace()
});
