# Changelog

## 0.2.2

- **Automatic backups:**
  - Skoura keeps a copy of your data from each of the last 7 days you used
    it, on this PC only.
  - **Settings → Data & backup → Restore an automatic backup** brings one
    back. Your Anki history and terms stay as they are.
  - Changing the PC's clock, time zone or folders doesn't break the copies.
  - **Delete all local data** removes them too.
- **Saving problems are shown:** if a change can't be saved (for example,
  storage is full or the disk refuses it), a calm note says so and suggests
  exporting a backup. It clears itself once saving works again.
- **Check for updates:** Settings → Help & about can ask GitHub for the
  newest Skoura release, and shows a link to its release page.
  - It only asks when you press the button, or once a week if you switch on
    **Check once a week**, which is off by default.
  - It sends no study data, no cookies and not even your version, and it
    never downloads or installs anything for you.
- **Bug reports:**
  - **Copy details for a bug report** shows and then copies a short list:
    Skoura and Windows versions, screen size and scale, theme, level, and
    whether Anki is connected. Nothing personal.
  - The bug report form asks for it first.
  - There's a new feature request form.
- **skoura.app:**
  - Skoura's new website is in Help & about as **Website**.
  - New and re-saved certificates link to `skoura.app/verify/…`. Links on
    certificates saved before keep working.
- **New contact addresses:**
  - **support@skoura.app** for help, privacy, certificates and security.
  - **hello@skoura.app** for anything else.
  - Both are in Help & about, and the privacy notice, terms, certificate
    documents and security policy use them.
- **Safer links:** a link opens only if it uses https on the normal port,
  goes to an approved site and carries no user name or password.
- **Privacy notice:** it now says Skoura goes online in two cases only, the
  certification exam and checking for updates, and covers the automatic
  backups and the bug report details. The terms themselves are unchanged,
  so you aren't asked to agree again.

## 0.2.1

- Certificates can't be faked with the installed app:
  - **Debugging switches:** Skoura won't start with Chromium's or Node's
    debugging options, such as `--remote-debugging-port`, or with options
    that switch off its safety features. These could let another program
    draw anything on the page and save it with Skoura's own PDF button. Open
    Skoura from the Start menu or the desktop shortcut as usual.
  - **Changed files:** Skoura checks the files it keeps outside its main
    package when it starts, and won't run if any has been changed, added or
    removed. Reinstalling fixes it.
  - **Claiming:** a certificate that comes back from the server is checked
    with Skoura's public key before it is saved, not only before it is shown.
  - **Test-only switches:** the certification exam's settings for a test
    server on this computer now work only in development builds.
- **The 24-hour wait after a fail:** it now follows the computer, not
  Skoura's data, so reinstalling or deleting Skoura's data doesn't skip it.
  The ID Skoura sends is made from Windows' own ID for the computer,
  scrambled so it can't be turned back or matched with any other app. The
  privacy notice says so. Changing the computer's date, time zone or
  location never skipped it: the server keeps the time.
- **Icons:** every icon and the app icon use the same blue as the Add task
  button, and Exam has a new one-page icon.
- **Vocab:** on smaller screens, the review card's rating buttons now fit
  without scrolling.
- **Grammar:** 18 quiz questions no longer show a stray 。 before the
  question mark.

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
