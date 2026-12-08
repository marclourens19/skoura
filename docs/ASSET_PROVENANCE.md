# Asset provenance

This file records the redistribution status of non-code assets shipped in a
Skoura installer.

## Skoura artwork

The application icon, navigation icons, milestone icons, and their source
artwork were created specifically for the Skoura project during development.
They are covered by the Skoura project licence. Runtime versions are stored in
`assets/app`, `assets/icons`, and `assets/milestones`. Original working artwork
under `assets/source` is kept in the source repository and excluded from the
installer.

## Anki logo

`assets/icons/anki.png` is the unmodified Anki logo, resized proportionally for
use when referring to Anki and AnkiConnect. Copyright Alex Fraser. Anki's
licence grants a limited alternative permission for this referential use when
the work links to <https://apps.ankiweb.net>, makes clear that it is independent
of Anki, and does not modify the logo. Skoura satisfies those conditions and is
not affiliated with or endorsed by the Anki project.

## Skoura sounds

`assets/sounds/page-turn.ogg`, the Reading page-turn sound, is Skoura's own:
it is made by code in this repository (`scripts/lib/page-turn-sound.js`,
filtered noise from a seeded random source), not recorded or downloaded, and
is covered by the Skoura project licence.

## いらすとや illustrations

`assets/illustrations/irasutoya` holds 1,775 unmodified illustrations by Takashi
Mifune (みふねたかし) from いらすとや (<https://www.irasutoya.com/>): 136
downloaded on 20 October 2026, 269 for the Kanji course's kanji and words (in
`kanji/`) on 17 November 2026, and 1,159 for the vocabulary decks on 26 and 27
November 2026, and 211 for the Skoura Books on 5 and 6 December 2026 (in
`books/`). The folder is git-ignored and is never committed: the
files come from private storage through `scripts/pictures.js` (see
`docs/RELEASING.md`). `assets/illustrations/irasutoya-manifest.json`, which is
tracked, records each file's source post, source URL, dimensions, SHA-256 hash
and asset-review decision, and the sync script checks every copied file
against it. The review accepted 1,701 of them; only accepted files are listed
in `src/shared/illustrations-data.js` and `src/shared/deck-pictures-data.js`
and shown in the app, and the others wait for review. `src/shared/pictures.js` resolves every picture and returns nothing
for a missing file, so the app works without the folder. Only the pictures
the app shows go into the installer: the `books/` sources (the Skoura Books'
pages ship already drawn) and pictures waiting for review stay out, and
`npm run verify:installer` refuses any other. Download new
pictures from irasutoya.com only, and add each to the manifest.

Since 0.2.4 no いらすとや picture ships as an image file. The installer
carries the pictures the app shows in one scrambled bundle
(`resources/pictures/irasutoya.skp`), and each Skoura Book's pages and cover
scrambled too. Skoura unscrambles them in memory when it shows them, through
its own `skoura-picture:` protocol, and never writes them to disk
unscrambled; the app has no way to save, drag or export a picture
(`src/main/picture-bundle.js`, `src/main/picture-store.js`). This is a
speed bump, not encryption: the way to unscramble ships inside the app, so a
determined person could undo it. What it stops is the easy case, opening the
install folder or unpacking `app.asar` and finding ready-to-use pictures.

Copyright stays with the creator. Under the creator's terms
(<https://www.irasutoya.com/p/terms.html>) and FAQ
(<https://www.irasutoya.com/p/faq.html>), use in an app with no ads and no paid
features is non-commercial and has no limit on the number of illustrations.
An app with ads, in-app purchases or other income is commercial, and more than
20 illustrations then needs the creator's paid permission. Donations are not
covered by the FAQ, so Skoura asked the creator, who replied by email on
1 December 2026 that using more than 20 illustrations with an optional
donation link is fine, as long as the app cannot export or distribute the
pictures. Sponsoring Skoura is therefore optional and unlocks nothing, and no
feature may export or share the pictures. The
illustrations must not be passed on as a collection of materials, which is
why the folder stays out of git. Credit
is not required; Skoura credits いらすとや in `docs/THIRD_PARTY_NOTICES.md`.

## JLPT vocabulary source

The vocabulary source data and its MIT licence are kept together under
`assets/third-party/jlpt-word-list`. Full attribution is in
`docs/THIRD_PARTY_NOTICES.md`.

## Fonts

DM Sans and Zen Maru Gothic are kept with their SIL Open Font License texts
under `assets/third-party/fonts`. They are unmodified WOFF2 files from the
Fontsource packages; attribution is in `docs/THIRD_PARTY_NOTICES.md`.

## External learning resources

Skoura links to grammar guides and tools (listed in
`docs/THIRD_PARTY_NOTICES.md`) in the user's normal web browser. It does not
bundle their logos, portraits, book covers, lessons, or answer keys. The
resource cards use Skoura's own icons.

## Adding assets

Do not add an asset to a public build unless its creator, source URL, licence,
and any required attribution are recorded here. When permission is unclear,
link to the original resource instead of copying it into Skoura.

