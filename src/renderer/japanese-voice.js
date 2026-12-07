// Japanese speech for the listen buttons, slow playback and lines said aloud.
//
// The voice is VOICEVOX, which the installer carries and the main process
// runs (src/main/voicevox.js): 四国めたん, or 玄野武宏 for a man's voice
// (Settings → Reading & audio; setVoice). Pages reach it only through the desktop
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
// Vocab's words and sentences are said ahead of time (VocabAudio,
// scripts/build-vocab-audio.js): a line with a clip for its voice and speed
// plays that clip at once, with no engine to wait for.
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
  // before the system voice says it instead. Without a system voice it waits
  // for the engine however long it takes: giving up there said nothing at all,
  // so a learner clicked again and again while the engine started.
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
  // The pre-made clip playing (an Audio element), and those ready to play.
  let playingClip = null;
  const clipAudio = new Map();
  const CLIPS_KEPT = 40;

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

  // The pre-made clip for a line in a voice at a rate, or "": Vocab's
  // (VocabAudio) or everyone else's (SpeechAudio, which looks in both).
  // Clips are made for the two voices of Settings only.
  function clipFor(text, rate, own) {
    const clips = root.SpeechAudio || root.VocabAudio;
    const key = wanted(own);
    if (!root.desktop || typeof clips?.clipFor !== "function" || (key !== "female" && key !== "male")) return "";
    return clips.clipFor(key, speedFor(rate), String(text ?? ""));
  }

  // A dialogue's lines, each in its speaker's voice: a speaker's label
  // ("A:", "Ｂ：", "田中：") is never said (shared/japanese-speech.js
  // speakerLines). The first speaker has the line's voice, the second the
  // other one, so two people sound like two. Text without labels is one part.
  const otherVoice = (own) => (kindOf(wanted(own)) === "male" ? "female" : "male");
  function partsOf(text, own) {
    const line = String(text ?? "");
    const lines = root.JapaneseSpeech?.speakerLines?.(line) || [];
    if (!lines.some((item) => item.speaker)) return [{ text: line, own }];
    return lines.map((item) => ({ text: item.body, own: item.turn % 2 ? otherVoice(own) : own }));
  }

  // The clip's Audio element, made once and kept (the last few), so it has
  // already loaded by the time it's clicked.
  function clipElement(url) {
    let audio = clipAudio.get(url);
    if (audio) {
      clipAudio.delete(url);
    } else {
      audio = new root.Audio(url);
      audio.preload = "auto";
    }
    clipAudio.set(url, audio);
    if (clipAudio.size > CLIPS_KEPT) {
      const [oldest, element] = clipAudio.entries().next().value;
      if (element !== playingClip) clipAudio.delete(oldest);
    }
    return audio;
  }

  function stopPlaying() {
    const source = playing;
    playing = null;
    if (!source) return;
    source.onended = null;
    try { source.stop(); } catch {}
  }

  function stopClip() {
    const audio = playingClip;
    playingClip = null;
    if (!audio) return;
    audio.onended = null;
    audio.onerror = null;
    try { audio.pause(); } catch {}
  }

  // The dialogue being said part by part (speakParts), so a new line or
  // stop() ends it.
  let sequence = null;

  function stop() {
    sequence = null;
    request += 1;
    stopPlaying();
    stopClip();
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
      const asked = bridge().voiceSynthesize(text, speedFor(rate), engineVoice(own));
      const fallback = own ? systemVoice(kindOf(wanted(own))) || voice : voice;
      const reply = synth && fallback
        ? await Promise.race([
          asked,
          new Promise((resolve) => setTimeout(() => resolve({ ok: false, error: "The voice took too long." }), ENGINE_WAIT))
        ])
        : await asked;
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
  // system is ignored where the line has a pre-made clip, which is voiced
  // clearly at speaking level.
  // A dialogue ("A: … B: …") is said line by line, without its labels.
  function speak(text, { onEnd, rate = RATE, voice: own = "", system = false } = {}) {
    if (!String(text || "").trim()) return false;
    const parts = partsOf(text, own).filter((part) => part.text.trim());
    if (parts.length === 1 && parts[0].text === String(text)) return speakOne(String(text), { onEnd, rate, own, system });
    return speakParts(parts, { onEnd, rate, system });
  }

  function speakParts(parts, { onEnd, rate, system }) {
    if (!parts.length) return false;
    const token = {};
    let index = 0;
    let ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      if (sequence === token) sequence = null;
      onEnd?.();
    };
    const next = () => {
      if (ended) return false;
      if (sequence !== token || index >= parts.length) {
        finish();
        return false;
      }
      const part = parts[index];
      index += 1;
      let done = false;
      const started = speakOne(part.text, {
        onEnd: () => {
          done = true;
          next();
        },
        rate,
        own: part.own,
        system
      });
      // speakOne stops what was playing, this dialogue included: it goes on,
      // unless the part already ended or couldn't start.
      if (!done && started) sequence = token;
      if (!started && !done) {
        // As speak() for one line: nothing said at all returns false, with no onEnd.
        if (index === 1) {
          ended = true;
          if (sequence === token) sequence = null;
        } else finish();
      }
      return started;
    };
    sequence = token;
    const started = next();
    return started;
  }

  function speakOne(line, { onEnd, rate, own, system }) {
    const clip = clipFor(line, rate, own);
    if (!clip && !available()) return false;
    stop();
    if (clip) return speakWithClip(clip, line, { onEnd, rate, own }, request);
    return speakLive(line, { onEnd, rate, own, system });
  }

  function speakLive(line, { onEnd, rate, own, system = false }) {
    if (!available()) {
      onEnd?.();
      return false;
    }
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

  // A pre-made clip: plays at once. If it can't play (a missing file), the
  // line is said live instead.
  function speakWithClip(url, line, { onEnd, rate, own }, ticket) {
    const audio = clipElement(url);
    let finished = false;
    const done = (failed) => {
      if (finished) return;
      finished = true;
      audio.onended = null;
      audio.onerror = null;
      if (playingClip === audio) playingClip = null;
      if (failed && ticket === request) speakLive(line, { onEnd, rate, own });
      else onEnd?.();
    };
    audio.onended = () => done(false);
    audio.onerror = () => done(true);
    playingClip = audio;
    try {
      audio.currentTime = 0;
      Promise.resolve(audio.play()).catch(() => done(true));
    } catch {
      done(true);
    }
    return true;
  }

  // Starts the engine as the first listen button is drawn, so it's ready by
  // the time the learner clicks.
  // Each voice is asked for once: the engine starts with the first, and
  // loads each voice's model as it's first wanted.
  const prepared = new Set();
  function prepare(own) {
    if (!engineReady() || typeof root.desktop.voicePrepare !== "function") return;
    const who = engineVoice(own);
    if (prepared.has(who)) return;
    prepared.add(who);
    Promise.resolve(root.desktop.voicePrepare(who))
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
  // Gets a line ready to play: each part's clip loaded, or, without one, the
  // engine started and the part made ahead. True when every part has a clip.
  function getReady(text, rate, own, { live = true } = {}) {
    let clips = true;
    partsOf(text, own).forEach((part) => {
      if (!part.text.trim()) return;
      const clip = clipFor(part.text, rate, part.own);
      if (clip) {
        clipElement(clip);
        return;
      }
      clips = false;
      if (!live || !engineReady()) return;
      prepare(part.own);
      makeAhead(part.text, rate, part.own);
    });
    return clips;
  }

  function button(text, { label = text, className = "", rate = RATE, voice: own = "" } = {}) {
    if (!getReady(text, rate, own) && !available()) return null;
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
    // A line with a pre-made clip has its clip loaded instead.
    prefetch: (lines, { rate = RATE, voice: own = "" } = {}) => {
      const live = [...(lines || [])].filter((line) => String(line || "").trim() && !getReady(line, rate, own, { live: false }));
      if (!live.length || !engineReady()) return;
      audioPlayer();
      live.forEach((line) => getReady(line, rate, own));
    },
    // There's a pre-made clip for this line, or for each line of a dialogue
    // (it plays even without the engine).
    hasClip: (text, { rate = RATE, voice: own = "" } = {}) => partsOf(text, own).every((part) => !part.text.trim() || Boolean(clipFor(part.text, rate, part.own))),
    // Runs when a Japanese voice turns up (or changes), to draw the buttons.
    onChange: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    refresh: () => { pick(); return checkEngine(); }
  });
})(window);
