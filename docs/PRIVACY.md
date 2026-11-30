# Skoura privacy

Skoura keeps everything on your computer. Your tasks, notes, practice answers,
progress, settings, reminders and Anki stats are saved in Skoura's data folder
on this PC.

## What Skoura does not collect

Skoura has no accounts, ads, tracking or analytics, and no cloud sync. It
never sends your study data to Skoura or to anyone else.

This alpha has no automatic updater, and Skoura does not contact a Skoura
server when it starts. Dependency checks and code-signing timestamps only
happen on a developer's machine while a release is being built.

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
policy applies.

## Diagnostics and problem reports

**Copy diagnostics** puts a short technical summary on your clipboard: your
Skoura and Windows versions, your app settings, which connections work and how
many Anki sessions and reviews are saved. It never includes your answers,
task titles, notes, deck names, card text or file paths. **Report a problem**
copies your own description with the same summary, and only when you press
Copy report. Skoura never sends either one for you.

## Backups and deleting your data

A backup is saved only where you choose. Restoring a backup replaces what is
saved on this PC.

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
