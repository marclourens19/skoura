# Skoura

Skoura is a local-first Windows study desk for everyday Japanese learning. It
combines a focused daily task list with Kana, vocabulary, kanji, grammar, and
optional AnkiConnect insights. Learner data stays on the computer and can be
backed up from Settings.

> Skoura is an N5-focused public alpha. Expect bugs, back up important progress,
> and do not treat its content as an official JLPT syllabus or a substitute for
> a qualified teacher.

## What is included

- **Today:** dated and repeating study tasks, an optional daily routine (Light,
  Steady, or Intensive) that adds preset kana, vocab, grammar, kanji, and Anki
  tasks, reminders, notes, timers, automatic completion evidence, and
  crash-safe active sessions
- **Kana:** selectable hiragana and katakana, dakuten and combinations,
  reading, typing and listening directions, adaptive retries, mastery
  tracking, and an optional timer that never ends practice
- **Grammar:** 115 short lessons in 18 units that unlock in order, each one
  scrolling page with the pattern, tables and a cheat sheet, a timed quiz with
  an explanation for every answer, listen buttons on every example, a test at
  the end of each unit, and a searchable 149-point grammar dictionary
- **Vocab:** the Skoura N5 deck, 1,261 words in 20 groups studied as
  flashcards with spaced repetition (FSRS), furigana, example sentences,
  audio and pictures, plus a searchable dictionary
- **Kanji:** 104 N5 kanji taught through 94 radicals and 228 words across five
  levels, with lessons, mnemonics, stroke order, spaced-repetition reviews,
  extra study, a practice tab and a dictionary
- **Reading:** a shelf for your own Japanese books, kept in a local
  `reading-library` folder, with page-by-page reading and narration
- **Anki Stats:** optional AnkiConnect session capture, card-level evidence,
  SQLite history, weakness interpretation, and repair suggestions
- **Profile:** an overview, study statistics, a calendar and milestones
- **Settings:** the daily routine, system/light/dark themes, tray behavior,
  Windows startup, notifications, backup and restore, diagnostics, privacy, and
  local-data tools

## Requirements

- Windows 10 or newer
- Node.js 24 or newer for development (the version bundled with Electron 43;
  the Anki history uses `node:sqlite`)
- Anki desktop and AnkiConnect only if Anki tracking is wanted

Skoura is independent from the JLPT administrators, Anki, Cure Dolly, Tae Kim,
Genki, and The Japan Times Publishing. It does not include Genki textbook
pages, answers, audio, or other paid course content.

AnkiConnect can be installed in Anki through **Tools → Add-ons → Get Add-ons**
using code `2055492159`. Skoura reads review evidence and does not change Anki
scheduling.

## Run locally

```powershell
npm install
npm start
```

The application runs from Electron. Development dependencies, build output,
local databases, logs, and editor metadata are excluded from Git.

## Verify a change

```powershell
npm test
```

The test suite covers syntax and source integrity, learning rules, the full
versioned vocabulary/kanji/grammar datasets, renderer logic, SQLite storage, the
Anki worker, main-process lifecycle behavior, end-to-end workflows, UI
consistency, accessibility, display scaling, and light/dark contrast.

The Electron-based suites run in throwaway profiles under your system temp
folder and delete them afterwards, so a test run does not touch your saved
Skoura data or leave files in the repository. Start them through the `npm run`
scripts, which use `tests/run-electron-test.js`, rather than calling `electron`
on a test file directly.

Useful focused commands are listed in `package.json`, including:

- `npm run test:unit`
- `npm run test:content`
- `npm run test:e2e`
- `npm run test:ui`
- `npm run test:accessibility`
- `npm run test:display-scale`
- `npm run test:contrast`
- `npm run test:licenses`
- `npm run test:profiles`

## Project layout

```text
skoura/
├── .github/                CI workflow, Dependabot, and issue templates
├── assets/                 Runtime icons, original artwork, and bundled data
│   ├── app/
│   ├── icons/
│   ├── milestones/
│   ├── source/navigation/
│   └── third-party/        Bundled third-party data, fonts, and licences
├── docs/                   Architecture, privacy, security, release, and contribution notes
├── scripts/                Content checks, pictures, voice engine, packaging, and signing
├── src/
│   ├── main/               Electron main process and desktop integrations
│   │   └── anki/           AnkiConnect, SQLite, and analysis worker
│   ├── renderer/           Feature controllers and browser runtime
│   ├── shared/             Learning data and pure domain logic
│   ├── styles/             Shared and feature-specific styles
│   └── index.html          Application shell
├── tests/                  Unit, integration, UI, and release checks
├── LICENSE
└── package.json
```

Packaging is configured in `scripts/electron-builder.config.cjs`. Release notes
are in the [changelog](docs/CHANGELOG.md).

The renderer is split by feature and loads larger Vocabulary, Kanji, and Anki
features only when needed. Anki history is stored in indexed SQLite tables and
lifetime analysis runs in a worker so it cannot block typing or scrolling.
See [Architecture](docs/ARCHITECTURE.md) for the boundaries.

## Local data and privacy

Skoura stores study data in the Electron user-data folder, not in this
repository. Settings can open that folder, export or restore a backup, copy
privacy-safe diagnostics, and delete all local data.

Closing the window can keep Skoura in the system tray so reminders and Anki
capture continue. This is optional and can be disabled. Uninstalling preserves
learner data for upgrades until it is explicitly deleted.

Read the full [Privacy notice](docs/PRIVACY.md) and
[Third-party notices](docs/THIRD_PARTY_NOTICES.md).

Study data and exported backups are not encrypted by Skoura. Keep them within a
trusted Windows account and do not attach a real backup to a public bug report.

## Windows packaging

Public installers must be signed. The release command fails closed when signing
credentials are unavailable. An explicitly labelled unsigned installer can be
built for local testing only.

See [Windows release process](docs/RELEASING.md) before distributing a build.

## Licence

Skoura is free, open-source software under the [MIT License](LICENSE). Anyone
may use, copy, change and share it, as source or as installers, as long as the
licence and copyright notice go with it. The licence doesn't cover the Skoura
name and logo: a changed build shouldn't present itself as official Skoura.

Third-party assets and data remain under their own terms, and some of them
(the Irasutoya pictures, for example) only allow non-commercial use. See
[asset provenance](docs/ASSET_PROVENANCE.md) and
[third-party notices](docs/THIRD_PARTY_NOTICES.md).

## Reporting problems

Use the privacy-safe **Copy diagnostics** and **Report a problem** actions in
Settings. Do not post backups, card content, deck names, notes, or personal
paths. Report security issues privately as described in the
[security policy](docs/SECURITY.md).

## Contributing

Keep changes inside the existing feature boundaries, reuse the shared UI
primitives, and run `npm test` before opening a pull request. Do not commit local
study data, Anki databases, build output, credentials, or generated test
profiles. See the [contribution guide](docs/CONTRIBUTING.md) for details.
