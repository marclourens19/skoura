"use strict";

// The pinned VOICEVOX engine in vendor/voicevox, run for a build or an audit
// (scripts/build-vocab-audio.js, tests/vocab-audio-voice-check.js): started
// on a free local port with the same switches as the app
// (src/main/voicevox.js), asked for audio queries and WAV, and stopped with
// everything it started when the script ends.

const fs = require("fs");
const net = require("net");
const path = require("path");
const { spawn, spawnSync } = require("child_process");
const { SPEAKERS, engineExecutable } = require("../../src/main/voicevox.js");

const ROOT = path.join(__dirname, "..", "..");

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function startEngine({ directory = process.env.SKOURA_VOICEVOX_DIR || path.join(ROOT, "vendor", "voicevox"), timeout = 180000 } = {}) {
  const executable = engineExecutable(directory);
  if (!executable || !fs.existsSync(executable)) {
    throw new Error(`There is no VOICEVOX engine in ${directory}: run npm run voice:fetch, then npm run voice:prepare.`);
  }
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(executable, ["--host", "127.0.0.1", "--port", String(port), "--disable_mutable_api"], {
    cwd: directory, windowsHide: true, stdio: "ignore"
  });
  let exited = null;
  child.on("error", (error) => { exited = error.message; });
  child.on("exit", (code) => { exited = exited || `it stopped (exit code ${code})`; });
  const stop = () => {
    if (child.exitCode !== null) return;
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { windowsHide: true });
    else child.kill();
  };
  process.on("exit", stop);
  const request = async (route, { method = "GET", body, as = "json" } = {}) => {
    const response = await fetch(`${base}${route}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(120000)
    });
    if (!response.ok) throw new Error(`VOICEVOX answered ${response.status} for ${route.split("?")[0]}`);
    return as === "json" ? response.json() : Buffer.from(await response.arrayBuffer());
  };
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (exited) throw new Error(`The VOICEVOX engine didn't start: ${exited}`);
    try {
      const version = await request("/version");
      const ready = new Set();
      const speakerId = (voice) => {
        const speaker = SPEAKERS[voice];
        if (!speaker) throw new Error(`No VOICEVOX voice called ${voice}.`);
        return speaker.id;
      };
      const warm = async (voice) => {
        if (ready.has(voice)) return;
        await request(`/initialize_speaker?speaker=${speakerId(voice)}&skip_reinit=true`, { method: "POST", as: "buffer" });
        ready.add(voice);
      };
      return {
        version,
        stop,
        async query(voice, text) {
          await warm(voice);
          return request(`/audio_query?text=${encodeURIComponent(text)}&speaker=${speakerId(voice)}`, { method: "POST" });
        },
        async synthesize(voice, query) {
          await warm(voice);
          return request(`/synthesis?speaker=${speakerId(voice)}`, { method: "POST", body: query, as: "buffer" });
        }
      };
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  stop();
  throw new Error("The VOICEVOX engine didn't answer within 3 minutes.");
}

module.exports = { startEngine };
