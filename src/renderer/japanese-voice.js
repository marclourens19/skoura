// Japanese speech for the listen buttons, slow playback and lines said aloud.
//
// The voice is VOICEVOX, which the installer carries and the main process
// runs (src/main/voicevox.js): 四国めたん, or 玄野武宏 for a man's voice
// (Settings, Reading; setVoice). Pages reach it only through the desktop
// bridge: voiceStatus, voicePrepare and voiceSynthesize, which hands back WAV
// audio that plays here through Web Audio. Offline, free, and the same natural
// voice on every PC. Its terms ask for a credit wherever it's heard, so
// credit() gives "VOICEVOX:四国めたん" (or 玄野武宏) for the tooltips and Settings.
//
// Where the engine is missing (a developer checkout, the tests) or fails, the
// voice falls back to the ones the operating system already has, through
// Chromium's speech synthesis: on Windows Haruka, Ayumi, Sayaka and Ichiro
// (Nanami where the newer voices are installed), on macOS Kyoko and Otoya.
// Where there's neither, available() is false and the listen buttons aren't
// drawn.
//
// Speech plays only in the app itself (with its desktop bridge). Test windows
// have no bridge, so running the tests never talks out loud; a test that wants
// the buttons gives the window a bridge and stands in for speechSynthesis.
(function exposeJapaneseVoice(root) {
  "use strict";

  // Best first: the clearest, most natural voices each system ships, women's
  // and men's. The chosen kind comes first; the other is the fallback.
  const WOMEN = [/nanami/i, /haruka/i, /kyoko/i, /ayumi/i, /sayaka/i];
  const MEN = [/keita/i, /ichiro/i, /otoya/i];
  // The voices to choose from, by the key the main process knows them by.
  const VOICES = Object.freeze([
    Object.freeze({ key: "female", label: "Female", character: "四国めたん" }),
    Object.freeze({ key: "male", label: "Male", character: "玄野武宏" })
  ]);
  // The saved choice (renderer/state.js), read once; Settings calls setVoice.
  let chosen = typeof japaneseVoice === "string" && japaneseVoice === "male" ? "male" : "female";
  const RATE = 0.9;
  // VOICEVOX's own pace is right for learners; a Slower button's rate scales
  // it down in proportion (0.55 of 0.9 is a speedScale of about 0.61).
  const speedFor = (rate) => Math.min(2, Math.max(0.5, Math.round((rate / RATE) * 100) / 100));
  // How long a click waits for the engine (starting, or making a long line)
  // before the system voice says it instead.
  const ENGINE_WAIT = 12000;
  const synth = root.speechSynthesis;
  const listeners = new Set();
  let voice = null;
  let current = null;
  // VOICEVOX through the bridge: null until asked, then its status.
  let engine = null;
  let player = null;
  let playing = null;
  let request = 0;

  const notify = () => listeners.forEach((listener) => listener());
  const bridge = () => (typeof root.desktop?.voiceSynthesize === "function" ? root.desktop : null);
  const engineReady = () => Boolean(bridge() && engine?.available);
  // A line can ask for a voice of its own (a man's line in a Vocab scene
  // in the male voice, whatever the setting); otherwise it's the chosen one.
  // Voices are "female" and "male", and for Vocab conversations "female2",
  // "female3" and "male2"; each falls back to its kind's first voice.
  const isVoice = (key) => /^(fe)?male[23]?$/.test(String(key || ""));
  const kindOf = (key) => (String(key).startsWith("male") ? "male" : "female");
  const wanted = (own) => (isVoice(own) ? own : chosen);
  // The VOICEVOX voice to ask for: the wanted one where the engine has it.
  const engineVoice = (own) => {
    const has = (key) => (engine?.voices || []).some((item) => item.key === key && item.available);
    const key = wanted(own);
    if (has(key)) return key;
    return has(kindOf(key)) ? kindOf(key) : "female";
  };
  // The best system voice of a kind: a man's or a woman's, the other as fallback.
  function systemVoice(kind) {
    const japanese = (synth?.getVoices() || []).filter((item) => /^ja(-|_|$)/i.test(item.lang));
    const order = kind === "male" ? [...MEN, ...WOMEN] : [...WOMEN, ...MEN];
    return order.map((pattern) => japanese.find((item) => pattern.test(item.name))).find(Boolean) || japanese[0] || null;
  }

  function pick() {
    const best = systemVoice(chosen);
    const changed = best?.voiceURI !== voice?.voiceURI;
    voice = best;
    if (changed) notify();
  }

  // Asks the main process whether VOICEVOX is there.
  async function checkEngine() {
    const desktop = bridge();
    if (!desktop?.voiceStatus) return;
    try {
      const status = await desktop.voiceStatus();
      const before = engineReady();
      engine = status && typeof status === "object" ? status : null;
      if (engineReady() !== before) notify();
    } catch {
      engine = null;
    }
  }

  // The engine stopped working: say so once and use the system voice.
  function engineFailed() {
    if (!engine?.available) return;
    engine = { ...engine, available: false };
    notify();
  }

  if (synth) {
    synth.addEventListener("voiceschanged", pick);
    pick();
    // Chromium loads the system's voices on first use, so a silent utterance
    // wakes the list.
    if (!voice && root.desktop) {
      const wake = new SpeechSynthesisUtterance(" ");
      wake.volume = 0;
      synth.speak(wake);
    }
  }
  checkEngine();

  const available = () => Boolean(root.desktop && (engineReady() || (synth && voice)));

  function stopPlaying() {
    const source = playing;
    playing = null;
    if (!source) return;
    source.onended = null;
    try { source.stop(); } catch {}
  }

  function stop() {
    request += 1;
    stopPlaying();
    current = null;
    synth?.cancel();
  }

  // The system voice, as before VOICEVOX.
  function speakWithSystem(text, { onEnd, rate, own }) {
    const speaker = own ? systemVoice(kindOf(wanted(own))) || voice : voice;
    if (!(synth && speaker)) {
      onEnd?.();
      return false;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ja-JP";
    utterance.voice = speaker;
    utterance.rate = rate;
    const done = () => {
      if (current === utterance) current = null;
      onEnd?.();
    };
    utterance.addEventListener("end", done);
    utterance.addEventListener("error", done);
    current = utterance;
    synth.speak(utterance);
    return true;
  }

  // The page's audio output, made once and kept running. Made during a click
  // (a Start button, a listen button), so the sound card is already awake
  // when the first line plays: starting it with the line made the first
  // sound stutter.
  function audioPlayer() {
    const Context = root.AudioContext || root.webkitAudioContext;
    if (!Context) return null;
    player = player || new Context();
    if (player.state === "suspended") player.resume().catch(() => {});
    return player;
  }

  // VOICEVOX says a single kana or a short word much more quietly than a
  // sentence (a peak near 0.2 against 0.45). Quiet clips are brought up to
  // speaking level, never past it, so every line sounds about as loud.
  const SPEAKING_PEAK = 0.45;
  function levelFor(buffer) {
    let peak = 0;
    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
      const samples = buffer.getChannelData(channel);
      for (let index = 0; index < samples.length; index += 1) {
        const value = Math.abs(samples[index]);
        if (value > peak) peak = value;
      }
    }
    return peak > 0.01 && peak < SPEAKING_PEAK ? Math.min(3, SPEAKING_PEAK / peak) : 1;
  }

  async function playWav(bytes) {
    const context = audioPlayer();
    if (!context) throw new Error("No Web Audio.");
    if (context.state === "suspended") await context.resume();
    const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const decoded = await context.decodeAudioData(copy);
    const source = context.createBufferSource();
    source.buffer = decoded;
    const gain = context.createGain();
    gain.gain.value = levelFor(decoded);
    source.connect(gain).connect(context.destination);
    return source;
  }

  async function speakWithEngine(text, { onEnd, rate, own }, ticket) {
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      onEnd?.();
    };
    try {
      const reply = await Promise.race([
        bridge().voiceSynthesize(text, speedFor(rate), engineVoice(own)),
        new Promise((resolve) => setTimeout(() => resolve({ ok: false, error: "The voice took too long." }), ENGINE_WAIT))
      ]);
      if (ticket !== request) return done();
      if (!reply?.ok || !(reply.audio instanceof Uint8Array)) {
        if (reply?.unavailable) engineFailed();
        return speakWithSystem(text, { onEnd: done, rate, own });
      }
      const source = await playWav(reply.audio);
      if (ticket !== request) return done();
      stopPlaying();
      synth?.cancel();
      playing = source;
      source.onended = () => {
        if (playing === source) playing = null;
        done();
      };
      source.start();
    } catch {
      if (ticket !== request) return done();
      speakWithSystem(text, { onEnd: done, rate, own });
    }
  }

  // Says the Japanese text. onEnd runs when it finishes or is cut off.
  // rate slows it down for a Slower button (the default is RATE); voice
  // ("male" or "female") says it in that voice instead of the chosen one.
  // system: true says the line with Windows' own Japanese voice when there is
  // one (Kana's single sounds, which VOICEVOX says too faintly), and with
  // VOICEVOX only on a PC without one.
  function speak(text, { onEnd, rate = RATE, voice: own = "", system = false } = {}) {
    if (!available() || !String(text || "").trim()) return false;
    stop();
    const line = String(text);
    if (system && synth && (own ? systemVoice(kindOf(wanted(own))) : voice)) {
      return speakWithSystem(line, { onEnd, rate, own });
    }
    if (engineReady()) {
      audioPlayer();
      speakWithEngine(line, { onEnd, rate, own }, request);
      return true;
    }
    return speakWithSystem(line, { onEnd, rate, own });
  }

  // Starts the engine as the first listen button is drawn, so it's ready by
  // the time the learner clicks.
  let prepared = false;
  function prepare() {
    if (prepared || !engineReady() || typeof root.desktop.voicePrepare !== "function") return;
    prepared = true;
    Promise.resolve(root.desktop.voicePrepare())
      .then((ready) => { if (ready === false) engineFailed(); })
      .catch(() => {});
  }

  // The lines a page draws listen buttons for, sent in one batch to be made
  // ahead: grouped by speed, after the page has finished drawing.
  const ahead = new Map();
  let aheadTimer = null;
  function makeAhead(text, rate, own) {
    if (!engineReady() || typeof root.desktop.voicePreload !== "function") return;
    const batch = `${speedFor(rate)} ${engineVoice(own)}`;
    if (!ahead.has(batch)) ahead.set(batch, new Set());
    ahead.get(batch).add(String(text));
    if (aheadTimer) return;
    aheadTimer = setTimeout(() => {
      aheadTimer = null;
      const batches = [...ahead];
      ahead.clear();
      batches.forEach(([batch, lines]) => {
        const [pace, who] = batch.split(" ");
        Promise.resolve(root.desktop.voicePreload([...lines], Number(pace), who)).catch(() => {});
      });
    }, 0);
  }

  // The credit VOICEVOX's terms ask for, or "" with the system voice.
  const credit = (own) => {
    if (!engineReady()) return "";
    const item = (engine.voices || []).find((entry) => entry.key === engineVoice(own));
    return String(item?.credit || engine.credit || "");
  };

  // Female (四国めたん, the default) or male (玄野武宏). Listen buttons drawn
  // after this use the new voice; the system voice follows too.
  function setVoice(key) {
    const next = key === "male" ? "male" : "female";
    if (next === chosen) return;
    chosen = next;
    stop();
    pick();
    notify();
  }

  // A round speaker button that says the text; null without a voice.
  // label is what a screen reader hears, as "Listen: おはようございます".
  // The quiet speaker: rounded, one wave, in the app's line style.
  const SPEAKER = "M5 10a1 1 0 0 1 1-1h2.5l4-3.5v13L8.5 15H6a1 1 0 0 1-1-1zM16.5 9a4 4 0 0 1 0 6";
  function speakerButton({ label, title = label, className = "" }) {
    const node = document.createElement("button");
    node.type = "button";
    node.className = `vl-listen${className ? ` ${className}` : ""}`;
    node.setAttribute("aria-label", label);
    node.title = title;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("class", "grammar-icon");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", SPEAKER);
    svg.append(path);
    node.append(svg);
    return node;
  }

  // A slower rate creates a separate listen control. A scene can override the voice.
  function button(text, { label = text, className = "", rate = RATE, voice: own = "" } = {}) {
    if (!available()) return null;
    prepare();
    makeAhead(text, rate, own);
    const name = rate < RATE ? "Listen slowly" : "Listen";
    const voiceCredit = credit(own);
    const node = speakerButton({ label: `${name}: ${label}`, title: voiceCredit ? `${name} (${voiceCredit})` : name, className });
    if (isVoice(own)) node.setAttribute("data-voice", own);
    node.addEventListener("click", (event) => {
      event.stopPropagation();
      node.classList.add("is-playing");
      speak(text, { rate, voice: own, onEnd: () => node.classList.remove("is-playing") });
    });
    return node;
  }

  root.JapaneseVoice = Object.freeze({
    available,
    // Windows has a Japanese voice installed (speak's system option uses it).
    hasSystemVoice: () => Boolean(synth && voice),
    speak,
    button,
    speakerButton,
    stop,
    // "VOICEVOX:四国めたん", or the system voice's name.
    voiceName: () => credit() || voice?.name || "",
    credit,
    // The voices to choose from, the chosen one, and choosing.
    VOICES,
    voice: () => chosen,
    setVoice,
    // Lines that will be said soon without a button (a Kana round's
    // listening prompts, the Exam's listening section): starts the engine
    // and makes them ahead, in the given voice or the chosen one.
    prefetch: (lines, { rate = RATE, voice: own = "" } = {}) => {
      if (!engineReady()) return;
      prepare();
      audioPlayer();
      [...(lines || [])].forEach((line) => { if (String(line || "").trim()) makeAhead(line, rate, own); });
    },
    // Runs when a Japanese voice turns up (or changes), to draw the buttons.
    onChange: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    refresh: () => { pick(); return checkEngine(); }
  });
})(window);
