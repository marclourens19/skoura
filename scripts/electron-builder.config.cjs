"use strict";

const path = require("path");
const { signingConfiguration } = require("./signing-readiness");
const { unusedPictureFiles } = require("./pictures");

const unsignedTest = process.env.SKOURA_UNSIGNED_TEST === "1";
// A public build without a code-signing certificate: named like a release,
// but Windows SmartScreen asks people to confirm before it runs.
const unsignedRelease = process.env.SKOURA_UNSIGNED_RELEASE === "1";
const signing = signingConfiguration(process.env);
const azureSignOptions = signing.method === "azure"
  ? {
      publisherName: process.env.SKOURA_AZURE_PUBLISHER,
      endpoint: process.env.SKOURA_AZURE_ENDPOINT,
      certificateProfileName: process.env.SKOURA_AZURE_CERTIFICATE_PROFILE,
      codeSigningAccountName: process.env.SKOURA_AZURE_SIGNING_ACCOUNT,
      timestampDigest: "SHA256",
      timestampRfc3161: "http://timestamp.acs.microsoft.com"
    }
  : undefined;

module.exports = {
  appId: "com.skoura.app",
  productName: "Skoura",
  copyright: `Copyright (c) ${new Date().getFullYear()} Skoura`,
  asar: true,
  // The history worker runs from app.asar.unpacked, so everything it requires
  // must be unpacked too, including the shared Anki analysis it reuses.
  // Everything the Anki history worker requires, so it can load from app.asar.unpacked.
  asarUnpack: ["src/main/anki/**/*", "src/shared/anki-analysis.js", "src/shared/anki-timeline.js", "src/shared/anki-stats-store.js"],
  electronFuses: {
    runAsNode: false,
    enableCookieEncryption: true,
    enableNodeOptionsEnvironmentVariable: false,
    enableNodeCliInspectArguments: false,
    enableEmbeddedAsarIntegrityValidation: true,
    onlyLoadAppFromAsar: true
  },
  compression: "maximum",
  forceCodeSigning: !unsignedTest && !unsignedRelease,
  directories: {
    output: "release",
    buildResources: "assets"
  },
  files: [
    "src/**/*",
    "package.json",
    "LICENSE",
    "docs/SECURITY.md",
    "docs/PRIVACY.md",
    "docs/TERMS.md",
    "docs/THIRD_PARTY_NOTICES.md",
    "docs/ASSET_PROVENANCE.md",
    // The いらすとや pictures in assets/illustrations/irasutoya are included
    // when the folder is present (scripts/pictures.js copies them in from
    // private storage). The folder is git-ignored; without it the build still
    // works and the app shows placeholders.
    "assets/**/*",
    "!assets/source/**/*",
    "!assets/illustrations/irasutoya-manifest.json",
    // Only the pictures the app shows ship (scripts/pictures.js
    // usedPictures): the permission terms want as few handed out as
    // possible. _preview/ (scratch) and books/ (the Skoura Books' sources;
    // their pages ship already drawn in reading-library) stay on disk.
    "!assets/illustrations/irasutoya/_preview/**/*",
    "!assets/illustrations/irasutoya/books/**/*",
    ...unusedPictureFiles()
      .filter((file) => !/^(_preview|books)\//.test(file))
      .map((file) => `!assets/illustrations/irasutoya/${file}`)
  ],
  // The VOICEVOX engine, Skoura's Japanese voice: a separate program (LGPL
  // v3) installed beside the app in resources/voicevox, never inside
  // app.asar. scripts/voicevox-engine.js prepares the git-ignored
  // vendor/voicevox folder with one voice model (0.vvm, 四国めたん). Without the
  // folder the build still works and the app uses the system's voice.
  //
  // The Reading shelf's books (the git-ignored reading-library folder, see
  // docs/RELEASING.md) install as resources/reading-library.
  extraResources: [
    { from: "vendor/voicevox", to: "voicevox", filter: ["**/*"] },
    { from: "reading-library", to: "reading-library", filter: ["**/*"] }
  ],
  win: {
    icon: path.join("assets", "app", "app-icon.ico"),
    executableName: "Skoura",
    requestedExecutionLevel: "asInvoker",
    target: [{ target: "nsis", arch: ["x64"] }],
    artifactName: unsignedTest
      ? "Skoura-Setup-${version}-${arch}-UNSIGNED-TEST.${ext}"
      : "Skoura-Setup-${version}-${arch}.${ext}",
    ...(azureSignOptions ? { azureSignOptions } : {})
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowElevation: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: "Skoura",
    uninstallDisplayName: "Skoura",
    installerIcon: path.join("assets", "app", "app-icon.ico"),
    uninstallerIcon: path.join("assets", "app", "app-icon.ico"),
    runAfterFinish: false,
    deleteAppDataOnUninstall: false
  }
};
