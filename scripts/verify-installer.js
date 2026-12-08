"use strict";

const { createHash } = require("crypto");
const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const appDir = path.resolve(__dirname, "..");
const releaseDir = path.join(appDir, "release");
const allowUnsignedTest = process.argv.includes("--allow-unsigned-test");
const unsignedRelease = process.argv.includes("--unsigned-release");

function newest(paths) {
  return paths.sort((left, right) => fs.statSync(right).mtimeMs - fs.statSync(left).mtimeMs)[0];
}

function signature(file) {
  const signatureScript = path.join(__dirname, "inspect-signature.ps1");
  const powershellEnvironment = { ...process.env };
  for (const key of Object.keys(powershellEnvironment)) {
    if (key.toLowerCase() === "psmodulepath") delete powershellEnvironment[key];
  }
  const result = spawnSync("powershell.exe", [
    "-NoProfile",
    "-NonInteractive",
    "-ExecutionPolicy", "Bypass",
    "-File", signatureScript,
    "-TargetPath", file
  ], {
    encoding: "utf8",
    env: powershellEnvironment,
    windowsHide: true
  });
  if (result.status !== 0) throw new Error(result.stderr || `Could not inspect ${file}`);
  const output = result.stdout.trim();
  if (!output) throw new Error(`Windows returned no signature information for ${file}`);
  return JSON.parse(output);
}

function sha256(file) {
  return createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function assertExecutable(file, minimumBytes, label) {
  const stats = fs.statSync(file);
  if (stats.size < minimumBytes) {
    throw new Error(`${label} is unexpectedly small (${stats.size} bytes); the build is probably incomplete.`);
  }
  const header = Buffer.alloc(2);
  const descriptor = fs.openSync(file, "r");
  try {
    fs.readSync(descriptor, header, 0, header.length, 0);
  } finally {
    fs.closeSync(descriptor);
  }
  if (header.toString("ascii") !== "MZ") throw new Error(`${label} is not a Windows executable.`);
}

if (!fs.existsSync(releaseDir)) throw new Error("No release directory exists.");
const installers = fs.readdirSync(releaseDir)
  .filter((name) => /^Skoura-Setup-.*\.exe$/i.test(name))
  .filter((name) => allowUnsignedTest
    ? name.includes("UNSIGNED-TEST")
    : !name.includes("UNSIGNED-TEST"))
  .map((name) => path.join(releaseDir, name));
if (!installers.length) throw new Error("No Skoura installer was found.");
const installer = newest(installers);
const packagedExe = path.join(releaseDir, "win-unpacked", "Skoura.exe");
const asar = path.join(releaseDir, "win-unpacked", "resources", "app.asar");
for (const required of [packagedExe, asar]) {
  if (!fs.existsSync(required)) throw new Error(`Packaged file is missing: ${required}`);
}
assertExecutable(installer, 10 * 1024 * 1024, "Installer");
assertExecutable(packagedExe, 20 * 1024 * 1024, "Packaged application");
if (fs.statSync(asar).size < 1024 * 1024) {
  throw new Error("Packaged app.asar is unexpectedly small; the build is probably incomplete.");
}

const installerSignature = signature(installer);
const appSignature = signature(packagedExe);
if (allowUnsignedTest) {
  if (installerSignature.Status !== "NotSigned" || appSignature.Status !== "NotSigned") {
    throw new Error(
      `The unsigned-test build unexpectedly contains a partial or invalid signature ` +
      `(installer: ${JSON.stringify(installerSignature)}; application: ${JSON.stringify(appSignature)}).`
    );
  }
  if (!path.basename(installer).includes("UNSIGNED-TEST")) {
    throw new Error("An unsigned installer must be visibly labelled UNSIGNED-TEST.");
  }
} else if (unsignedRelease) {
  if (installerSignature.Status !== "NotSigned" || appSignature.Status !== "NotSigned") {
    throw new Error(`The unsigned release unexpectedly contains a partial or invalid signature (installer: ${installerSignature.Status}; application: ${appSignature.Status}).`);
  }
  // Everything the full experience needs sits beside the app.
  const resources = path.join(releaseDir, "win-unpacked", "resources");
  for (const [label, file] of [
    ["VOICEVOX engine", path.join(resources, "voicevox", "run.exe")],
    ["Reading books", path.join(resources, "reading-library", "catalogue.json")]
  ]) {
    if (!fs.existsSync(file)) throw new Error(`The unsigned release is missing the ${label}: ${file}`);
  }
} else {
  for (const [label, inspected] of [["installer", installerSignature], ["application", appSignature]]) {
    if (inspected.Status !== "Valid" || !inspected.Subject || !inspected.Thumbprint) {
      throw new Error(`The ${label} does not have a valid Authenticode signature: ${inspected.Status}`);
    }
  }
}

// Whatever the build, the shipped Reading library holds only the shelf's own
// sources: no Tadoku book (an id under 100000) and no unlisted folder.
const { libraryProblems } = require("../src/main/reading-library");
const shippedShelf = libraryProblems(path.join(releaseDir, "win-unpacked", "resources", "reading-library"));
if (shippedShelf.length) throw new Error(`The packaged Reading library is wrong: ${shippedShelf.join("; ")}`);

const asarTool = require.resolve("@electron/asar/bin/asar.js");
const listed = spawnSync(process.execPath, [asarTool, "list", asar], { encoding: "utf8", windowsHide: true });
if (listed.status !== 0) throw new Error(listed.stderr || "Could not inspect app.asar.");
for (const forbidden of ["\\tests\\", "\\assets\\source\\", "\\assets\\resources\\", "Start Skoura.bat", "\\reading-plan\\", "\\scripts\\"]) {
  if (listed.stdout.includes(forbidden)) throw new Error(`Developer-only content entered app.asar: ${forbidden}`);
}
// Nothing private inside: every text file in app.asar passes the same check
// as src/ (scripts/lib/private-traces.js), except third-party data under
// assets/third-party, which isn't Skoura's writing.
{
  const asarApi = require("@electron/asar");
  const { findPrivateTraces, TEXT_FILE } = require("./lib/private-traces");
  const textFiles = listed.stdout.split(/\r?\n/).map((entry) => entry.trim())
    .filter((entry) => entry && TEXT_FILE.test(entry) && !entry.startsWith("\\assets\\third-party\\") && !entry.startsWith("\\node_modules\\"));
  const traces = [];
  for (const entry of textFiles) {
    let data;
    try {
      data = asarApi.extractFile(asar, entry.replace(/^\\/, ""));
    } catch {
      continue; // a folder whose name looks like a file
    }
    for (const hit of findPrivateTraces(data.toString("utf8"))) traces.push(`${entry}:${hit.line} (${hit.rule}): ${hit.text}`);
  }
  if (!textFiles.length) throw new Error("Could not find app.asar's text files to check.");
  if (traces.length) throw new Error(`app.asar carries private notes:\n${traces.slice(0, 20).join("\n")}`);
  process.stdout.write(`Private notes: none in ${textFiles.length} text files in app.asar.\n`);
}
for (const required of [
  "\\src\\main\\main.js", "\\src\\main\\preload.js", "\\src\\index.html",
  "\\src\\main\\anki\\database.js", "\\src\\main\\anki\\history-worker.js",
  "\\src\\shared\\anki-analysis.js", "\\src\\renderer\\bootstrap.js",
  "\\src\\renderer\\feature-loader.js",
  "\\LICENSE", "\\docs\\SECURITY.md", "\\docs\\PRIVACY.md", "\\docs\\THIRD_PARTY_NOTICES.md", "\\docs\\ASSET_PROVENANCE.md"
]) {
  if (!listed.stdout.includes(required)) throw new Error(`Runtime content is missing from app.asar: ${required}`);
}

// いらすとや pictures: いらすとや's permission holds only while the app can't
// export or pass them on, so none may ship as an image file. The ones the app
// shows (and only those) are in the scrambled bundle, which must carry no
// picture signature and give back every picture exactly as the manifest
// records it; every Skoura Book page and cover must be scrambled too.
{
  const { usedPictures, readManifest } = require("./pictures");
  const { openBundle, fileSignatures } = require("../src/main/picture-bundle");
  const { plainSkouraBookPictures } = require("./lib/protected-assets");
  const resources = path.join(releaseDir, "win-unpacked", "resources");
  const loose = listed.stdout.split(/\r?\n/).filter((entry) => entry.startsWith("\\assets\\illustrations\\irasutoya\\") && path.extname(entry));
  if (loose.length) throw new Error(`app.asar carries ${loose.length} loose いらすとや file(s) (first: ${loose.slice(0, 3).join(", ")}).`);
  const pictureDir = path.join(resources, "pictures");
  const besideBundle = fs.existsSync(pictureDir) ? fs.readdirSync(pictureDir).filter((name) => name !== "irasutoya.skp") : [];
  if (besideBundle.length) throw new Error(`resources/pictures holds more than the bundle: ${besideBundle.join(", ")}`);
  const bundlePath = path.join(pictureDir, "irasutoya.skp");
  const allowNoPictures = allowUnsignedTest || process.env.SKOURA_ALLOW_NO_PICTURES === "1";
  const used = usedPictures();
  if (fs.existsSync(bundlePath)) {
    const signatures = fileSignatures(bundlePath);
    if (signatures.length) throw new Error(`The picture bundle isn't scrambled: it contains ${signatures.join(", ")}.`);
    const expected = new Map(readManifest().map((entry) => [entry.file.split(path.sep).join("/"), entry.sha256]));
    const bundle = openBundle(bundlePath);
    try {
      const files = bundle.files();
      const extra = files.filter((file) => !used.has(file));
      if (extra.length) throw new Error(`The picture bundle carries ${extra.length} picture(s) the app doesn't show (first: ${extra.slice(0, 5).join(", ")}).`);
      const missing = [...used].filter((file) => !bundle.has(file));
      if (missing.length && !allowNoPictures) throw new Error(`The picture bundle is missing ${missing.length} picture(s) the app shows (first: ${missing.slice(0, 5).join(", ")}).`);
      const wrong = files.filter((file) => {
        const data = bundle.read(file);
        return !data || createHash("sha256").update(data).digest("hex") !== expected.get(file);
      });
      if (wrong.length) throw new Error(`${wrong.length} picture(s) in the bundle don't match the manifest (first: ${wrong.slice(0, 5).join(", ")}).`);
      process.stdout.write(`Pictures: ${files.length} いらすとや pictures in the scrambled bundle, all shown by the app; no loose picture file.\n`);
    } finally {
      bundle.close();
    }
  } else if (!allowNoPictures) {
    throw new Error("The release is missing the picture bundle (resources/pictures/irasutoya.skp).");
  } else {
    process.stdout.write("Pictures: no bundle in this build; the app shows placeholders.\n");
  }
  const plainPages = plainSkouraBookPictures(path.join(resources, "reading-library"));
  if (plainPages.length) throw new Error(`${plainPages.length} Skoura Book picture(s) ship unscrambled (first: ${plainPages.slice(0, 3).join(", ")}).`);
}

// The pre-made voice clips (not in git; npm run vocab-audio and
// npm run speech-audio make them): every clip the packed lists name is packed.
if (!allowUnsignedTest) {
  const { extractFile } = require("@electron/asar");
  const { clipProblems } = require("./lib/clip-check");
  const entries = new Set(listed.stdout.split(/\r?\n/).map((entry) => entry.trim()));
  const problems = clipProblems({
    hasFile: (relative) => entries.has(`\\${relative.split("/").join("\\")}`),
    listSource: (set) => extractFile(asar, path.join(...set.list.split("/"))).toString("utf8")
  });
  if (problems.length) throw new Error(`The installer is missing voice clips: ${problems.join("; ")}`);
  process.stdout.write("Voice clips: every Vocab and speech clip is in app.asar.\n");
}

// The worker runs from app.asar.unpacked and can only require unpacked files.
const unpackedRoot = path.join(releaseDir, "win-unpacked", "resources", "app.asar.unpacked");
for (const workerFile of [
  ["src", "main", "anki", "history-worker.js"],
  ["src", "shared", "anki-analysis.js"],
  ["src", "shared", "anki-timeline.js"]
]) {
  if (!fs.existsSync(path.join(unpackedRoot, ...workerFile))) {
    throw new Error(`The packaged Anki worker is missing ${workerFile.join("/")} from app.asar.unpacked.`);
  }
}

// The start-up checks (src/main/main.js): the unpacked files match the
// hashes packed in app.asar, and only an --unsigned-test build accepts
// debugging switches.
{
  const { extractFile } = require("@electron/asar");
  const { checkUnpacked } = require("../src/main/unpacked-integrity");
  const packed = (name) => {
    // asar paths use the system separator (backslashes on Windows).
    try { return JSON.parse(extractFile(asar, path.join(...name.split("/"))).toString("utf8")); } catch { return null; }
  };
  const problem = checkUnpacked(packed("src/main/unpacked-files.json"), unpackedRoot);
  if (problem) throw new Error(`The packaged app would refuse to start: ${problem}.`);
  const mode = packed("src/main/build-mode.json");
  if (!mode || typeof mode.testBuild !== "boolean") throw new Error("app.asar has no build-mode.json.");
  if (mode.testBuild !== allowUnsignedTest) {
    throw new Error(mode.testBuild ? "A release build must not accept debugging switches (build-mode says test)." : "The test build should accept debugging switches.");
  }
}

// The VOICEVOX engine installs beside the app as resources/voicevox, carrying
// only the credited voice, with its licence texts inside app.asar. A signed
// release must have it unless SKOURA_ALLOW_NO_VOICE=1.
const { inspectEngine, report: voiceReport } = require("./voicevox-engine");
const packagedVoice = inspectEngine(path.join(releaseDir, "win-unpacked", "resources", "voicevox"));
if (packagedVoice.problems.length) throw new Error(`The packaged VOICEVOX engine needs attention: ${packagedVoice.problems.join("; ")}`);
if (!packagedVoice.present && !allowUnsignedTest && process.env.SKOURA_ALLOW_NO_VOICE !== "1") {
  throw new Error("The signed release is missing the VOICEVOX engine (resources/voicevox).");
}
for (const licence of ["LICENSE", "LGPL_LICENSE", "GPL_LICENSE", "ENGINE-TERMS.md", "VOICE-MODEL-TERMS.txt"]) {
  if (!listed.stdout.includes(`\\assets\\third-party\\voicevox\\${licence}`)) throw new Error(`The VOICEVOX ${licence} is missing from app.asar.`);
}
process.stdout.write(`${voiceReport(packagedVoice)}\n`);

const checksumFile = path.join(releaseDir, "SHA256SUMS.txt");
fs.writeFileSync(checksumFile, `${sha256(installer)}  ${path.basename(installer)}\n`, "utf8");
process.stdout.write(`${allowUnsignedTest ? "Unsigned test" : unsignedRelease ? "Unsigned release" : "Signed release"} installer verified:\n`);
process.stdout.write(`  ${installer}\n`);
process.stdout.write(`  Signature: ${installerSignature.Status}${installerSignature.Subject ? ` (${installerSignature.Subject})` : ""}\n`);
process.stdout.write(`  SHA-256: ${sha256(installer)}\n`);
