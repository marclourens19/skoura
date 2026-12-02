// Profile's Overview: today and the habit (Study summary), where each section
// stands in its own stages and what it suggests next, the milestones closest
// to being earned, and the calendar. It reads the same saved facts as
// Statistics (profile-progress.js gathers them once per render).
let profileViewMode = "overview";

// Each section's stages, in order, with the tone of its bar part and tile
// (profile.css): Vocab's are the deck's own, except New, which is grey like every
// section's not-started stage; the others go
// from not started to the section's own word for known.
const PROFILE_STAGE_SETS = Object.freeze({
  kana: [["notStarted", "Not practiced", "sand"], ["learning", "Building", "orange"], ["developing", "Developing", "teal"], ["known", "Mastered", "green"]],
  vocab: [["new", "New", "sand"], ["learning", "Learning", "orange"], ["young", "Young", "teal"], ["mature", "Mature", "green"], ["known", "Known", "purple"]],
  kanji: [["notStarted", "Not started", "sand"], ["learning", "Stages I–II", "orange"], ["developing", "Stages III–IV", "teal"], ["known", "Known", "green"]],
  grammar: [["notStarted", "New", "sand"], ["learning", "Learning", "orange"], ["developing", "Developing", "teal"], ["known", "Secure", "green"]]
});

const PROFILE_SUBJECTS = Object.freeze([
  { id: "kana", name: "Kana", noun: "characters", known: "mastered", colour: "indigo" },
  // Vocab's known words are the deck's Mature and Known ones.
  { id: "vocab", name: "Vocabulary", noun: "words", known: "mature", colour: "terracotta" },
  { id: "kanji", name: "Kanji", noun: "kanji", known: "known", colour: "green" },
  { id: "grammar", name: "Grammar", noun: "points", known: "secure", colour: "plum" }
]);
const PROFILE_READING_SUBJECT = Object.freeze({ id: "reading", name: "Reading", colour: "teal" });
// Milestone groups in the section colours Grammar's lessons use.
const PROFILE_GROUP_COLOURS = Object.freeze({ kana: "indigo", vocab: "terracotta", kanji: "green", grammar: "plum", reading: "teal", journey: "amber" });
const PROFILE_GROUP_NAMES = Object.freeze({ kana: "Kana", vocab: "Vocabulary", kanji: "Kanji", grammar: "Grammar", reading: "Reading", journey: "N5 Journey" });

function makeProfileUnreleased(data) {
  const card = profileNode("section", "profile-unreleased kh-card");
  card.append(profileNode("span", "profile-level-seal", data.level),
    profileNode("h2", "", `${data.level} is still ahead`),
    profileNode("p", "", "This level has not been released yet. Your N5 progress is waiting in N5 Foundation."));
  const back = profileNode("button", "button button-primary", "Back to N5 Foundation");
  back.type = "button";
  back.addEventListener("click", () => { applyJlptLevel("N5"); saveSettings(); renderProfileStats(); });
  card.append(back);
  return card;
}

// ---- What each section has waiting today -------------------------------------------

// Each read is guarded: a section whose data or code has not loaded simply
// has nothing to say yet.
function profileTry(read) {
  try { return read(); } catch { return null; }
}

// The deck's New, Learning and Due counts with the learner's limits.
function profileVocabToday() {
  return profileTry(() => rendererControllers.get("vocab-home")?.todayCounts?.() || null);
}

function profileKanjiToday() {
  return profileTry(() => (typeof kanjiDailyPlan === "function" ? kanjiDailyPlan() : null));
}

function profileGrammarNext() {
  return profileTry(() => window.GrammarMilestoneProgress?.nextStep?.(loadJson(GRAMMAR_LESSONS_KEY, null)) || null);
}

function profileKanaScripts() {
  return profileTry(() => ({
    hiragana: kanaMastery.summarise(HIRAGANA, progress, kanaKey),
    katakana: kanaMastery.summarise(KATAKANA, progress, kanaKey)
  }));
}

// One line: what the section suggests next.
function profileSubjectNext(id) {
  if (id === "vocab") {
    const counts = profileVocabToday();
    if (!counts) return "";
    const parts = [
      counts.due && profilePlural(counts.due, "review"),
      counts.learn && `${profileNumber.format(counts.learn)} learning`,
      counts.new && profilePlural(counts.new, "new word")
    ].filter(Boolean);
    return parts.length ? `Today: ${parts.join(", ")}` : "Done for today";
  }
  if (id === "kanji") {
    const plan = profileKanjiToday();
    // Today's own words: "3 reviews, then 5 lessons", "15 lessons left today".
    return plan && typeof kanjiPlanText === "function" ? kanjiPlanText(plan) : "";
  }
  if (id === "grammar") {
    const next = profileGrammarNext();
    if (!next) return "";
    if (next.type === "lesson") return `Next: Lesson ${next.lesson.number}, ${next.lesson.title}`;
    if (next.type === "test") return `Next: the Unit ${next.unit.number} test`;
    return "Every lesson and test done";
  }
  if (id === "kana") {
    const scripts = profileKanaScripts();
    if (!scripts) return "";
    const focus = scripts.hiragana.focus + scripts.katakana.focus;
    const line = `Hiragana ${scripts.hiragana.mastered} of ${scripts.hiragana.total}, katakana ${scripts.katakana.mastered} of ${scripts.katakana.total} mastered`;
    return focus ? `${line}; ${profilePlural(focus, "kana", "kana")} need focus` : line;
  }
  return "";
}

// ---- Study summary ---------------------------------------------------------------

// Reviews waiting today in the Vocab deck and the Kanji course.
function profileDueToday() {
  const vocab = profileVocabToday();
  const kanji = profileKanjiToday();
  return {
    vocab: vocab ? vocab.due + vocab.learn : 0,
    kanji: kanji && !kanji.vacation ? kanji.reviews : 0
  };
}

function makeProfileTiles(tiles) {
  const list = profileNode("dl", "profile-today-tiles profile-summary-tiles");
  tiles.forEach(({ value, label, note }) => {
    const tile = profileNode("div", "profile-today-tile");
    tile.append(profileNode("dt", "", label), profileNode("dd", "", value));
    if (note) tile.append(profileNode("dd", "profile-tile-note", note));
    list.append(tile);
  });
  return list;
}

function makeProfileJourney(data) {
  const card = profileNode("section", "profile-journey kh-card");
  card.setAttribute("aria-labelledby", "profileStudySummaryTitle");
  const head = profileNode("div", "profile-journey-head");
  const title = profileNode("h2", "kh-card-title", "Study summary");
  title.id = "profileStudySummaryTitle";
  const studyDates = new Set(data.rows.map((row) => row.dateKey));
  head.append(title, makeProfileWeek(data, studyDates));

  const today = ProfileStats.today(data.rows, data.todayKey);
  const week = ProfileStats.daily(data.rows, data.todayKey, 7, "minutes");
  const streak = ProfileStats.streak(data.rows, data.todayKey);
  const due = profileDueToday();
  const dueTotal = due.vocab + due.kanji;
  const dueParts = [due.vocab && `Vocab ${profileNumber.format(due.vocab)}`, due.kanji && `Kanji ${profileNumber.format(due.kanji)}`].filter(Boolean);
  card.append(head, makeProfileTiles([
    { label: "Today", value: today.seconds ? formatProfileStudyTime(today.seconds) : "–",
      note: today.answers ? profilePlural(today.answers, "answer") : "Nothing studied yet" },
    { label: "Streak", value: profilePlural(streak.current, "day"),
      note: streak.best > streak.current ? `Best ${profilePlural(streak.best, "day")}` : streak.current ? (streak.studiedToday ? "Your best yet" : "Study today to keep it") : "Study today to start one" },
    { label: "This week", value: week.total ? formatProfileStudyTime(week.total * 60) : "–",
      note: `${week.daysStudied} of 7 days` },
    { label: "Due today", value: profilePlural(dueTotal, "review"), note: dueParts.length ? dueParts.join(", ") : "Nothing waiting" }
  ]));
  return card;
}

function makeProfileOverviewTrack(earned, total, label, valueText) {
  const track = profileNode("div", "grammar-progress profile-subject-track");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-label", label);
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", String(total || 100));
  track.setAttribute("aria-valuenow", String(earned));
  track.setAttribute("aria-valuetext", valueText);
  const fill = profileNode("span");
  fill.style.width = `${total ? earned / total * 100 : 0}%`;
  track.append(fill);
  return track;
}

function makeProfileSubjectHeading(subject) {
  const head = profileNode("div", "profile-subject-head");
  // Reuse the actual navigation icon markup, assets and normalised sizing.
  const icon = document.getElementById(`${subject.id}Nav`).querySelector(".sidebar-icon").cloneNode(true);
  icon.setAttribute("aria-hidden", "true");
  const title = profileNode("h3", "kh-card-title", subject.name);
  title.id = `profileSubject-${subject.id}`;
  head.append(icon, title);
  return head;
}

// ---- Subject cards -----------------------------------------------------------------

// A section's count at each of its stages. Vocab reads the deck's five
// stages from the snapshot; a row from before the deck shows its old split.
function profileSubjectStages(subject, state, levelRow) {
  if (subject.id === "vocab") {
    const row = levelRow?.vocab;
    const staged = row ? ["new", "learning", "young", "mature", "known"].reduce((sum, key) => sum + (row[key] || 0), 0) : 0;
    if (row && staged && staged === row.total) {
      return PROFILE_STAGE_SETS.vocab.map(([key, label, tone]) => ({ key, label, tone, count: row[key] || 0 }));
    }
    if (!state) return null;
    return [
      { key: "new", label: "New", tone: "sand", count: state.notStarted },
      { key: "learning", label: "Learning", tone: "orange", count: state.learning + state.developing },
      { key: "mature", label: "Mature", tone: "green", count: state.known }
    ];
  }
  if (!state) return null;
  return PROFILE_STAGE_SETS[subject.id].map(([key, label, tone]) => ({ key, label, tone, count: Math.max(0, state[key] || 0) }));
}

// One bar in the stages' colours, filling from the left as items move on,
// then a tinted tile for each stage with its count.
function makeProfileStageBar(subject, stages, total) {
  const bar = profileNode("div", "profile-stage-bar");
  bar.setAttribute("role", "img");
  bar.setAttribute("aria-label", `${subject.name}: ${stages.map((stage) => `${stage.count} ${stage.label.toLowerCase()}`).join(", ")}`);
  stages.forEach((stage) => {
    if (!stage.count) return;
    const part = profileNode("span", "profile-stage-part");
    part.dataset.tone = stage.tone;
    part.style.width = `${stage.count / total * 100}%`;
    bar.append(part);
  });
  const tiles = profileNode("ul", "profile-stage-tiles");
  tiles.dataset.count = String(stages.length);
  tiles.setAttribute("aria-hidden", "true");
  stages.forEach((stage) => {
    const tile = profileNode("li", "profile-stage-tile");
    tile.dataset.tone = stage.tone;
    tile.append(profileNode("span", "", stage.label), profileNode("strong", "", profileNumber.format(stage.count)));
    tiles.append(tile);
  });
  return [bar, tiles];
}

function makeProfileSubject(subject, state, data) {
  const card = profileNode("section", "profile-subject kh-card");
  card.dataset.colour = subject.colour;
  card.setAttribute("aria-labelledby", `profileSubject-${subject.id}`);
  const head = makeProfileSubjectHeading(subject);
  const stages = profileSubjectStages(subject, state, data.levelRow);
  const total = stages ? stages.reduce((sum, stage) => sum + stage.count, 0) : 0;
  const known = state ? Math.min(total, Math.max(0, state.known || 0)) : 0;
  const figures = profileNode("div", "profile-subject-figures");
  const number = profileNode("div");
  number.append(profileNode("strong", "", stages ? profileNumber.format(known) : "–"), profileNode("span", "", ` ${subject.known}`));
  figures.append(number, profileNode("span", "profile-subject-total", total ? `of ${profileNumber.format(total)} ${subject.noun}` : "No progress recorded yet"));
  card.append(head, figures);
  if (total) card.append(...makeProfileStageBar(subject, stages, total));
  const foot = profileNode("div", "profile-subject-foot");
  const next = profileSubjectNext(subject.id);
  if (next) foot.append(profileNode("p", "profile-subject-next", next));
  const open = profileNode("button", "button kh-button-outline", `Open ${subject.name}`);
  open.type = "button";
  open.addEventListener("click", () => showView(subject.id));
  foot.append(open);
  card.append(foot);
  return card;
}

function makeProfileReading() {
  const card = profileNode("section", "profile-reading kh-card");
  card.setAttribute("aria-labelledby", "profileSubject-reading");
  const progress = readingShelf.progressSummary();
  const summary = progress ? makeProfileFigures([
    ["Books finished", profileNumber.format(progress.finished)],
    ["Books in progress", profileNumber.format(progress.inProgress)]
  ]) : profileNode("p", "kh-card-note", "Bookshelf progress is unavailable.");
  const open = profileNode("button", "button kh-button-outline", "Open Reading");
  open.type = "button";
  open.addEventListener("click", () => showView("reading"));
  card.append(makeProfileSubjectHeading(PROFILE_READING_SUBJECT), summary, open);
  return card;
}

function makeProfileWeek(data, studyDates) {
  const card = profileNode("div", "kh-streak profile-week");
  const week = ProfileStats.daily(data.rows, data.todayKey, 7, "minutes");
  const summary = profileNode("p", "kh-streak-label");
  summary.append(profileNode("strong", "", `${week.daysStudied} of 7`), document.createTextNode(" days studied"));
  const days = profileNode("ol", "kh-streak-days");
  days.setAttribute("aria-label", "Study in the last seven days");
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: "short" });
  week.keys.forEach((key, index) => {
    const active = studyDates.has(key);
    const today = key === data.todayKey;
    const day = profileNode("li", `kh-streak-day${active ? " is-active" : ""}${today ? " is-today" : ""}`);
    const minutes = week.totals[index];
    const detail = minutes ? profilePlural(minutes, "minute") : active ? "study recorded" : "no study recorded";
    day.title = `${profileDateLabel(key, { weekday: "long" })}: ${detail}`;
    if (today) day.setAttribute("aria-current", "date");
    const dot = profileNode("span", "kh-streak-dot");
    const label = profileNode("span", "kh-streak-name", weekday.format(new Date(`${key}T12:00:00`)));
    const description = profileNode("span", "sr-only", day.title);
    dot.setAttribute("aria-hidden", "true");
    label.setAttribute("aria-hidden", "true");
    day.append(dot, label, description);
    days.append(day);
  });
  card.append(summary, days);
  return card;
}


// ---- Milestones --------------------------------------------------------------------

// The next milestones closest to being earned: the furthest along first, then
// in catalogue order (each section lists its first steps first), one per
// section where possible, so a fresh learner sees a first step in each.
function profileClosestMilestones(progressItems, count = 3) {
  const sorted = [...progressItems]
    .sort((a, b) => (b.ratio || 0) - (a.ratio || 0) || (a.order || 0) - (b.order || 0));
  const picked = [];
  sorted.forEach((item) => { if (picked.length < count && !picked.some((other) => other.group === item.group)) picked.push(item); });
  sorted.forEach((item) => { if (picked.length < count && !picked.includes(item)) picked.push(item); });
  return picked;
}

function makeProfileMilestoneTile(item) {
  const tile = profileNode("li", "profile-next-milestone");
  tile.dataset.colour = PROFILE_GROUP_COLOURS[item.group] || "indigo";
  const head = profileNode("div", "profile-next-milestone-head");
  head.append(profileNode("span", "profile-next-milestone-group", PROFILE_GROUP_NAMES[item.group] || ""),
    profileNode("span", "profile-next-milestone-count", `${profileNumber.format(Math.min(item.current, item.target))} of ${profileNumber.format(item.target)}`));
  const title = profileNode("strong", "profile-next-milestone-title", item.title);
  tile.append(head, title, makeProfileOverviewTrack(Math.min(item.current, item.target), item.target, item.title,
    `${Math.min(item.current, item.target)} of ${item.target}`));
  return tile;
}

function makeProfileMilestones(data) {
  const card = profileNode("section", "profile-milestones kh-card");
  const head = profileNode("div", "profile-milestones-head");
  const title = profileNode("h2", "kh-card-title", "Milestones");
  title.id = "profileOverviewMilestonesTitle";
  card.setAttribute("aria-labelledby", title.id);
  const { items, earned, progress } = profileMilestoneState(data.level);
  const count = profileNode("p", "profile-milestones-count");
  count.append(profileNode("strong", "", profileNumber.format(earned.length)), document.createTextNode(` of ${profileNumber.format(items.length)} earned`));
  const copy = profileNode("div", "profile-milestones-copy");
  copy.append(title, count);
  const open = profileNode("button", "button kh-button-outline", "Open Milestones");
  open.type = "button";
  open.dataset.profileOpenMilestones = "";
  open.addEventListener("click", openProfileMilestones);
  head.append(copy, open);
  card.append(head, makeProfileOverviewTrack(earned.length, items.length, "Milestones earned", `${earned.length} of ${items.length} milestones earned`));

  const closest = profileClosestMilestones(progress);
  if (closest.length) {
    const label = profileNode("h3", "profile-milestones-label", "Closest to earning");
    const list = profileNode("ul", "profile-next-milestones");
    closest.forEach((item) => list.append(makeProfileMilestoneTile(item)));
    card.append(label, list);
  }
  const latest = earned[0];
  if (latest) {
    const line = profileNode("p", "profile-milestones-latest");
    const when = latest.stamp?.at ? ` on ${profileDateLabel(localDateKey(new Date(latest.stamp.at)), { year: true })}` : "";
    line.append(document.createTextNode("Latest: "), profileNode("strong", "", latest.title), document.createTextNode(`, earned${when}.`));
    card.append(line);
  }
  return card;
}

function makeProfileOverview(data) {
  const subjects = profileNode("section", "profile-subjects");
  const heading = profileNode("header", "grammar-home-units-head");
  const title = profileNode("h2", "grammar-home-units-title", "Subject progress");
  title.id = "profileSubjectsTitle";
  subjects.setAttribute("aria-labelledby", title.id);
  heading.append(title);
  subjects.append(heading);
  const grid = profileNode("div", "profile-subject-grid");
  const states = ProfileStats.itemStates(data.levelRow);
  PROFILE_SUBJECTS.filter((subject) => JlptLevel.sectionsAt(data.level).includes(subject.id))
    .forEach((subject) => grid.append(makeProfileSubject(subject, states.sections[subject.id], data)));
  if (data.level === "N5") grid.append(makeProfileReading());
  subjects.append(grid);
  const calendar = PROFILE_CARD_BUILDERS.profileCalendarCard(data);
  const certificate = data.level === "N5" ? makeProfileCertificate() : null;
  return [...(certificate ? [certificate] : []), makeProfileJourney(data), subjects, makeProfileMilestones(data), calendar];
}

// The Skoura N5 certificate, once claimed (certification-controller.js keeps
// it). Opening it shows the certificate on the Exam page, where it can be
// saved, printed and checked.
function makeProfileCertificate() {
  const saved = loadJson(CERTIFICATES_KEY, null);
  const first = Array.isArray(saved?.certificates) ? saved.certificates[0] : null;
  let credential = null;
  try {
    credential = first ? JSON.parse(first.signed) : null;
  } catch {
    credential = null;
  }
  if (!credential || credential.type !== "skoura-certificate") return null;
  const card = profileNode("section", "profile-certificate kh-card");
  const title = profileNode("h2", "grammar-home-units-title", "Skoura N5 certificate");
  title.id = "profileCertificateTitle";
  card.setAttribute("aria-labelledby", title.id);
  const issued = profileInsights.validDateKey(credential.issued) ? profileDateLabel(credential.issued, { year: true, weekday: "long", month: "long" }) : "";
  card.append(
    title,
    profileNode("p", "kh-card-note", `${credential.name} · ${credential.distinction ? "Passed with distinction" : "Passed"}${issued ? ` · Issued ${issued}` : ""}`),
    profileNode("p", "kh-card-note", `Certificate ID ${credential.id}`)
  );
  const open = profileNode("button", "button kh-button-outline", "View certificate");
  open.type = "button";
  open.addEventListener("click", async () => {
    await showView("exam");
    rendererControllers.get("certification")?.showCertificate();
  });
  card.append(open);
  return card;
}
