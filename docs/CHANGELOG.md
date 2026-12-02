# Changelog

## 0.2.0

- **Skoura certification exam:** finish the Skoura N5 course and the Exam
  page unlocks a full N5 test, timed and marked by Skoura's server. Pass it
  and claim a certificate signed by Skoura, in your name: save it as a PDF,
  print it, or (18 and over, if you agree) give it a public page that anyone
  with its ID can check, and add it to LinkedIn. It is a Skoura course
  certificate, not the JLPT and not an accredited qualification. If you don't
  pass, the next try opens 24 hours later, with a countdown.
- **Privacy:** Skoura goes online only when you start, continue or claim the
  certification exam. What is sent, and kept, is in the
  [privacy notice](PRIVACY.md) and the certification exam's own notice
  ([CERTIFICATE-PRIVACY.md](CERTIFICATE-PRIVACY.md)). Everyone is asked to
  agree to the updated terms.
- **Exam:** three N5 practice tests shaped like the real JLPT N5 paper (the
  same sections, question types, counts and times), with a cover page, an
  answer sheet and a Score Report. The listening is recorded with five
  VOICEVOX voices. The Exam page is laid out like the rest of Skoura: a card
  for each test, the certification exam, Course Progress, and About.
- **Kanji:** Practice accepts either reading of a word spelled like another
  (一日, ～人); the review summary lists only what you reviewed; clearer quiz
  wording.
- **Kana:** kana are said with Windows' own Japanese voice where there is
  one, straight away and clearly.
- **Skoura reopens where you left it**, at the same size and place.
- **Fixes** from full bug-hunting passes through Kana, Reading and Grammar.
- **Certificates can't be faked in the app:** a certificate is shown, saved
  as a PDF or printed only if its signature checks out with Skoura's public
  key, so a copy changed on your PC (or in an edited backup) is never drawn.
- **Build tools:** node-tar is pinned to 8.0.5 for newly published
  advisories. It is only used to build the installer, not by Skoura itself.

## 0.1.0-alpha.2

- **Reading:** the 10 Skoura Books can no longer be saved as an EPUB. Their
  pictures are by いらすとや, who are happy for Skoura to show them but not
  for them to be exported or passed on. The other books' EPUBs are unchanged.
- **Electron 45.5.0:** the newest stable Electron, with Chromium 156 and the
  latest security fixes. Build tools are updated for newly published
  advisories too.
- **Testing:** a [testing guide](TESTING.md), a Japanese correction form for
  issues, and Discussions for feedback.

## 0.1.0-alpha.1

The first public alpha of Skoura, a local-first Windows study desk for
Japanese at JLPT N5.

### Study sections

- **Today:** dated and repeating tasks, an optional daily routine (Light,
  Steady or Intensive), reminders, notes, timers, automatic completion from
  study evidence and crash-safe active sessions.
- **Kana:** hiragana and katakana with dakuten and combinations; reading,
  typing and listening practice; adaptive retries, mastery tracking and an
  optional timer. Listening uses Windows' Japanese voice, with VOICEVOX as
  the fallback.
- **Grammar:** 115 lessons in 18 units, each a single page with the pattern,
  tables and a cheat sheet, followed by a timed quiz that explains every
  answer. Each unit ends with a test. Listen buttons cover every example, and
  a searchable dictionary holds 149 grammar points with Learn more links.
- **Vocab:** the Skoura N5 deck of 1,261 words in 20 groups, studied as
  flashcards with FSRS spaced repetition (Again, Hard, Good, Easy). Each card
  has furigana, an example sentence, audio and a picture, and the words are
  searchable in a dictionary.
- **Kanji:** 104 N5 kanji taught through 94 radicals and 228 words across five
  levels. It has lessons with mnemonics and stroke order, spaced-repetition
  reviews with Retype and Wrap up, extra study, a practice tab and a
  dictionary.
- **Reading:** a shelf of 84 books: 10 narrated Skoura Books, Tadoku
  graded readers, Storybooks Japan picture books and Aozora Bunko short
  stories. Each one is read page by page, and some can be saved as an EPUB.

### Progress and tools

- **Profile:** an overview, study statistics by section and date range, a
  study calendar and milestones.
- **Anki Stats:** optional AnkiConnect session capture, card-level evidence,
  SQLite history, weakness interpretation and repair suggestions.
- **Settings:** the daily routine, system, light and dark themes, tray
  behaviour, Windows startup, notifications, backup and restore, diagnostics,
  a Report a problem link and local-data tools.
- **Window:** Skoura reopens at the size and position it was closed at.

### Known limits

- The content covers JLPT N5 only, and later levels are planned.
- The installer is not code-signed yet, so Windows SmartScreen asks you to
  choose **More info → Run anyway** the first time.
- The いらすとや pictures, the VOICEVOX engine and the Reading books are not
  in the repository. The installer includes all of them (see
  `docs/RELEASING.md`). A source checkout without them shows placeholders and
  uses the system voice.
