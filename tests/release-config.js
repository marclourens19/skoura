"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const packageJson = require("../package.json");
const { signingConfiguration, assertSigningReady } = require("../scripts/signing-readiness");

const configPath = path.resolve(__dirname, "..", "scripts", "electron-builder.config.cjs");
const controlledKeys = [
  "SKOURA_UNSIGNED_TEST",
  "SKOURA_UNSIGNED_RELEASE",
  "SKOURA_AZURE_PUBLISHER",
  "SKOURA_AZURE_ENDPOINT",
  "SKOURA_AZURE_CERTIFICATE_PROFILE",
  "SKOURA_AZURE_SIGNING_ACCOUNT",
  "WIN_CSC_LINK",
  "WIN_CSC_KEY_PASSWORD"
];
const previous = Object.fromEntries(controlledKeys.map((key) => [key, process.env[key]]));

function loadConfig(unsignedTest, unsignedRelease = false) {
  controlledKeys.forEach((key) => delete process.env[key]);
  if (unsignedTest) process.env.SKOURA_UNSIGNED_TEST = "1";
  if (unsignedRelease) process.env.SKOURA_UNSIGNED_RELEASE = "1";
  delete require.cache[configPath];
  return require(configPath);
}

try {
  const release = loadConfig(false);
  assert.equal(release.forceCodeSigning, true, "Public releases must fail when code signing is unavailable.");
  assert.ok(!release.win.artifactName.includes("UNSIGNED-TEST"));
  assert.equal(release.win.executableName, "Skoura");
  assert.equal(release.nsis.runAfterFinish, false);
  assert.equal(release.nsis.perMachine, false, "Skoura must install for the current user only.");
  assert.equal(release.nsis.allowElevation, false, "The installer must not request unnecessary administrator access.");
  assert.equal(release.nsis.deleteAppDataOnUninstall, false);
  assert.ok(release.asarUnpack.includes("src/main/anki/**/*"), "The Anki worker runtime must be unpacked for worker_threads.");
  // The git-ignored いらすとや folder ships when present; the build never
  // requires it, and the manifest stays out of the app.
  assert.ok(release.files.includes("assets/**/*"), "Builds include the picture folder when it is present.");
  assert.ok(!release.files.some((pattern) => pattern.includes("illustrations/irasutoya/") && !pattern.startsWith("!")), "No build rule may require the picture folder.");
  // Only the pictures the app shows ship: scratch and the books' sources stay out.
  assert.ok(release.files.includes("!assets/illustrations/irasutoya/_preview/**/*"), "The picture scratch folder stays out.");
  assert.ok(release.files.includes("!assets/illustrations/irasutoya/books/**/*"), "The Skoura Books' source pictures stay out.");
  {
    const { usedPictures } = require("../scripts/pictures");
    const used = usedPictures();
    const left = release.files.filter((pattern) => pattern.startsWith("!assets/illustrations/irasutoya/")).map((pattern) => pattern.slice("!assets/illustrations/irasutoya/".length));
    assert.deepEqual(left.filter((file) => used.has(file)), [], "A picture the app shows is left out of the build.");
  }
  assert.ok(release.files.includes("!assets/illustrations/irasutoya-manifest.json"), "The picture manifest is not shipped.");
  // The history worker runs from app.asar.unpacked, where Node can only load
  // files that were unpacked as well. Every file it reaches through relative
  // requires must match an asarUnpack pattern, or the installed worker fails.
  const appDir = path.resolve(__dirname, "..");
  const unpackPatterns = release.asarUnpack.map((glob) => new RegExp(`^${glob
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*\//g, "\0")
    .replace(/\*/g, "[^/]*")
    .replace(/\0/g, "(?:.*/)?")}$`));
  const workerFiles = new Set();
  const pendingWorkerFiles = [path.join(appDir, "src", "main", "anki", "history-worker.js")];
  while (pendingWorkerFiles.length) {
    const file = pendingWorkerFiles.pop();
    if (workerFiles.has(file)) continue;
    workerFiles.add(file);
    for (const [, request] of fs.readFileSync(file, "utf8").matchAll(/require\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/g)) {
      pendingWorkerFiles.push(require.resolve(path.resolve(path.dirname(file), request)));
    }
  }
  const workerSources = [...workerFiles].map((file) => path.relative(appDir, file).split(path.sep).join("/"));
  assert.ok(workerSources.includes("src/shared/anki-analysis.js"), "The worker require walk must reach the shared Anki analysis.");
  const packedWorkerSources = workerSources.filter((file) => !unpackPatterns.some((pattern) => pattern.test(file)));
  assert.deepEqual(packedWorkerSources, [], `The Anki worker requires files that would stay inside app.asar: ${packedWorkerSources.join(", ")}`);
  assert.equal(release.electronFuses.runAsNode, false);
  assert.equal(release.electronFuses.enableNodeOptionsEnvironmentVariable, false);
  assert.equal(release.electronFuses.enableNodeCliInspectArguments, false);
  assert.equal(release.electronFuses.enableEmbeddedAsarIntegrityValidation, true);
  assert.equal(release.electronFuses.onlyLoadAppFromAsar, true);
  assert.ok(release.files.includes("src/**/*"), "The organized application source must enter app.asar.");
  assert.ok(release.files.includes("LICENSE"), "The Skoura licence must ship with the application.");
  assert.ok(release.files.includes("docs/SECURITY.md"), "The security policy must ship with the application.");
  assert.ok(release.files.includes("docs/PRIVACY.md"), "The privacy disclosure must ship with the application.");
  assert.ok(release.files.includes("docs/TERMS.md"), "The terms of use must ship with the application.");
  assert.ok(release.files.includes("docs/THIRD_PARTY_NOTICES.md"), "Third-party notices must ship with the application.");
  assert.ok(release.files.includes("docs/ASSET_PROVENANCE.md"), "Asset provenance must ship with the application.");
  assert.ok(release.files.includes("!assets/source/**/*"), "Original design artwork must stay out of the installer.");
  assert.equal(release.nsis.deleteAppDataOnUninstall, false, "Uninstall data retention must remain explicit and disclosed in Settings.");
  // The VOICEVOX engine is a separate program beside the app, outside app.asar,
  // where src/main/voicevox.js looks for it. It is prepared locally, never in git.
  assert.deepEqual(release.extraResources, [
    { from: "vendor/voicevox", to: "voicevox", filter: ["**/*"] },
    { from: "reading-library", to: "reading-library", filter: ["**/*"] }
  ], "The VOICEVOX engine and the Reading books install beside the app.");
  assert.ok(fs.readFileSync(path.resolve(__dirname, "..", ".gitignore"), "utf8").split(/\r?\n/).includes("reading-library/"), "The books stay out of git.");
  assert.ok(!release.files.some((pattern) => pattern.includes("vendor")), "The engine must not be packed into app.asar.");
  assert.ok(fs.readFileSync(path.resolve(__dirname, "..", ".gitignore"), "utf8").split(/\r?\n/).includes("vendor/voicevox*/"), "The engine and its download must be git-ignored.");
  const { engineDirectory } = require("../src/main/voicevox");
  assert.equal(engineDirectory({ env: {}, isPackaged: true, resourcesPath: "R" }), path.join("R", "voicevox"));
  const buildScript = fs.readFileSync(path.resolve(__dirname, "..", "scripts", "build-installer.js"), "utf8");
  assert.ok(buildScript.includes("SKOURA_ALLOW_NO_VOICE"), "A signed release must carry the voice unless told otherwise.");
  assert.ok(release.files.includes("assets/**/*"), "The VOICEVOX licence texts in assets/third-party/voicevox ship with the app.");

  // An unsigned public release is named like a release and doesn't demand a certificate.
  const unsignedPublic = loadConfig(false, true);
  assert.equal(unsignedPublic.forceCodeSigning, false);
  assert.ok(!unsignedPublic.win.artifactName.includes("UNSIGNED-TEST"));
  assert.ok(buildScript.includes("SKOURA_ALLOW_NO_BOOKS"), "A public release must carry the books unless told otherwise.");
  assert.ok(packageJson.scripts["release:win:unsigned"].includes("--unsigned-release"));
  assert.ok(packageJson.scripts["release:win:unsigned"].includes("npm test"), "An unsigned release still runs the whole suite first.");

  const testBuild = loadConfig(true);
  assert.equal(testBuild.forceCodeSigning, false);
  assert.ok(testBuild.win.artifactName.includes("UNSIGNED-TEST"));

  assert.ok(packageJson.scripts["release:win"].includes("--signed"));
  assert.ok(packageJson.scripts["release:win"].startsWith("npm run check:signing"), "Signing credentials must be checked before expensive release work.");
  assert.ok(packageJson.scripts["release:win"].includes("audit:dependencies"), "Public releases must check live dependency advisories.");
  assert.ok(packageJson.scripts.test.includes("test:licenses"), "The release test chain must include dependency licence checks.");
  assert.equal(packageJson.license, "MIT", "Skoura is MIT licensed (LICENSE).");
  assert.ok(packageJson.scripts["package:win:test"].includes("--unsigned-test"));
  assert.ok(packageJson.scripts["package:win:test"].includes("test:installer"), "Unsigned packages must be installed, launched, and uninstalled before they pass.");
  assert.ok(packageJson.scripts["test:installer"]);

  // The audit gate blocks on high severity. The one accepted moderate advisory
  // (sprintf-js, no patched release) must stay documented while that is true.
  assert.equal(packageJson.scripts["audit:dependencies"], "npm audit --audit-level=high");
  const releasing = fs.readFileSync(path.resolve(__dirname, "..", "docs", "RELEASING.md"), "utf8");
  assert.ok(releasing.includes("GHSA-hp3w-g68c-fv3c"), "The accepted moderate advisory must be documented in docs/RELEASING.md.");
  assert.ok(releasing.includes(`fast-uri\` ${packageJson.overrides["fast-uri"]}`), "docs/RELEASING.md must list the current fast-uri override.");

  // The Anki history uses node:sqlite, which is unflagged from Node 22.13. CI must
  // run the Node major that package.json promises, and Electron 43 bundles Node 24.
  const nodeFloor = Number(/>=\s*(\d+)/.exec(packageJson.engines?.node || "")?.[1]);
  assert.ok(nodeFloor >= 22, "engines.node must require a Node release that ships node:sqlite without a flag.");
  const workflow = fs.readFileSync(path.resolve(__dirname, "..", ".github", "workflows", "ci.yml"), "utf8");
  const ciNodeMajors = [...workflow.matchAll(/node-version:\s*["']?(\d+)/g)].map((match) => Number(match[1]));
  assert.ok(ciNodeMajors.length > 0, "The CI workflow must pin a Node.js version.");
  assert.ok(ciNodeMajors.every((major) => major === nodeFloor), `CI must run Node ${nodeFloor}, the version engines.node promises.`);
  for (const name of ["test:e2e", "test:ui", "test:accessibility", "test:contrast"]) {
    assert.ok(
      packageJson.scripts[name].startsWith("node tests/run-electron-test.js "),
      `${name} must run through the isolated-profile runner so it never writes into the repository.`
    );
  }

  assert.deepEqual(signingConfiguration({}), { ready: false, method: null });
  assert.equal(assertSigningReady({ WIN_CSC_LINK: "certificate.pfx" }).method, "certificate");
  const azureEnvironment = {
    SKOURA_AZURE_PUBLISHER: "Skoura",
    SKOURA_AZURE_ENDPOINT: "https://example.invalid",
    SKOURA_AZURE_CERTIFICATE_PROFILE: "release",
    SKOURA_AZURE_SIGNING_ACCOUNT: "skoura-signing"
  };
  assert.equal(assertSigningReady(azureEnvironment).method, "azure");
  assert.throws(() => signingConfiguration({ SKOURA_AZURE_PUBLISHER: "Skoura" }), /Azure signing is incomplete/);
  assert.throws(() => signingConfiguration({ ...azureEnvironment, WIN_CSC_LINK: "certificate.pfx" }), /not both/);
  assert.throws(() => assertSigningReady({}), /credentials are missing/);

  assert.equal(packageJson.overrides["@xmldom/xmldom"], "0.8.15");
  assert.equal(packageJson.overrides["fast-uri"], "3.1.8");
  assert.equal(packageJson.overrides["js-yaml"], "4.3.2");
  assert.equal(packageJson.allowScripts["electron-winstaller"], false, "Unused Squirrel packaging scripts must remain disabled.");
  process.stdout.write("Release configuration tests passed (signed fail-closed and labelled unsigned test modes)\n");
} finally {
  controlledKeys.forEach((key) => {
    if (previous[key] === undefined) delete process.env[key];
    else process.env[key] = previous[key];
  });
  delete require.cache[configPath];
}
