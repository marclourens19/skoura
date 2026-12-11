"use strict";

// Bundles the page icons for Notes into one classic script,
// src/vendor/notes-icons.js: Phosphor Icons' filled style
// (https://phosphoricons.com, MIT), as path data, sorted into groups and
// searchable by name and tag. The package is a devDependency pinned to an
// exact version in package.json. Brand logos are left out: they are other
// companies' trademarks.
//
//   npm run build:notes-icons             writes the file
//   node scripts/build-notes-icons.js --check
//                                         rebuilds it in memory and fails if
//                                         the committed file is different

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const PACKAGE = "@phosphor-icons/core";
const OUTPUT = path.join(root, "src", "vendor", "notes-icons.js");

// The picker's groups, in order, with the package's categories in each. An
// icon goes in the first group that has one of its categories.
const GROUPS = [
  ["People", ["people"]],
  ["Nature", ["nature"]],
  ["Weather", ["weather"]],
  ["Health", ["health & wellness"]],
  ["Objects", ["objects"]],
  ["Office", ["office"]],
  ["Writing", ["editor"]],
  ["Media", ["media"]],
  ["Games", ["games"]],
  ["Travel", ["maps & travel"]],
  ["Talk", ["communications"]],
  ["Shopping", ["commerce"]],
  ["Money", ["finances"]],
  ["Design", ["design"]],
  ["Tech", ["technology & development"]],
  ["Arrows", ["arrows"]],
  ["System", ["system"]]
];
const LEFT_OUT = ["brands"];

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function build() {
  const directory = path.join(root, "node_modules", ...PACKAGE.split("/"));
  const wanted = readJson(path.join(root, "package.json")).devDependencies?.[PACKAGE];
  if (!/^\d+\.\d+\.\d+$/.test(wanted || "")) throw new Error(`${PACKAGE} must be pinned to an exact version in devDependencies.`);
  const manifest = readJson(path.join(directory, "package.json"));
  if (manifest.version !== wanted) throw new Error(`${PACKAGE} ${manifest.version} is installed but package.json pins ${wanted}: run npm ci.`);
  if (manifest.license !== "MIT") throw new Error(`${PACKAGE} is ${manifest.license}, not MIT: review it before bundling.`);
  const licence = fs.readFileSync(path.join(directory, "LICENSE"), "utf8").replace(/\r\n/g, "\n").trim();
  const { icons } = require(path.join(directory, "dist", "index.umd.js"));

  const groups = GROUPS.map(([label]) => [label, []]);
  const paths = {};
  const words = {};
  for (const icon of [...icons].sort((a, b) => a.name.localeCompare(b.name))) {
    if (icon.categories.some((category) => LEFT_OUT.includes(category))) continue;
    const at = GROUPS.findIndex(([, categories]) => categories.some((category) => icon.categories.includes(category)));
    if (at < 0) throw new Error(`${icon.name} fits no group (${icon.categories.join(", ")}).`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(icon.name)) throw new Error(`${icon.name} is not a plain icon name.`);
    const svg = fs.readFileSync(path.join(directory, "assets", "fill", `${icon.name}-fill.svg`), "utf8");
    const parts = [...svg.matchAll(/<path d="([^"]+)"\/>/g)].map((match) => match[1]);
    const rest = svg.replace(/^<svg [^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<path d="[^"]+"\/>/g, "");
    if (!parts.length || rest.trim()) throw new Error(`${icon.name} has more than plain paths.`);
    if (parts.some((d) => !/^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/.test(d))) throw new Error(`${icon.name} has an unexpected path.`);
    groups[at][1].push(icon.name);
    paths[icon.name] = parts.join(" ");
    words[icon.name] = icon.tags.filter((tag) => !tag.startsWith("*")).join(" ").toLowerCase();
  }

  // People starts with faces, then people and hands, as pickers usually do.
  const FIRST = ["smiley", "user", "person", "hand", "baby"];
  const rank = (name) => {
    const at = FIRST.findIndex((start) => name === start || name.startsWith(`${start}-`) || name.startsWith(start));
    return at < 0 ? FIRST.length : at;
  };
  groups[0][1].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));

  const count = Object.keys(paths).length;
  const header = [
    "/*! Skoura Notes page icons: Phosphor Icons, filled style (https://phosphoricons.com).",
    " *",
    " * Third-party artwork, not Skoura's own: do not edit it by hand. Under the",
    " * MIT licence; its text is at the end of this file. It exposes",
    " * window.NotesIcons = { groups: [[label, [name, ...]], ...],",
    " * paths: { name: SVG path data on a 256 by 256 grid }, words: { name: tags } }.",
    " *",
    ` *   ${PACKAGE}  ${manifest.version}  MIT`,
    ` * ${count} icons; brand logos are left out.`,
    " *",
    " * Rebuild: npm run build:notes-icons (scripts/build-notes-icons.js).",
    " * npm run test:licenses rebuilds it and fails if this file differs.",
    " */"
  ].join("\n");
  const body = [
    "(function exposeNotesIcons(root) {",
    "  \"use strict\";",
    `  const groups = ${JSON.stringify(groups)};`,
    `  const paths = ${JSON.stringify(paths)};`,
    `  const words = ${JSON.stringify(words)};`,
    "  root.NotesIcons = Object.freeze({",
    "    groups: Object.freeze(groups.map(([label, names]) => Object.freeze([label, Object.freeze(names)]))),",
    "    paths: Object.freeze(paths),",
    "    words: Object.freeze(words)",
    "  });",
    "})(window);"
  ].join("\n");
  const notice = [
    `/*! ${PACKAGE} ${manifest.version} (MIT)`,
    " *",
    ...licence.replace(/\*\//g, "* /").split("\n").map((line) => (line ? ` * ${line}` : " *")),
    " */"
  ].join("\n");
  return { text: `${header}\n${body}\n\n${notice}\n`, count };
}

function main() {
  const { text, count } = build();
  if (process.argv.includes("--check")) {
    const current = fs.existsSync(OUTPUT) ? fs.readFileSync(OUTPUT, "utf8").replace(/\r\n/g, "\n") : "";
    if (current !== text) {
      process.stderr.write("src/vendor/notes-icons.js is not what its pinned package builds: run npm run build:notes-icons.\n");
      process.exit(1);
    }
    process.stdout.write(`Notes icons match their pinned package (${count} icons, ${Buffer.byteLength(text)} bytes).\n`);
    return;
  }
  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, text);
  const gzip = require("zlib").gzipSync(text).length;
  process.stdout.write(`Wrote src/vendor/notes-icons.js (${count} icons, ${Buffer.byteLength(text)} bytes, ${gzip} gzipped).\n`);
}

try {
  main();
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}
