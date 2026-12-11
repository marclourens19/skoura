// Profile's level-specific milestone page. Permanent earned dates take precedence
// over today's skill counts, so an earned milestone never becomes locked again.
let profileMilestonesOpen = false;
let profileMilestonesReturnScroll = 0;
let profileMilestoneFilter = "all";
let profileMilestoneSubject = "all";

const PROFILE_MILESTONE_SUBJECTS = [
  ...PROFILE_SUBJECTS,
  PROFILE_READING_SUBJECT,
  { id: "journey", name: "SJP-5 Journey", colour: "indigo" }
];

elements.profileMilestoneFilters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-profile-option]");
  const selected = button?.dataset.profileOption;
  if (!selected || selected === profileMilestoneFilter) return;
  profileMilestoneFilter = selected;
  renderProfileStats();
  elements.profileScroll.scrollTop = 0;
  // Focus stays on the chosen filter, however it was chosen.
  button.focus({ preventScroll: true });
});

// The section a milestone belongs to: its group, or for the Journey's
// "first session" milestones the section they are about.
function profileMilestoneSection(item) {
  return item.group === "journey"
    ? /^first-(kana|vocab|kanji|grammar)-session$/.exec(item.family)?.[1] || "journey"
    : item.group;
}

// Sections the learner has put away: Anki while "Use Anki with Skoura" is
// off, Kana while it is mastered and hidden (Show Kana off).
function profileHiddenSections() {
  const hidden = new Set();
  if (!ankiEnabled()) hidden.add("anki");
  if (!kanaShown()) hidden.add("kana");
  return hidden;
}

// A hidden section's milestones not yet earned leave the totals, In progress
// and the subject buttons; they come back with the section. Earned ones
// always stay, and the earned ledger is never changed here.
function profileMilestoneState(level) {
  const ledger = MilestoneLedger.normalise(loadJson(MILESTONES_EARNED_KEY, null));
  const ready = new Set(achievementGroupsReady());
  const families = new Map();
  achievements.evaluateAchievements(gatherAchievementFacts()).forEach((item) => {
    if (item.level !== level || item.status !== "released") return;
    const key = `${item.group}:${item.family || item.id}`;
    if (!families.has(key)) families.set(key, []);
    const stamp = ledger.earned[item.id];
    const available = ready.has(item.group) && item.target > 0;
    families.get(key).push({ ...item, stamp, available, earned: Boolean(stamp || (available && item.unlocked && !item.requiresProof)) });
  });
  const hidden = profileHiddenSections();
  const kept = (item) => item.earned || !hidden.has(profileMilestoneSection(item));
  const items = [];
  const progress = [];
  for (const family of families.values()) {
    family.sort((a, b) => (a.tier || 1) - (b.tier || 1) || a.order - b.order);
    items.push(...family.filter(kept));
    const next = family.find((item) => !item.earned && item.available);
    if (next && kept(next)) progress.push(next);
  }
  const earned = items.filter((item) => item.earned)
    .sort((a, b) => (b.stamp?.at || 0) - (a.stamp?.at || 0) || a.order - b.order);
  return { items, earned, progress, history: achievements.retiredHistory(ledger.earned, level) };
}

// A short note in the corner when a milestone is earned while studying, with
// a way to see it. It goes after a few seconds, or when closed.
let milestoneNoteTimer = null;
function showMilestoneEarned(titles) {
  let note = document.getElementById("milestoneEarnedNote");
  if (!note) {
    note = document.createElement("div");
    note.id = "milestoneEarnedNote";
    note.className = "milestone-note";
    note.setAttribute("role", "status");
    note.setAttribute("aria-live", "polite");
    note.setAttribute("aria-atomic", "true");
    document.body.append(note);
  }
  const copy = profileNode("div", "milestone-note-copy");
  copy.append(profileNode("strong", "", titles.length === 1 ? "Milestone earned" : `${titles.length} milestones earned`),
    profileNode("span", "", titles.join(", ")));
  const see = profileNode("button", "button kh-button-outline", "See milestones");
  see.type = "button";
  see.addEventListener("click", async () => {
    note.hidden = true;
    await showView("profile");
    openProfileMilestones();
  });
  const close = profileNode("button", "milestone-note-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  close.addEventListener("click", () => { note.hidden = true; });
  note.replaceChildren(copy, see, close);
  // Above a practice page's Start bar, so the note never covers Start.
  note.classList.toggle("is-above-bar", [...document.querySelectorAll(".practice-setup-footer")].some((bar) => bar.getClientRects().length > 0));
  note.hidden = false;
  clearTimeout(milestoneNoteTimer);
  milestoneNoteTimer = setTimeout(() => { note.hidden = true; }, 8000);
}

function openProfileMilestones() {
  profileMilestonesReturnScroll = elements.profileScroll.scrollTop;
  profileMilestoneFilter = "all";
  profileMilestoneSubject = "all";
  profileMilestonesOpen = true;
  withAchievementFacts(() => {
    writeMilestonesEarned();
    renderProfileStats();
  });
  elements.profileScroll.scrollTop = 0;
  elements.profileTitle.focus({ preventScroll: true });
}

function closeProfileMilestones() {
  profileMilestonesOpen = false;
  profileViewMode = "overview";
  renderProfileStats();
  requestAnimationFrame(() => {
    elements.profileScroll.scrollTop = profileMilestonesReturnScroll;
    elements.profileStats.querySelector("[data-profile-open-milestones]")?.focus({ preventScroll: true });
  });
}

function makeProfileMilestoneProgress(item, titleId) {
  const value = `${profileNumber.format(item.current)} of ${profileNumber.format(item.target)}`;
  const track = profileNode("div", "grammar-progress profile-subject-track");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-labelledby", titleId);
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", String(item.target));
  track.setAttribute("aria-valuenow", String(Math.min(item.current, item.target)));
  track.setAttribute("aria-valuetext", value);
  const fill = profileNode("span");
  fill.style.width = `${item.ratio * 100}%`;
  track.append(fill);
  const progress = profileNode("div", "profile-achievement-progress");
  progress.append(track, profileNode("span", "profile-milestone-detail", value));
  return progress;
}

function makeProfileMilestoneActivity(item) {
  const section = profileMilestoneSection(item);
  const subject = PROFILE_MILESTONE_SUBJECTS.find(({ id }) => id === section);
  if (!subject) return null;
  const practice = section === "vocab" && ["word-retention", "recovery"].includes(item.family);
  const button = profileNode("button", "button kh-button-outline",
    practice ? "Practice vocabulary" : `Open ${subject.name}`);
  button.type = "button";
  button.addEventListener("click", async () => {
    await showView(section);
    if (practice) setVocabMode("word-practice");
    document.getElementById(`${section}Nav`)?.focus({ preventScroll: true });
  });
  return button;
}

function makeProfileMilestoneEntry(item, offerActivity = false) {
  const { earned, available, collecting, bestCorrect } = item;
  const progressing = available && item.current > 0;
  const card = profileNode("li", `profile-milestone-entry${earned ? " is-earned" : progressing ? " is-progress" : ""}`);
  card.dataset.colour = PROFILE_MILESTONE_SUBJECTS.find(({ id }) => id === item.group)?.colour || "indigo";
  const head = profileNode("div", "profile-achievement-head");
  const title = profileNode("h3", "", item.title);
  title.id = `profileMilestone-${item.id}`;
  const status = profileNode("span", `grammar-unit-badge profile-milestone-status${earned ? " is-done" : ""}`,
    earned ? "Earned" : !available ? "Unavailable" : collecting ? "More practice needed" : progressing ? "In progress" : "Not started");
  head.append(title, status);
  card.append(head, profileNode("p", "profile-milestone-description", item.description));
  // An earned milestone shows the day it was earned ("on or before" when the
  // day was worked out afterwards from saved history).
  if (earned && item.stamp?.at) {
    const day = profileDateLabel(localDateKey(new Date(item.stamp.at)), { year: true });
    // The deck's log dates its milestones exactly, even when found afterwards.
    const exact = !item.stamp.estimated || item.stamp.basis === "vocab-deck-dates";
    card.append(profileNode("p", "profile-milestone-earned-on", exact ? `Earned ${day}` : `Earned on or before ${day}`));
  }
  if (earned || !available) return card;

  const foot = profileNode("div", "profile-achievement-foot");
  if (!collecting) foot.append(makeProfileMilestoneProgress(item, title.id));
  if (Number.isInteger(bestCorrect)) {
    foot.append(profileNode("p", "profile-milestone-detail", `Best completed set · ${bestCorrect} of 25 correct`));
  }
  if (offerActivity) {
    const activity = makeProfileMilestoneActivity(item);
    if (activity) foot.append(activity);
  }
  if (foot.childElementCount) card.append(foot);
  return card;
}

function makeProfileMilestonesPage(data) {
  const { items, earned, progress, history } = profileMilestoneState(data.level);
  // A subject whose milestones have all left (its section hidden) goes back
  // to All subjects.
  if (profileMilestoneSubject !== "all" && !items.some((item) => item.group === profileMilestoneSubject)
    && !history.some((item) => item.group === profileMilestoneSubject)) profileMilestoneSubject = "all";
  const statusItems = profileMilestoneFilter === "earned" ? earned : profileMilestoneFilter === "progress" ? progress : items;
  const matchesSubject = (item) => profileMilestoneSubject === "all" || item.group === profileMilestoneSubject;
  const shown = statusItems.filter(matchesSubject);
  const archived = profileMilestoneFilter === "progress" ? [] : history.filter(matchesSubject);
  const summary = profileNode("section", "profile-milestone-summary");
  summary.setAttribute("aria-label", `${data.level} milestone summary`);
  const count = profileNode("p", "grammar-library-total");
  count.append(profileNode("strong", "", profileNumber.format(earned.length)), document.createTextNode(` of ${profileNumber.format(items.length)} earned`));
  summary.append(count);

  const categories = profileNode("div", "grammar-library-categories profile-milestone-categories");
  categories.setAttribute("role", "group");
  categories.setAttribute("aria-label", "Milestone subject");
  const subjectOptions = [{ id: "all", name: "All subjects" }, ...PROFILE_MILESTONE_SUBJECTS];
  for (const subject of subjectOptions) {
    const total = subject.id === "all" ? items.length : items.filter((item) => item.group === subject.id).length;
    if (subject.id !== "all" && !total) continue;
    const selected = subject.id === profileMilestoneSubject;
    const button = profileNode("button", `grammar-library-category${selected ? " active" : ""}`, subject.name);
    button.type = "button";
    button.dataset.profileMilestoneSubject = subject.id;
    button.setAttribute("aria-pressed", String(selected));
    button.append(profileNode("span", "grammar-library-category-count", profileNumber.format(total)));
    button.addEventListener("click", () => {
      if (profileMilestoneSubject === subject.id) return;
      profileMilestoneSubject = subject.id;
      renderProfileStats();
      elements.profileStats.querySelector(`[data-profile-milestone-subject="${subject.id}"]`)?.focus({ preventScroll: true });
    });
    categories.append(button);
  }

  const groups = PROFILE_MILESTONE_SUBJECTS.filter((subject) => shown.some((item) => item.group === subject.id)).map((subject) => {
    const groupItems = items.filter((item) => item.group === subject.id);
    const section = profileNode("section", "profile-milestone-group");
    const titleId = `profileMilestoneGroup-${subject.id}`;
    section.setAttribute("aria-labelledby", titleId);
    const heading = profileNode("header", "profile-achievement-group-head");
    const title = profileNode("h2", "grammar-home-units-title", subject.name);
    title.id = titleId;
    heading.append(title, profileNode("p", "", `${groupItems.filter((item) => item.earned).length} of ${groupItems.length} earned`));
    const list = profileNode("ul", "profile-milestone-catalog");
    shown.filter((item) => item.group === subject.id)
      .forEach((item) => list.append(makeProfileMilestoneEntry(item, profileMilestoneFilter === "progress")));
    section.append(heading, list);
    return section;
  });
  if (!groups.length && !archived.length) {
    const message = items.length === 0 ? "There are no released milestones for this level."
      : profileMilestoneSubject !== "all" ? "No milestones in this subject match the current filter."
      : profileMilestoneFilter === "earned" ? "You haven’t earned a milestone yet."
        : earned.length === items.length ? "You’ve earned every released milestone."
          : "No milestones are ready to work on yet.";
    const empty = profileNode("div", "grammar-library-empty profile-milestone-empty-state");
    empty.setAttribute("role", "status");
    empty.append(profileNode("p", "", message));
    return [summary, categories, empty];
  }
  const cards = [summary, categories, ...groups];
  if (!archived.length) return cards;

  const archive = profileNode("section", "profile-milestone-group profile-milestone-history");
  archive.setAttribute("aria-labelledby", "profileMilestoneHistoryTitle");
  const heading = profileNode("h2", "grammar-home-units-title", "Milestone history");
  heading.id = "profileMilestoneHistoryTitle";
  const list = profileNode("ul", "profile-milestone-catalog");
  archived.forEach((item) => list.append(makeProfileMilestoneEntry({ ...item, earned: true })));
  archive.append(heading, list);
  return [...cards, archive];
}
