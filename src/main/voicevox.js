"use strict";

// The VOICEVOX engine: Skoura's Japanese voice.
//
// The installer carries the free CPU build of VOICEVOX ENGINE in
// resources/voicevox (scripts/voicevox-engine.js prepares it). It is a separate
// program with a local HTTP API. This module starts it on a free port on
// 127.0.0.1 the first time a page asks for speech, asks it for WAV audio, and
// stops it when Skoura quits. Pages never talk to the engine themselves: they
// ask through the preload bridge (voiceStatus, voicePrepare, voiceSynthesize),
// and the main process makes the requests.
//
// With no engine (a developer checkout without vendor/voicevox, the tests, or
// SKOURA_VOICEVOX=off), or when it fails to start, status() says so and the
// renderer keeps using the system's Japanese voice (src/renderer/japanese-voice.js).

const path = require("path");
const net = require("net");

// The characters Skoura speaks with: 四国めたん, the default, and 玄野武宏
// for a man's voice (Settings, Reading); in Vocab conversations also
// 春日部つむぎ and 雨晴はう (women) and 青山龍星 (a deep-voiced man, for
// teachers and a second man). Style ids are stable across engine
// versions. Each VOICEVOX character's terms require its credit wherever the
// voice is used, so the app shows it (Settings, Third-party licences, and the
// listen buttons' tooltips) and docs/THIRD_PARTY_NOTICES.md repeats it.
const SPEAKER = Object.freeze({
  id: 2,
  character: "四国めたん",
  style: "ノーマル",
  credit: "VOICEVOX:四国めたん",
  // The engine's id for the character (resources/character_info/<uuid>).
  uuid: "7ffcb7ce-00ec-4bdc-82cd-45a8889e43ff",
  // The voice model file in the engine that holds this character.
  model: "0.vvm"
});
const SPEAKERS = Object.freeze({
  female: SPEAKER,
  male: Object.freeze({
    id: 11,
    character: "玄野武宏",
    style: "ノーマル",
    credit: "VOICEVOX:玄野武宏",
    uuid: "c30dc15a-0992-4f8d-8bb8-ad3b314e6a6f",
    model: "4.vvm"
  }),
  // More voices for Vocab conversations, so two or three people talking
  // never share one: from the same two model files.
  female2: Object.freeze({
    id: 8,
    character: "春日部つむぎ",
    style: "ノーマル",
    credit: "VOICEVOX:春日部つむぎ",
    uuid: "35b2c544-660e-401e-b503-0e14c635303a",
    model: "0.vvm"
  }),
  female3: Object.freeze({
    id: 10,
    character: "雨晴はう",
    style: "ノーマル",
    credit: "VOICEVOX:雨晴はう",
    uuid: "3474ee95-c274-47f9-aa1a-8322163d96f1",
    model: "0.vvm"
  }),
  male2: Object.freeze({
    id: 13,
    character: "青山龍星",
    style: "ノーマル",
    credit: "VOICEVOX:青山龍星",
    uuid: "4f51116a-d9ee-4516-925d-21f183e2afad",
    model: "15.vvm"
  })
});
const VOICES = Object.freeze(Object.keys(SPEAKERS));

// A kana said on its own (Kana's Listen rounds). VOICEVOX treats it as the
// end of a sentence: a very short vowel on a low, falling pitch, which comes
// out as breath, a whisper. Measured on single kana: 0.01 to
// 0.07 s of voiced sound in the female voice and almost none in the male.
// Such a line gets a vowel long enough to hear and a lift in pitch to where
// the voice speaks clearly (玄野武宏, who sits lower, the most), a little more
// volume and a short tail. ン keeps its pitch: raised, the nasal goes
// silent. Longer lines are left exactly as they are.
//
// A quick, clear syllable was chosen by ear ("ア!",
// not "アーー"), in 玄野武宏's voice for every kana (Kana always asks for
// "male": renderer/kana-controller.js). So the vowel is short, 0.22 s, and
// lifted as before (四国めたん, still used live for a single kana elsewhere,
// by +0.3), a little louder, with a short tail. Pre-made kana clips are
// brought up to speaking level (scripts/lib/clip-builder.js).
// SINGLE_KANA_VOICING_VERSION goes up with any change here, so pre-made kana
// clips are made again.
const SINGLE_KANA_VOICING_VERSION = 3;
const SINGLE_KANA = /^[ァ-ヴ][ァィゥェォャュョヮ]?$/u;
const SINGLE_KANA_VOICING = Object.freeze({
  female: Object.freeze({ lift: 0.3, vowel: 0.22 }),
  male: Object.freeze({ lift: 0.7, vowel: 0.22 })
});
function isSingleKana(line) {
  return SINGLE_KANA.test(String(line || ""));
}
function voiceSingleKana(query, voice = "female") {
  const voicing = SINGLE_KANA_VOICING[voice] || SINGLE_KANA_VOICING.female;
  (query?.accent_phrases || []).forEach((phrase) => (phrase.moras || []).forEach((mora) => {
    mora.vowel_length = Math.max(Number(mora.vowel_length) || 0, voicing.vowel);
    if (mora.vowel !== "N" && Number(mora.pitch) > 0) mora.pitch += voicing.lift;
  }));
  query.volumeScale = 1.3;
  query.postPhonemeLength = Math.max(Number(query.postPhonemeLength) || 0, 0.1);
  return query;
}

const HOST = "127.0.0.1";
const MAX_TEXT_LENGTH = 300;
const CACHE_SIZE = 200;
const QUEUE_SIZE = 250;
const START_TIMEOUT = 90000;
const REQUEST_TIMEOUT = 30000;
const POLL_INTERVAL = 300;

// Where the engine lives: inside the installed app's resources, or
// vendor/voicevox in a developer checkout. SKOURA_VOICEVOX_DIR points
// elsewhere; SKOURA_VOICEVOX=off turns the engine off.
function engineDirectory({ env = process.env, isPackaged = false, resourcesPath = "", appDir } = {}) {
  if (String(env.SKOURA_VOICEVOX || "").toLowerCase() === "off") return null;
  if (env.SKOURA_VOICEVOX_DIR) return path.resolve(env.SKOURA_VOICEVOX_DIR);
  if (isPackaged) return resourcesPath ? path.join(resourcesPath, "voicevox") : null;
  return path.join(appDir || path.resolve(__dirname, "..", ".."), "vendor", "voicevox");
}

function engineExecutable(directory, platform = process.platform) {
  return directory ? path.join(directory, platform === "win32" ? "run.exe" : "run") : null;
}

function freeLocalPort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, HOST, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

// A speed for VOICEVOX's speedScale: 1 is its natural pace, 0.5 to 2 its range.
function clampSpeed(value) {
  const speed = Number(value);
  if (!Number.isFinite(speed)) return 1;
  return Math.min(2, Math.max(0.5, Math.round(speed * 100) / 100));
}

// Only plain lines of Japanese study text are spoken.
function cleanText(value) {
  if (typeof value !== "string") return "";
  const text = value.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return text.length > MAX_TEXT_LENGTH ? "" : text;
}

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// Everything that touches the system is passed in, so the tests can stand in
// for the engine: spawn (child_process.spawn), fetch, fileExists, freePort and
// killTree (which stops the engine and anything it started).
function createVoicevoxEngine({
  directory,
  platform = process.platform,
  spawn,
  fetch: fetchImpl = globalThis.fetch,
  fileExists,
  freePort = freeLocalPort,
  killTree,
  speakers = SPEAKERS,
  threads = 0,
  startTimeout = START_TIMEOUT,
  requestTimeout = REQUEST_TIMEOUT,
  pollInterval = POLL_INTERVAL,
  log = () => {}
} = {}) {
  const executable = engineExecutable(directory, platform);
  // A voice is offered when its model file is in the engine's model folder.
  const voiceFor = (key) => (Object.prototype.hasOwnProperty.call(speakers, key) ? key : "female");
  const hasModel = (key) => Boolean(executable && fileExists?.(path.join(directory, "model", speakers[key].model)));
  const usable = (key) => (key !== "female" && hasModel(voiceFor(key)) ? voiceFor(key) : "female");
  const ready = new Set();
  let state = executable && fileExists?.(executable) ? "idle" : "absent";
  let reason = state === "absent" ? "The VOICEVOX engine is not installed." : "";
  let child = null;
  let baseUrl = "";
  let starting = null;
  const cache = new Map();
  const making = new Map();
  const queue = [];
  let pumping = false;

  async function request(route, { method = "GET", body, timeout = requestTimeout } = {}) {
    const response = await fetchImpl(`${baseUrl}${route}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeout)
    });
    if (!response.ok) throw new Error(`VOICEVOX answered ${response.status} for ${route.split("?")[0]}.`);
    return response;
  }

  function stopChild() {
    const running = child;
    child = null;
    baseUrl = "";
    if (!running || running.exitCode !== null) return;
    try {
      // Anything the engine started goes first, then the engine itself
      // (synchronously, so this works from a process "exit" handler too).
      killTree?.(running.pid);
      running.kill();
    } catch (error) {
      log(`VOICEVOX could not be stopped: ${error.message}`);
    }
  }

  function fail(message) {
    state = "failed";
    reason = message;
    log(`VOICEVOX is off for this session: ${message}`);
    stopChild();
  }

  async function launch() {
    const port = await freePort();
    baseUrl = `http://${HOST}:${port}`;
    // --disable_mutable_api: nothing on this PC can change the engine's
    // dictionary or presets through its port; Skoura only reads speech from it.
    const args = ["--host", HOST, "--port", String(port), "--disable_mutable_api"];
    if (threads > 0) args.push("--cpu_num_threads", String(threads));
    const started = spawn(executable, args, {
      cwd: directory,
      windowsHide: true,
      stdio: "ignore"
    });
    child = started;
    let exited = null;
    started.on("error", (error) => { exited = error.message; });
    started.on("exit", (code) => {
      exited = exited || `it stopped (exit code ${code}).`;
      if (child === started) {
        child = null;
        if (state === "ready") {
          // It stopped by itself. The next request starts it again.
          state = "idle";
          cache.clear();
          ready.clear();
        }
      }
    });
    const deadline = Date.now() + startTimeout;
    while (Date.now() < deadline) {
      if (exited) throw new Error(`The engine did not start: ${exited}`);
      if (child !== started) throw new Error("It was stopped while starting.");
      try {
        await request("/version", { timeout: 2000 });
        // Loads the default voice now, so the first line isn't slow.
        await request(`/initialize_speaker?speaker=${speakers.female.id}&skip_reinit=true`, { method: "POST", timeout: startTimeout });
        ready.add("female");
        return;
      } catch {
        await wait(pollInterval);
      }
    }
    throw new Error(`The engine did not answer within ${Math.round(startTimeout / 1000)} seconds.`);
  }

  // Starts the engine, once, and resolves when it's ready to speak.
  function start() {
    if (state === "ready") return Promise.resolve(true);
    if (state === "absent" || state === "failed") return Promise.resolve(false);
    if (!starting) {
      state = "starting";
      starting = launch()
        .then(() => { state = "ready"; return true; })
        .catch((error) => { fail(error.message); return false; })
        .finally(() => { starting = null; });
    }
    return starting;
  }

  // Loads a voice's model into the engine, once. The engine starts with the
  // default voice only; the first line in another (a Vocab card's 玄野武宏)
  // used to wait seconds more for its model.
  const warming = new Map();
  function warm(voice) {
    if (ready.has(voice)) return Promise.resolve();
    if (!warming.has(voice)) {
      warming.set(voice, request(`/initialize_speaker?speaker=${speakers[voice].id}&skip_reinit=true`, { method: "POST", timeout: startTimeout })
        .then(() => { ready.add(voice); })
        .finally(() => warming.delete(voice)));
    }
    return warming.get(voice);
  }

  // Starts the engine and, given one, loads the voice a page is about to
  // speak in, so its first line plays without the wait.
  async function prepare(voice) {
    if (!(await start())) return false;
    if (voice === undefined) return true;
    try {
      await warm(usable(voice));
    } catch (error) {
      log(`VOICEVOX could not load a voice: ${error.message}`);
    }
    return true;
  }

  async function make(line, pace, voice, key) {
    if (!(await start())) return { ok: false, error: reason, unavailable: true };
    const speaker = speakers[voice];
    try {
      await warm(voice);
      const query = await (await request(`/audio_query?text=${encodeURIComponent(line)}&speaker=${speaker.id}`, { method: "POST" })).json();
      query.speedScale = pace;
      if (isSingleKana(line)) voiceSingleKana(query, voice);
      const audio = Buffer.from(await (await request(`/synthesis?speaker=${speaker.id}`, { method: "POST", body: query })).arrayBuffer());
      cache.set(key, audio);
      if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value);
      return { ok: true, audio };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  // WAV audio for a line of Japanese, at speed (speedScale), in a voice
  // ("female" or "male"; one the engine lacks falls back to the default). A
  // line already made comes from memory; one being made is waited for, not
  // made twice.
  function synthesize(text, { speed = 1, voice = "female" } = {}) {
    const line = cleanText(text);
    if (!line) return Promise.resolve({ ok: false, error: "Nothing to say." });
    const pace = clampSpeed(speed);
    const who = usable(voice);
    const key = `${who} ${pace} ${line}`;
    if (cache.has(key)) {
      const audio = cache.get(key);
      cache.delete(key);
      cache.set(key, audio);
      return Promise.resolve({ ok: true, audio });
    }
    if (!making.has(key)) making.set(key, make(line, pace, who, key).finally(() => making.delete(key)));
    return making.get(key);
  }

  // Lines a page has listen buttons for, made one at a time in the background
  // so a click plays at once. The newest page wins: an over-long queue drops
  // its oldest lines.
  async function pump() {
    if (pumping) return;
    pumping = true;
    try {
      while (queue.length && state !== "absent" && state !== "failed") {
        const [line, pace, voice] = queue.shift();
        await synthesize(line, { speed: pace, voice });
      }
    } finally {
      pumping = false;
    }
  }

  function preload(lines, { speed = 1, voice = "female" } = {}) {
    if (state === "absent" || state === "failed" || !Array.isArray(lines)) return 0;
    const pace = clampSpeed(speed);
    const who = usable(voice);
    let added = 0;
    for (const value of lines.slice(0, QUEUE_SIZE)) {
      const line = cleanText(value);
      if (!line || cache.has(`${who} ${pace} ${line}`) || queue.some(([queued, queuedPace, queuedVoice]) => queued === line && queuedPace === pace && queuedVoice === who)) continue;
      queue.push([line, pace, who]);
      added += 1;
    }
    queue.splice(0, Math.max(0, queue.length - QUEUE_SIZE));
    pump();
    return added;
  }

  function status() {
    return {
      available: state !== "absent" && state !== "failed",
      state,
      reason,
      engine: "VOICEVOX",
      speaker: speakers.female.character,
      style: speakers.female.style,
      credit: speakers.female.credit,
      // Each voice and its credit; available when its model is installed.
      voices: Object.entries(speakers).map(([key, item]) => ({ key, character: item.character, credit: item.credit, available: key === "female" || hasModel(key) }))
    };
  }

  function stop() {
    queue.length = 0;
    stopChild();
    if (state === "ready" || state === "starting") state = "idle";
  }

  return { status, prepare, synthesize, preload, stop };
}

module.exports = { SPEAKER, SPEAKERS, VOICES, MAX_TEXT_LENGTH, SINGLE_KANA_VOICING_VERSION, isSingleKana, voiceSingleKana, engineDirectory, engineExecutable, clampSpeed, cleanText, createVoicevoxEngine };
