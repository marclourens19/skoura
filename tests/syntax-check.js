"use strict";

const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const appDir = path.resolve(__dirname, "..");
const ignored = new Set(["node_modules", ".git", "release", "release-test", "tmp"]);
const files = [];

function collect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) collect(target);
    else if (entry.isFile() && entry.name.endsWith(".js")) files.push(target);
  }
}

collect(appDir);
for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || result.stdout);
    process.exit(result.status || 1);
  }
}

// src/vendor holds third-party code, bundled into one file each: it must
// parse like the rest, but it is checked for its licence header and rebuilt
// from its pinned packages (npm run test:licenses), not held to Skoura's own
// style rules.
const vendorDir = path.join(appDir, "src", "vendor");
const vendored = files.filter((file) => file.startsWith(vendorDir + path.sep)).length;
process.stdout.write(`Syntax check passed (${files.length} JavaScript files, ${vendored} of them third-party in src/vendor)\n`);
