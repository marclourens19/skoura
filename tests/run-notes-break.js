"use strict";

// Runs tests/notes-break-e2e.js phase by phase on one throwaway profile:
// random edits; Skoura killed while typing, three times, at a random moment,
// each followed by a start that checks nothing saved was lost; damaged
// files; a full disk, a held file and two windows; the clock moved and every
// daily copy restored; and a notebook close to the size the store keeps.
// NOTES_BREAK_SEED and NOTES_BREAK_OPS pass through to the random edits.
// To look into one phase: NOTES_BREAK_KEEP=1 keeps the profile (its folder
// is printed); NOTES_BREAK_PROFILE=<that folder> and NOTES_BREAK_FROM=damage
// (or disk, clock, full) start again from that phase on it.

const path = require("path");
const { spawn, spawnSync } = require("child_process");
const { PROFILE_ENV, createProfile, removeProfile } = require("./support/electron-profile");

const appDir = path.resolve(__dirname, "..");
const script = path.join(appDir, "tests", "notes-break-e2e.js");
const reused = process.env.NOTES_BREAK_PROFILE || "";
const profile = reused || createProfile("notes-break");
const PHASES = ["fuzz", "kill", "damage", "disk", "clock", "full"];
const from = PHASES.indexOf(process.env.NOTES_BREAK_FROM || "fuzz");
const runs = (phase) => PHASES.indexOf(phase) >= from;
const PHASE_TIMEOUT = 420000;

function launch(phase, extra = {}, watch = () => {}) {
  const environment = { ...process.env, [PROFILE_ENV]: profile, ...extra };
  delete environment.ELECTRON_RUN_AS_NODE;
  const child = spawn(require("electron"), [script, `--${phase}`], { cwd: profile, env: environment, stdio: ["ignore", "pipe", "inherit"] });
  let output = "";
  child.stdout.on("data", (chunk) => {
    const text = String(chunk);
    // The kill phase's running count stays out of the log.
    process.stdout.write(text.replace(/^(DISK|TYPED) \d+\n/gm, ""));
    output += text;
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

const passed = async (phase, extra) => (await launch(phase, extra).done).code === 0;

async function main() {
  if (from < 0) throw new Error(`NOTES_BREAK_FROM is one of ${PHASES.join(", ")}`);
  if (runs("fuzz") && !(await passed("fuzz"))) return 1;
  for (let run = 1; run <= 3 && runs("kill"); run += 1) {
    // Killed 2 to 7 s after the typing starts.
    const after = 2000 + Math.floor(Math.random() * 5000);
    let timer = null;
    let killed = false;
    let killedAt = 0;
    // When each word was typed, as Skoura said it.
    const typedAt = [];
    let read = 0;
    const kill = launch("kill", { NOTES_BREAK_RUN: String(run) }, (output, child) => {
      for (const match of output.slice(read).matchAll(/^TYPED (\d+)$/gm)) typedAt[Number(match[1])] = Date.now();
      read = output.lastIndexOf("\n") + 1;
      if (timer || !output.includes("TYPING")) return;
      timer = setTimeout(() => {
        killed = true;
        killedAt = Date.now();
        killTree(child);
      }, after);
    });
    const { output } = await kill.done;
    if (!killed) {
      process.stdout.write(`FAIL run ${run}: Skoura ended before it could be killed\n`);
      return 1;
    }
    const seen = Math.max(0, ...[...output.matchAll(/^DISK (\d+)$/gm)].map((match) => Number(match[1])));
    const earlier = typedAt.reduce((most, at, n) => (at && at <= killedAt - 4000 ? n : most), 0);
    process.stdout.write(`ok   run ${run}: Skoura killed ${after} ms into the typing, ${typedAt.length - 1} words typed, ${seen} seen saved\n`);
    const extra = { NOTES_BREAK_RUN: String(run), NOTES_BREAK_SAVED: String(seen), NOTES_BREAK_TYPED_EARLIER: String(earlier) };
    if (!(await passed("after-kill", extra))) return 1;
  }
  for (const phase of ["damage", "disk", "clock", "full"]) {
    if (runs(phase) && !(await passed(phase))) return 1;
  }
  process.stdout.write("\nNotes break-it passed (random edits, long and mixed text, IME, pictures, three kills, damaged files, full disk, held file, two windows, the clock and every daily copy, a nearly full notebook).\n");
  return 0;
}

main().then((status) => {
  if (reused || process.env.NOTES_BREAK_KEEP) {
    process.stdout.write(`The profile is kept: ${profile}\n`);
    process.exit(status);
  }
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
