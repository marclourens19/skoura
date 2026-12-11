# Skoura architecture

## Release-safety baseline

The release layout keeps runtime data, local assistant settings, build output,
logs, and test profiles out of source control through `.gitignore`. Application
code lives under `src/`, documentation under `docs/`, and original navigation
artwork under `assets/source/navigation/` while optimized runtime assets remain
under the other `assets/` subdirectories. A release must start from a clean,
reviewed commit; the architecture document does not treat an uncommitted
workspace as a baseline.

## Renderer boundaries

The browser layer loads classic scripts in dependency order. Shared files do
not own product behavior:

- `src/renderer/dom.js`: DOM registry and controller registration.
- `src/renderer/persistence.js`: local storage mirror, dates, and saved-data helpers.
- `src/renderer/state.js`: normalized in-memory renderer state.
- `src/renderer/navigation-controller.js`: view transitions and the sidebar fold
  (the toggle, Ctrl+B, and the icon rail's tooltips).
- `src/renderer/scroll-frames.js`: the shared draggable scroll-frame primitive.
- `src/renderer/feature-loader.js`: on-demand Vocab, Kanji, Anki, and grammar lesson script/data loading.
- `src/renderer/bootstrap.js`: validates controller registration and starts runtime hydration.

Today, Kana, Grammar, and the shell load eagerly. The N5 vocabulary catalogue,
Vocab (Home, Practice and the Dictionary), N5 Kanji Foundation, Anki Stats, and grammar lesson
controllers load only when their destination needs them. Background Anki capture remains
lightweight and does not run lifetime interpretation during ordinary Today or
Kana startup.

Each product controller owns its feature events, render entry point, element
subset, and activation/deactivation hooks:

| Controller | Responsibility |
| --- | --- |
| `today-controller.js` | Daily tasks, calendar, reminders, accountability sessions, and background work |
| `routine-controller.js` | The daily routine: the first-run prompt, the Daily routine section of the Settings page, and swapping routine tasks on Today |
| `focus-practice.js` | The shared Set up, Practice and Summary structure: state switching, app-level focus mode, the live region, number-key choices, and the gear popover (see "Focus practice") |
| `kana-controller.js` | Kana row selection, rounds, prompts, scoring, retry behavior, timing, and summary, on the focus practice structure |
| `kanji-controller.js` | The saved Kanji record, the Kanji tabs and the kanji font |
| `kanji-home-controller.js` | Kanji levels, radical, kanji and word lessons, the lesson quiz, spaced reviews (`shared/kanji-srs.js`), the Kanji dictionary and its entries, with links to the Grammar units and lessons that write each kanji (`shared/kanji-grammar-links.js`) |
| `kanji-practice-controller.js` | Free practice of learned kanji, on the focus practice structure |
| `vocab-shell-controller.js` | The Vocab tabs (Home, Practice, Dictionary) and which one shows |
| `vocab-home-controller.js` | Vocab Home (the Skoura N5 deck) and the Dictionary |
| `vocab-practice-controller.js` | Vocab Practice of learned words, on the focus practice structure |
| `anki-stats-controller.js` | Anki capture, saved sessions, interpretation, charts, and card evidence |
| `grammar-controller.js` | Grammar section tabs, the 149-point grammar dictionary, curated resources, personal log, and editor |
| `grammar-lessons-controller.js` | Lazy-loaded grammar lessons: the lessons home, unit pages, the one-page lesson with its numbered sections, the lesson quiz, unit tests and review runs in focus mode, lesson progress, and grammar evidence |
| `profile-controller.js` | Practice trends and permanent milestones |
| `settings-controller.js` | Theme, background lifecycle, startup, backup/restore, deletion, diagnostics, legal information, and the Settings page with the dialogs it opens |

## Renderer shared state

Renderer scripts are classic scripts, so every top-level `let`, `const`,
`function`, and `class` in `src/renderer/*.js` lives in one global lexical
scope. The lazily loaded feature scripts join the same scope when they load.
`state.js` builds the long-lived state once at startup from the local storage
mirror, and any later script can read it, change its properties, or reassign
it. The language says nothing about who owns a value, so this section records
it.

The inventory below comes from a grep pass over `src/renderer` and was checked
by hand where a local variable shadows the global (many controllers declare
their own `settings` or `session`, for example). Treat it as a map rather than
a contract. The rules that matter are enforced by `tests/source-audit.js`.

### Globals shared across files

| Global | Saved under | Written by | Read by |
| --- | --- | --- | --- |
| `accountability` | `japanese-accountability-v1` | `today-controller.js` and `routine-controller.js`, through `accountabilityStore`: tasks, completions and their evidence, logs, skip and reschedule dispositions, reminder bookkeeping, the daily routine choice, and the first-run flag | `routine-controller.js` (first-run prompt and Settings), `profile-controller.js`, `profile-progress.js`, `persistence.js` (`saveAccountability`) |
| `activeKanaTask`, `activeVocabTask`, `activeKanjiTask`, `activeAnkiSession` | `japanese-active-sessions-v1` | `today-controller.js`, through `activeSessionStore`: start, resume, tick, complete, cancel, restore after relaunch, and system suspend or resume | `navigation-controller.js` (pause or resume when leaving a view), `kana-controller.js`, `anki-capture.js`, `persistence.js` (`saveActiveSessions`) |
| `ankiStats` | `japanese-anki-stats-v1`, then the SQLite history | through `ankiStatsStore`: `persistence.js` (hydrate, page, card detail, save and database replies), `anki-capture.js` (captured sessions), `anki-runtime.js` (data version), `anki-stats-controller.js` (rename or delete a session), `today-controller.js` (finished Anki task) | `profile-controller.js`, `profile-progress.js`, `settings-controller.js` |
| `vocabData` | `japanese-vocab-practice-v1` | through `vocabDataStore`: `feature-loader.js` (built on first Vocab load), `persistence.js` (`saveVocabData` normalises), `vocab-practice-controller.js` (Vocab Practice's set up, and word stats and finished rounds under `foundation`) | `profile-controller.js`, `profile-progress.js` |
| `settings` | `kana-game-settings-v2` | `settings-controller.js` (`saveSettings` rebuilds it from the kana, theme, level, and sidebar globals) | `bootstrap.js`, `kana-controller.js` |
| `ankiCaptureState` | `japanese-anki-capture-state-v1` | `anki-capture.js`, `today-controller.js` (after a finished Anki task) | `persistence.js` |
| `selectedDashboardDate`, `calendarViewDate` | not saved | `today-controller.js` (day arrows, midnight rollover), `persistence.js` (the calendar dialog code lives there) | the same two files |
| `selectedAnkiStatsSessionId` | not saved | `anki-stats-controller.js`, `anki-capture.js`, `persistence.js`, `today-controller.js` | the same four files |
| `ankiStatsVersion` | not saved | `persistence.js`, `anki-runtime.js`, `anki-stats-controller.js` | the same three files |
| `kanjiPickerStartsTask` | not saved | `today-controller.js`, `kanji-controller.js` | the same two files |
| `selectedDirection` | inside `settings` | `kana-controller.js`, `bootstrap.js` | also `navigation-controller.js`, `settings-controller.js` |
| `currentKana`, `answered` | not saved | `kana-controller.js` | also `navigation-controller.js`, `settings-controller.js`, `today-controller.js` |

### Globals with a single writer

Apart from their initial value in `state.js`, these are only written by one file:

- `kana-controller.js`: `selectedKeys`, `selectedScript`, `session`, `progress`,
  `kanaHistory`, `kanaLastSet`, `elapsedSeconds`, `timerInterval`,
  `promptStartedAt`, `promptElapsedMs`, `promptTimingActive`, `questionNumber`,
  `retryQueue`, `audioPlaybackTimer`.
- `settings-controller.js`: `selectedTheme`, `selectedJlptLevel`.
- `navigation-controller.js`: `sidebarCollapsed` (saved in `settings`, and
  applied as `:root[data-sidebar="collapsed"]` by `theme-init.js` before first
  paint so launch never animates).
- `grammar-controller.js`: `grammarEntries`.
- `grammar-lessons-controller.js`: `grammarPracticeData` (point evidence and
  sessions; the Grammar Practice rounds that first wrote it were removed, and
  its saved data is kept).

Grammar lessons are data (`src/shared/grammar-lessons-data.js`, schema at the
top of the file) checked by a pure engine (`src/shared/grammar-lessons-engine.js`)
that validates lessons and unit tests, applies the unlock rule, scores quizzes,
draws unit tests and normalises progress. A lesson is completed by passing its
quiz with 80 percent or better (8 of 10); each unit ends with a 50-question
test drawn evenly from its lessons' quizzes, its practice exercises and its own
question bank (`UNIT_TESTS`), which opens once every lesson in the unit is
complete and passes at 60 percent. The engine also builds the lessons home:
`unitOverview` gives each unit's state, `suggestNext` the next step, and
`reviewItems` a short review of the points the learner keeps missing. Lessons can
also carry optional practice exercises (particle gaps, sentence order, find
and fix), judged by the same engine. Quizzes and practice run in focus mode
through `FocusPractice`, like a Kana round. Progress, with
unit test results under `units`, is saved under `japanese-grammar-lessons-v1`,
which is part of backups.
- `today-controller.js`: `editingTaskId`, `pendingAnkiTask`,
  `ankiSessionInterval`, `ankiCardPollInterval`, `ankiCardPollRunning`,
  `taskCountdownInterval`, `vocabTaskCountdownInterval`,
  `kanjiTaskCountdownInterval`, `systemSuspended`, `lastActivityState`.
- `anki-capture.js`: `automaticAnkiPollRunning`, `nextAutomaticAnkiPollAt`.
- `anki-stats-controller.js`: `ankiCardFilter`, `ankiDetailMode`,
  `ankiConnectionCheck`.
- `persistence.js`: `ankiHistoryHydrated`, `migratedAnkiStats`,
  `lastActiveSessionPersistAt`.
- `bootstrap.js`: `automaticAnkiPollInterval`.
- `state.js` only: `persistedActiveSessions` (read once to seed the four
  active-session globals).

### Globals that change only through a store

The most heavily written globals now have a single writer each. The stores
are plain UMD modules in `src/shared/`, loaded before `state.js`, so they are
unit-tested in Node like the other shared engines.

- `accountability`: `state.js` loads and normalises it, then creates
  `accountabilityStore` (`src/shared/accountability-store.js`). Every later
  change, such as adding, replacing, reordering, or deleting a task, ticking or
  undoing a completion, logging an amount, skipping or rescheduling, reminder
  bookkeeping, changing the daily routine, and the first-run flag, is a named
  store method. Callers still call `saveAccountability()` afterwards, so the number of
  saves per action and the saved shape are unchanged.
- `activeKanaTask`, `activeVocabTask`, `activeKanjiTask`, `activeAnkiSession`:
  these stay plain bindings so every reader is unchanged, but `state.js` hands
  `activeSessionStore` (`src/shared/active-session-store.js`) the only two
  callbacks that reassign them. Starting, resuming, pausing, completing,
  restoring after a relaunch, suspend and resume bookkeeping, and AnkiConnect
  card readings all go through the store. `studyTimer.advance` still updates
  elapsed time on the session it is given.
- `ankiStats`: `state.js` loads and normalises the local storage copy, then
  creates `ankiStatsStore` (`src/shared/anki-stats-store.js`) with read and
  assign callbacks, because `hydrateAnkiHistory` replaces the whole record with
  the first SQLite page. Adding, upserting, renaming, or deleting a session,
  appending an older page, merging a session's card detail, sorting before a
  save, and taking the counts and data version from database replies are named
  store methods. Each method reads the current record when it runs, so a reply
  that lands after hydration updates the new record, as before. Callers still
  call `saveAnkiStats()` and still set `ankiStatsVersion` themselves.
- `vocabData`: `state.js` creates `vocabDataStore`
  (`src/shared/vocab-data-store.js`) with read and assign callbacks while the
  binding is still null, plus the two normalisers it needs (the Vocab engine's
  settings normaliser, looked up when called, and `normaliseFoundationData`).
  The first Vocab load builds the record through the store, and `saveVocabData`
  normalises it there. Vocab Practice's set up and, under `foundation`, word
  stats entries and finished rounds are named store methods (older saves keep
  their other fields as they are). Callers still call `saveVocabData()`
  afterwards.

`tests/source-audit.js` fails if any renderer file other than `state.js`
assigns to these globals or their properties, deletes from them, or calls an
array mutator on them. Code that receives one of these objects under another
name (a `task` or `session` parameter) is not covered by that check, so keep
mutations inside the stores. Two such cases remain on purpose: the N5
Foundations drill updates its running session object (`foundationSession`) and
the word stats object returned by `foundationWordStats` in place as answers
arrive, the way `studyTimer.advance` updates a running task session.
`persistFoundationSession` hands the drill object back to the store before each
save, and `saveVocabData` rebuilds both from the saved shape.

### Top-level name collisions

Because the scope is shared, a second top-level `function` or `var` with an
existing name silently replaces the first, and a clashing `let`, `const`, or
`class` stops the later script from loading at all. `tests/source-audit.js`
asks V8 for each loaded script's own top-level names (every script in
`index.html`, every path in `feature-loader.js`, and every file in
`src/renderer`) and fails if any name is declared by more than one script.
Give a new helper a feature-specific name, or keep it inside the controller's
own function scope, rather than reusing a name another script already owns.

### Next candidates

The in-place updates to the N5 Foundations drill session and word stats
(above) are the largest remaining set of writes into a saved record outside a
store. The calendar dialog code that writes `selectedDashboardDate` and
`calendarViewDate` lives in `persistence.js` and belongs with the Today
controller.

## Daily routine

A daily routine is an optional preset set of ordinary daily tasks for learners
who would rather not choose their own. `src/shared/routine-presets.js` holds the
data and the pure logic, so all of it is unit-tested in Node:

- Levels and tiers are data. Each level lists what its Light, Steady, and
  Intensive tiers ask for (kana, vocab, grammar, kanji, and Anki), and
  a level without tiers shows as coming soon. Knowing kana turns the kana time
  into an extra vocab task, and the Anki task (time limited) is only added for
  learners who use Anki.
- Routine tasks are built through `taskEngine.dailyTaskFromTemplate` and marked
  with `routinePreset` (the tier). The learner's own tasks never carry it.
- `planRoutineChange` works out how to move from the current routine tasks to a
  new set: unchanged tasks are kept, so today's completion still counts; a
  routine task that already has history is retired with `retiredOn`, so earlier
  days keep showing it with its completions; one with no history is removed.
  Completions, details, logs, and the learner's own tasks are never touched.
  `accountabilityStore.applyRoutineChange` applies the plan and saves the
  choice as `accountability.routine`. The renderer asks first when a routine
  task already done today would leave today's list.
- `upgradeAccountability` runs in `state.js` on every load, including after a
  backup restore. It drops the fields of the retired 30-day challenge
  (`studyPlan`) and of the old Starter Routine seeding (`dailyPlan`), and sets
  `onboarded` to false once for anyone who was part way through the challenge,
  so they see the first-run prompt with a short note. Nothing else is changed.

The first-run prompt appears while `onboarded` is false: on a fresh install, and
once for former challenge learners. Nothing is added to Today without an answer.

## Focus practice

Practice sections share one structure: **Set up, then Practice, then Summary**.
Kana uses it today; Vocab, Kanji and Grammar are meant to move onto it the same
way. The behaviour lives in `src/renderer/focus-practice.js` (a classic script
that defines `window.FocusPractice`), the styling in the "Focus practice" block
of `src/styles/practice.css`, and the Kana markup in `index.html` is the
reference example.

### Markup

```html
<section id="kanaView" class="view-panel study-theme focus-practice kana-view" hidden>
  <div class="practice-setup" data-practice-state="setup">
    <header class="topbar page-header practice-setup-header">
      ...title...
      <div class="topbar-actions">
        <div data-practice-carry-slot="setup"></div>   <!-- task countdown sits here -->
        ...script switch...
        <div class="practice-settings">
          <button class="practice-gear" aria-expanded="false" aria-controls="...">...</button>
          <div class="practice-settings-panel" role="group" hidden>...secondary options...</div>
        </div>
      </div>
    </header>
    <p class="practice-task-note" hidden></p>
    <div class="practice-setup-frame">
      <div class="practice-setup-scroll">            <!-- custom scroll frame -->
        <div class="practice-groups">...the section's own selection (Kana: kana tables)...</div>
      </div>
    </div>
    <footer class="practice-setup-footer">
      <p class="practice-setup-summary" aria-live="polite"></p>
      <button class="button button-primary practice-start" data-practice-autofocus>Start</button>
    </footer>
  </div>
  <div class="practice-focus" data-practice-state="practice" hidden>
    <header>
      <div class="practice-focus-bar">           <!-- End | title and pill | meta, as Grammar's quiz bar -->
        ...End session...
        ...title...
        <div class="practice-focus-meta">
          <div data-practice-carry-slot="practice"></div>
          ...live score, practice-timer, question count...
        </div>
      </div>
      ...one segment per question...
    </header>
    <div class="practice-stage">
      <div class="kana-card">                      <!-- Kana: tinted prompt panel above the answer -->
        <p class="practice-prompt-label"></p>
        <div class="practice-prompt"></div>         <!-- huge prompt -->
        <form class="practice-answer">...one input...</form>
        <div class="practice-choices" hidden></div> <!-- choice buttons carry data-choice-index -->
        <p class="practice-hint"></p>
      </div>
      <div class="kana-feedback" hidden>           <!-- tinted panel: icon, title, reveal, Next -->
        <p class="practice-reveal" hidden></p>      <!-- the correct answer after a miss -->
      </div>
    </div>
    <div class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-practice-live></div>
  </div>
  <div class="practice-summary" data-practice-state="summary" hidden>
    <article class="practice-summary-card">...results hero with the score, practice-summary-stats,
      practice-summary-missed, practice-summary-actions ("Done")...</article>
  </div>
</section>
```

### Script

```js
const practice = FocusPractice.create({
  name: "kana",                  // owner name for focus mode
  view: "kana",                  // the showView name this practice lives in
  root: elements.kanaView,
  carry: [elements.taskCountdown],           // moved into the visible state's carry slot
  onLeaveRound: endRound,        // record and reset when another view takes over
  onStateChange: (state) => {},  // for example re-render Set up when it shows
  onSummaryEscape: () => doneButton.click()
});
practice.show("setup" | "practice" | "summary", { focus });
practice.announce("Correct. What sound is this? か");
FocusPractice.bindPopover(gearButton, settingsPanel);
```

- **Focus mode** is app-level: `show("practice")` adds `is-focus-practice` to
  `.desktop-shell`, which removes the sidebar from the layout and makes it
  `inert`. Any other state, or `FocusPractice.releaseFor(view)` (called by
  `showView` before another view appears), restores it, so a hand-off or
  notification can never leave the sidebar hidden. Focus mode leaves the
  learner's sidebar fold (`:root[data-sidebar]`) alone, so the sidebar comes
  back folded or expanded as they left it, and Ctrl+B does nothing mid-round.
- **Ending a round**: only the learner ends a round, with the section's End
  session button, which records it and shows the summary. There is no Exit
  button or Esc shortcut during practice. Leaving for another view records the
  round and returns to Set up.
- **Keys**: 1 to 9 click the matching `[data-choice-index]` button when focus
  is not in a text field; a held key (auto-repeat) answers once. Esc on the
  summary runs `onSummaryEscape`. Set up focuses its
  `[data-practice-autofocus]` element (Start).
- **Answers**: a correct answer advances at once unless the learner turned on
  "Press Enter to continue after each answer". A wrong answer is scored once,
  marks the input (`aria-invalid`), shows the correct answer in
  `.practice-reveal` and announces it, and the card stays until the learner
  gives the right answer themselves (typing it, or choosing the right kana).
  Nothing has to be clicked to carry on.
- **Timers**: a section's accountability timer should only advance while its
  practice page is visible (Kana checks `kanaPracticePage.hidden` in
  `activeTimerCanAdvance`), and start or resume when Start is pressed
  (`beginOrResumeKanaTaskTimer`). The session clock and correct count stay on
  screen during a round, so time studied can be read against results.
- **Kana Set up**: section tabs Practice, Mastery and History, as in Grammar.
  Practice is a DJT-style gojuon table per script for the group picked above
  it (Main, Dakuten or Combinations), each kana a toggle button and each
  column a row pill that selects the whole row. Each column has a lesson
  colour, which the kana keeps on the practice card and in the summary. Both
  shows the hiragana and the katakana tables. Mastery shows the Kana mastery
  card, which lives on Profile (its markup is in `index.html`, and
  `renderKanaMasteryMap` draws it) and moves into the tab while it shows;
  Profile takes it back when it renders. History lists the saved rounds from
  `kana-game-history-v1`, newest first.
- **Rounds**: Kana offers "Until I end the session" (the default, where End
  session shows the summary), every selected kana once, or 10, 20 or 50
  questions. Missed kana come back through the retry queue within the round.
- **Tests**: hidden Electron test windows only run animation frames while a
  script is executing, and a synthetic Enter needs its `char` event to activate
  a button. See the Kana blocks in `tests/accessibility-audit.js`.

## Style boundaries

`src/styles/primitives.css` is limited to shared controls. `src/styles/practice.css`
owns the common page header, section tabs, practice workspace, picker dialog,
library browser, compact scrollbar, and empty-state geometry used across study
features. Product styling lives in `today.css`, `kana.css`, `kanji.css`,
`vocab.css`, `vocab-home.css`, `anki-stats.css`, `grammar.css`, `grammar-lessons.css`,
`profile.css`, and `settings.css`. Shell, dashboard layout, and responsive
overrides remain explicit cross-feature layers.

Grammar and Kana share the study palette and fonts. `study-theme.css` defines
the `--study-*` tokens on `:root` (with dark values), and a section opts in
with the `study-theme` class, which maps the shared tokens to them and sets
the fonts, so shared controls match there. `grammar.css` adds only the
`--lesson-*` colours. The Kana mastery card on Profile borrows the study
tints for its cells without taking on the whole theme.
`fonts.css` holds the bundled DM Sans and Zen Maru Gothic faces, split by
character range so only the pieces a page uses load.

## Desktop lifecycle

`src/main/lifecycle.js` contains deterministic boundaries for startup intent,
window hide/reopen behavior, notifications, renderer power events, atomic JSON
writes, and navigation blocking. `src/main/main.js` wires those boundaries to Electron.
`src/main/app-preferences.js` owns the small main-process preference that decides whether
closing the final window hides Skoura in the tray or quits it. This preference
is deliberately readable synchronously during the native close event.

## Study records

`src/main/study-data-store.js` keeps the study data in `study-data/` inside
the data folder: one small file per record (`<key>.<generation>.txt`) and an
`index.json` naming the live generation of each, with the previous index
kept beside it. A save writes only the records that changed, then the new
index, each through an atomic rename, so a crash mid-save leaves the last
whole set. A key that isn't a plain name, or that Windows keeps for a
device, gets a hashed file name. `study-desk-data.json` from earlier
versions is only read, once, to move it in.

## Notes

Notes runs in two places: in Skoura's own window (`#notesView`) and alone in
Notes' own window (`src/notes.html`). The same scripts serve both, and
reach the rest of Skoura only through `renderer/notes-host.js`.

| File | Responsibility |
| --- | --- |
| `shared/notes-model.js` | The notebook's rules: the page tree, favorites, journal, study plans, trash and limits. Pure. |
| `shared/notes-markdown.js`, `shared/notes-search.js`, `shared/notes-fill.js`, `shared/notes-grammar-log.js`, `shared/skoura-links.js` | Markdown export, search, "Fill from my progress", moving Grammar's old log in, and what a note can link to. Pure. |
| `main/notes-store.js` | The `notes` folder: `notebook.json`, one file per page, the pictures. |
| `main/notes-pictures.js` | Cleaning a picture before it is kept, and the `skoura-note-file:` protocol. |
| `main/notes-backups.js`, `main/notes-export.js` | Daily copies beside the study data's, and writing Markdown where the learner chose. |
| `main/notes-study-day.js`, `main/notes-study-progress.js` | The journal's "Studied" line and a plan's progress, read from Skoura's records in the main process, so Notes' window never receives them. |
| `main/notes-lock.js` | Notes closed while a marked test runs; held in the main process so a reload or crash doesn't lift it. |
| `main/notes-window.js`, `main/notes-preload.js` | Notes' own window: its own session, preload and page. |
| `renderer/notes-*.js` | The page list, the editor (bundled ProseMirror), menus, search, the journal and plans; `notes-controller.js` and `skoura-refs.js` are Skoura's window's side. |

Only one page writes the notes at a time: Notes' window while it is open,
otherwise Skoura's page (`handleNotesWrite` in `main.js`). Notes' window
asks Skoura's window, through the main process, for what can be linked and
to open a link.

## Indexed Anki history

`src/main/anki/database.js` stores sessions, cards, per-session card state, individual
reviews, tags, derived weakness state, and versioned summary caches in SQLite.
Review time, card, session, deck, tag, and weakness lookups are indexed. The
renderer requests paged session summaries and hydrates card rows only for the
selected session.

`src/main/anki/history-worker.js` owns the database and lifetime interpretation in a
Node worker thread. A database data-version change invalidates cached summaries;
an unchanged version reuses the saved analysis. The renderer receives compact
results and never walks the complete lifetime history on its UI thread.

The interpretation itself lives in `src/shared/anki-analysis.js` and
`src/shared/anki-timeline.js`, because both the worker and the renderer load
them (the renderer for per-session insight, the rolling timeline chart, and
the preview fallback that has no worker). The packaged
worker runs from `app.asar.unpacked`, where Node can only require files that
were unpacked too, so both files are listed in `asarUnpack` next to
`src/main/anki/**/*`. `tests/release-config.js` follows the worker's relative
requires and fails if any of them would stay inside `app.asar`, and the
installed-release test runs a lifetime analysis in the installed app.

## Verification

`npm test` runs:

1. Recursive JavaScript syntax validation.
2. Source and theme-token audit.
3. Unit tests for product rules and data normalization.
4. Content-integrity tests for all 720 vocabulary entries, 101 foundation kanji,
   149 grammar points, every grammar lesson
   (schema, furigana checked against the vocabulary data, no romaji), category
   links, example words, and furigana records.
5. Production renderer-logic tests for Kana adaptation and Anki interpretation.
6. Main-process integration tests for tray, startup, notifications, power,
   persistence, and navigation.
7. SQLite migration, indexing, CRUD, worker, weakness-state, and cache tests.
8. Electron end-to-end tests, including lazy loading and list windowing.
9. Light, dark, normal-size, minimum-size, keyboard, Narrator-tree, Windows
   display-scale, reduced-motion, large-text, and contrast audits.
