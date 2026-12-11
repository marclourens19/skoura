"use strict";

// Runs tests/study-data-break-e2e.js phase by phase on one throwaway profile
// holding the ten-year learner as an earlier version wrote it (one data
// file): the first run; a save killed half way (this runner kills Skoura);
// starting after the kill, with a full disk and a held file; and Skoura
// started a second time while it runs, then Delete all data.

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { spawn, spawnSync } = require("child_process");
const { PROFILE_ENV, createProfile, removeProfile } = require("./support/electron-profile");
const { seedTenYearLearner } = require("./support/ten-year-learner");

const appDir = path.resolve(__dirname, "..");
const script = path.join(appDir, "tests", "study-data-break-e2e.js");
const profile = createProfile("study-data-break");
const environment = { ...process.env, [PROFILE_ENV]: profile };
delete environment.ELECTRON_RUN_AS_NODE;
const PHASE_TIMEOUT = 240000;

// Starts a phase; `watch` sees its output as it comes.
function launch(phase, watch = () => {}) {
  const child = spawn(require("electron"), [script, `--${phase}`], { cwd: profile, env: environment, stdio: ["ignore", "pipe", "inherit"] });
  let output = "";
  child.stdout.on("data", (chunk) => {
    process.stdout.write(chunk);
    output += chunk;
    watch(output, child);
  });
  const timer = setTimeout(() => killTree(child), PHASE_TIMEOUT);
  const done = new Promise((resolve) => child.on("exit", (code) => { clearTimeout(timer); resolve({ code, output }); }));
  return { child, done };
}

// As a crash or a power cut would: no chance to finish anything.
function killTree(child) {
  spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
}

const indexSha = () => {
  try {
    return crypto.createHash("sha1").update(fs.readFileSync(path.join(profile, "study-data", "index.json"))).digest("hex");
  } catch {
    return null;
  }
};

async function main() {
  seedTenYearLearner(profile);
  if ((await launch("first-run").done).code !== 0) return 1;

  let killed = false;
  const kill = launch("kill", (output, child) => {
    if (!killed && output.includes("SAVE HELD")) {
      killed = true;
      killTree(child);
    }
  });
  await kill.done;
  if (!killed) {
    process.stdout.write("FAIL Skoura reached no save to kill\n");
    return 1;
  }
  process.stdout.write("ok   Skoura killed in the middle of a save\n");
  if ((await launch("after-kill").done).code !== 0) return 1;

  let second = null;
  const first = launch("hand-over", (output) => {
    if (second || !output.includes("READY")) return;
    const before = indexSha();
    second = launch("second").done.then((result) => {
      const touched = indexSha() !== before;
      fs.writeFileSync(path.join(profile, "second-done.txt"), "done");
      return { ...result, touched };
    });
  });
  const [firstResult, secondResult] = await Promise.all([first.done, (async () => {
    while (!second) await new Promise((resolve) => setTimeout(resolve, 100));
    return second;
  })()]);
  // The running Skoura checks that its window was shown (study-data-break-e2e.js).
  const handedOver = secondResult.code === 0 && !secondResult.touched;
  process.stdout.write(`${handedOver ? "ok  " : "FAIL"} the second start handed over and quit without touching the records (exit ${secondResult.code}, ${secondResult.touched ? "index changed" : "index unchanged"})\n`);
  if (!handedOver || firstResult.code !== 0) return 1;
  process.stdout.write("\nStudy records break-it passed (first run, killed save, full disk, held file, second start, delete all).\n");
  return 0;
}

main().then((status) => {
  try {
    removeProfile(profile);
  } catch (error) {
    process.stderr.write(`Could not delete the test profile ${profile}: ${error.message}\n`);
  }
  process.exit(status);
}, (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  process.exit(1);
});
