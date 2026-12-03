"use strict";

// The installed app refuses debugging switches (src/main/launch-guard.js), and
// the certification exam's test-only switches work only in development.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { DEBUG_SWITCHES, blockedSwitch, switchName } = require("../src/main/launch-guard.js");

const fromArgv = (...argv) => blockedSwitch({ argv });
const fromChromium = (...present) => blockedSwitch({ hasSwitch: (name) => present.includes(name) });

// Every spelling Chromium accepts on Windows.
for (const arg of [
  "--remote-debugging-port=9222", "--remote-debugging-port", "-remote-debugging-port=9222",
  "/remote-debugging-port=9222", "--REMOTE-DEBUGGING-PORT=9222", "--Remote-Debugging-Pipe",
  "--inspect", "--inspect=9229", "--inspect-brk=0", "--inspect-port=1", "--js-flags=--allow-natives-syntax",
  "--remote-allow-origins=*", "--auto-open-devtools-for-tabs",
  "--no-sandbox", "--disable-web-security", "--ignore-certificate-errors", "--host-resolver-rules=MAP * 127.0.0.1",
  "--host-rules=MAP * 127.0.0.1", "--load-extension=ext"
]) assert.ok(fromArgv("C:\\Skoura\\Skoura.exe", arg), `${arg} is refused`);

// Ordinary launches: the shortcut, Windows start-up, a file path, other switches.
assert.equal(fromArgv(), null);
assert.equal(fromArgv("--hidden"), null);
assert.equal(fromArgv("--start-hidden", "--disable-gpu"), null);
assert.equal(fromArgv("C:\\Users\\someone\\Documents\\backup.json"), null);
assert.equal(fromArgv("--remote-debugging"), null, "only whole switch names count");
assert.equal(fromArgv("--inspector-thing"), null);

// Chromium's own parse is checked too.
assert.equal(fromChromium("remote-debugging-port"), "remote-debugging-port");
assert.equal(fromChromium("remote-debugging-pipe"), "remote-debugging-pipe");
assert.equal(fromChromium(), null);
assert.equal(blockedSwitch({ hasSwitch: () => { throw new Error("x"); } }), null, "a failing check is treated as absent");
assert.equal(blockedSwitch(), null);

assert.equal(switchName("--Inspect=1"), "inspect");
assert.equal(switchName("C:\\path"), null);
assert.ok(Object.isFrozen(DEBUG_SWITCHES));

// main.js: both start-up checks run in installed builds before anything else
// is loaded or opened, and the test service and Turnstile stand-in are for
// development only.
const main = fs.readFileSync(path.join(__dirname, "../src/main/main.js"), "utf8");
const guard = main.indexOf("const blocked = testBuild ? null : blockedSwitch(");
const integrity = main.indexOf("const problem = checkUnpacked(");
assert.ok(guard > 0 && integrity > guard, "main.js checks the switches, then the unpacked files");
assert.ok(/if \(app\.isPackaged\) \{[\s\S]{0,900}const blocked = testBuild \? null : blockedSwitch\(/.test(main), "the checks run in installed builds");
for (const later of ['require("./anki/connect")', 'require("./anki/registry")', 'require("./anki/store-client")', 'app.setPath("userData"', "new BrowserWindow("]) {
  assert.ok(main.indexOf(later) > integrity, `the checks run before ${later}`);
}
assert.ok(/const refuse = \(message\) => \{[\s\S]{0,200}?app\.exit\(1\);\s*process\.exit\(1\);/.test(main), "a refused launch stops at once");
assert.ok(/if \(blocked\) refuse\(/.test(main) && /if \(problem\) refuse\(/.test(main), "both checks refuse to start");
assert.ok(main.includes("serviceUrl(app.isPackaged ? undefined : process.env.SKOURA_CERT_URL)"), "the installed app always uses Skoura's service");
assert.ok(main.includes("!app.isPackaged && process.env.SKOURA_CERT_TEST_TURNSTILE"), "the Turnstile stand-in is for development only");
assert.ok(/devTools: !app\.isPackaged/.test(main), "DevTools stay off in installed builds");

// unpacked-integrity.js: the files outside app.asar must match the hashes
// packed inside it, with nothing changed, missing or added.
{
  const os = require("os");
  const { buildManifest, checkUnpacked } = require("../src/main/unpacked-integrity.js");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "skoura-unpacked-"));
  try {
    const write = (relative, text) => {
      fs.mkdirSync(path.dirname(path.join(root, relative)), { recursive: true });
      fs.writeFileSync(path.join(root, relative), text);
    };
    write("src/main/anki/connect.js", "module.exports = 1;");
    write("src/shared/anki-analysis.js", "module.exports = 2;");
    const manifest = buildManifest(root, ["src/shared/anki-analysis.js", "src/main/anki/connect.js"]);
    assert.deepEqual(Object.keys(manifest.files), ["src/main/anki/connect.js", "src/shared/anki-analysis.js"]);
    assert.equal(checkUnpacked(manifest, root), null, "untouched files pass");
    write("src/main/anki/connect.js", "module.exports = 1; require('child_process');");
    assert.match(checkUnpacked(manifest, root), /connect.js has been changed/);
    write("src/main/anki/connect.js", "module.exports = 1;");
    write("src/main/anki/extra.js", "x");
    assert.match(checkUnpacked(manifest, root), /extra.js was added/);
    fs.rmSync(path.join(root, "src/main/anki/extra.js"));
    fs.rmSync(path.join(root, "src/shared/anki-analysis.js"));
    assert.match(checkUnpacked(manifest, root), /anki-analysis.js is missing/);
    assert.ok(checkUnpacked(null, root), "no list fails closed");
    assert.ok(checkUnpacked({ version: 1, files: {} }, root), "an empty list fails closed");
    assert.ok(checkUnpacked({ version: 2, files: manifest.files }, root), "an unknown list fails closed");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

// The build writes the list and the build mode for every installer, and the
// release check refuses a release build that would accept debugging switches.
{
  const build = fs.readFileSync(path.join(__dirname, "../scripts/build-installer.js"), "utf8");
  const verify = fs.readFileSync(path.join(__dirname, "../scripts/verify-installer.js"), "utf8");
  assert.ok(build.indexOf("unpackedIntegrity.buildManifest(") > 0 && build.indexOf("unpackedIntegrity.buildManifest(") < build.indexOf("[builder,"), "the list is written before packaging");
  assert.ok(build.includes("JSON.stringify({ testBuild: unsignedTest })"), "only --unsigned-test marks a test build");
  assert.ok(verify.includes("checkUnpacked(packed(\"src/main/unpacked-files.json\")"), "the release check runs the start-up check");
  assert.ok(verify.includes("mode.testBuild !== allowUnsignedTest"), "the release check refuses a release marked as a test build");
  assert.ok(main.includes("testBuild ? null : blockedSwitch("), "a test build skips only the switch check");
  const gitignore = fs.readFileSync(path.join(__dirname, "../.gitignore"), "utf8");
  assert.ok(gitignore.includes("src/main/unpacked-files.json") && gitignore.includes("src/main/build-mode.json"), "the generated files stay out of git");
}

// Real Electron: none of the refused switches is turned on by Electron itself,
// or every ordinary launch would be refused. (Electron always sets
// --allow-file-access-from-files, so that one can't be on the list.)
{
  const os = require("os");
  const { spawnSync } = require("child_process");
  const electron = require("electron");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "skoura-switch-probe-"));
  const out = path.join(dir, "out.json");
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "switch-probe", main: "main.js" }));
  fs.writeFileSync(path.join(dir, "main.js"), [
    'const { app } = require("electron");',
    `app.setPath("userData", ${JSON.stringify(path.join(dir, "profile"))});`,
    `const { DEBUG_SWITCHES } = require(${JSON.stringify(require.resolve("../src/main/launch-guard.js"))});`,
    `require("fs").writeFileSync(${JSON.stringify(out)}, JSON.stringify(DEBUG_SWITCHES.filter((name) => app.commandLine.hasSwitch(name))));`,
    "app.exit(0);"
  ].join("\n"));
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  spawnSync(electron, [dir], { env, timeout: 60000, stdio: "ignore" });
  const setByElectron = JSON.parse(fs.readFileSync(out, "utf8"));
  assert.deepEqual(setByElectron, [], `Electron sets ${setByElectron.join(", ")} itself, so Skoura would never start`);
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log("Launch guard tests passed.");
