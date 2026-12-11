"use strict";

const path = require("path");
const { signingConfiguration } = require("./signing-readiness");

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
    // Grammar's lessons as written: Skoura loads the checked copy built from
    // them (scripts/build-grammar-lessons.js).
    "!src/shared/grammar-lessons-data.js",
    "package.json",
    "LICENSE",
    "docs/SECURITY.md",
    "docs/PRIVACY.md",
    "docs/TERMS.md",
    "docs/THIRD_PARTY_NOTICES.md",
    "docs/ASSET_PROVENANCE.md",
    "assets/**/*",
    "!assets/source/**/*",
    "!assets/illustrations/irasutoya-manifest.json",
    // No いらすとや picture is packed as a file: the ones the app shows ship
    // scrambled in resources/pictures (below), because the permission holds
    // only while the app can't export or pass them on.
    "!assets/illustrations/irasutoya/**/*"
  ],
  // The VOICEVOX engine, Skoura's Japanese voice: a separate program (LGPL
  // v3) installed beside the app in resources/voicevox, never inside
  // app.asar. scripts/voicevox-engine.js prepares the git-ignored
  // vendor/voicevox folder with one voice model (0.vvm, 四国めたん). Without the
  // folder the build still works and the app uses the system's voice.
  //
  // The Reading shelf's books (the git-ignored reading-library folder, see
  // docs/RELEASING.md) install as resources/reading-library, and the いらすとや
  // pictures the app shows as resources/pictures/irasutoya.skp. Both come
  // from local-build, where scripts/build-installer.js stages them scrambled
  // (scripts/lib/protected-assets.js): the bundle, and the Skoura Books' pages.
  extraResources: [
    { from: "vendor/voicevox", to: "voicevox", filter: ["**/*"] },
    { from: "local-build/reading-library", to: "reading-library", filter: ["**/*"] },
    { from: "local-build/pictures", to: "pictures", filter: ["irasutoya.skp"] }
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
