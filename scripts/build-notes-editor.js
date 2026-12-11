"use strict";

// Bundles the Notes editor (ProseMirror) into one classic script,
// src/vendor/notes-editor.js, so the app never needs the network or a build
// step to run. The packages and esbuild are devDependencies pinned to exact
// versions in package.json; the bundle names them in its header and carries
// each package's licence text at its end.
//
//   npm run build:notes-editor            writes the bundle
//   node scripts/build-notes-editor.js --check
//                                         rebuilds it in memory and fails if
//                                         the committed file is different

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const OUTPUT = path.join(root, "src", "vendor", "notes-editor.js");
const GLOBAL_NAME = "ProseMirror";

// What the bundle exposes: each package as one frozen namespace on
// window.ProseMirror. Skoura's own Notes code builds the editor from these.
const NAMESPACES = {
  model: "prosemirror-model",
  transform: "prosemirror-transform",
  state: "prosemirror-state",
  view: "prosemirror-view",
  history: "prosemirror-history",
  keymap: "prosemirror-keymap",
  commands: "prosemirror-commands",
  inputrules: "prosemirror-inputrules",
  schemaList: "prosemirror-schema-list"
};

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function pinnedVersions() {
  const manifest = readJson(path.join(root, "package.json"));
  const pins = {};
  for (const name of ["esbuild", ...Object.values(NAMESPACES)]) {
    const wanted = manifest.devDependencies?.[name];
    if (!/^\d+\.\d+\.\d+$/.test(wanted || "")) throw new Error(`${name} must be pinned to an exact version in devDependencies.`);
    const installed = readJson(path.join(root, "node_modules", name, "package.json")).version;
    if (installed !== wanted) throw new Error(`${name} ${installed} is installed but package.json pins ${wanted}: run npm ci.`);
    pins[name] = wanted;
  }
  return pins;
}

function licenceText(directory) {
  const file = fs.readdirSync(directory).find((name) => /^licen[cs]e(\.(md|txt))?$/i.test(name));
  if (!file) throw new Error(`${path.basename(directory)} has no licence file.`);
  return fs.readFileSync(path.join(directory, file), "utf8").replace(/\r\n/g, "\n").trim();
}

function entrySource() {
  const imports = Object.entries(NAMESPACES).map(([key, name]) => `import * as ${key} from "${name}";`);
  const members = Object.keys(NAMESPACES).map((key) => `  ${key}: Object.freeze({ ...${key} })`);
  return `${imports.join("\n")}\nglobalThis.${GLOBAL_NAME} = Object.freeze({\n${members.join(",\n")}\n});\n`;
}

async function build() {
  const pins = pinnedVersions();
  const esbuild = require("esbuild");
  const result = await esbuild.build({
    stdin: { contents: entrySource(), resolveDir: root, sourcefile: "notes-editor-entry.js" },
    absWorkingDir: root,
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "chrome140",
    charset: "utf8",
    legalComments: "none",
    metafile: true,
    write: false,
    define: { "process.env.NODE_ENV": '"production"' }
  });

  // Every package that ended up in the bundle, with its version and licence.
  const packages = new Map();
  for (const input of Object.keys(result.metafile.inputs)) {
    const match = input.match(/node_modules\/((?:@[^/]+\/)?[^/]+)\//);
    if (!match || packages.has(match[1])) continue;
    const directory = path.join(root, "node_modules", match[1]);
    const manifest = readJson(path.join(directory, "package.json"));
    if (manifest.license !== "MIT") throw new Error(`${match[1]} is ${manifest.license}, not MIT: review it before bundling.`);
    packages.set(match[1], { version: manifest.version, licence: manifest.license, text: licenceText(directory) });
  }
  const sorted = [...packages].sort(([a], [b]) => a.localeCompare(b));
  for (const name of Object.values(NAMESPACES)) {
    if (!packages.has(name)) throw new Error(`${name} is missing from the bundle.`);
  }

  const code = result.outputFiles[0].text.replace(/\r\n/g, "\n");
  if (/\beval\s*\(|new\s+Function\s*\(/.test(code)) throw new Error("The bundle must not use eval or new Function: Skoura's CSP forbids them.");

  const width = Math.max(...sorted.map(([name]) => name.length));
  const versionWidth = Math.max(...sorted.map(([, info]) => info.version.length));
  const header = [
    "/*! Skoura Notes editor: ProseMirror (https://prosemirror.net), bundled into one file.",
    " *",
    " * Third-party code, not Skoura's own: do not edit it by hand. Every package",
    " * below is under the MIT licence; their licence texts are at the end of this",
    " * file. It exposes window.ProseMirror with one frozen namespace per package:",
    ` * ${Object.keys(NAMESPACES).join(", ")}.`,
    " *",
    ...sorted.map(([name, info]) => ` *   ${name.padEnd(width)}  ${info.version.padEnd(versionWidth)}  ${info.licence}`),
    " *",
    ` * Built with esbuild ${pins.esbuild} from the exact versions pinned in package.json.`,
    " * Rebuild: npm run build:notes-editor (scripts/build-notes-editor.js).",
    " * npm run test:licenses rebuilds it and fails if this file differs.",
    " */"
  ].join("\n");
  const licences = sorted.map(([name, info]) => [
    `/*! ${name} ${info.version} (${info.licence})`,
    " *",
    ...info.text.replace(/\*\//g, "* /").split("\n").map((line) => (line ? ` * ${line}` : " *")),
    " */"
  ].join("\n"));
  return `${header}\n${code.trimEnd()}\n\n${licences.join("\n\n")}\n`;
}

async function main() {
  const bundle = await build();
  if (process.argv.includes("--check")) {
    const current = fs.existsSync(OUTPUT) ? fs.readFileSync(OUTPUT, "utf8").replace(/\r\n/g, "\n") : "";
    if (current !== bundle) {
      process.stderr.write("src/vendor/notes-editor.js is not what its pinned packages build: run npm run build:notes-editor.\n");
      process.exit(1);
    }
    process.stdout.write(`Notes editor bundle matches its pinned packages (${Buffer.byteLength(bundle)} bytes).\n`);
    return;
  }
  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, bundle);
  const gzip = require("zlib").gzipSync(bundle).length;
  process.stdout.write(`Wrote src/vendor/notes-editor.js (${Buffer.byteLength(bundle)} bytes, ${gzip} gzipped).\n`);
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
});
