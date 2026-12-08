# Windows release process

Skoura uses an assisted NSIS installer for 64-bit Windows. The signed release
path requires a valid Authenticode signature and fails instead of silently
shipping an unsigned application. Until Skoura has a code-signing certificate,
public alphas use the unsigned release path below, which carries everything a
signed release does.

## One-time signing setup

Use one of these signing methods. Never commit credentials or certificate
passwords to this repository.

### PFX or hardware-backed certificate

Set these environment variables in the release environment:

- `WIN_CSC_LINK`: a PFX path, HTTPS URL, or supported certificate reference
- `WIN_CSC_KEY_PASSWORD`: the PFX password when one is required

### Azure Trusted Signing

Set all four Skoura configuration values:

- `SKOURA_AZURE_PUBLISHER`
- `SKOURA_AZURE_ENDPOINT`
- `SKOURA_AZURE_CERTIFICATE_PROFILE`
- `SKOURA_AZURE_SIGNING_ACCOUNT`

Also configure the Microsoft Entra authentication variables required by Azure
Trusted Signing in the release environment.

Configure exactly one signing method. The release preflight rejects missing,
partial, or ambiguous signing configuration before running the dependency
audit or the full test suite.

## Pictures

The いらすとや illustrations may not be redistributed, so they are never in
Git. `assets/illustrations/irasutoya` is git-ignored, and official builds copy
the files in from private storage: a local folder outside every checkout
(for example `C:/path/to/Skoura-private/irasutoya`). It has no history, so
back it up. If it is ever lost, the manifest has every source URL to
download the files again.

1. Point Skoura at the private picture folder: copy
   `pictures.config.example.json` to `pictures.config.json` (git-ignored) at
   the repository root and adjust the path if needed, or set the
   `SKOURA_PICTURES_SOURCE` environment variable instead.
2. Run `npm run pictures:sync`. It copies every file listed in
   `assets/illustrations/irasutoya-manifest.json` and rejects any file whose
   SHA-256 does not match.
3. Run `npm run pictures:check` to see what the folder holds.

The installer build syncs from the configured source itself and prints how
many pictures it includes. A signed release stops if any picture is missing;
set `SKOURA_ALLOW_NO_PICTURES=1` only to ship deliberately with placeholders.
An unsigned test build always works, with or without pictures.

Only the pictures the app shows ship, and never as image files: いらすとや's
permission holds only while the app can't export or pass them on.
`scripts/pictures.js` finds them (a manifest file whose path appears in
`src/`), and the installer build packs them, checked against the manifest,
into one scrambled bundle, `local-build/pictures/irasutoya.skp`, which installs
as `resources/pictures/irasutoya.skp` (`scripts/lib/protected-assets.js`,
`src/main/picture-bundle.js`). The app reads it through its own
`skoura-picture:` protocol and unscrambles each picture in memory
(`src/main/picture-store.js`). The rest of the folder stays on disk:
`_preview/` (scratch), `books/` (the Skoura Books' sources) and any picture
still waiting for review. `npm run verify:installer` fails if `app.asar`
carries any いらすとや file, if the bundle has a PNG or JPEG signature in it,
holds a picture the app doesn't show, misses one it does, or gives back one
that doesn't match the manifest.

To check the app against a bundle without building the installer: stage one
with `node -e "require('./scripts/lib/protected-assets').stagePictureBundle()"`
and set `SKOURA_PICTURE_BUNDLE` to `local-build/pictures/irasutoya.skp` when
starting Skoura or an Electron test (development runs only; the installed app
reads only its own bundle).

## Books

The Reading shelf's books are git-ignored too. Official builds carry them in
`reading-library/` at the repository root (a `catalogue.json` and one folder
per book), and they install as `resources/reading-library`. A public release
stops if the folder is missing; set `SKOURA_ALLOW_NO_BOOKS=1` only to ship an
empty shelf on purpose. The build copies the library to
`local-build/reading-library` first and scrambles every Skoura Book's pages
and cover there, because they have いらすとや pictures drawn in; the app
unscrambles them in memory (`src/main/reading-library.js`), and
`npm run verify:installer` fails if one ships plain. The Skoura Books' sources and the tools that draw and
voice them are not in this repository: official builds take the finished
`reading-library/` from the release PC. A source checkout without it still
works, with an empty shelf.

## Voice clips

Every speaker button plays a pre-made VOICEVOX clip, so it sounds on the
first click with no engine to wait for. The clips are not in this repository
(about 131 MB); make them from the pinned engine before a build:

- `npm run vocab-audio`: Vocab's cards and Practice's Listening words, into
  `assets/vocab-audio` (7,546 clips, about 32 MB).
- `npm run speech-audio`: Grammar's listen buttons at both speeds, Kanji's
  words, readings and sentences, Listen to kana and the Settings sample, into
  `assets/speech-audio` (12,784 clips, about 99 MB; about 7 hours from
  scratch).

Both need the engine first (`npm run voice:fetch`, then
`npm run voice:prepare`) and make only what's missing; WAV already said is
kept in `vendor/voicevox-*-cache`. The clip lists,
`src/shared/vocab-audio-data.js` and `src/shared/speech-audio-data.js`, are
in the repository. The installer build stops if any clip on those lists is
missing (`scripts/lib/clip-check.js`), and `npm run verify:installer` checks
that every one is inside `app.asar`. A source checkout without the clips
still works: the app says each line live.

## Build an unsigned public release

Use this until a code-signing certificate is set up.

1. Prepare the pictures (see Pictures), the books (see Books), the voice
   (`npm run voice:fetch`, then `npm run voice:prepare`) and the voice clips
   (`npm run vocab-audio`, then `npm run speech-audio`; see Voice clips).
2. Run `npm run release:win:unsigned`. It checks dependency advisories, runs
   the full test suite, builds the installer, checks that the voice engine,
   the books and every voice clip are inside it (and that the pictures ship
   only scrambled, see Pictures), and writes `release/SHA256SUMS.txt`.
3. Install `release/Skoura-Setup-<version>-x64.exe` and try it before
   publishing.
4. Create the GitHub release from a version tag, mark it as a pre-release, and
   attach the installer and `SHA256SUMS.txt`. Say in the notes that Windows
   SmartScreen asks people to choose **More info → Run anyway**.

## Build a signed public release

1. Start from a clean Git checkout.
2. Run `npm ci`, set the picture source (see Pictures), and make the voice
   clips (see Voice clips).
3. Run `npm run release:win`.
4. Install the resulting `release/Skoura-Setup-<version>-x64.exe` on a clean
   Windows test account or virtual machine.
5. Confirm Windows reports a valid digital signature from the expected
   publisher before distributing it.
6. Confirm `LICENSE`, `docs/SECURITY.md`, the privacy notice, third-party notices,
   and asset provenance match the exact source being released.
7. Create the GitHub release from a version tag and attach only the signed
   installer and matching `SHA256SUMS.txt`.

The command checks the live npm security advisory database, runs the full
automated test suite, builds the installer, verifies the signatures on both the
installer and packaged application, inspects the packaged runtime, and writes
`release/SHA256SUMS.txt`.

## Dependency security gate

Skoura has no production npm dependency tree. Electron and Electron Builder
are development dependencies used to run and package the application. The
lockfile applies narrow security overrides for transitive parser libraries used
by Electron Builder:

- `@xmldom/xmldom` 0.8.15
- `fast-uri` 3.1.8
- `js-yaml` 4.3.2

Do not remove or broaden these overrides without rebuilding the installer and
running the complete installed-release test. `npm run audit:dependencies` fails
on any advisory of high severity or above, in CI and in `npm run release:win`.
The pinned Electron version must stay on a patched release of its major version.

### Accepted moderate advisory

`npm audit` still reports one moderate advisory that the gate deliberately does
not block on: [GHSA-hp3w-g68c-fv3c](https://github.com/advisories/GHSA-hp3w-g68c-fv3c)
in `sprintf-js`, a denial of service through unbounded precision specifiers.
Reason for accepting it:

- No patched `sprintf-js` release exists, and the only available "fix" is a
  downgrade of Electron Builder to 26.5.0.
- It is reached only through build tooling, by this path: `electron-builder`,
  `app-builder-lib`, `@electron/get`, `global-agent`, `roarr`, `sprintf-js`.
  Skoura has no production npm dependencies, so none of it enters the installer.
- Exploiting it needs attacker-controlled format strings inside the build
  tool's own logging, which the release process never provides.

Re-check this when a new Electron Builder release is adopted, and remove this
section once `npm audit --audit-level=moderate` passes again.

The install script for the unused `electron-winstaller` Squirrel dependency is
explicitly denied. Skoura produces NSIS installers only. If the packaging target
changes, review this policy deliberately rather than enabling dependency scripts
globally.

## Local installer testing without a certificate

Run `npm run package:win:test` from a normal Windows user session. The command
now performs both the clean package build and the complete installed-app test;
do not run the second step separately.

This creates a file visibly labelled `UNSIGNED-TEST`. It is only for local
installation testing and must never be published. The installed-app test uses
an isolated profile and installation directory. It verifies:

- installation and expected files
- normal launch
- durable local data
- packaged SQLite history storage
- close to system tray and reopen
- hidden startup behavior
- data hydration after a full restart
- silent uninstall without deleting learner data

Partial output is removed automatically when packaging or verification fails.
The verifier rejects suspiciously small executable stubs, malformed Windows
executables, incomplete application archives, unexpected developer files, and
incorrect signature states.

## Release gate

Do not publish when any of these are true:

- the filename contains `UNSIGNED-TEST`
- Authenticode status is not `Valid`
- the signer is not the expected Skoura publisher
- `npm test`, signature verification, or installed-app testing fails
- the checksum file does not match the installer
- dependency or asset provenance is unclear
- the source tree contains local data, credentials, generated test profiles,
  or third-party learning content without recorded redistribution permission
