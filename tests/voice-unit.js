"use strict";

// The Japanese voice: the VOICEVOX engine in the main process
// (src/main/voicevox.js), the preload bridge, and the renderer's JapaneseVoice
// (src/renderer/japanese-voice.js), which falls back to the system voice when
// the engine is missing or fails. No engine runs here: stand-ins answer for it.

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { EventEmitter } = require("events");
const {
  SPEAKER,
  SPEAKERS,
  MAX_TEXT_LENGTH,
  engineDirectory,
  engineExecutable,
  clampSpeed,
  cleanText,
  createVoicevoxEngine,
  isSingleKana,
  voiceSingleKana
} = require("../src/main/voicevox");

// A kana said alone is voiced clearly: a longer vowel and a lift in pitch
// for the voice (not for ン), a little louder. Anything longer is untouched.
assert.ok(isSingleKana("ア") && isSingleKana("キャ") && isSingleKana("ヴ"), "a katakana mora, with a small kana, is a single kana");
assert.ok(!isSingleKana("アイ") && !isSingleKana("あ") && !isSingleKana("こんにちは。"), "a word, hiragana or a sentence is not");
const lone = voiceSingleKana({ volumeScale: 1, postPhonemeLength: 0.1, accent_phrases: [{ moras: [{ vowel: "a", vowel_length: 0.17, pitch: 5.7 }] }] }, "male");
assert.deepEqual([lone.accent_phrases[0].moras[0].vowel_length, +lone.accent_phrases[0].moras[0].pitch.toFixed(2), lone.volumeScale, lone.postPhonemeLength], [0.22, 6.4, 1.3, 0.1]);
// Quick, not drawn out ("ア!", not "アーー"): a vowel VOICEVOX makes longer stays as it is.
const long = voiceSingleKana({ accent_phrases: [{ moras: [{ consonant: "s", vowel: "u", vowel_length: 0.3, pitch: 5.79 }] }] }, "female");
assert.deepEqual([long.accent_phrases[0].moras[0].vowel_length, +long.accent_phrases[0].moras[0].pitch.toFixed(2)], [0.3, 6.09]);
const nasal = voiceSingleKana({ accent_phrases: [{ moras: [{ vowel: "N", vowel_length: 0.26, pitch: 5.8 }] }] }, "female");
assert.deepEqual([nasal.accent_phrases[0].moras[0].vowel_length, nasal.accent_phrases[0].moras[0].pitch], [0.26, 5.8], "ン keeps its length and its pitch");

const tick = () => new Promise((resolve) => setImmediate(resolve));
const settle = async (times = 8) => { await new Promise((resolve) => setTimeout(resolve, 2)); for (let index = 0; index < times; index += 1) await tick(); };

// ---- Where the engine is looked for.
const appDir = path.resolve("C:/skoura");
assert.equal(engineDirectory({ env: {}, isPackaged: true, resourcesPath: "C:/app/resources" }), path.join("C:/app/resources", "voicevox"));
assert.equal(engineDirectory({ env: {}, isPackaged: false, appDir }), path.join(appDir, "vendor", "voicevox"));
assert.equal(engineDirectory({ env: { SKOURA_VOICEVOX: "off" }, isPackaged: true, resourcesPath: "C:/app/resources" }), null, "SKOURA_VOICEVOX=off turns it off");
assert.equal(engineDirectory({ env: { SKOURA_VOICEVOX_DIR: "D:/voice" }, isPackaged: true }), path.resolve("D:/voice"));
assert.equal(engineDirectory({ env: {}, isPackaged: true, resourcesPath: "" }), null);
assert.equal(engineExecutable("C:/v", "win32"), path.join("C:/v", "run.exe"));
assert.equal(engineExecutable("/v", "linux"), path.join("/v", "run"));
assert.equal(engineExecutable(null), null);

// ---- What may be said, and how fast.
assert.equal(clampSpeed(1), 1);
assert.equal(clampSpeed(0.611), 0.61);
assert.equal(clampSpeed(0.1), 0.5, "VOICEVOX goes no slower than 0.5");
assert.equal(clampSpeed(9), 2);
assert.equal(clampSpeed("fast"), 1);
assert.equal(cleanText("  こんにちは。 "), "こんにちは。");
assert.equal(cleanText("あ\nい"), "あ い", "control characters don't reach the engine");
assert.equal(cleanText(42), "");
assert.equal(cleanText("あ".repeat(MAX_TEXT_LENGTH + 1)), "", "an over-long line is refused");

// The default speaker and its credit, as each character's terms require.
assert.equal(SPEAKER.id, 2);
assert.equal(SPEAKER.credit, "VOICEVOX:四国めたん");
assert.equal(SPEAKER.model, "0.vvm");

// A stand-in engine: a fake process, and a fetch that answers its API.
function fakeEngine({ startsAfter = 0, failSynthesis = false, exitsAtStart = false } = {}) {
  const calls = { spawned: [], requests: [], killed: 0, treeKilled: [] };
  let versionChecks = 0;
  let process = null;
  const spawn = (file, args, options) => {
    calls.spawned.push({ file, args, options });
    process = Object.assign(new EventEmitter(), {
      pid: 4321,
      exitCode: null,
      kill() { calls.killed += 1; this.exitCode = 1; }
    });
    if (exitsAtStart) setImmediate(() => { process.exitCode = 3; process.emit("exit", 3); });
    return process;
  };
  const fetch = async (url, options = {}) => {
    const { pathname, searchParams } = new URL(url);
    calls.requests.push({ pathname, searchParams, options });
    const ok = (body) => ({
      ok: true,
      status: 200,
      json: async () => body,
      arrayBuffer: async () => Uint8Array.from([82, 73, 70, 70, body?.speedScale ? Math.round(body.speedScale * 100) : 0]).buffer
    });
    if (pathname === "/version") {
      versionChecks += 1;
      if (versionChecks <= startsAfter) throw new Error("connection refused");
      return ok("0.26.2");
    }
    if (pathname === "/initialize_speaker") return ok(null);
    if (pathname === "/audio_query") return ok({ speedScale: 1, accent_phrases: [], text: searchParams.get("text") });
    if (pathname === "/synthesis") {
      if (failSynthesis) return { ok: false, status: 500 };
      return ok(JSON.parse(options.body));
    }
    return { ok: false, status: 404 };
  };
  return {
    calls,
    options: {
      directory: "C:/voice",
      platform: "win32",
      spawn,
      fetch,
      fileExists: (file) => file === path.join("C:/voice", "run.exe"),
      freePort: async () => 50123,
      killTree: (pid) => calls.treeKilled.push(pid),
      startTimeout: 2000,
      pollInterval: 1
    }
  };
}

(async () => {
  // ---- No engine: it says so, starts nothing, and speech is refused.
  const absent = createVoicevoxEngine({ ...fakeEngine().options, fileExists: () => false });
  assert.equal(absent.status().available, false);
  assert.equal(absent.status().state, "absent");
  assert.equal(await absent.prepare(), false);
  assert.deepEqual(await absent.synthesize("こんにちは"), { ok: false, error: "The VOICEVOX engine is not installed.", unavailable: true });
  assert.equal(createVoicevoxEngine({ directory: null, spawn() { throw new Error("never"); } }).status().available, false);

  // ---- An engine: started once, on 127.0.0.1, only when asked.
  const stand = fakeEngine({ startsAfter: 2 });
  const engine = createVoicevoxEngine(stand.options);
  assert.equal(engine.status().available, true);
  assert.equal(engine.status().state, "idle");
  assert.equal(engine.status().credit, "VOICEVOX:四国めたん");
  assert.equal(stand.calls.spawned.length, 0, "nothing starts until speech is wanted");
  const [first, second] = await Promise.all([engine.prepare(), engine.prepare()]);
  assert.equal(first && second, true);
  assert.equal(stand.calls.spawned.length, 1, "two requests share one start");
  const launched = stand.calls.spawned[0];
  assert.equal(launched.file, path.join("C:/voice", "run.exe"));
  assert.deepEqual(launched.args, ["--host", "127.0.0.1", "--port", "50123", "--disable_mutable_api"], "the engine listens on this PC only, and nothing can change its settings");
  assert.equal(launched.options.windowsHide, true);
  assert.equal(engine.status().state, "ready");
  const warmed = stand.calls.requests.find((item) => item.pathname === "/initialize_speaker");
  assert.equal(warmed.searchParams.get("speaker"), "2", "the voice loads as the engine starts");

  // Speech: a query, the chosen speed, then WAV audio.
  const said = await engine.synthesize("こんにちは。", { speed: 0.61 });
  assert.equal(said.ok, true);
  assert.ok(Buffer.isBuffer(said.audio));
  assert.equal(said.audio[4], 61, "speedScale reaches the engine (slow playback)");
  const query = stand.calls.requests.find((item) => item.pathname === "/audio_query");
  assert.equal(query.searchParams.get("text"), "こんにちは。");
  assert.equal(query.searchParams.get("speaker"), "2");
  const synthesis = stand.calls.requests.filter((item) => item.pathname === "/synthesis");
  assert.equal(synthesis.length, 1);
  assert.equal(synthesis[0].options.method, "POST");
  assert.ok(stand.calls.requests.every((item) => item.options.signal), "every request has a time limit");

  // A page about to speak in the man's voice has its model loaded ahead (once).
  {
    const male = fakeEngine();
    const maleEngine = createVoicevoxEngine({ ...male.options, fileExists: (file) => file === path.join("C:/voice", "run.exe") || file.endsWith("4.vvm") });
    assert.equal(await maleEngine.prepare("male"), true);
    await Promise.all([maleEngine.prepare("male"), maleEngine.prepare("male")]);
    const loads = () => male.calls.requests.filter((item) => item.pathname === "/initialize_speaker").map((item) => item.searchParams.get("speaker"));
    assert.deepEqual(loads(), ["2", "11"], "玄野武宏 loads before the first click, once");
    await maleEngine.synthesize("ねこ", { voice: "male" });
    assert.deepEqual(loads(), ["2", "11"], "and isn't loaded again to speak");
    assert.equal(await maleEngine.prepare(), true);
    const female = fakeEngine();
    const femaleOnly = createVoicevoxEngine(female.options);
    assert.equal(await femaleOnly.prepare("male"), true, "without the man's model, the default voice");
    assert.deepEqual(female.calls.requests.filter((item) => item.pathname === "/initialize_speaker").map((item) => item.searchParams.get("speaker")), ["2"]);
    maleEngine.stop();
    femaleOnly.stop();
  }

  // The same line at the same speed comes from memory; another speed doesn't.
  assert.equal((await engine.synthesize("こんにちは。", { speed: 0.61 })).audio, said.audio);
  assert.equal(stand.calls.requests.filter((item) => item.pathname === "/synthesis").length, 1);
  assert.equal((await engine.synthesize("こんにちは。")).audio[4], 100);
  assert.deepEqual(await engine.synthesize("   "), { ok: false, error: "Nothing to say." });

  // Two requests for one line make it once.
  const before = stand.calls.requests.filter((item) => item.pathname === "/synthesis").length;
  const [one, two] = await Promise.all([engine.synthesize("ただいま"), engine.synthesize("ただいま")]);
  assert.equal(one.audio, two.audio);
  assert.equal(stand.calls.requests.filter((item) => item.pathname === "/synthesis").length, before + 1);

  // A man's voice (玄野武宏, style 11): asked for by name, loaded the first
  // time it's used, cached apart from the default voice's lines. Without its
  // model file the default voice answers instead.
  assert.equal(SPEAKERS.male.id, 11);
  assert.equal(SPEAKERS.male.credit, "VOICEVOX:玄野武宏");
  assert.equal(SPEAKERS.male.model, "4.vvm");
  assert.deepEqual(engine.status().voices.map((item) => [item.key, item.available]), [["female", true], ["male", false], ["female2", false], ["female3", false], ["male2", false]], "a voice without its model isn't offered");
  const fallback = await engine.synthesize("こんにちは。", { speed: 0.61, voice: "male" });
  assert.equal(fallback.audio, said.audio, "no 4.vvm: the default voice's line, from memory");
  {
    const both = fakeEngine();
    const withModel = createVoicevoxEngine({ ...both.options, fileExists: (file) => [path.join("C:/voice", "run.exe"), path.join("C:/voice", "model", "4.vvm")].includes(file) });
    assert.deepEqual(withModel.status().voices.map((item) => [item.key, item.available, item.credit]), [["female", true, "VOICEVOX:四国めたん"], ["male", true, "VOICEVOX:玄野武宏"], ["female2", false, "VOICEVOX:春日部つむぎ"], ["female3", false, "VOICEVOX:雨晴はう"], ["male2", false, "VOICEVOX:青山龍星"]]);
    const man = await withModel.synthesize("こんにちは。", { voice: "male" });
    assert.equal(man.ok, true);
    const loads = both.calls.requests.filter((item) => item.pathname === "/initialize_speaker").map((item) => item.searchParams.get("speaker"));
    assert.deepEqual(loads, ["2", "11"], "the default voice loads at start, the man's when first used");
    assert.equal(both.calls.requests.filter((item) => item.pathname === "/audio_query").at(-1).searchParams.get("speaker"), "11");
    const woman = await withModel.synthesize("こんにちは。", { voice: "female" });
    assert.notEqual(woman.audio, man.audio, "each voice has its own line in memory");
    await withModel.synthesize("こんにちは。", { voice: "male" });
    assert.equal(both.calls.requests.filter((item) => item.pathname === "/initialize_speaker").length, 2, "a voice loads once");
    withModel.stop();
  }

  // Lines with listen buttons are made ahead, one at a time, then play from memory.
  assert.equal(engine.preload(["いってきます", "いってらっしゃい", "いってきます", "ただいま", "", 5]), 2, "new lines only, and only text");
  assert.equal(engine.preload("not a list"), 0);
  await settle(40);
  const made = stand.calls.requests.filter((item) => item.pathname === "/audio_query").map((item) => item.searchParams.get("text"));
  assert.deepEqual(made.slice(-2), ["いってきます", "いってらっしゃい"]);
  const synthesesSoFar = stand.calls.requests.filter((item) => item.pathname === "/synthesis").length;
  assert.equal((await engine.synthesize("いってらっしゃい")).ok, true);
  assert.equal(stand.calls.requests.filter((item) => item.pathname === "/synthesis").length, synthesesSoFar, "a preloaded line plays at once");
  assert.equal(createVoicevoxEngine({ ...fakeEngine().options, fileExists: () => false }).preload(["はい"]), 0, "no engine, no queue");

  // Quitting stops the engine and anything it started.
  engine.stop();
  assert.deepEqual(stand.calls.treeKilled, [4321]);
  assert.equal(stand.calls.killed, 1);
  assert.equal(engine.status().state, "idle");
  assert.equal(engine.status().available, true, "after a stop, the next request starts it again");

  // A synthesis error is reported, and the engine stays on.
  const failing = fakeEngine({ failSynthesis: true });
  const flaky = createVoicevoxEngine(failing.options);
  const failed = await flaky.synthesize("はい");
  assert.equal(failed.ok, false);
  assert.match(failed.error, /500/);
  assert.equal(failed.unavailable, undefined);
  assert.equal(flaky.status().available, true);
  flaky.stop();

  // An engine that won't start is turned off for the session, and stopped.
  const broken = fakeEngine({ exitsAtStart: true, startsAfter: Infinity });
  const logged = [];
  const dead = createVoicevoxEngine({ ...broken.options, log: (line) => logged.push(line) });
  assert.equal(await dead.prepare(), false);
  assert.equal(dead.status().available, false);
  assert.equal(dead.status().state, "failed");
  assert.match(dead.status().reason, /did not start/);
  assert.equal((await dead.synthesize("はい")).unavailable, true);
  assert.equal(broken.calls.spawned.length, 1, "a failed engine isn't started over and over");
  assert.ok(logged.some((line) => /VOICEVOX is off/.test(line)));

  // One that never answers times out.
  const silent = fakeEngine({ startsAfter: Infinity });
  const slow = createVoicevoxEngine({ ...silent.options, startTimeout: 30 });
  assert.equal(await slow.prepare(), false);
  assert.match(slow.status().reason, /did not answer/);
  assert.equal(silent.calls.killed, 1, "a timed-out engine is stopped");

  // ---- The preload bridge: three calls, each a fixed IPC channel, and the
  // engine's address never reaches the page.
  const preload = fs.readFileSync(path.resolve(__dirname, "../src/main/preload.js"), "utf8");
  const exposed = {};
  const invoked = [];
  vm.runInNewContext(preload, {
    require: (name) => {
      assert.equal(name, "electron");
      return {
        contextBridge: { exposeInMainWorld: (key, api) => { exposed[key] = api; } },
        ipcRenderer: {
          sendSync: () => null,
          invoke: (channel, payload) => { invoked.push([channel, payload]); return Promise.resolve(null); },
          on() {},
          send() {}
        }
      };
    },
    window: { localStorage: { getItem: () => null, setItem() {} } },
    process: { platform: "win32" }
  });
  exposed.desktop.voiceStatus();
  exposed.desktop.voicePrepare();
  exposed.desktop.voicePrepare("male");
  exposed.desktop.voicePrepare("anyone");
  exposed.desktop.voiceSynthesize("ありがとう", "0.6");
  exposed.desktop.voiceSynthesize(undefined, undefined);
  exposed.desktop.voicePreload(["はい", 3, null], 0.61);
  exposed.desktop.voicePreload("はい");
  assert.deepEqual(invoked, [
    ["voice-status", undefined],
    ["voice-prepare", undefined],
    ["voice-prepare", "male"],
    ["voice-prepare", undefined],
    ["voice-synthesize", { text: "ありがとう", speed: 0.6, voice: "female" }],
    ["voice-synthesize", { text: "", speed: 1, voice: "female" }],
    ["voice-preload", { lines: ["はい", "3", ""], speed: 0.61, voice: "female" }],
    ["voice-preload", { lines: [], speed: 1, voice: "female" }]
  ]);
  invoked.length = 0;
  exposed.desktop.voiceSynthesize("はい", 1, "male");
  exposed.desktop.voicePreload(["はい"], 1, "male");
  exposed.desktop.voiceSynthesize("はい", 1, "anyone");
  exposed.desktop.voiceSynthesize("はい", 1, "female3");
  assert.deepEqual(invoked.map(([, request]) => request.voice), ["male", "male", "female", "female3"], "only Skoura's voices reach the main process");
  const main = fs.readFileSync(path.resolve(__dirname, "../src/main/main.js"), "utf8");
  for (const channel of ["voice-status", "voice-prepare", "voice-preload", "voice-synthesize"]) {
    assert.ok(main.includes(`handleTrusted("${channel}"`), `${channel} checks that the page is Skoura's own`);
  }
  assert.ok(/voicevox\.stop\(\)/.test(main.slice(main.indexOf("createGracefulBeforeQuit({"))), "quitting stops the engine");
  const rendererVoice = fs.readFileSync(path.resolve(__dirname, "../src/renderer/japanese-voice.js"), "utf8");
  assert.ok(!/fetch\(|127\.0\.0\.1|localhost|XMLHttpRequest/.test(rendererVoice), "the page never talks to the engine itself");

  // ---- The renderer: VOICEVOX first, the system voice as the fallback.
  const source = rendererVoice;
  function loadVoice({ desktop, systemVoices = [{ name: "Microsoft Haruka", lang: "ja-JP", voiceURI: "haruka" }], audio = true, extra = {}, timer = setTimeout } = {}) {
    const spoken = [];
    const played = [];
    class Utterance {
      constructor(text) { this.text = text; this.listeners = {}; }
      addEventListener(name, listener) { this.listeners[name] = listener; }
    }
    const synth = {
      cancelled: 0,
      getVoices: () => systemVoices,
      addEventListener() {},
      cancel() { this.cancelled += 1; },
      speak(utterance) {
        if (!utterance.text.trim()) return;
        spoken.push({ text: utterance.text, rate: utterance.rate, voice: utterance.voice?.name });
        setImmediate(() => utterance.listeners.end?.());
      }
    };
    class FakeAudioContext {
      constructor() { this.state = "running"; this.destination = {}; }
      async resume() {}
      async decodeAudioData(buffer) { return { bytes: new Uint8Array(buffer), numberOfChannels: 0, getChannelData: () => new Float32Array(0) }; }
      createGain() { return { gain: { value: 1 }, connect: (target) => target }; }
      createBufferSource() {
        const node = {
          connect: (target) => target,
          start() { played.push([...node.buffer.bytes]); setImmediate(() => node.onended?.()); },
          stop() { node.stopped = true; }
        };
        return node;
      }
    }
    const element = () => ({
      attributes: {},
      classList: { add() {}, remove() {} },
      setAttribute(name, value) { this.attributes[name] = value; },
      getAttribute(name) { return this.attributes[name]; },
      append() {},
      addEventListener(name, listener) { this.listener = listener; }
    });
    const window = {
      desktop,
      speechSynthesis: synth,
      ...(audio ? { AudioContext: FakeAudioContext } : {}),
      ...extra
    };
    vm.runInNewContext(source, {
      window,
      SpeechSynthesisUtterance: Utterance,
      document: { createElement: element, createElementNS: element },
      setTimeout: timer,
      Promise,
      Uint8Array
    });
    return { voice: window.JapaneseVoice, spoken, played, synth };
  }

  const bridgeCalls = [];
  const workingBridge = {
    voiceStatus: async () => ({ available: true, credit: "VOICEVOX:四国めたん" }),
    voicePrepare: async () => { bridgeCalls.push("prepare"); return true; },
    voicePreload: async (lines, speed) => { bridgeCalls.push({ lines, speed }); return lines.length; },
    voiceSynthesize: async (text, speed) => {
      bridgeCalls.push([text, speed]);
      return { ok: true, audio: Uint8Array.from([7, Math.round(speed * 100)]) };
    }
  };
  const withEngine = loadVoice({ desktop: workingBridge });
  await settle();
  assert.equal(withEngine.voice.available(), true);
  assert.equal(withEngine.voice.voiceName(), "VOICEVOX:四国めたん");
  assert.equal(withEngine.voice.credit(), "VOICEVOX:四国めたん");
  let ended = 0;
  assert.equal(withEngine.voice.speak("おはようございます", { onEnd: () => { ended += 1; } }), true);
  await settle();
  assert.deepEqual(bridgeCalls.at(-1), ["おはようございます", 1], "the usual pace is VOICEVOX's own");
  assert.deepEqual(withEngine.played, [[7, 100]], "VOICEVOX's audio plays");
  assert.deepEqual(withEngine.spoken, [], "the system voice stays quiet");
  assert.equal(ended, 1, "onEnd runs when it finishes");

  // Choosing the man's voice: asked for where the engine has it, with its
  // credit; the system voice follows (a man's voice where there is one).
  {
    const calls = [];
    const male = loadVoice({
      desktop: {
        voiceStatus: async () => ({ available: true, credit: "VOICEVOX:四国めたん", voices: [{ key: "female", available: true, credit: "VOICEVOX:四国めたん" }, { key: "male", available: true, credit: "VOICEVOX:玄野武宏" }] }),
        voicePrepare: async () => true,
        voiceSynthesize: async (text, speed, voice) => { calls.push(voice); return { ok: true, audio: Uint8Array.from([1]) }; }
      }
    });
    await settle();
    assert.equal(male.voice.voice(), "female", "the default is 四国めたん");
    male.voice.speak("はい");
    await settle();
    male.voice.setVoice("male");
    assert.equal(male.voice.voice(), "male");
    assert.equal(male.voice.credit(), "VOICEVOX:玄野武宏");
    male.voice.speak("はい");
    await settle();
    // A line with a voice of its own (a man's line in a Vocab scene) keeps
    // it whatever the setting, and its button shows that voice's credit.
    male.voice.setVoice("female");
    male.voice.speak("ケンです。", { voice: "male" });
    await settle();
    assert.equal(calls.at(-1), "male", "a man's line in the male voice while the setting is female");
    assert.match(male.voice.button("ケンです。", { voice: "male" }).title, /VOICEVOX:玄野武宏/);
    male.voice.speak("マイです。");
    await settle();
    assert.equal(calls.at(-1), "female");
    calls.length = 2;
    male.voice.setVoice("male");
    male.voice.setVoice("nobody");
    assert.equal(male.voice.voice(), "female", "anything else is the default");
    assert.deepEqual(calls, ["female", "male"]);
    const missing = loadVoice({ desktop: { ...workingBridge, voiceStatus: async () => ({ available: true, credit: "VOICEVOX:四国めたん", voices: [{ key: "female", available: true }, { key: "male", available: false }] }) } });
    await settle();
    missing.voice.setVoice("male");
    assert.equal(missing.voice.credit(), "VOICEVOX:四国めたん", "without the man's model, the default voice and its credit");
    const system = loadVoice({ desktop: { voiceStatus: async () => ({ available: false }) }, systemVoices: [{ name: "Microsoft Haruka", lang: "ja-JP", voiceURI: "haruka" }, { name: "Microsoft Ichiro", lang: "ja-JP", voiceURI: "ichiro" }] });
    await settle();
    system.voice.speak("はい");
    system.voice.setVoice("male");
    system.voice.speak("はい");
    await settle();
    assert.deepEqual(system.spoken.map((item) => item.voice), ["Microsoft Haruka", "Microsoft Ichiro"], "the system voice follows the choice");
    system.voice.speak("マイです。", { voice: "female" });
    await settle();
    assert.equal(system.spoken.at(-1).voice, "Microsoft Haruka", "a woman's line in a woman's system voice while the setting is male");
  }

  // Lines without buttons (a Kana listening round) are made ahead too.
  withEngine.voice.prefetch(["ハ", "", "キャ"], { rate: 0.82 });
  await settle();
  assert.deepEqual(bridgeCalls.filter((call) => call.lines).at(-1), { lines: ["ハ", "キャ"], speed: 0.91 });
  {
    const none = loadVoice({ desktop: { voiceStatus: async () => ({ available: false }), voicePreload: () => assert.fail("no engine, no prefetch") } });
    await settle();
    none.voice.prefetch(["ハ"]);
    await settle();
  }

  // A Slower button: the same rate as before, as a VOICEVOX speedScale.
  const slowButton = withEngine.voice.button("こんにちは。", { label: "こんにちは。", rate: 0.55 });
  assert.equal(slowButton.attributes["aria-label"], "Listen slowly: こんにちは。");
  assert.equal(slowButton.title, "Listen slowly (VOICEVOX:四国めたん)", "the credit is on the button");
  assert.ok(bridgeCalls.includes("prepare"), "drawing a listen button starts the engine");
  withEngine.voice.button("おはようございます");
  withEngine.voice.button("こんばんは");
  await settle();
  assert.deepEqual(bridgeCalls.filter((call) => call.lines && call.speed !== 0.91), [{ lines: ["こんにちは。"], speed: 0.61 }, { lines: ["おはようございます", "こんばんは"], speed: 1 }], "the lines on the page are made ahead, in one batch per speed");
  slowButton.listener({ stopPropagation() {} });
  await settle();
  assert.deepEqual(bridgeCalls.at(-1), ["こんにちは。", 0.61]);
  assert.deepEqual(withEngine.played.at(-1), [7, 61]);

  // Stopping cuts off a line still being made.
  withEngine.voice.speak("ありがとうございます");
  withEngine.voice.stop();
  await settle();
  assert.equal(withEngine.played.length, 2, "a stopped line never plays");

  // An engine error: this line falls back to the system voice.
  const erring = loadVoice({ desktop: { ...workingBridge, voiceSynthesize: async () => ({ ok: false, error: "500" }) } });
  await settle();
  let erringEnded = 0;
  erring.voice.speak("はい", { onEnd: () => { erringEnded += 1; } });
  await settle();
  assert.deepEqual(erring.spoken, [{ text: "はい", rate: 0.9, voice: "Microsoft Haruka" }]);
  assert.equal(erringEnded, 1);
  assert.equal(erring.voice.voiceName(), "VOICEVOX:四国めたん", "one bad line doesn't switch the voice off");

  // An engine that turns out to be unavailable: the system voice from then on.
  let changes = 0;
  const gone = loadVoice({ desktop: { ...workingBridge, voiceSynthesize: async () => ({ ok: false, unavailable: true }) } });
  await settle();
  gone.voice.onChange(() => { changes += 1; });
  gone.voice.speak("いいえ");
  await settle();
  assert.equal(gone.spoken.at(-1).text, "いいえ");
  assert.equal(gone.voice.voiceName(), "Microsoft Haruka");
  assert.equal(gone.voice.credit(), "");
  assert.equal(changes, 1, "the buttons are redrawn for the new voice");
  gone.voice.speak("どうも");
  await settle();
  assert.equal(gone.spoken.at(-1).text, "どうも");

  // A bridge that throws, or no Web Audio: the system voice says it.
  const throwing = loadVoice({ desktop: { ...workingBridge, voiceSynthesize: async () => { throw new Error("IPC gone"); } } });
  await settle();
  throwing.voice.speak("すみません");
  await settle();
  assert.equal(throwing.spoken.at(-1).text, "すみません");
  const noAudio = loadVoice({ desktop: workingBridge, audio: false });
  await settle();
  noAudio.voice.speak("さようなら");
  await settle();
  assert.equal(noAudio.spoken.at(-1).text, "さようなら");

  // An engine that won't start (prepare says false): the system voice.
  const unprepared = loadVoice({ desktop: { ...workingBridge, voicePrepare: async () => false } });
  await settle();
  unprepared.voice.button("はい");
  await settle();
  assert.equal(unprepared.voice.voiceName(), "Microsoft Haruka");

  // No engine in this install: just the system voice, as before VOICEVOX.
  const noEngine = loadVoice({ desktop: { voiceStatus: async () => ({ available: false }), voiceSynthesize: async () => assert.fail("never asked") } });
  await settle();
  assert.equal(noEngine.voice.voiceName(), "Microsoft Haruka");
  noEngine.voice.speak("こんばんは", { rate: 0.55 });
  assert.deepEqual(noEngine.spoken, [{ text: "こんばんは", rate: 0.55, voice: "Microsoft Haruka" }]);
  assert.equal(noEngine.voice.button("こんばんは").title, "Listen");
  await settle();

  // An older bridge without the voice calls (the tests' stand-ins).
  const oldBridge = loadVoice({ desktop: { ankiConnectProbe: async () => ({}) } });
  await settle();
  assert.equal(oldBridge.voice.available(), true);
  oldBridge.voice.speak("はじめまして");
  assert.equal(oldBridge.spoken.at(-1).text, "はじめまして");

  // No bridge at all (a plain test window): silent, no buttons.
  const noBridge = loadVoice({ desktop: undefined });
  await settle();
  assert.equal(noBridge.voice.available(), false);
  assert.equal(noBridge.voice.speak("はい"), false);
  assert.equal(noBridge.voice.button("はい"), null);

  // VOICEVOX with no system voice still speaks; with neither, no buttons.
  const engineOnly = loadVoice({ desktop: workingBridge, systemVoices: [] });
  await settle();
  assert.equal(engineOnly.voice.available(), true);
  const nothing = loadVoice({ desktop: { voiceStatus: async () => ({ available: false }) }, systemVoices: [] });
  await settle();
  assert.equal(nothing.voice.available(), false);
  assert.equal(nothing.voice.button("はい"), null);

  // ---- Vocab's clips made ahead (VocabAudio): the first click plays at once.
  {
    const vocabAudioSource = fs.readFileSync(path.resolve(__dirname, "../src/shared/vocab-audio.js"), "utf8");
    const keyed = vm.runInNewContext(`${vocabAudioSource}; VocabAudio`, { VocabAudioData: { CLIPS: {} } });
    const cardWord = keyed.keyFor("male", 0.9, "ねこ");
    const practiceWord = keyed.keyFor("female", 1, "ねこ");
    assert.match(cardWord, /^male-90-[0-9a-f]{8}$/, "a clip is named by its voice, speed and text");
    assert.notEqual(cardWord, keyed.keyFor("male", 1, "ねこ"));
    assert.notEqual(cardWord, keyed.keyFor("female", 0.9, "ねこ"));
    assert.notEqual(cardWord, keyed.keyFor("male", 0.9, "ねこ。"));
    const vocabAudio = vm.runInNewContext(`${vocabAudioSource}; VocabAudio`, { VocabAudioData: { CLIPS: { [cardWord]: 0.6, [practiceWord]: 0.5 } } });
    assert.equal(vocabAudio.clipFor("male", 0.9, "ねこ"), `../assets/vocab-audio/${cardWord}.ogg`);
    assert.equal(vocabAudio.clipFor("male", 0.9, "いぬ"), "");

    // Audio elements: each one made, preloaded, played, paused.
    const made = [];
    const clipPlays = [];
    let failing = new Set();
    class FakeAudio {
      constructor(url) { this.url = url; this.preload = ""; this.paused = true; made.push(this); }
      play() {
        if (failing.has(this.url)) { setImmediate(() => this.onerror?.()); return Promise.resolve(); }
        this.paused = false;
        clipPlays.push(this.url);
        setImmediate(() => { if (!this.paused) { this.paused = true; this.onended?.(); } });
        return Promise.resolve();
      }
      pause() { this.paused = true; }
    }
    const asked = [];
    const prepared = [];
    const preloaded = [];
    const bridge = {
      voiceStatus: async () => ({ available: true, credit: "VOICEVOX:四国めたん", voices: [{ key: "female", available: true }, { key: "male", available: true, credit: "VOICEVOX:玄野武宏" }] }),
      voicePrepare: async (voice) => { prepared.push(voice); return true; },
      voicePreload: async (lines, speed, voice) => { preloaded.push({ lines, speed, voice }); return lines.length; },
      voiceSynthesize: async (text, speed, voice) => { asked.push([text, speed, voice]); return { ok: true, audio: Uint8Array.from([9]) }; }
    };
    const withClips = loadVoice({ desktop: bridge, extra: { Audio: FakeAudio, VocabAudio: vocabAudio } });
    await settle();
    // A Deck card: 玄野武宏 at 90% (rate 0.81), loaded as the card is drawn.
    withClips.voice.prefetch(["ねこ", "いぬ"], { voice: "male", rate: 0.81 });
    await settle();
    assert.deepEqual(made.map((item) => [item.url, item.preload]), [[`../assets/vocab-audio/${cardWord}.ogg`, "auto"]], "the card's clip loads with the card");
    assert.deepEqual(preloaded, [{ lines: ["いぬ"], speed: 0.9, voice: "male" }], "only a line without a clip goes to the engine");
    assert.deepEqual(prepared, ["male"], "the engine loads the voice the page will speak in");
    let ended = 0;
    assert.equal(withClips.voice.speak("ねこ", { voice: "male", rate: 0.81, onEnd: () => { ended += 1; } }), true);
    assert.deepEqual(clipPlays, [`../assets/vocab-audio/${cardWord}.ogg`], "the first click plays the clip");
    await settle();
    assert.equal(ended, 1, "onEnd runs when the clip ends");
    assert.deepEqual(asked, [], "nothing is asked of the engine");
    assert.equal(made.length, 1, "the loaded clip is the one that plays");
    withClips.voice.speak("ねこ", { voice: "male", rate: 0.81 });
    withClips.voice.speak("ねこ", { voice: "male", rate: 0.81 });
    assert.equal(clipPlays.length, 3, "every click plays it");
    // Practice's Listening rounds: the voice of Settings at its usual pace.
    withClips.voice.speak("ねこ");
    assert.equal(clipPlays.at(-1), `../assets/vocab-audio/${practiceWord}.ogg`);
    withClips.voice.setVoice("male");
    withClips.voice.speak("ねこ");
    await settle();
    assert.equal(asked.at(-1)?.[0], "ねこ", "no male clip at this pace: said live");
    withClips.voice.setVoice("female");
    // Stopping cuts a clip off.
    withClips.voice.speak("ねこ", { voice: "male", rate: 0.81 });
    const playingNow = made.find((item) => item.url.endsWith(`${cardWord}.ogg`));
    assert.equal(playingNow.paused, false);
    withClips.voice.stop();
    assert.equal(playingNow.paused, true, "stop pauses the clip");
    // A clip that can't play (a missing file) is said live instead.
    failing = new Set([`../assets/vocab-audio/${cardWord}.ogg`]);
    asked.length = 0;
    let failedEnded = 0;
    withClips.voice.speak("ねこ", { voice: "male", rate: 0.81, onEnd: () => { failedEnded += 1; } });
    await settle();
    assert.deepEqual(asked, [["ねこ", 0.9, "male"]], "a clip that fails falls back to the live voice");
    assert.equal(failedEnded, 1);
    failing = new Set();
    // A slower button or another voice has no clip: live, as before.
    assert.equal(withClips.voice.hasClip("ねこ", { voice: "male", rate: 0.81 }), true);
    assert.equal(withClips.voice.hasClip("ねこ", { voice: "male2", rate: 0.81 }), false);
    assert.equal(withClips.voice.hasClip("ねこ", { rate: 0.55 }), false);
    // A button for a line with a clip doesn't ask the engine to make it.
    preloaded.length = 0;
    assert.ok(withClips.voice.button("ねこ"));
    await settle();
    assert.deepEqual(preloaded, []);

    // No engine and no system voice: a line with a clip still plays.
    const clipsOnly = loadVoice({ desktop: { voiceStatus: async () => ({ available: false }) }, systemVoices: [], extra: { Audio: FakeAudio, VocabAudio: vocabAudio } });
    await settle();
    assert.equal(clipsOnly.voice.available(), false);
    assert.equal(clipsOnly.voice.hasClip("ねこ", { voice: "male", rate: 0.81 }), true, "the card's buttons stay on");
    assert.equal(clipsOnly.voice.speak("ねこ", { voice: "male", rate: 0.81 }), true);
    assert.equal(clipPlays.at(-1), `../assets/vocab-audio/${cardWord}.ogg`);
    assert.equal(clipsOnly.voice.speak("いぬ", { voice: "male", rate: 0.81 }), false, "a line without one still needs a voice");
    // A plain test window (no bridge) stays silent even with clips.
    const noBridgeClips = loadVoice({ desktop: undefined, extra: { Audio: FakeAudio, VocabAudio: vocabAudio } });
    await settle();
    assert.equal(noBridgeClips.voice.speak("ねこ", { voice: "male", rate: 0.81 }), false);

    // ---- Everything else's clips (SpeechAudio): Grammar, Kanji, Kana,
    // Settings. Vocab's clip is used where both have the line.
    const speechAudioSource = fs.readFileSync(path.resolve(__dirname, "../src/shared/speech-audio.js"), "utf8");
    const japaneseSpeech = require("../src/shared/japanese-speech.js");
    const key = (voice, speed, text) => keyed.keyFor(voice, speed, text);
    const speechClips = {
      [key("female", 1, "マイさんは学生ですか。")]: 1.2,
      [key("male", 1, "いいえ、日本語の教師です。")]: 1.5,
      [key("female", 0.72, "学生です。")]: 1.1,
      [key("male", 1, "ス")]: 0.5
    };
    const speechAudio = vm.runInNewContext(`${speechAudioSource}; SpeechAudio`, { VocabAudio: vocabAudio, SpeechAudioData: { CLIPS: speechClips } });
    const speechUrl = (voice, speed, text) => `../assets/speech-audio/${key(voice, speed, text)}.ogg`;
    assert.equal(speechAudio.clipFor("female", 0.72, "学生です。"), speechUrl("female", 0.72, "学生です。"));
    assert.equal(speechAudio.clipFor("male", 0.9, "ねこ"), `../assets/vocab-audio/${cardWord}.ogg`, "Vocab's clip first");
    assert.equal(speechAudio.clipFor("male", 0.72, "学生です。"), "");
    asked.length = 0;
    clipPlays.length = 0;
    const everywhere = loadVoice({ desktop: bridge, extra: { Audio: FakeAudio, VocabAudio: vocabAudio, SpeechAudio: speechAudio, JapaneseSpeech: japaneseSpeech } });
    await settle();
    // Grammar's slower second click.
    assert.equal(everywhere.voice.speak("学生です。", { rate: 0.65 }), true);
    assert.deepEqual(clipPlays, [speechUrl("female", 0.72, "学生です。")]);
    // A dialogue (a Kanji example sentence from Grammar): each line on its
    // own, the second speaker in the other voice, and no label is ever said.
    clipPlays.length = 0;
    let dialogueEnded = 0;
    const dialogue = "A: マイさんは学生ですか。\nB: いいえ、日本語の教師です。";
    assert.equal(everywhere.voice.hasClip(dialogue), true, "every line of the dialogue has its clip");
    assert.equal(everywhere.voice.speak(dialogue, { onEnd: () => { dialogueEnded += 1; } }), true);
    await settle(20);
    assert.deepEqual(clipPlays, [speechUrl("female", 1, "マイさんは学生ですか。"), speechUrl("male", 1, "いいえ、日本語の教師です。")]);
    assert.equal(dialogueEnded, 1, "onEnd runs once, after the last line");
    assert.deepEqual(asked, [], "nothing is asked of the engine");
    // Full-width labels in the middle of a line, said live: no label reaches the engine.
    everywhere.voice.speak("Ａ：はい。Ｂ：いいえ。");
    await settle(20);
    assert.deepEqual(asked.map(([text, , voice]) => [text, voice]), [["はい。", "female"], ["いいえ。", "male"]]);
    assert.ok(asked.every(([text]) => !/[ABＡＢ:：]/.test(text)));
    // A new line cuts the dialogue off: nothing more of it is said.
    clipPlays.length = 0;
    everywhere.voice.speak(dialogue);
    everywhere.voice.speak("学生です。", { rate: 0.65 });
    await settle(20);
    assert.deepEqual(clipPlays, [speechUrl("female", 1, "マイさんは学生ですか。"), speechUrl("female", 0.72, "学生です。")]);
    // Kana: always 玄野武宏's clip, even with 四国めたん chosen and a
    // Japanese Windows voice there (system).
    clipPlays.length = 0;
    everywhere.spoken.length = 0;
    assert.equal(everywhere.voice.voice(), "female");
    assert.equal(everywhere.voice.speak("ス", { rate: 0.9, voice: "male", system: true }), true);
    assert.deepEqual(clipPlays, [speechUrl("male", 1, "ス")]);
    assert.deepEqual(everywhere.spoken, [], "Windows' voice isn't used for a kana with a clip");
    // A kana without a clip still uses Windows' voice.
    everywhere.voice.speak("ア", { rate: 0.9, voice: "male", system: true });
    assert.deepEqual(everywhere.spoken.map((item) => item.text), ["ア"]);
  }

  // A slow engine (starting up) on a PC with no Japanese system voice: the
  // line waits for the engine instead of being dropped. It used to give up
  // after 12 seconds and say nothing, so learners clicked again and again.
  {
    const instant = (callback) => setImmediate(callback);
    let answer = null;
    const slowBridge = {
      voiceStatus: async () => ({ available: true, credit: "VOICEVOX:四国めたん" }),
      voicePrepare: async () => true,
      voiceSynthesize: () => new Promise((resolve) => { answer = resolve; })
    };
    const engineOnly = loadVoice({ desktop: slowBridge, systemVoices: [], timer: instant });
    await settle();
    let done = 0;
    engineOnly.voice.speak("こんにちは", { onEnd: () => { done += 1; } });
    await settle();
    assert.equal(done, 0, "still waiting for the engine after the usual wait");
    answer({ ok: true, audio: Uint8Array.from([5]) });
    await settle();
    assert.deepEqual(engineOnly.played, [[5]], "the engine's line plays once it's ready");
    assert.equal(done, 1);
    // With a system voice, the wait still ends in the system voice.
    const withSystem = loadVoice({ desktop: slowBridge, timer: instant });
    await settle();
    withSystem.voice.speak("こんにちは");
    await settle();
    assert.equal(withSystem.spoken.at(-1)?.text, "こんにちは");
  }

  // ---- Kana speaks through the same voice, each kana as katakana: alone,
  // hiragana は and へ read as the particles "wa" and "e".
  const kanaSource = fs.readFileSync(path.resolve(__dirname, "../src/renderer/kana-controller.js"), "utf8");
  assert.ok(!/speechSynthesis|SpeechSynthesisUtterance/.test(kanaSource), "Kana speaks through JapaneseVoice, not the system voice directly");
  assert.ok(kanaSource.includes("JapaneseVoice?.prefetch("), "a listening round makes its kana ahead");
  const spokenKana = vm.runInNewContext(`${/function spokenKana\([\s\S]*?\n}/.exec(kanaSource)[0]}; spokenKana`);
  assert.equal(spokenKana("は"), "ハ");
  assert.equal(spokenKana("へ"), "ヘ");
  assert.equal(spokenKana("きゃ"), "キャ");
  assert.equal(spokenKana("ぢ"), "ヂ");
  assert.equal(spokenKana("ヲ"), "ヲ", "katakana stays as it is");
  const index = fs.readFileSync(path.resolve(__dirname, "../src/index.html"), "utf8");
  assert.ok(index.indexOf("renderer/japanese-voice.js") > 0 && index.indexOf("renderer/japanese-voice.js") < index.indexOf("renderer/kana-controller.js"), "the voice loads before Kana");
  assert.ok(!fs.readFileSync(path.resolve(__dirname, "../src/renderer/feature-loader.js"), "utf8").includes("\"renderer/japanese-voice.js\""), "and only once");

  process.stdout.write("Voice tests passed (VOICEVOX engine, preload bridge, system-voice fallback)\n");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
