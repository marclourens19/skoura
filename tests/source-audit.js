"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");
const { spawnSync } = require("child_process");

const appDir = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(appDir, file), "utf8");
const sourceDir = path.join(appDir, "src");
const rendererDir = path.join(sourceDir, "renderer");
const stylesDir = path.join(sourceDir, "styles");
const rendererFiles = fs.readdirSync(rendererDir)
  .filter((name) => name.endsWith(".js"))
  .sort();
const source = `${read("src/index.html")}\n${rendererFiles.map((name) => read(path.join("src", "renderer", name))).join("\n")}`;
const indexSource = read("src/index.html");
const featureLoaderSource = read(path.join("src", "renderer", "feature-loader.js"));
const cssFiles = fs.readdirSync(stylesDir)
  .filter((name) => name.endsWith(".css"));
const css = cssFiles
  .map((name) => read(path.join("src", "styles", name)))
  .join("\n");

const mojibakeMarker = /[\u0080-\u009f]|(?:Ã|Â|â|ã|æ|å|è|é|ç|ï)(?=[\u0080-\u009f\u00a0-\u00ff\u0100-\u214f])/;
assert.ok(
  !mojibakeMarker.test(`${source}\n${css}`),
  "Runtime text contains corrupted UTF-8 characters. Save source files as UTF-8 and use real punctuation or Japanese text."
);

for (const name of cssFiles) {
  const text = read(path.join("src", "styles", name));
  const openings = (text.match(/\{/g) || []).length;
  const closings = (text.match(/\}/g) || []).length;
  assert.equal(openings, closings, `${name} contains an unbalanced CSS block.`);
}

assert.equal(fs.existsSync(path.join(sourceDir, "renderer.js")), false, "The renderer monolith must not return.");
assert.equal(fs.existsSync(path.join(stylesDir, "study-tools.css")), false, "The study-tools monolith must not return.");
for (const lazySource of [
  "shared/vocab-presentation.js", "shared/vocab-engine.js", "shared/n5-vocabulary-data.js", "shared/answer-matching.js",
  "shared/vocab-foundations.js",
  "renderer/vocab-shell-controller.js",
  "renderer/anki-stats-controller.js",
  "shared/grammar-lessons-engine.js", "shared/grammar-lessons-data.js", "shared/kanji-grammar-links.js", "renderer/grammar-lessons-controller.js",
  "shared/kanji-word-notes-data.js", "shared/kanji-extra-data.js",
  "shared/vocab-supplement-data.js", "shared/vocab-course-data.js", "shared/vocab-course.js",
  "shared/vocab-spelling.js", "shared/vocab-home.js", "renderer/vocab-home-controller.js",
  "shared/vocab-lessons-data.js", "shared/vocab-decks.js", "shared/vocab-lesson-player.js"
]) {
  assert.ok(!indexSource.includes(`<script src="${lazySource}">`), `${lazySource} must not load at startup.`);
  assert.ok(featureLoaderSource.includes(`"${lazySource}"`), `${lazySource} must be routed through the feature loader.`);
}
assert.equal(fs.existsSync(path.join(sourceDir, "renderer", "vocab-drill-controller.js")), false, "The old Vocab practice-set drill must not return.");
const requiredControllers = {
  today: "today-controller.js",
  kana: "kana-controller.js",
  "anki-stats": "anki-stats-controller.js",
  grammar: "grammar-controller.js",
  profile: "profile-controller.js",
  settings: "settings-controller.js"
};
for (const [controller, file] of Object.entries(requiredControllers)) {
  const text = read(path.join("src", "renderer", file));
  assert.ok(text.includes(`registerRendererController("${controller}"`), `${file} must register its lifecycle.`);
  assert.ok(/elements:\s*ownRendererElements/.test(text), `${file} must declare its owned element subset.`);
  assert.ok(/render:/.test(text) && /activate:/.test(text) && /deactivate:/.test(text), `${file} needs render and lifecycle hooks.`);
  assert.ok(text.includes("addEventListener"), `${file} must own its feature events.`);
}
assert.ok(!read(path.join("src", "renderer", "bootstrap.js")).includes("addEventListener"), "Bootstrap must not own feature events.");

// The accountability record, the four running sessions, the loaded Anki history
// and the Vocab record change only through their stores
// (src/shared/accountability-store.js, active-session-store.js,
// anki-stats-store.js and vocab-data-store.js). state.js builds the initial
// values and owns the bindings, so it is exempt.
const storeOwnedGlobals = ["accountability", "activeKanaTask", "activeVocabTask", "activeKanjiTask", "activeAnkiSession", "ankiStats", "vocabData"];
const directStoreWrites = [];
for (const name of rendererFiles.filter((file) => file !== "state.js")) {
  const lines = read(path.join("src", "renderer", name)).split("\n");
  for (const global of storeOwnedGlobals) {
    const target = `(?<![\\w$.])${global}(?:\\??\\.[\\w$]+|\\[[^\\]\\n]*\\])*`;
    const write = new RegExp(
      `${target}\\s*(?:=(?![=>])|\\+=|-=|\\+\\+|--)|delete\\s+${global}\\b|${target}\\.(?:push|pop|shift|unshift|splice|sort|reverse)\\(`
    );
    lines.forEach((line, index) => {
      if (write.test(line)) directStoreWrites.push(`${name}:${index + 1}`);
    });
  }
}
assert.deepEqual(directStoreWrites, [], `Change these globals through accountabilityStore, activeSessionStore, ankiStatsStore or vocabDataStore: ${directStoreWrites.join(", ")}`);

const cssClasses = [...new Set([...css.matchAll(/(?<![\w-])\.([A-Za-z_][\w-]*)/g)]
  .map((match) => match[1]))];
const unusedClasses = cssClasses.filter((name) => !new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(source));
assert.deepEqual(unusedClasses, [], `Unused CSS classes: ${unusedClasses.join(", ")}`);

const definedProperties = new Set([...css.matchAll(/--([A-Za-z0-9-]+)\s*:/g)].map((match) => match[1]));
const usedProperties = new Set([...css.matchAll(/var\(--([A-Za-z0-9-]+)/g)].map((match) => match[1]));
const undefinedProperties = [...usedProperties].filter((name) => !definedProperties.has(name));
assert.deepEqual(undefinedProperties, [], `Undefined theme properties: ${undefinedProperties.join(", ")}`);

const buttonsWithoutType = [...read("src/index.html").matchAll(/<button\b[^>]*>/gis)]
  .map((match) => match[0])
  .filter((tag) => !/\btype\s*=/.test(tag));
assert.deepEqual(buttonsWithoutType, [], "Every static button needs an explicit type.");

assert.ok(!/Study Desk/.test(source), "User-facing branding must say Skoura consistently.");
assert.ok(!/\.innerHTML\s*=/.test(source), "Renderer code must construct dynamic content with DOM APIs, not innerHTML.");
assert.ok(!source.includes("assets/resources/"), "Uncleared third-party resource artwork must not be bundled or referenced.");
// The installed app has no developer tools, so nothing can be run in its
// pages (such as the test-only hook that swaps the certificate keys).
const windowSource = read(path.join("src", "main", "main.js"));
assert.ok(/devTools:\s*!app\.isPackaged/.test(windowSource), "The main window must switch off developer tools in installed builds.");
assert.ok(!/openDevTools\s*\(/.test(windowSource), "The app must never open developer tools itself.");

// いらすとや pictures may not be redistributed, so none may be tracked in git:
// not in their git-ignored folder, and no copy of one anywhere else (matched
// by the manifest's hashes). Renderer code reaches them only through
// src/shared/pictures.js, which handles a missing file.
assert.ok(read(".gitignore").split(/\r?\n/).includes("assets/illustrations/irasutoya/"), "The いらすとや picture folder must be git-ignored.");
assert.ok(!source.includes("illustrations/irasutoya"), "Renderer code must find pictures through src/shared/pictures.js.");
const tracked = spawnSync("git", ["ls-files", "-z"], { cwd: appDir, encoding: "utf8" });
if (tracked.status === 0) {
  const trackedFiles = tracked.stdout.split("\0").filter(Boolean);
  const pictureHashes = new Set(JSON.parse(read("assets/illustrations/irasutoya-manifest.json")).map((entry) => entry.sha256));
  assert.deepEqual(trackedFiles.filter((file) => file.startsWith("assets/illustrations/irasutoya/")), [], "No いらすとや picture may be tracked in git.");
  const trackedCopies = trackedFiles
    .filter((file) => /\.(png|jpe?g|gif|webp)$/i.test(file) && fs.existsSync(path.join(appDir, file)))
    .filter((file) => pictureHashes.has(crypto.createHash("sha256").update(fs.readFileSync(path.join(appDir, file))).digest("hex")));
  assert.deepEqual(trackedCopies, [], "These tracked images are いらすとや pictures and must be removed from git.");
} else {
  process.stdout.write("Source audit: git is not available, so the tracked-picture check was skipped.\n");
}

for (const required of ["LICENSE", "docs/SECURITY.md", "docs/CONTRIBUTING.md", "docs/PRIVACY.md", "docs/TERMS.md", "docs/THIRD_PARTY_NOTICES.md", "docs/ASSET_PROVENANCE.md"]) {
  assert.ok(fs.existsSync(path.join(appDir, required)), `${required} is required for a public repository.`);
}

const mainSource = read("src/main/main.js");
assert.ok(mainSource.includes("handleTrusted"), "Privileged IPC handlers must validate their sender.");
assert.ok(
  mainSource.slice(0, mainSource.indexOf('require("./lifecycle")')).includes("isAllowedNavigation"),
  "The main process must import the navigation validator used by trusted IPC checks."
);
assert.ok(mainSource.includes("setPermissionRequestHandler"), "Unexpected renderer permission requests must be denied.");
assert.ok(mainSource.includes("ALLOWED_EXTERNAL_HOSTS"), "External links must use an explicit host allow-list.");

const runtimeIcons = [
  "app/app-icon-32.png", "icons/anki.png", "icons/dashboard.png", "icons/general-study.png",
  "icons/grammar.png", "icons/japanese-level.png",
  "icons/kana-blitz.png", "icons/kanji.png", "icons/profile.png", "icons/settings.png", "icons/vocab.png"
];
for (const name of runtimeIcons) {
  const png = fs.readFileSync(path.join(appDir, "assets", name));
  assert.equal(png.toString("ascii", 1, 4), "PNG", `${name} must remain a PNG asset.`);
  assert.ok(png.readUInt32BE(16) <= 128 && png.readUInt32BE(20) <= 128, `${name} is oversized for its 36px runtime use.`);
}

function javascriptFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return javascriptFiles(absolute);
    if (!entry.name.endsWith(".js") || ["kana-data.js", "n5-vocabulary-data.js"].includes(entry.name)) return [];
    return [{ label: path.relative(appDir, absolute).replaceAll("\\", "/"), file: absolute }];
  });
}
const executableFiles = javascriptFiles(sourceDir);
const executableSource = executableFiles
  .map(({ file }) => fs.readFileSync(file, "utf8"))
  .join("\n");
const orphanFunctions = [];
for (const { label, file } of executableFiles) {
  const text = fs.readFileSync(file, "utf8");
  const declarations = [...text.matchAll(/^\s*function\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map((match) => match[1]);
  for (const declaration of declarations) {
    const references = executableSource.match(new RegExp(`(?<![\\w$])${declaration}(?![\\w$])`, "g")) || [];
    if (references.length === 1) orphanFunctions.push(`${label}:${declaration}`);
  }
}
assert.deepEqual(orphanFunctions, [], `Unreferenced functions: ${orphanFunctions.join(", ")}`);

// Every script the renderer loads, eagerly or through the feature loader, runs
// in one global scope. A second top-level `function` or `var` with the same
// name silently replaces the first, and a clashing `let`, `const` or `class`
// stops the later script from loading. V8 reports each script's own top-level
// names: stopped before its first statement in a fresh context, its functions
// and vars are already on the global object, and its lexical names are the ones
// still in their temporal dead zone.
const RESERVED_WORDS = new Set(("break case catch class const continue debugger default delete do else enum "
  + "export extends false finally for function if import in instanceof new null return super switch this throw "
  + "true try typeof var void while with").split(" "));
function topLevelNames(file) {
  const text = fs.readFileSync(file, "utf8");
  const context = vm.createContext({});
  const builtIns = new Set(vm.runInContext("Object.getOwnPropertyNames(globalThis)", context));
  const prologue = /^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*(["'])use strict\1;?/.exec(text)?.[0] || "";
  try {
    vm.runInContext(`${prologue} throw 0;${text.slice(prologue.length)}`, context, { filename: file });
  } catch (error) {
    if (error !== 0) throw error;
  }
  const globalNames = vm.runInContext("Object.getOwnPropertyNames(globalThis)", context)
    .filter((name) => !builtIns.has(name));
  const candidates = [...new Set(text.match(/[A-Za-z_$][\w$]*/g) || [])].filter((name) => !RESERVED_WORDS.has(name));
  const probes = candidates.map((name) => `try { typeof ${name}; } catch { lexical.push(${JSON.stringify(name)}); }`);
  const lexicalNames = vm.runInContext(`(() => { const lexical = [];\n${probes.join("\n")}\nreturn lexical; })()`, context);
  return [...globalNames, ...lexicalNames];
}
const sharedScopeScripts = [...new Set([
  ...[...indexSource.matchAll(/<script src="([^"]+\.js)"><\/script>/g)].map((match) => match[1]),
  ...[...featureLoaderSource.matchAll(/"((?:renderer|shared|main)\/[\w./-]+\.js)"/g)].map((match) => match[1]),
  ...rendererFiles.map((name) => `renderer/${name}`)
])];
const declaredBy = new Map();
for (const script of sharedScopeScripts) {
  for (const name of topLevelNames(path.join(sourceDir, script))) {
    declaredBy.set(name, [...(declaredBy.get(name) || []), script]);
  }
}
assert.ok(declaredBy.get("accountability")?.includes("renderer/state.js"), "The top-level name probe must see let declarations.");
assert.ok(declaredBy.get("renderDashboard")?.includes("renderer/today-controller.js"), "The top-level name probe must see functions.");
const collisions = [...declaredBy]
  .filter(([, scripts]) => scripts.length > 1)
  .map(([name, scripts]) => `${name} (${scripts.join(", ")})`);
assert.deepEqual(collisions, [], `Renderer scripts share one global scope, so each top-level name needs one owner: ${collisions.join("; ")}`);

// Nothing private ships: no pointers to private plan or notes files, no
// development-session notes or tool names, no notes about one person's
// choices, no private paths (scripts/lib/private-traces.js). This covers
// src/ and the docs that go into the installer; verify-installer checks the
// built app.asar the same way.
{
  const { findPrivateTraces, TEXT_FILE } = require("../scripts/lib/private-traces");
  const shippedDocs = ["package.json", "LICENSE", "docs/SECURITY.md", "docs/PRIVACY.md", "docs/TERMS.md", "docs/THIRD_PARTY_NOTICES.md", "docs/ASSET_PROVENANCE.md"];
  const sourceFiles = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (TEXT_FILE.test(entry.name) && !["unpacked-files.json", "build-mode.json"].includes(entry.name)) sourceFiles.push(path.relative(appDir, full));
    }
  })(sourceDir);
  const traces = [...sourceFiles, ...shippedDocs].flatMap((file) => findPrivateTraces(read(file)).map((hit) => `${file}:${hit.line} (${hit.rule}): ${hit.text}`));
  assert.deepEqual(traces, [], `Shipped files must not carry private notes:\n${traces.join("\n")}`);
  for (const sample of ["(some-plan/X.md)", "(notes/PLAN-X.md)", "such as Claude", "(Session 3)", "(the user's rule)", "C:\\Users\\someone\\Desktop", "/Users/someone/Desktop"]) {
    assert.ok(findPrivateTraces(sample).length, `The private-notes check must catch "${sample}".`);
  }
}

process.stdout.write(`Source audit passed (${cssClasses.length} CSS classes, ${usedProperties.size} theme properties, ${declaredBy.size} top-level renderer names)\n`);
