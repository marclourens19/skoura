# Skoura privacy

Skoura keeps everything on your computer. Your tasks, notes, practice answers,
practice test results, progress, settings, reminders and Anki stats are saved
in Skoura's data folder on this PC.

The N5 practice tests in **Exam** run entirely on this PC. Their questions and
listening audio come with Skoura, your answers are marked on this PC, and your
results stay in Skoura's data folder, where **Delete all local data** in
Settings removes them.
Nothing about them is sent anywhere.

Skoura goes online in two cases only: when you take the **certification
exam**, and when you check for updates (see below).

## What Skoura does not collect

Skoura has no accounts, ads, tracking or analytics, and no cloud sync. It
never sends your study data to Skoura or to anyone else.

Skoura has no automatic updater: it never downloads or installs anything by
itself, and it contacts no server when it starts unless you switch on
**Check once a week** (see below).

## The certification exam

The certification exam goes online only when you press Start, Continue or
Claim:
- a check that you're a person (Cloudflare Turnstile);
- an ID for this computer, made from Windows' own ID for it and scrambled so
  it can't be turned back or matched with any other app;
- your answers, to be marked. They are never kept.

If you pass and claim a certificate, your name goes with the claim. It is
stored only for a certificate with a public page, which needs you to be 18 or
over and to agree.

The full details are in the certification exam's own privacy notice (Settings,
Legal), including what is kept, for how long, and your rights.

Opening the Exam page, or any other page, sends nothing. Dependency checks and code-signing timestamps only
happen on a developer's machine while a release is being built.

## Checking for updates

**Check for updates** in Settings > Help & about asks GitHub, where Skoura is
published, for the number of the newest Skoura release. Skoura asks only when
you press it, or once a week if you switch on **Check once a week**, which is
off until you do. The request carries no study data, no cookies and not even
your version of Skoura: the two numbers are compared on this PC. Like any
website, GitHub sees your IP address and the time of the request, and
GitHub's own privacy statement applies. If there's a newer version, Skoura
shows a link to its release page. It never downloads or installs it for you.

## Anki and AnkiConnect

If you use the Anki features, Skoura talks to the AnkiConnect add-on through
`127.0.0.1`, which never leaves your own computer. The card and review details
behind your Anki stats are saved in Skoura's data folder. Skoura reads your
reviews but never changes your Anki scheduling.

## The Japanese voice

The listen buttons use VOICEVOX, a speech engine installed with Skoura. Skoura
starts it on this PC when a page first needs a voice and talks to it through
`127.0.0.1`, which never leaves your own computer. It is sent only the
Japanese line to be said, and it stops when Skoura quits. VOICEVOX makes an
empty `voicevox-engine` folder in your local AppData folder. Skoura locks its
dictionary and presets, so it has nothing to save there.

## Links to websites

Links, such as the guides in Grammar and Get Anki, open only when you choose
them. They open in your normal web browser, where that website's own privacy
policy applies. Help & about's **Website** opens skoura.app, which has its own
privacy page: no cookies, no analytics and no tracking.

## Diagnostics and problem reports

**Copy diagnostics** puts a short technical summary on your clipboard: your
Skoura and Windows versions, your app settings, which connections work and how
many Anki sessions and reviews are saved. **Copy details for a bug report**
first shows you a shorter list: your Skoura and Windows versions, your
screen's size and scale, your theme, your level and whether Anki is
connected. It copies exactly what it shows, and only when you press Copy.
Neither one includes your answers, task titles, notes, names, deck names,
card text or file paths. **Report a problem** opens Skoura's issues on GitHub
in your browser. Skoura never sends any of these for you: only what you paste
into a report is shared.

## Backups and deleting your data

A backup is saved only where you choose. Restoring a backup replaces what is
saved on this PC.

Skoura also keeps an automatic copy of your data from each of the last 7 days
you used it, in the `backups` folder inside its data folder. These copies never
leave this PC, and **Delete all local data** removes them too.

Uninstalling Skoura keeps its data folder, so an upgrade or reinstall does not
lose your progress. To remove your data, use **Settings > Data & backup >
Delete all local data** before you uninstall.

## Keeping your data safe

Skoura does not encrypt your data or your backups. They are protected by your
Windows account and its file permissions, so anyone who can use that account,
or open a backup file, may be able to read your study content. Keep backups
private, and store anything sensitive somewhere else.

## Running in the background

**Keep running in the tray** and **Start with Windows** let Skoura keep
reminders and Anki tracking going. You can switch both off in Settings, and
**Quit now** under Quit Skoura completely closes Skoura entirely.

## Contact

For anything about your data or your privacy, email **support@skoura.app**.
