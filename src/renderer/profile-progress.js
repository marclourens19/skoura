// Profile: one page of stat cards laid out as Anki's Statistics screen lays
// out its own, every figure for the JLPT level being studied. Each card is a
// title, a line saying what it shows, a range switch where it has one, a
// chart, and a few figures under it. The figures come from profile-stats.js;
// nothing is estimated, and a card with nothing recorded yet says so.
const profileInsights = window.ProfileInsights;
const PROFILE_HEATMAP_WEEKS = 52;
// A day square is never drawn smaller than this, so a narrow window or large
// text shows fewer weeks rather than specks.
const PROFILE_HEATMAP_MIN_CELL = 10;
const PROFILE_SVG_NS = "http://www.w3.org/2000/svg";
let selectedProfileDate = null;

const profileNumber = new Intl.NumberFormat("en-GB");
const PROFILE_SECTION_NAMES = Object.freeze({ kana: "Kana", vocab: "Vocab", kanji: "Kanji", grammar: "Grammar" });
const PROFILE_STATE_NAMES = Object.freeze({ notStarted: "Not started", learning: "Learning", developing: "Developing", known: "Known" });
const PROFILE_RANGE_OPTIONS = Object.freeze([
  { id: "month", label: "Month" },
  { id: "quarter", label: "3 months" },
  { id: "year", label: "Year" }
]);

// What each card is showing; kept while the app is open.
const profileCardState = {
  due: "month",
  answers: "month",
  answersMeasure: "answers",
  speed: "month",
  speedSection: "all",
  hourly: "month",
  rightWrong: "month",
  learned: "month",
  stages: "vocab"
};
// The answer log's times, asked for once per visit (desktop app only).
let profileAnswerTimes = null;
let profileAnswerTimesRequest = null;
let profileAnswerTimesFailed = false;

function profileSvg(name, attributes = {}) {
  const node = document.createElementNS(PROFILE_SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
  return node;
}

function profileNode(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function profilePlural(count, word, plural = `${word}s`) {
  return `${profileNumber.format(count)} ${count === 1 ? word : plural}`;
}

function formatProfileStudyTime(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  const minutes = Math.round(total / 60);
  // A few seconds of study is still study: "< 1 min", never "0 min".
  if (total > 0 && minutes === 0) return "< 1 min";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${profileNumber.format(hours)} h ${rest} min` : `${profileNumber.format(hours)} h`;
}

// One formatter for each set of options: making one is slow, and Profile
// writes hundreds of dates a visit (the calendar, the charts' labels).
const profileFormats = new Map();
function profileDateFormat(options) {
  const key = JSON.stringify(options);
  if (!profileFormats.has(key)) profileFormats.set(key, new Intl.DateTimeFormat(undefined, options));
  return profileFormats.get(key);
}

function profileDateLabel(dateKey, options = {}) {
  if (!profileInsights.validDateKey(dateKey)) return "Unknown date";
  const [year, month, day] = dateKey.split("-").map(Number);
  return profileDateFormat({
    weekday: options.weekday || "short",
    day: "numeric",
    month: options.month || "short",
    ...(options.year ? { year: "numeric" } : {})
  }).format(new Date(year, month - 1, day, 12));
}

function profileMonthName(year, month, style = "short") {
  return profileDateFormat({ month: style }).format(new Date(year, month - 1, 1, 12));
}

const profilePercent = (rate) => (rate === null || rate === undefined ? "–" : `${Math.round(rate * 100)}%`);
const profileDecimal = (value) => (Math.round(value * 10) / 10).toLocaleString("en-GB", { maximumFractionDigits: 1 });

// ---- Where the figures come from ---------------------------------------------------

function profileStatsLevel() {
  return JlptLevel.normaliseLevel(selectedJlptLevel);
}

function profileLevelName(level) {
  return (typeof JLPT_LEVELS !== "undefined" && JLPT_LEVELS.find((entry) => entry.id === level)?.name) || JlptLevel.sjpName(level);
}

// Every levelled section's sessions under its id. Kanji's lesson and review
// days count as Kanji sessions.
function profileStatPractices() {
  const savedKanji = readRecord(KANJI_PRACTICE_KEY);
  const vocabSessions = vocabRuntimeReady && vocabData?.foundation
    ? vocabData.foundation.sessions
    : loadJson(VOCAB_PRACTICE_KEY, null)?.foundation?.sessions || [];
  return [
    { section: "kana", sessions: kanaHistory.sessions },
    { section: "vocab", sessions: vocabSessions },
    // The Skoura N5 deck: one session per day studied.
    { section: "vocab", sessions: vocabDeckSessions() },
    { section: "kanji", sessions: savedKanji?.sessions || [] },
    { section: "kanji", sessions: KanjiSrs.studyDays(savedKanjiSrs(savedKanji)) },
    { section: "grammar", sessions: grammarPracticeData.sessions }
  ];
}

// The daily snapshot with today measured now, so the counts never wait for
// the next write. Nothing is saved here.
function profileSnapshotNow(todayKey) {
  const saved = readRecord(STUDY_SNAPSHOT_KEY, StudySnapshot.normalise);
  try {
    return StudySnapshot.record(saved, { dateKey: todayKey, now: Date.now(), measured: measureStudySnapshot(todayKey) });
  } catch {
    return saved;
  }
}

// Every review waiting at the level: the Vocab deck's cards, and the Kanji
// course's kanji, radicals and the words whose readings it teaches. A Kanji
// course on holiday has none due.
function profileReviewDues(level) {
  const dues = [];
  const deck = JlptLevel.sectionsAt(level).includes("vocab") ? savedVocabDeck() : null;
  if (deck) dues.push(...VocabSrs.dues(deck));
  if (!JlptLevel.sectionsAt(level).includes("kanji")) return dues;
  const srs = savedKanjiSrs(readRecord(KANJI_PRACTICE_KEY));
  if (srs.vacationSince) return dues;
  return dues.concat(Object.entries(srs.items || {})
    .filter(([, record]) => record && record.stage > 0 && record.stage < 9 && Number(record.dueAt) > 0)
    .map(([id, record]) => ({ kind: id.startsWith("word:") ? "words" : id.startsWith("radical-") ? "radicals" : "kanji", dueAt: Number(record.dueAt) })));
}

function requestProfileAnswerTimes() {
  // Asked again on each visit; the last answer shows meanwhile.
  if (typeof window.desktop?.answerLogTimes !== "function" || profileAnswerTimesRequest) return;
  const now = Date.now();
  profileAnswerTimesRequest = window.desktop.answerLogTimes(now - ProfileStats.RANGES.year * 86400000, now + 60000)
    .then((result) => {
      profileAnswerTimesFailed = !result?.ok;
      profileAnswerTimes = result?.ok && Array.isArray(result.answers) ? result.answers : [];
    })
    .catch(() => {
      profileAnswerTimesFailed = true;
      profileAnswerTimes = [];
    })
    .finally(() => {
      profileAnswerTimesRequest = null;
      redrawProfileCard("profileSpeedCard");
    });
}

// Everything the cards read, gathered once per render.
let profileData = null;

function gatherProfileData() {
  const todayKey = localDateKey();
  const level = profileStatsLevel();
  const rows = ProfileStats.studyRows({ practices: profileStatPractices(), level });
  const snapshot = profileSnapshotNow(todayKey);
  const snapshots = StudySnapshot.rows(snapshot);
  // Where things stand today: the last row on or before today.
  const levelRow = snapshots.filter((entry) => entry.dateKey <= todayKey).at(-1)?.row.levels?.[level] || null;
  return { todayKey, now: Date.now(), level, rows, levelRow, snapshots, dues: profileReviewDues(level) };
}

// ---- Card parts --------------------------------------------------------------------

function makeProfileRange(name, options, current) {
  const group = profileNode("div", "kh-segmented");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", name);
  options.forEach((option) => {
    const on = option.id === current;
    const button = profileNode("button", "kh-segment", option.label);
    button.type = "button";
    button.dataset.profileOption = option.id;
    button.setAttribute("aria-pressed", String(on));
    group.append(button);
  });
  return group;
}

// A row of small figures under a chart: the name above, the value below.
function makeProfileFigures(rows) {
  const list = profileNode("dl", "profile-stat-figures");
  rows.filter(Boolean).forEach(([label, value]) => {
    const row = profileNode("div");
    row.append(profileNode("dt", "", label), profileNode("dd", "", value));
    list.append(row);
  });
  return list;
}

function makeProfileEmpty(text) {
  return profileNode("p", "kh-card-note", text);
}

// A card: title, what it shows, its switches, its body and its figures. The
// switches redraw only this card; `onOption` takes the switch's key and value.
function makeProfileCard({ id, title, description, controls = [], body, figures = null, wide = false, onOption = null }) {
  const card = profileNode("section", `kh-card profile-stat-card${wide ? ` is-${wide}` : ""}`);
  card.id = id;
  card.setAttribute("aria-labelledby", `${id}Title`);
  // The title and its line on the left, the card's switches on the right;
  // the switches drop under the title when the card is narrow.
  const head = profileNode("header", "profile-stat-head");
  const heading = profileNode("div", "profile-stat-heading");
  const titleNode = profileNode("h2", "kh-card-title", title);
  titleNode.id = `${id}Title`;
  heading.append(titleNode);
  if (description) heading.append(profileNode("p", "kh-card-note", description));
  head.append(heading);
  if (controls.length) {
    const row = profileNode("div", "profile-stat-controls");
    controls.forEach(({ key, node }) => {
      node.dataset.profileSwitch = key;
      row.append(node);
    });
    head.append(row);
  }
  card.append(head);
  card.append(body);
  if (figures) {
    figures.classList.add("kh-card-foot");
    card.append(figures);
  }
  if (onOption) {
    card.addEventListener("click", (event) => {
      const button = event.target.closest("[data-profile-option]");
      const group = button?.closest("[data-profile-switch]");
      if (!button || !group || button.getAttribute("aria-pressed") === "true") return;
      onOption(group.dataset.profileSwitch, button.dataset.profileOption);
      redrawProfileCard(id, `[data-profile-switch="${group.dataset.profileSwitch}"] [data-profile-option="${button.dataset.profileOption}"]`);
    });
  }
  return card;
}

const PROFILE_CARD_BUILDERS = {};

function redrawProfileCard(id, focusSelector) {
  const card = document.getElementById(id);
  if (!card || !profileData || !PROFILE_CARD_BUILDERS[id]) return;
  const focused = document.activeElement;
  if (!focusSelector && card.contains(focused)) {
    const option = focused.dataset.profileOption;
    const group = focused.closest("[data-profile-switch]")?.dataset.profileSwitch;
    if (option && group) focusSelector = `[data-profile-switch="${group}"] [data-profile-option="${option}"]`;
    else if (focused.dataset.profileDate) focusSelector = '[data-profile-date][aria-selected="true"]';
  }
  const fresh = PROFILE_CARD_BUILDERS[id](profileData);
  card.replaceWith(fresh);
  if (focusSelector) fresh.querySelector(focusSelector)?.focus({ preventScroll: true });
  requestAnimationFrame(updateProfileScrollbar);
}

// ---- Charts ------------------------------------------------------------------------
// Thin bars from a shared baseline, a few light grid lines, a legend when
// there is more than one series, and a tooltip for each bar on hover.

function profileNiceMax(value) {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((factor) => factor * magnitude >= value / 4) * magnitude;
  return Math.ceil(value / step) * step;
}

// A bar of `height` whose top corners are rounded when it is wide enough.
function profileBarPath(x, y, width, height, rounded) {
  const radius = rounded ? Math.min(4, width / 2, height) : 0;
  if (!radius) return `M${x},${y + height}V${y}H${x + width}V${y + height}Z`;
  return `M${x},${y + height}V${y + radius}Q${x},${y} ${x + radius},${y}H${x + width - radius}Q${x + width},${y} ${x + width},${y + radius}V${y + height}Z`;
}

//   labels: one per bar ("" for no tick)
//   series: [{ id, label, values }] stacked bottom up, coloured by id
//   tip(index): the tooltip line for a bar
function makeProfileBarChart({ labels, series, tip, summary, height = 190, axisNote = "", legend = true }) {
  const width = 460;
  const pad = { left: 40, right: 10, top: 12, bottom: 26 };
  const count = labels.length;
  const totals = labels.map((_, index) => series.reduce((total, row) => total + (row.values[index] || 0), 0));
  const top = profileNiceMax(Math.max(0, ...totals));
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const slot = plotWidth / Math.max(1, count);
  const barWidth = Math.max(1, Math.min(22, slot * (slot >= 6 ? 0.66 : 0.9)));
  const y = (value) => pad.top + plotHeight * (1 - value / top);

  const svg = profileSvg("svg", { class: "profile-chart-svg", viewBox: `0 0 ${width} ${height}`, "aria-hidden": "true" });
  [0, top / 2, top].forEach((value) => {
    svg.append(profileSvg("line", { class: `profile-chart-grid${value === 0 ? " is-base" : ""}`, x1: pad.left, x2: width - pad.right, y1: y(value), y2: y(value) }));
    const label = profileSvg("text", { class: "profile-chart-axis", x: pad.left - 8, y: y(value) + 4, "text-anchor": "end" });
    label.textContent = profileNumber.format(Math.round(value * 10) / 10);
    svg.append(label);
  });
  const rounded = barWidth >= 6;
  labels.forEach((label, index) => {
    const x = pad.left + slot * index + (slot - barWidth) / 2;
    let base = 0;
    const filled = series.filter((row) => row.values[index] > 0);
    filled.forEach((row, rowIndex) => {
      const value = row.values[index];
      const yTop = y(base + value);
      const barHeight = y(base) - yTop;
      // A 2 px gap of the card's colour between stacked parts.
      const gap = rowIndex > 0 && barHeight > 3 && rounded ? 2 : 0;
      svg.append(profileSvg("path", {
        class: `profile-bar is-${row.id}`,
        d: profileBarPath(x, yTop, barWidth, Math.max(0.5, barHeight - gap), rounded && rowIndex === filled.length - 1)
      }));
      base += value;
    });
    if (label) {
      // A label near either end is pinned to the bar's edge so it stays
      // inside the chart.
      const centre = x + barWidth / 2;
      const anchor = centre + 20 > width ? "end" : centre - 20 < pad.left ? "start" : "middle";
      const text = profileSvg("text", {
        class: "profile-chart-axis",
        x: anchor === "end" ? x + barWidth : anchor === "start" ? x : centre,
        y: height - 8,
        "text-anchor": anchor
      });
      text.textContent = label;
      svg.append(text);
    }
    // The hover target is the whole column, wider than the bar.
    const hit = profileSvg("rect", { class: "profile-chart-hit", x: pad.left + slot * index, y: pad.top, width: slot, height: plotHeight });
    hit.dataset.tip = tip(index);
    svg.append(hit);
  });

  const wrap = profileNode("div", "profile-chart");
  wrap.setAttribute("role", "img");
  wrap.setAttribute("aria-label", summary);
  wrap.append(svg);
  if (axisNote) wrap.append(profileNode("p", "profile-chart-note", axisNote));
  if (legend && series.length > 1) wrap.append(makeProfileLegend(series.map((row) => ({ id: row.id, label: row.label }))));
  attachProfileTooltip(wrap);
  return wrap;
}

function makeProfileLegend(items) {
  const legend = profileNode("ul", "profile-legend");
  legend.setAttribute("aria-hidden", "true");
  items.forEach((item) => {
    const entry = profileNode("li");
    entry.append(profileNode("i", `profile-swatch is-${item.id}`), document.createTextNode(item.label));
    legend.append(entry);
  });
  return legend;
}

function attachProfileTooltip(wrap) {
  const tip = profileNode("div", "profile-tip");
  tip.hidden = true;
  wrap.append(tip);
  wrap.addEventListener("pointermove", (event) => {
    const target = event.target.closest("[data-tip]");
    if (!target) { tip.hidden = true; return; }
    tip.textContent = target.dataset.tip;
    tip.hidden = false;
    const box = wrap.getBoundingClientRect();
    tip.style.maxWidth = `${Math.floor(Math.min(260, box.width))}px`;
    // Measured at the left edge, so the width never depends on where it last sat.
    tip.style.left = "0px";
    const half = tip.offsetWidth / 2;
    tip.style.left = `${Math.min(box.width - half, Math.max(half, event.clientX - box.left))}px`;
    const cursorY = event.clientY - box.top;
    tip.style.top = `${cursorY >= tip.offsetHeight + 12 ? cursorY - tip.offsetHeight - 12 : cursorY + 16}px`;
  });
  wrap.addEventListener("pointerleave", () => { tip.hidden = true; });
}

// Daily values grouped into weeks for a year, so bars stay readable.
function profileGroupDays(keys, seriesValues, days) {
  const size = days > 91 ? 7 : 1;
  const groups = [];
  for (let end = keys.length; end > 0; end -= size) groups.unshift({ start: Math.max(0, end - size), end });
  return {
    size,
    groups: groups.map(({ start, end }) => ({
      from: keys[start],
      to: keys[end - 1],
      values: Object.fromEntries(Object.entries(seriesValues).map(([id, values]) => [id, values.slice(start, end).reduce((total, value) => total + value, 0)])),
      daysAgo: keys.length - end
    }))
  };
}

function profilePeriodLabel(group, size) {
  return size === 1
    ? profileDateLabel(group.to, { weekday: "short" })
    : `${profileDateLabel(group.from, { weekday: "short" })} to ${profileDateLabel(group.to, { weekday: "short" })}`;
}

const profileShortDate = (dateKey) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  return profileDateFormat({ day: "numeric", month: "short" }).format(new Date(year, month - 1, day, 12));
};

// Dates under the bars: "Today" at today's end and a date every week or so
// back from it (or forward, for days to come).
function profileDateTicks(grouped, { ahead = false } = {}) {
  const count = grouped.groups.length;
  const step = grouped.size === 1 ? (count > 40 ? 14 : 7) : 8;
  return grouped.groups.map((group, index) => {
    const fromToday = ahead ? index : count - 1 - index;
    if (fromToday % step) return "";
    if (fromToday === 0) return "Today";
    return profileShortDate(ahead ? group.from : group.to);
  });
}

// ---- The cards ---------------------------------------------------------------------

PROFILE_CARD_BUILDERS.profileTodayCard = function makeProfileTodayCard(data) {
  const today = ProfileStats.today(data.rows, data.todayKey);
  if (!today.answers && !today.seconds) {
    const message = today.sessions ? "Study recorded today without answer counts or study time." : "Nothing studied yet today. Your answers and time show here as you study.";
    return makeProfileCard({ id: "profileTodayCard", title: "Today", body: makeProfileEmpty(message), wide: "full" });
  }
  // Four headline figures, then each section studied today.
  const body = profileNode("div", "profile-today");
  const tiles = profileNode("dl", "profile-today-tiles");
  [
    [profileNumber.format(today.answers), today.answers === 1 ? "answer" : "answers"],
    [today.seconds ? formatProfileStudyTime(today.seconds) : "–", "studied"],
    [today.answers ? profilePercent(today.accuracy) : "–", "right"],
    [today.answers && today.seconds ? `${profileDecimal(today.seconds / today.answers)} s` : "–", "per answer"]
  ].forEach(([value, label]) => {
    const tile = profileNode("div", "profile-today-tile");
    tile.append(profileNode("dd", "", value), profileNode("dt", "", label));
    tiles.append(tile);
  });
  body.append(tiles);
  const list = profileNode("ul", "profile-today-sections");
  ProfileStats.SECTIONS.forEach((section) => {
    const row = today.sections[section];
    if (!row.answers && !row.seconds) return;
    const item = profileNode("li");
    item.append(profileNode("i", `profile-swatch is-${section}`), profileNode("strong", "", PROFILE_SECTION_NAMES[section]),
      profileNode("span", "", row.answers
        ? `${profilePlural(row.answers, "answer")}, ${profilePercent(row.correct / row.answers)} right`
        : formatProfileStudyTime(row.seconds)));
    list.append(item);
  });
  body.append(list);
  return makeProfileCard({ id: "profileTodayCard", title: "Today", body, wide: "full" });
};

PROFILE_CARD_BUILDERS.profileDueCard = function makeProfileDueCard(data) {
  const days = ProfileStats.RANGES[profileCardState.due];
  const due = ProfileStats.futureDue(data.dues, data.now, days);
  // Stacked by section, in the section colours Study activity uses: Vocab
  // deck cards, and the Kanji course's radicals, kanji and words.
  const kindNames = { vocab: "Vocab words", radicals: "radicals", kanji: "kanji", words: "kanji words" };
  const keys = Array.from({ length: days }, (_, index) => profileInsights.shiftDateKey(data.todayKey, index));
  const byKind = Object.fromEntries(Object.keys(kindNames).map((kind) => [kind, due.days.map((day) => day.kinds[kind] || 0)]));
  const kanjiCourse = due.days.map((day) => (day.kinds.radicals || 0) + (day.kinds.kanji || 0) + (day.kinds.words || 0));
  const grouped = profileGroupDays(keys, { all: due.days.map((day) => day.total), kanjiCourse, ...byKind }, days);
  const series = [
    { id: "vocab", label: "Vocab", values: grouped.groups.map((group) => group.values.vocab) },
    { id: "kanji", label: "Kanji", values: grouped.groups.map((group) => group.values.kanjiCourse) }
  ].filter((row) => row.values.some(Boolean));
  const body = due.total || due.backlog
    ? makeProfileBarChart({
      labels: profileDateTicks(grouped, { ahead: true }),
      series: series.length ? series : [{ id: "single", label: "Reviews", values: grouped.groups.map(() => 0) }],
      summary: `Reviews due over the next ${days} days: ${profilePlural(due.total, "review")}, ${profileNumber.format(due.backlog)} due now.`,
      tip: (index) => {
        const group = grouped.groups[index];
        const when = grouped.size === 1 ? (index === 0 ? "Later today" : index === 1 ? "Tomorrow" : profileDateLabel(group.to)) : `${profileDateLabel(group.from)} to ${profileDateLabel(group.to)}`;
        const parts = Object.keys(kindNames).filter((kind) => group.values[kind]).map((kind) => `${group.values[kind]} ${kindNames[kind]}`);
        return `${when}: ${profilePlural(group.values.all, "review")}${parts.length ? ` (${parts.join(", ")})` : ""}`;
      },
    })
    : makeProfileEmpty(data.dues.length
      ? `No reviews due in the next ${days} days.`
      : "Reviews appear here once you have studied your first Vocab card or Kanji lesson.");
  const figures = due.total || due.backlog ? makeProfileFigures([
    ["Due now", profileNumber.format(due.backlog)],
    ["Due tomorrow", profileNumber.format(due.dueTomorrow)],
    [`Due in ${days} days`, profileNumber.format(due.total)],
    ["Reviews a day", profileDecimal(due.average)]
  ]) : null;
  return makeProfileCard({
    id: "profileDueCard",
    title: "Upcoming reviews",
    description: "Reviews scheduled in the Vocab deck and the Kanji course.",
    controls: [{ key: "due", node: makeProfileRange("Future due range", PROFILE_RANGE_OPTIONS, profileCardState.due) }],
    body,
    figures,
    onOption: (key, value) => { profileCardState[key] = value; }
  });
};

// ---- Calendar ----------------------------------------------------------------------

function profileDayFiguresText(figures) {
  if (!figures?.records) return "no study recorded";
  const parts = [`${profileNumber.format(figures.minutes)} ${figures.minutes === 1 ? "minute" : "minutes"}`];
  if (figures.answers) parts.push(profilePlural(figures.answers, "answer"), `${Math.round(figures.correct / figures.answers * 100)}% correct`);
  else parts.push(profilePlural(figures.records, "study record"));
  return parts.join(", ");
}

function makeProfileHeatmap(calendar) {
  const wrap = profileNode("div", "profile-heatmap");
  wrap.style.setProperty("--profile-weeks", String(calendar.columns.length));
  const months = profileNode("div", "profile-heatmap-months");
  months.setAttribute("aria-hidden", "true");
  calendar.monthStarts.forEach((start) => {
    const label = profileNode("span", "", profileMonthName(start.year, start.month));
    const span = Math.min(4, calendar.columns.length - start.column);
    label.style.gridColumn = `${start.column + 2} / span ${span}`;
    if (span < 3) label.classList.add("is-end");
    months.append(label);
  });

  const grid = profileNode("div", "profile-heatmap-grid");
  grid.id = "profileHeatmap";
  grid.setAttribute("role", "grid");
  grid.setAttribute("aria-label", "Minutes studied by day. Use the arrow keys to move between days.");
  grid.setAttribute("aria-rowcount", "7");
  grid.setAttribute("aria-colcount", String(calendar.columns.length));
  const weekdayNames = ["Mon", "", "Wed", "", "Fri", "", ""];
  for (let day = 0; day < 7; day += 1) {
    const row = profileNode("div", "profile-heatmap-row");
    row.setAttribute("role", "row");
    const weekday = profileNode("span", "profile-heatmap-weekday", weekdayNames[day]);
    weekday.setAttribute("aria-hidden", "true");
    row.append(weekday);
    calendar.columns.forEach((column) => {
      const cell = column[day];
      if (cell.future) {
        const blank = profileNode("span", "profile-heat-cell is-future");
        blank.setAttribute("role", "gridcell");
        row.append(blank);
        return;
      }
      const button = profileNode("button", "profile-heat-cell");
      button.type = "button";
      button.setAttribute("role", "gridcell");
      button.dataset.profileDate = cell.dateKey;
      button.dataset.level = String(cell.level);
      const label = `${profileDateLabel(cell.dateKey, { weekday: "long", month: "long", year: true })}: ${profileDayFiguresText(cell.figures)}`;
      button.setAttribute("aria-label", label);
      button.dataset.tip = label;
      const selected = cell.dateKey === selectedProfileDate;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      if (cell.dateKey === calendar.endKey) button.setAttribute("aria-current", "date");
      row.append(button);
    });
    grid.append(row);
  }

  wrap.append(months, grid);
  return wrap;
}

function makeProfileHeatmapLegend() {
  const legend = profileNode("div", "profile-heatmap-legend");
  legend.setAttribute("aria-hidden", "true");
  legend.append(profileNode("span", "", "Less"));
  [0, 1, 2, 3, 4].forEach((level) => {
    const swatch = profileNode("span", "profile-heat-swatch");
    swatch.dataset.level = String(level);
    legend.append(swatch);
  });
  legend.append(profileNode("span", "", "More"));
  return legend;
}

let profileCalendarDays = new Map();

// Profile's width, kept as it changes: measuring it while Profile is being
// drawn made the browser lay the page out at once. While Profile is away it
// can't be measured, so the room beside it (the window's width less
// Profile's, which reading costs no layout) is kept too: a window resized or
// zoomed meanwhile then gives Profile's new width at once. If that guess is
// off (the layout changed), the calendar is drawn again with as many weeks
// as fit, before the page is shown.
let profileScrollWidth = 0;
let profileScrollBeside = 0;
new ResizeObserver(() => {
  const width = elements.profileScroll.clientWidth;
  if (!width) return;
  const changed = width !== profileScrollWidth;
  profileScrollWidth = width;
  profileScrollBeside = window.innerWidth - width;
  if (changed && !elements.profileView.hidden && profileHeatmapNeedsRedraw()) redrawProfileCard("profileCalendarCard");
}).observe(elements.profileScroll);

// As many weeks as fit at the smallest readable square: a year on a wide
// window, at least a quarter on the narrowest.
function profileHeatmapWeeks() {
  const width = profileScrollWidth ? window.innerWidth - profileScrollBeside : elements.profileScroll.clientWidth;
  if (!width) return PROFILE_HEATMAP_WEEKS;
  // The card's padding and border, and the weekday column.
  const room = width - 46 - 32;
  return Math.max(13, Math.min(PROFILE_HEATMAP_WEEKS, Math.floor((room + 3) / (PROFILE_HEATMAP_MIN_CELL + 3))));
}

function profileHeatmapNeedsRedraw() {
  const grid = document.querySelector("#profileHeatmap");
  return Boolean(grid) && Number(grid.getAttribute("aria-colcount")) !== profileHeatmapWeeks();
}

function profileDayText(dateKey) {
  return `${profileDateLabel(dateKey, { weekday: "long", month: "long" })}: ${profileDayFiguresText(profileCalendarDays.get(dateKey))}.`;
}

function selectProfileDate(dateKey, { focus = false } = {}) {
  const grid = document.querySelector("#profileHeatmap");
  const target = grid?.querySelector(`[data-profile-date="${dateKey}"]`);
  if (!target) return;
  selectedProfileDate = dateKey;
  grid.querySelectorAll("[data-profile-date]").forEach((cell) => {
    const selected = cell === target;
    cell.setAttribute("aria-selected", String(selected));
    cell.tabIndex = selected ? 0 : -1;
  });
  const line = document.querySelector("#profileDayDetail");
  if (line) line.textContent = profileDayText(dateKey);
  if (focus) target.focus();
}

function handleProfileHeatmapKeydown(event) {
  const cell = event.target.closest("#profileHeatmap [data-profile-date]");
  if (!cell) return;
  const cells = [...cell.closest("#profileHeatmap").querySelectorAll("[data-profile-date]")]
    .map((node) => node.dataset.profileDate).sort();
  const steps = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
  let target;
  if (event.key in steps) target = profileInsights.shiftDateKey(cell.dataset.profileDate, steps[event.key]);
  else if (event.key === "Home") target = cells[0];
  else if (event.key === "End") target = cells.at(-1);
  else return;
  event.preventDefault();
  if (target < cells[0]) target = cells[0];
  if (target > cells.at(-1)) target = cells.at(-1);
  selectProfileDate(target, { focus: true });
}

PROFILE_CARD_BUILDERS.profileCalendarCard = function makeProfileCalendarCard(data) {
  profileCalendarDays = ProfileCalendar.dayTotals({ practices: profileStatPractices(), level: data.level });
  const calendar = ProfileCalendar.calendar(profileCalendarDays, data.todayKey, { weeks: profileHeatmapWeeks(), metric: "minutes" });
  const visible = calendar.columns.flat().filter((cell) => !cell.future).map((cell) => cell.dateKey);
  if (!visible.includes(selectedProfileDate)) {
    selectedProfileDate = profileCalendarDays.get(data.todayKey)?.records
      ? data.todayKey
      : visible.filter((key) => profileCalendarDays.get(key)?.records).sort().at(-1) || data.todayKey;
  }
  const body = profileNode("div", "profile-calendar");
  const heatmap = makeProfileHeatmap(calendar);
  attachProfileTooltip(heatmap);
  const line = profileNode("p", "profile-day-detail", profileDayText(selectedProfileDate));
  line.id = "profileDayDetail";
  line.setAttribute("aria-live", "polite");
  // The chosen day's figures on the left, the key on the right.
  const foot = profileNode("div", "profile-calendar-foot");
  foot.append(line, makeProfileHeatmapLegend());
  heatmap.append(foot);
  body.append(heatmap);
  return makeProfileCard({
    id: "profileCalendarCard",
    title: "Calendar",
    description: calendar.activeDays
      ? `You studied ${data.level} on ${calendar.activeDays} of the ${calendar.totalDays} days shown.`
      : `No study recorded in the last ${calendar.totalDays} days.`,
    body,
    wide: "full"
  });
};

// ---- Answers per day ---------------------------------------------------------------

PROFILE_CARD_BUILDERS.profileAnswersCard = function makeProfileAnswersCard(data) {
  const days = ProfileStats.RANGES[profileCardState.answers];
  const minutes = profileCardState.answersMeasure === "minutes";
  const daily = ProfileStats.daily(data.rows, data.todayKey, days, minutes ? "minutes" : "answers");
  const grouped = profileGroupDays(daily.keys, daily.series, days);
  const series = ProfileStats.SECTIONS.map((section) => ({ id: section, label: PROFILE_SECTION_NAMES[section], values: grouped.groups.map((group) => group.values[section]) }));
  const unit = minutes ? "minute" : "answer";
  const body = daily.total
    ? makeProfileBarChart({
      labels: profileDateTicks(grouped),
      series,
      summary: `${minutes ? "Minutes studied" : "Answers"} per ${grouped.size === 1 ? "day" : "week"} over the last ${days} days, by section: ${profilePlural(daily.total, unit)} in all.`,
      tip: (index) => {
        const parts = series.filter((row) => row.values[index]).map((row) => `${row.label} ${profileNumber.format(row.values[index])}`);
        return `${profilePeriodLabel(grouped.groups[index], grouped.size)}: ${parts.length ? parts.join(", ") : `no ${unit}s`}`;
      },
    })
    : makeProfileEmpty(`No ${minutes ? "study time" : "answers"} in the last ${days} days. Study a Vocab card, a Kana round, a Kanji lesson or a Grammar lesson and it shows here.`);
  const figures = daily.total ? makeProfileFigures([
    ["Days studied", `${daily.daysStudied} of ${days}`],
    [minutes ? "Total study time" : "Total answers", minutes ? formatProfileStudyTime(daily.total * 60) : profileNumber.format(daily.total)],
    ["Daily average", minutes ? formatProfileStudyTime(daily.averagePeriod * 60) : profileDecimal(daily.averagePeriod)],
    ["Average on study days", minutes ? formatProfileStudyTime(daily.averageStudied * 60) : profileDecimal(daily.averageStudied)]
  ]) : null;
  return makeProfileCard({
    id: "profileAnswersCard",
    title: "Study activity",
    description: minutes ? "Study time by section." : "Answers by section.",
    controls: [
      { key: "answersMeasure", node: makeProfileRange("Show answers or time", [{ id: "answers", label: "Answers" }, { id: "minutes", label: "Time" }], profileCardState.answersMeasure) },
      { key: "answers", node: makeProfileRange("Answers range", PROFILE_RANGE_OPTIONS, profileCardState.answers) }
    ],
    body,
    figures,
    onOption: (key, value) => { profileCardState[key] = value; }
  });
};

// ---- Item counts -------------------------------------------------------------------

// One bar per section from Not started (the empty track) to Known (darkest),
// and the whole level's figures under them.
const PROFILE_STATES_DRAWN = Object.freeze(["known", "developing", "learning"]);

function makeProfileStateRow(name, counts, { section = "", total = false } = {}) {
  const all = ProfileStats.STATES.reduce((sum, state) => sum + counts[state], 0);
  const item = profileNode("li", `profile-state-row${total ? " is-total" : ""}`);
  if (section) item.dataset.section = section;
  const head = profileNode("div", "profile-state-head");
  head.append(profileNode("span", "profile-state-name", name),
    profileNode("span", "profile-state-figure", `${profileNumber.format(counts.known)} known of ${profileNumber.format(all)}`));
  const track = profileNode("div", "profile-state-track");
  PROFILE_STATES_DRAWN.forEach((state) => {
    if (!counts[state]) return;
    const part = profileNode("span", `profile-state-part is-${state}`);
    part.style.width = `${counts[state] / all * 100}%`;
    part.dataset.tip = `${name}, ${PROFILE_STATE_NAMES[state].toLowerCase()}: ${profileNumber.format(counts[state])} (${profilePercent(counts[state] / all)})`;
    track.append(part);
  });
  track.dataset.tip = `${name}: ${ProfileStats.STATES.map((state) => `${profileNumber.format(counts[state])} ${PROFILE_STATE_NAMES[state].toLowerCase()}`).join(", ")}`;
  item.setAttribute("aria-label", `${name}: ${ProfileStats.STATES.map((state) => `${PROFILE_STATE_NAMES[state]} ${profileNumber.format(counts[state])}`).join(", ")}`);
  item.append(head, track);
  return item;
}

PROFILE_CARD_BUILDERS.profileCountsCard = function makeProfileCountsCard(data) {
  const states = ProfileStats.itemStates(data.levelRow);
  const sections = ProfileStats.SECTIONS.filter((section) => states.sections[section]);
  const total = states.all ? ProfileStats.STATES.reduce((sum, state) => sum + states.all[state], 0) : 0;
  const body = profileNode("div", "profile-counts");
  let figures = null;
  if (!total) {
    body.append(makeProfileEmpty(`The ${data.level} items appear here once each section has loaded.`));
  } else {
    const list = profileNode("ul", "profile-state-list");
    sections.forEach((section) => list.append(makeProfileStateRow(PROFILE_SECTION_NAMES[section], states.sections[section], { section })));
    if (sections.length > 1) list.append(makeProfileStateRow(`All ${data.level}`, states.all, { total: true }));
    body.append(list, makeProfileLegend(ProfileStats.STATES.slice().reverse().map((state) => ({ id: state, label: PROFILE_STATE_NAMES[state] }))));
    attachProfileTooltip(body);
    figures = makeProfileFigures([...ProfileStats.STATES].reverse().map((state) => [
      `${PROFILE_STATE_NAMES[state]} · ${profilePercent(states.all[state] / total)}`,
      profileNumber.format(states.all[state])
    ]));
  }
  return makeProfileCard({
    id: "profileCountsCard",
    title: "Items by progress",
    description: "Learning status by subject.",
    body,
    figures
  });
};

// ---- Kanji stages ------------------------------------------------------------------

const PROFILE_STAGE_NUMERALS = Object.freeze(["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "Done"]);

const PROFILE_DECK_STAGES = Object.freeze([["learning", "Learning"], ["young", "Young"], ["mature", "Mature"], ["known", "Known"]]);

function makeProfileKanjiStages(data) {
  const kanji = data.levelRow?.kanji;
  const stages = Array.isArray(kanji?.stages) ? kanji.stages : [];
  const values = PROFILE_STAGE_NUMERALS.slice(1).map((_, index) => Number(stages[index + 1]) || 0);
  const started = values.reduce((total, value) => total + value, 0);
  const body = started
    ? makeProfileBarChart({
      labels: PROFILE_STAGE_NUMERALS.slice(1),
      series: [{ id: "kanji", label: "Kanji", values }],
      summary: `Kanji by stage: ${values.map((value, index) => `${KanjiSrs.stageName(index + 1)} ${value}`).join(", ")}.`,
      tip: (index) => `${KanjiSrs.stageName(index + 1)}: ${profilePlural(values[index], "kanji", "kanji")}`,
      axisNote: "Stage"
    })
    : makeProfileEmpty("Your kanji appear here by stage once you take your first lesson in Kanji.");
  const figures = kanji ? makeProfileFigures([
    ["Known (stage V and up)", `${profileNumber.format(Number(kanji.known) || 0)} of ${profileNumber.format(Number(kanji.total) || 0)}`],
    ["Still learning", profileNumber.format(started - (Number(kanji.known) || 0))],
    ["Not started", profileNumber.format(Number(stages[0]) || 0)]
  ]) : null;
  return { body, figures, description: "Started kanji by review stage." };
}

// The deck's studied words by stage, each bar in its stage's colour as on
// Vocab Home (new words are counted under the chart, not drawn).
function makeProfileVocabStages(data) {
  const vocab = data.levelRow?.vocab;
  const staged = vocab ? ["new", "learning", "young", "mature", "known"].reduce((sum, key) => sum + (vocab[key] || 0), 0) : 0;
  if (!vocab || !staged) {
    return { body: makeProfileEmpty("Your Vocab deck's words appear here by stage once you study your first card."), figures: null, description: "Studied deck words by stage." };
  }
  const values = PROFILE_DECK_STAGES.map(([key]) => Number(vocab[key]) || 0);
  const studied = values.reduce((total, value) => total + value, 0);
  const body = studied
    ? makeProfileBarChart({
      labels: PROFILE_DECK_STAGES.map(([, label]) => label),
      series: PROFILE_DECK_STAGES.map(([key, label], index) => ({ id: `stage-${key}`, label, values: values.map((value, at) => (at === index ? value : 0)) })),
      summary: `Vocab deck words by stage: ${PROFILE_DECK_STAGES.map(([, label], index) => `${label} ${values[index]}`).join(", ")}.`,
      tip: (index) => `${PROFILE_DECK_STAGES[index][1]}: ${profilePlural(values[index], "word")}`,
      axisNote: "Stage",
      legend: false
    })
    : makeProfileEmpty("Your Vocab deck's words appear here by stage once you study your first card.");
  const figures = makeProfileFigures([
    ["Mature or Known", `${profileNumber.format((vocab.mature || 0) + (vocab.known || 0))} of ${profileNumber.format(vocab.total || 0)}`],
    ["Learning or Young", profileNumber.format((vocab.learning || 0) + (vocab.young || 0))],
    ["New", profileNumber.format(vocab.new || 0)]
  ]);
  return { body, figures, description: "Studied deck words by stage." };
}

PROFILE_CARD_BUILDERS.profileStagesCard = function makeProfileStagesCard(data) {
  const kanji = profileCardState.stages === "kanji";
  const { body, figures, description } = kanji ? makeProfileKanjiStages(data) : makeProfileVocabStages(data);
  return makeProfileCard({
    id: "profileStagesCard",
    title: "Stages",
    description,
    controls: [{ key: "stages", node: makeProfileRange("Stages of", [{ id: "vocab", label: "Vocab" }, { id: "kanji", label: "Kanji" }], profileCardState.stages) }],
    body,
    figures,
    onOption: (key, value) => { profileCardState[key] = value; }
  });
};

// ---- Answer speed ------------------------------------------------------------------

// Kanji reviews are not timed answer by answer, so they are left out.
const PROFILE_SPEED_SECTIONS = Object.freeze([["all", "All"], ["kana", "Kana"], ["vocab", "Vocab"], ["grammar", "Grammar"]]);

PROFILE_CARD_BUILDERS.profileSpeedCard = function makeProfileSpeedCard(data) {
  const days = ProfileStats.RANGES[profileCardState.speed];
  let body;
  let figures = null;
  if (typeof window.desktop?.answerLogTimes !== "function") {
    body = makeProfileEmpty("Answer times come from the desktop app's answer log.");
  } else if (!profileAnswerTimes) {
    body = makeProfileEmpty("Reading your answer times…");
  } else if (!profileAnswerTimes.length && profileAnswerTimesFailed) {
    body = makeProfileEmpty("Your answer times could not be read just now.");
  } else {
    const atLevel = profileAnswerTimes.filter((row) => JlptLevel.levelOfRecord(row) === data.level);
    const section = profileCardState.speedSection;
    const times = section === "all" ? atLevel : atLevel.filter((row) => row.section === section);
    const speed = ProfileStats.speed(times, data.now, days);
    // Each timed section's typical answer, under the chart.
    const typical = PROFILE_SPEED_SECTIONS.filter(([id]) => id !== "all").map(([id, label]) => {
      const own = ProfileStats.speed(atLevel.filter((row) => row.section === id), data.now, days);
      return own.answers ? [`${label} typical`, `${profileDecimal(own.medianMs / 1000)} s`] : null;
    }).filter(Boolean);
    const labels = speed.buckets.map((bucket, index) => (index === speed.buckets.length - 1
      ? `${bucket.from / 1000}s+`
      : `${bucket.from / 1000}–${bucket.upTo / 1000}`));
    body = speed.answers
      ? makeProfileBarChart({
        labels,
        series: [{ id: "single", label: "Answers", values: speed.buckets.map((bucket) => bucket.count) }],
        summary: `How long answers took over the last ${days} days: median ${profileDecimal(speed.medianMs / 1000)} seconds.`,
        tip: (index) => `${labels[index]} seconds: ${profilePlural(speed.buckets[index].count, "answer")}`,
        axisNote: "Seconds per answer"
      })
      : makeProfileEmpty(`No timed answers in the last ${days} days. Answers in the Vocab deck, Vocab Practice, Kana and Grammar are timed.`);
    figures = speed.answers ? makeProfileFigures([
      ["Typical answer", `${profileDecimal(speed.medianMs / 1000)} s`],
      ["Under 2 seconds", profilePercent((speed.buckets[0].count + speed.buckets[1].count) / speed.answers)],
      ["Timed answers", profileNumber.format(speed.answers)],
      ...(section === "all" ? typical : [])
    ]) : null;
  }
  return makeProfileCard({
    id: "profileSpeedCard",
    title: "Answer speed",
    description: "How long each answer took.",
    controls: [
      { key: "speedSection", node: makeProfileRange("Answer speed section", PROFILE_SPEED_SECTIONS.map(([id, label]) => ({ id, label })), profileCardState.speedSection) },
      { key: "speed", node: makeProfileRange("Answer speed range", PROFILE_RANGE_OPTIONS, profileCardState.speed) }
    ],
    body,
    figures,
    onOption: (key, value) => { profileCardState[key] = value; }
  });
};

// ---- Retention ---------------------------------------------------------------------

PROFILE_CARD_BUILDERS.profileRetentionCard = function makeProfileRetentionCard(data) {
  const deck = JlptLevel.sectionsAt(data.level).includes("vocab") ? savedVocabDeck() : null;
  const rows = ProfileStats.retention(data.rows, data.todayKey, deck ? { replace: { vocab: VocabSrs.reviewDays(deck) } } : {});
  if (!rows.some((row) => row.answers)) {
    return makeProfileCard({ id: "profileRetentionCard", title: "Retention",
      body: makeProfileEmpty("No answers in the last year. Retention fills in as you review Vocab cards, Kanji and practice Kana or Grammar."), wide: "full" });
  }
  const scroll = profileNode("div", "profile-retention-scroll");
  scroll.tabIndex = 0;
  const table = profileNode("table", "profile-retention");
  table.append(profileNode("caption", "sr-only", `Share of ${data.level} answers right, by period and section`));
  const head = profileNode("tr");
  head.append(profileNode("td"));
  [...ProfileStats.SECTIONS.map((section) => PROFILE_SECTION_NAMES[section]), "All", "Answers"].forEach((label) => {
    const cell = profileNode("th", "", label);
    cell.scope = "col";
    head.append(cell);
  });
  const thead = profileNode("thead");
  thead.append(head);
  const tbody = profileNode("tbody");
  rows.forEach((row) => {
    const line = profileNode("tr");
    const name = profileNode("th", "", row.label);
    name.scope = "row";
    line.append(name);
    ProfileStats.SECTIONS.forEach((section) => line.append(profileNode("td", "", profilePercent(row.rates[section]))));
    line.append(profileNode("td", "is-total", profilePercent(row.total)), profileNode("td", "", profileNumber.format(row.answers)));
    tbody.append(line);
  });
  table.append(thead, tbody);
  scroll.append(table);
  return makeProfileCard({
    id: "profileRetentionCard",
    title: "Retention",
    description: "The share you got right. Vocab counts deck reviews only (Hard, Good or Easy), as its Memory card does; Kanji counts course reviews; Kana and Grammar count every answer. A dash means none in that period.",
    body: scroll,
    wide: "full"
  });
};

// ---- Hourly breakdown --------------------------------------------------------------

PROFILE_CARD_BUILDERS.profileHourlyCard = function makeProfileHourlyCard(data) {
  const days = ProfileStats.RANGES[profileCardState.hourly];
  const hours = ProfileStats.hourly(data.rows, data.todayKey, days);
  const total = hours.reduce((sum, hour) => sum + hour.answers, 0);
  const hourName = (hour) => `${String(hour).padStart(2, "0")}:00`;
  const body = total
    ? makeProfileBarChart({
      labels: hours.map((hour) => (hour.hour % 6 ? "" : hourName(hour.hour))),
      series: [{ id: "single", label: "Answers", values: hours.map((hour) => hour.answers) }],
      summary: `Answers by the hour you started studying, over the last ${days} days.`,
      tip: (index) => `${hourName(index)} to ${hourName((index + 1) % 24)}: ${profilePlural(hours[index].answers, "answer")}${hours[index].answers ? `, ${profilePercent(hours[index].accuracy)} right` : ""}`,
    })
    : makeProfileEmpty(`No answers in the last ${days} days. Each study session shows here at the hour it started.`);
  const busiest = hours.reduce((best, hour) => (hour.answers > best.answers ? hour : best), hours[0]);
  const reliable = hours.filter((hour) => hour.answers >= 20);
  const best = reliable.reduce((top, hour) => (!top || hour.accuracy > top.accuracy ? hour : top), null);
  const figures = total ? makeProfileFigures([
    [`Busiest hour · ${profilePlural(busiest.answers, "answer")}`, hourName(busiest.hour)],
    best ? [`Most accurate · ${profilePercent(best.accuracy)} right`, hourName(best.hour)] : null
  ]) : null;
  return makeProfileCard({
    id: "profileHourlyCard",
    title: "Answers by hour",
    description: "Local time when each session started.",
    controls: [{ key: "hourly", node: makeProfileRange("Hourly range", PROFILE_RANGE_OPTIONS, profileCardState.hourly) }],
    body,
    figures,
    onOption: (key, value) => { profileCardState[key] = value; }
  });
};

// ---- Right and wrong ---------------------------------------------------------------

PROFILE_CARD_BUILDERS.profileRightWrongCard = function makeProfileRightWrongCard(data) {
  const days = ProfileStats.RANGES[profileCardState.rightWrong];
  const split = ProfileStats.rightWrong(data.rows, data.todayKey, days);
  const most = Math.max(0, ...Object.values(split).map((row) => row.answers));
  const body = profileNode("div", "profile-split");
  if (!most) {
    body.append(makeProfileEmpty(`No answers in the last ${days} days. Right and wrong answers from every section show here.`));
  } else {
    const list = profileNode("ul", "profile-split-list");
    ProfileStats.SECTIONS.forEach((section) => {
      const row = split[section];
      // Each bar is that section's answers: the right share, then the wrong.
      const item = profileNode("li", `profile-split-row${row.answers ? "" : " is-empty"}`);
      item.dataset.section = section;
      const label = profileNode("span", "profile-split-name", PROFILE_SECTION_NAMES[section]);
      const track = profileNode("span", "profile-split-track");
      if (row.answers) {
        const right = profileNode("span", "profile-split-right");
        right.style.width = `${row.correct / row.answers * 100}%`;
        const wrong = profileNode("span", "profile-split-wrong");
        wrong.style.width = `${row.wrong / row.answers * 100}%`;
        track.append(right, wrong);
      }
      const share = profileNode("span", "profile-split-share", row.answers ? profilePercent(row.accuracy) : "–");
      const text = profileNode("span", "profile-split-figures", row.answers
        ? `${profileNumber.format(row.correct)} right · ${profileNumber.format(row.wrong)} wrong`
        : "No answers yet");
      item.setAttribute("aria-label", `${PROFILE_SECTION_NAMES[section]}: ${row.answers
        ? `${profileNumber.format(row.correct)} right, ${profileNumber.format(row.wrong)} wrong, ${profilePercent(row.accuracy)}`
        : "no answers"}`);
      item.append(label, track, share, text);
      list.append(item);
    });
    body.append(list, makeProfileLegend([{ id: "right", label: "Right" }, { id: "wrong", label: "Wrong" }]));
  }
  return makeProfileCard({
    id: "profileRightWrongCard",
    title: "Answer accuracy",
    description: "Correct and incorrect answers by section.",
    controls: [{ key: "rightWrong", node: makeProfileRange("Right and wrong range", PROFILE_RANGE_OPTIONS, profileCardState.rightWrong) }],
    body,
    onOption: (key, value) => { profileCardState[key] = value; }
  });
};

// ---- Learned -----------------------------------------------------------------------

PROFILE_CARD_BUILDERS.profileLearnedCard = function makeProfileLearnedCard(data) {
  const days = ProfileStats.RANGES[profileCardState.learned];
  const learned = ProfileStats.learned(data.snapshots, data.level, data.todayKey, days);
  const grouped = profileGroupDays(learned.keys, learned.series, days);
  const series = ProfileStats.SECTIONS.map((section) => ({ id: section, label: PROFILE_SECTION_NAMES[section], values: grouped.groups.map((group) => group.values[section]) }));
  const body = learned.total
    ? makeProfileBarChart({
      labels: profileDateTicks(grouped),
      series,
      summary: `Items newly known per ${grouped.size === 1 ? "day" : "week"} over the last ${days} days: ${profileNumber.format(learned.total)} in all.`,
      tip: (index) => {
        const parts = series.filter((row) => row.values[index]).map((row) => `${row.label} ${row.values[index]}`);
        return `${profilePeriodLabel(grouped.groups[index], grouped.size)}: ${parts.length ? parts.join(", ") : "none"}`;
      },
    })
    : makeProfileEmpty(`Nothing newly known in the last ${days} days. A word counts once it is Mature in the deck, a kanji at stage V, a grammar point once secure and a kana once mastered.`);
  const figures = learned.total ? makeProfileFigures([
    ["Items learned", profileNumber.format(learned.total)],
    ["Daily average", profileDecimal(learned.average)]
  ]) : null;
  return makeProfileCard({
    id: "profileLearnedCard",
    title: "Newly learned items",
    description: "Kana, vocabulary, kanji and grammar newly marked as known.",
    controls: [{ key: "learned", node: makeProfileRange("Learned range", PROFILE_RANGE_OPTIONS, profileCardState.learned) }],
    body,
    figures,
    onOption: (key, value) => { profileCardState[key] = value; }
  });
};

// ---- The page ----------------------------------------------------------------------

// Two columns: Today and Retention take a whole row each, the rest sit in
// pairs that read together. The calendar is on Overview.
const PROFILE_CARD_ORDER = Object.freeze([
  "profileTodayCard",
  "profileAnswersCard", "profileDueCard",
  "profileCountsCard", "profileLearnedCard",
  "profileRetentionCard",
  "profileRightWrongCard", "profileHourlyCard",
  "profileStagesCard", "profileSpeedCard"
]);

function renderProfileStats() {
  profileData = gatherProfileData();
  const { level } = profileData;
  elements.profileLevelName.textContent = profileLevelName(level);
  const available = JlptLevel.taughtLevels().includes(level);
  const milestones = profileMilestonesOpen && available;
  elements.profileTitle.textContent = milestones ? "Milestones" : "Profile";
  elements.profileSummary.textContent = milestones ? "Requirements and progress by subject." : "Study activity and progress.";
  elements.profileView.querySelector(".profile-view-tabs").hidden = milestones;
  elements.profileMilestonesBack.hidden = !milestones;
  elements.profileMilestoneFilters.hidden = !milestones;
  elements.profileMilestoneFilters.querySelectorAll("[data-profile-option]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.profileOption === profileMilestoneFilter));
  });
  elements.profileStats.classList.toggle("profile-overview-grid", milestones || profileViewMode === "overview" || !available);
  elements.profileStats.setAttribute("role", milestones ? "region" : "tabpanel");
  elements.profileStats.setAttribute("aria-labelledby", milestones ? "profileTitle" : profileViewMode === "overview" ? "profileOverviewTab" : "profileStatisticsTab");
  elements.profileView.querySelectorAll("[data-profile-tab]").forEach((button) => {
    const active = button.dataset.profileTab === profileViewMode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  });
  elements.profileStats.replaceChildren(...(!available ? [makeProfileUnreleased(profileData)] : milestones ? makeProfileMilestonesPage(profileData) : profileViewMode === "overview"
    ? makeProfileOverview(profileData)
    : PROFILE_CARD_ORDER.map((id) => PROFILE_CARD_BUILDERS[id](profileData))));
  if (available && !milestones && profileViewMode === "statistics") requestProfileAnswerTimes();
  requestAnimationFrame(updateProfileScrollbar);
}
