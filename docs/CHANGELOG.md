# Changelog

## 0.3.0

- **Notes, a study notebook inside Skoura:**
  - **Notes** in the sidebar, under Today. Pages of your own, in sections
    you name, with pages inside pages, **Favorites** and a **Trash** that
    keeps deleted pages until you delete them forever.
  - Blocks from the `/` menu or the + beside a line: text, headings, lists,
    to-dos, callouts, toggles, quotes, dividers, pages and pictures, with
    Markdown shortcuts that work with Japanese input on too. Bold, italic,
    underline, strike, highlight and code.
  - Furigana over any kanji (`Ctrl+Shift+F`), and search that finds
    readings: typing たべる finds 食べる.
  - Links into Skoura: type `@` to link any lesson, unit, test, kana row,
    kanji, word, book or the Exam, or add a Lesson, Word or Kanji card.
    A link opens it in Skoura, and never skips Grammar's order.
  - A **Notes** button in Grammar lessons, on Vocab cards, in Kanji entries
    and in Reading books opens your page about it, made for you the first
    time.
  - A **Journal** with a page for each day you write, what you studied in
    Skoura that day, and a month view.
  - **Study plans**: an exam date, tasks for each section with due dates,
    Table, Board and Calendar views, and **Fill from my progress**, which
    suggests tasks from what you've done.
  - **Open beside Skoura** opens Notes in its own window, sharing the
    screen with Skoura so your page stays in view while you study.
  - Your own pictures (PNG, JPEG, WebP, GIF or BMP, up to 20 MB). Pictures
    from Skoura's lessons, cards and books can't be copied into a note.
  - **Export as Markdown** saves a page, with its pictures, as a `.md`
    file.
  - Notes closes while a marked quiz, test or exam runs, and opens again
    when the results show.
  - Saved as you type, at least every two seconds while you keep typing.
    Notes are in every backup, with their pictures, and in the automatic
    daily backups. A damaged page file is put aside, never deleted.
  - Light and dark themes, display scaling, and full keyboard and screen
    reader use.
- **Grammar's My log is now the Grammar log in Notes:** each point you kept
  moved once, as its own page with its example, note and fuzzy or solid
  tag. **Add to Grammar log** on a Dictionary entry, and **Open Grammar log**
  on the Lessons tab, open it. Grammar has three tabs: Lessons, Dictionary
  and Resources.
- **Settings → Data & backup** lists **Notes** under **Included in a
  backup**, in place of Grammar notes.
- **Welcome** says Skoura Alpha v0.3 and shows Notes and Anki Stats beside
  the other sections, and its guide, How Skoura works, is clearer: start on
  Today, learn one step at a time, a little every day, keep your notes in
  Notes, and see how far you've come.
- **Faster after a long history:**
  - Profile opens at once. With ten years of study behind it, it could take
    more than a minute.
  - Skoura starts with about a third of the code it loaded before, and
    Grammar's lessons load only when you open Grammar.
  - Switching sections no longer stalls while the page is measured again.
  - Saving an answer writes only what changed, instead of every record you
    have.
- **How your study is saved:** each part of your study is now its own file,
  so a save writes only the parts that changed and always lands whole. The
  data file earlier versions wrote is moved in on the first start and then
  left as it was. Backups keep their format and still restore in 0.2.x.
- **Electron 45.7.0:** Skoura runs on Electron 45.7.0 (it was 45.6.1), with
  Chromium 156.0.8078.129, Node.js 24.23.0 and their newest security fixes.

## 0.2.4

- **Pictures packed for Skoura only:** the いらすとや pictures, and the pages
  and covers of the Skoura Books, ship in one scrambled bundle that only
  Skoura reads, instead of as image files that could be copied out of the
  installed app. You see exactly the same pictures. It keeps them from being
  handed out; it isn't encryption.
- **The old Vocab practice sets are gone:** the "Choose today's vocabulary"
  picker, custom sets, the set drill and its summary, and the timed Vocab
  task. Decks and Word Practice replace them. Old saves and backups still
  load; a timed Vocab task that was still running is cleared.
- **Grammar practice counts in Profile:** Grammar Practice and Review runs
  now show in Profile's Retention, Answer accuracy and Study activity. Before,
  only lesson quizzes counted.
- **Course fixes:**
  - Grammar: lesson 29 is now "Saying "And" and "With" Using と"; the 何か
    exercise teaches 何か + adjective + もの; Spot the mistake explanations
    no longer call the mistake fine; a word written twice in a translation.
  - Vocab, Kanji and the Exam use British English throughout (primary
    school, jumper, biscuits, colour, metre); Grammar stays in American
    English. Kanji reviews still accept "skillful" and "unskillful".
- **Fit and finish:**
  - Long words such as よろしくおねがいします fit their Vocab and Kanji
    Practice tiles, and a long meaning shows in full when you point at it.
  - Big numbers have a comma everywhere (1,261).
  - The Exam page's title matches every other page, and the Kana tabs sit
    at the same height as everyone else's.
  - The "Milestones earned" note sits above the Start bar instead of
    covering it.
  - Reading's In progress and Finished tabs say "No books in progress yet"
    and "No finished books yet" instead of blaming filters you never set.
  - Vocab's "Words studied" counts calendar days, like Kanji and Profile (its
    day started at 4am).
  - Profile shows "< 1 min" or the real minutes for a short session, not "—"
    or "0 min".
  - Kana History never shows a round above 100%.
  - Anki Stats' Rename and Remove session dialogs have proper spacing, and
    the "Anki isn't on this computer" buttons fit on one line each.
  - Today's task line shows its full text when you point at it, if it's cut
    short.
  - Wording and capitals match across Kanji, Vocab and Kana; six dialogs
    have names that screen readers read out; a dialog's heading no longer
    draws a focus ring when it opens from the keyboard; the main button in
    a few Vocab dialogs uses the same blue as the rest of Skoura.
- **Less code:** unused parts are removed, including a Vocab page nothing
  led to and five requests between Skoura's window and the app that
  nothing used.

## 0.2.3

- **Skoura Japanese Proficiency (SJP):**
  - Skoura's levels are SJP-5 to SJP-1, counting down like the JLPT. Each
    prepares you for the matching JLPT level. SJP-5 (JLPT N5) is available
    now; SJP-4 to SJP-1 are on the way.
  - The level picker, Welcome, routine setup, Exam, Profile and its journey
    milestones say SJP-5. Practice tests, the N5 kanji, words and grammar,
    and the Skoura N5 deck keep their JLPT names.
  - Saved progress, milestones, earned dates and backups are unchanged.
- **The SJP-5 exam and certificate:**
  - The certification exam is the SJP-5 exam. Passing it earns an SJP-5
    certificate with a new design and an ID that starts `SJP5-`.
  - The certificate, the exam's result and its Score Report show no CEFR
    level. The practice tests still show their CEFR guide.
  - Certificates issued before 0.2.3 (`SK-N5-` IDs) are kept, drawn and
    checked exactly as before.
  - **Print** opens the certificate as an A4 landscape PDF in your PDF app,
    where you can see it before printing. Windows' own print dialog had no
    preview and showed Portrait.
  - Long names fit on the certificate and the Exam card.
  - The certificate terms and SJP-5 exam privacy notice are updated
    (`certificate-2`). Skoura shows them before the exam and when you claim.
  - Claiming a certificate needs 0.2.3; older versions are asked to update.
- **Certificates in Settings:** **Settings → Certificates → View SJP
  certificates** lists SJP-5 to SJP-1 and the certificates you've earned.
  Profile no longer shows them.
- **Exam page:** the SJP-5 exam has its own card under Course Progress.
  During the SJP-5 exam only, screenshots and recordings show black, and
  copying, printing and saving the page are switched off. A reload, crash
  or close turns this off again.
- **Leaving Skoura during the SJP-5 exam:** while a section's questions are
  on screen, leaving Skoura (another window, a notification, the tray icon,
  minimising, the lock screen or sleep) once gives a warning; a second time
  ends the sitting as not passed. The breaks between sections are free.
  Skoura's server keeps the count. Skoura's reminders wait, and the tray
  menu's Check for Updates… and Acknowledgements are greyed, while the exam
  or the Kana Test is on screen.
- **Use Anki with Skoura:** a new switch in **Settings → Connections**, also
  set by "I use Anki" in Welcome. When it's off, Anki Stats, Anki tasks and
  Anki's Settings rows are hidden and Skoura stops reading your reviews.
  Nothing is deleted: turning it on brings it all back. If you're updating
  and nothing shows you've used Anki with Skoura (no Anki sessions, Anki
  tasks or reviews read from Anki), it starts off; turn it on any time.
- **Reading: 66 Skoura Books.** NPO Tadoku's graded readers (56 books) are
  removed at the publisher's request, and Skoura has written 56 books of its
  own to take their place. The 10 Skoura Books already on the shelf are
  remade in the same new style, so there are 66 Skoura Books, plus
  Storybooks Japan and Aozora Bunko: 84 books in all.
  - Skoura's own levels: **Starter**, **Level 1** and **Level 2**, using
    only N5 words and grammar, with furigana on every kanji.
  - Every Skoura Book is narrated by a VOICEVOX voice, reads its title
    aloud, and has いらすとや pictures.
  - Reading progress for a removed book no longer counts; milestones
    already earned stay.
- **The Kana Test:** already know kana? Choose **Take Kana test**, under
  **Already know kana?** in the Kana section's settings (the cog), to take a typed test, one for hiragana
  (114 items) and one for katakana (127): every kana, the voiced ones, the
  combinations, and a short word round. 10 seconds an item, 90% to pass each
  script. During a test, screenshots show black and copying is off; leaving
  Skoura once gives a warning, a second time ends the test, and ending or
  closing mid-test counts as not passed. After a fail, that script waits an
  hour. Passing both marks Kana as mastered, the same as practicing it: the
  Kana section and its tasks are hidden (**Show Kana** in Settings brings it
  back), and it counts towards SJP-5 eligibility.
- **Voice: every speaker button plays on the first click:**
  - **Recorded ahead of time.** Every speaker button in Vocab, Grammar,
    Kanji and Kana, and the sample in Settings → Reading & audio, plays a
    clip recorded with VOICEVOX, in both voices (20,330 clips, 131 MB): the
    Skoura N5 deck's Word and Sentence, the words Practice's Listening
    rounds say, Grammar's listen buttons (lessons, quick checks, practice,
    unit tests, Exam Practice review and the Dictionary, at normal speed
    and the slower second click), Kanji's words, readings and example
    sentences, and Listen to kana. Before, the voice was made on the spot,
    and while VOICEVOX started up a click could do nothing, so you had to
    press again and again. The exam's listening audio and the books'
    narration were already recorded.
  - **In your voice.** Everything speaks in the voice chosen in **Settings →
    Reading & audio**. Deck cards (at 90% speed) were always 玄野武宏.
  - **Labels aren't read aloud.** A dialogue's speaker labels (A:, B:,
    Ａ：, a name such as 田中さん:), at the start of a line or in the middle,
    are never said, live or recorded; Kanji's example dialogues used to say
    "A" and "B". The second speaker takes the other voice.
  - **Kana, short and clear.** Listen to kana always uses 玄野武宏, whichever
    voice Settings has: each sound short and crisp, no longer drawn out or
    breathy. Settings → Reading & audio says so.
  - **"Say the word aloud when the answer shows" works.** This Deck setting
    was saved but never used. On (the default), turning a card over says
    its word; off, the card stays quiet until you press Word or Sentence.
  - **Every word said as it's read.** Practice's Listening rounds said
    words written alike but read differently the same way (～時 as じ and
    とき, ～人 as じん and にん, 九, 十, ～中, 火, 方), so one of each pair
    was wrong; they now say the reading their Deck card gives. Where
    VOICEVOX misreads a kanji (暇 as いとま, 日本 as にっぽん, 薬 as やく),
    the clip says the furigana, and a particle は or へ is still "wa" or
    "e".
  - **Anything not recorded** loads the voice it needs ahead of time, and
    on a PC without a Windows Japanese voice waits for VOICEVOX instead of
    staying silent.
- **The installed app has no menu:** Alt no longer shows File, Edit, View
  and Window, and Ctrl+R, F5 and the developer keys do nothing, so a page
  can't be reloaded by accident (in the middle of an exam, say). F11 still
  goes full screen.
- **Docs:** **Settings → Help & about → Docs** opens Skoura's new guide and
  FAQs at skoura.app/docs in your browser.
- **Tray menu:** right-click Skoura's tray icon for Check for Updates…
  (the same check as Settings, answered in Skoura's own window), Acknowledgements
  (skoura.app's page thanking everything Skoura is built on) and Quit
  Skoura. A single click on the icon now opens Skoura.
- **Terms of use and privacy notice:** updated for SJP and the SJP-5 exam.
  When you first open 0.2.3, Welcome asks you to agree to them again before
  you carry on. Your study and settings stay as they are.
- **Electron 45.6.1:** Skoura runs on Electron 45.6.1 (it was 45.5.0), with
  Chromium 156.0.8078.129, Node.js 24.23.0 and their newest security fixes.
- **Installer:** built with electron-builder 26.18.0, which packs it about
  16 MB bigger. Recorded audio adds another 131 MB (Vocab's 32 MB, and
  99 MB for Grammar, Kanji, Kana and Settings), to the installer and to
  what gets installed.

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
