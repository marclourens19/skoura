"use strict";

const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { assertSigningReady } = require("./signing-readiness");
const pictures = require("./pictures");
const voicevoxEngine = require("./voicevox-engine");

const appDir = path.resolve(__dirname, "..");
const releaseDir = path.join(appDir, "release");
const mode = process.argv[2];
if (!new Set(["--signed", "--unsigned-release", "--unsigned-test"]).has(mode)) {
  throw new Error("Choose --signed, --unsigned-release or --unsigned-test.");
}

const unsignedTest = mode === "--unsigned-test";
// A public release without a certificate: everything a signed release needs
// (pictures, voice and books), only not signed.
const unsignedRelease = mode === "--unsigned-release";
const builder = require.resolve("electron-builder/out/cli/cli.js");

// The files asarUnpack's patterns pick out ("dir/**/*" or one file).
function unpackedFileList(patterns) {
  const { listFiles } = require("../src/main/unpacked-integrity");
  return [...new Set((patterns || []).flatMap((pattern) => {
    if (pattern.endsWith("/**/*")) {
      const dir = pattern.slice(0, -"/**/*".length);
      return listFiles(path.join(appDir, dir)).map((file) => `${dir}/${file}`);
    }
    if (/[*?[\]{}]/.test(pattern)) throw new Error(`Unsupported asarUnpack pattern: ${pattern}`);
    return fs.existsSync(path.join(appDir, pattern)) ? [pattern] : [];
  }))].sort();
}

function resetReleaseDirectory() {
  const relative = path.relative(appDir, releaseDir);
  if (relative !== "release" || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`Refusing to clean an unexpected release directory: ${releaseDir}`);
  }
  fs.rmSync(releaseDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
  fs.mkdirSync(releaseDir, { recursive: true });
}

function failBuild(status, message) {
  try {
    resetReleaseDirectory();
  } catch (cleanupError) {
    process.stderr.write(`Could not clean the incomplete release output: ${cleanupError.message}\n`);
  }
  if (message) process.stderr.write(`${message}\n`);
  process.exit(status || 1);
}

const environment = { ...process.env };
if (unsignedTest) {
  environment.SKOURA_UNSIGNED_TEST = "1";
  environment.CSC_IDENTITY_AUTO_DISCOVERY = "false";
  process.stdout.write("Building an explicitly unsigned installer for local installation testing only.\n");
} else if (unsignedRelease) {
  delete environment.SKOURA_UNSIGNED_TEST;
  environment.SKOURA_UNSIGNED_RELEASE = "1";
  environment.CSC_IDENTITY_AUTO_DISCOVERY = "false";
  process.stdout.write("Building an unsigned public release. Windows SmartScreen will ask people to confirm before it runs.\n");
} else {
  delete environment.SKOURA_UNSIGNED_TEST;
  let signing;
  try {
    signing = assertSigningReady(environment);
  } catch (error) {
    process.stderr.write(`Windows signing preflight failed: ${error.message}\n`);
    process.exit(1);
  }
  process.stdout.write(`Signing preflight passed (${signing.method}).\n`);
  process.stdout.write("Building the signed release. Missing or invalid signing credentials will fail the build.\n");
}

// The いらすとや pictures are not in git. Copy them in from the private source
// when one is set, then report what the installer will carry. A signed release
// must have every picture unless SKOURA_ALLOW_NO_PICTURES=1 says otherwise.
const pictureSource = pictures.pictureSource(environment);
if (pictureSource) {
  try {
    const synced = pictures.syncFolder(pictureSource);
    process.stdout.write(`Pictures: copied ${synced.copied.length} from the private source.\n`);
  } catch (error) {
    process.stderr.write(`Pictures could not be copied: ${error.message}\n`);
    process.exit(1);
  }
}
const pictureCheck = pictures.checkFolder();
const allPictures = pictureCheck.present.length === pictureCheck.total && !pictureCheck.changed.length;
process.stdout.write(`Pictures: ${pictureCheck.present.length} of ${pictureCheck.total} in the folder.\n`);
if (!allPictures && !unsignedTest && environment.SKOURA_ALLOW_NO_PICTURES !== "1") {
  process.stderr.write("A signed release needs every picture. Run `npm run pictures:sync`, or set SKOURA_ALLOW_NO_PICTURES=1 to release with placeholders.\n");
  process.exit(1);
}

// The VOICEVOX engine (vendor/voicevox, git-ignored) ships as
// resources/voicevox. A signed release must carry it, with only the credited
// voice, unless SKOURA_ALLOW_NO_VOICE=1 says to release with the system voice.
const voice = voicevoxEngine.inspectEngine();
process.stdout.write(`${voicevoxEngine.report(voice)}\n`);
if (voice.present && voice.problems.length) process.exit(1);
if (!voice.present && !unsignedTest && environment.SKOURA_ALLOW_NO_VOICE !== "1") {
  process.stderr.write("A signed release needs the VOICEVOX engine. Run `npm run voice:fetch` and `npm run voice:prepare`, or set SKOURA_ALLOW_NO_VOICE=1 to release with the system voice.\n");
  process.exit(1);
}

// The Reading shelf's books (reading-library, git-ignored) ship as
// resources/reading-library. A public release must carry them.
let bookCount = 0;
try {
  bookCount = JSON.parse(fs.readFileSync(path.join(appDir, "reading-library", "catalogue.json"), "utf8")).length;
} catch {}
process.stdout.write(`Books: ${bookCount} will be included.\n`);
// Skoura Books carry いらすとや pictures, which may not be exported, so none
// may ship with an EPUB file.
const { SKOURA_BOOKS, libraryProblems } = require("../src/main/reading-library");
const libraryDir = path.join(appDir, "reading-library");
// Only the shelf's own sources ship: never a Tadoku book (an id under
// 100000) or a folder the catalogue doesn't list (docs/RELEASING.md, Books).
const shelfProblems = libraryProblems(libraryDir);
if (shelfProblems.length) {
  process.stderr.write(`The Reading library can't ship: ${shelfProblems.join("; ")}.\n`);
  process.exit(1);
}
const exportable = fs.existsSync(libraryDir) ? fs.readdirSync(libraryDir).filter((name) => {
  const id = Number(name);
  return id >= SKOURA_BOOKS.from && id <= SKOURA_BOOKS.to && fs.existsSync(path.join(libraryDir, name, "book.epub"));
}) : [];
if (exportable.length) {
  process.stderr.write(`Skoura Books must not ship an EPUB (いらすとや pictures): remove book.epub from ${exportable.join(", ")}.\n`);
  process.exit(1);
}
if (!bookCount && !unsignedTest && environment.SKOURA_ALLOW_NO_BOOKS !== "1") {
  process.stderr.write("A public release needs the Reading books in reading-library (see docs/RELEASING.md), or set SKOURA_ALLOW_NO_BOOKS=1 to release an empty shelf.\n");
  process.exit(1);
}

// The pre-made voice clips (assets/vocab-audio, assets/speech-audio) are not
// in git: npm run vocab-audio and npm run speech-audio make them from
// VOICEVOX. A release carries every one, so every speaker button plays on the
// first click.
const { clipProblems } = require("./lib/clip-check");
const clipCheck = clipProblems();
process.stdout.write(`Voice clips: ${clipCheck.length ? "some missing" : "all present"}.\n`);
if (clipCheck.length && !unsignedTest) {
  process.stderr.write(`A release needs every voice clip:\n  ${clipCheck.join("\n  ")}\n`);
  process.exit(1);
}

// The いらすとや pictures ship scrambled, never as image files: the ones the
// app shows go into one bundle (resources/pictures/irasutoya.skp), and each
// Skoura Book's pages and cover, which have them drawn in, are scrambled in a
// staged copy of the library (scripts/lib/protected-assets.js). The rest of
// the picture folder stays on disk.
const protectedAssets = require("./lib/protected-assets");
const shownPictures = pictures.usedPictures().size;
const unusedPictures = pictures.unusedPictureFiles();
let pictureBundle;
let stagedLibrary;
try {
  pictureBundle = protectedAssets.stagePictureBundle();
  stagedLibrary = protectedAssets.stageReadingLibrary();
} catch (error) {
  process.stderr.write(`The pictures could not be scrambled: ${error.message}\n`);
  process.exit(1);
}
process.stdout.write(`Pictures: ${pictureBundle.count} of the ${shownPictures} the app shows packed into the scrambled bundle; ${unusedPictures.length} other file(s) stay out.\n`);
process.stdout.write(`Books: ${stagedLibrary.books} staged, ${stagedLibrary.scrambled} Skoura Book picture(s) scrambled.\n`);
if ((pictureBundle.missing.length || pictureBundle.changed.length) && !unsignedTest && environment.SKOURA_ALLOW_NO_PICTURES !== "1") {
  process.stderr.write(`A release needs every picture the app shows: ${pictureBundle.missing.length} missing, ${pictureBundle.changed.length} not matching the manifest.\n`);
  process.exit(1);
}

resetReleaseDirectory();

// The files that ship outside app.asar get their hashes recorded inside it
// (src/main/unpacked-integrity.js), so the installed app can tell if one was
// changed. Written fresh for every build from the same files it packs.
const unpackedIntegrity = require("../src/main/unpacked-integrity");
const unpackedFiles = unpackedFileList(require("./electron-builder.config.cjs").asarUnpack);
if (!unpackedFiles.length) {
  process.stderr.write("No files match asarUnpack, so there is nothing to protect: check electron-builder.config.cjs.\n");
  process.exit(1);
}
fs.writeFileSync(
  path.join(appDir, "src", "main", unpackedIntegrity.MANIFEST_NAME),
  `${JSON.stringify(unpackedIntegrity.buildManifest(appDir, unpackedFiles), null, 2)}\n`
);
process.stdout.write(`Unpacked files: ${unpackedFiles.length} hashed for the start-up check.\n`);
// Only an --unsigned-test build accepts debugging switches, so
// tests/installed-release.js can drive it. This sits inside app.asar too, so
// a release build can't be switched over (verify-installer.js checks it).
fs.writeFileSync(path.join(appDir, "src", "main", "build-mode.json"), `${JSON.stringify({ testBuild: unsignedTest })}\n`);

const result = spawnSync(process.execPath, [builder, "--win", "nsis", "--x64", "--publish", "never"], {
  cwd: appDir,
  env: environment,
  stdio: "inherit",
  shell: false
});
if (result.error) failBuild(1, `Installer build could not start: ${result.error.message}`);
if (result.status !== 0) failBuild(result.status, "Installer build failed; incomplete release artifacts were removed.");

const verifyArguments = [path.join(__dirname, "verify-installer.js")];
if (unsignedTest) verifyArguments.push("--allow-unsigned-test");
if (unsignedRelease) verifyArguments.push("--unsigned-release");
const verification = spawnSync(process.execPath, verifyArguments, { cwd: appDir, stdio: "inherit" });
if (verification.error) failBuild(1, `Installer verification could not start: ${verification.error.message}`);
if (verification.status !== 0) failBuild(verification.status, "Installer verification failed; incomplete release artifacts were removed.");
process.exit(0);
