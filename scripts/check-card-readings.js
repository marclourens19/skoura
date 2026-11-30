"use strict";
// Checks how the Skoura N5 cards will sound.
//
//   node scripts/check-card-readings.js <group|all>
//
// Starts the VOICEVOX engine Skoura carries (vendor/voicevox, or
// SKOURA_VOICEVOX_DIR), asks how 玄野武宏 would read each card's word and
// sentence (/audio_query, the same text the Word and Sentence buttons
// speak), and compares that with the card's furigana. Every difference is
// listed with the reading it expected and the one it heard; fix it with
// say (sentence) or wordSay (word) in the card file. Exits 1 if any differ.
const { spawn } = require("child_process");
const net = require("net");
const path = require("path");
const fs = require("fs");

const appDir = path.resolve(__dirname, "..");
const deck = require("../src/shared/vocab-deck-cards.js");
const groups = require("../src/shared/vocab-deck-groups.js");
const course = require("../src/shared/vocab-course.js");
const spelling = require("../src/shared/vocab-spelling.js");
const { SPEAKERS } = require("../src/main/voicevox.js");

const SPEAKER = SPEAKERS.male.id;
const engineDir = process.env.SKOURA_VOICEVOX_DIR || path.join(appDir, "vendor", "voicevox");

// Readings compared as sounds: katakana to hiragana, long vowels and the
// particles は, へ and を as they are said, punctuation dropped.
const VOWEL = { あ: "あ", い: "い", う: "う", え: "え", お: "お" };
const ROWS = ["あかさたなはまやらわがざだばぱぁゃ", "いきしちにひみりぎじぢびぴぃ", "うくすつぬふむゆるぐずづぶぷぅゅっ", "えけせてねへめれげぜでべぺぇ", "おこそとのほもよろをごぞどぼぽぉょ"];
const vowelOf = (char) => { const row = ROWS.findIndex((letters) => letters.includes(char)); return row >= 0 ? "あいうえお"[row] : ""; };
function sounds(text) {
  let out = String(text).replace(/[ァ-ヶ]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60))
    .replace(/[^ぁ-ゖー]/g, "").replace(/ぢ/g, "じ").replace(/づ/g, "ず").replace(/[はへを]/g, (char) => ({ は: "わ", へ: "え", を: "お" }[char]));
  let result = "";
  for (const char of out) {
    const before = vowelOf(result.slice(-1));
    if (char === "ー" && before) result += before;
    else if (char === "い" && before === "え") result += "え";
    else if (char === "う" && before === "お") result += "お";
    else result += char;
  }
  return result.replace(/わ/g, "わ");
}
void VOWEL;

const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.listen(0, "127.0.0.1", () => { const { port } = server.address(); server.close(() => resolve(port)); });
  server.on("error", reject);
});

async function startEngine() {
  const executable = path.join(engineDir, process.platform === "win32" ? "run.exe" : "run");
  if (!fs.existsSync(executable)) throw new Error(`No VOICEVOX engine at ${engineDir} (node scripts/voicevox-engine.js check).`);
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(executable, ["--host", "127.0.0.1", "--port", String(port), "--disable_mutable_api"], { cwd: engineDir, windowsHide: true, stdio: "ignore" });
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${base}/version`);
      if (response.ok) {
        await fetch(`${base}/initialize_speaker?speaker=${SPEAKER}&skip_reinit=true`, { method: "POST" });
        return { base, stop: () => child.kill() };
      }
    } catch { /* not up yet */ }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  child.kill();
  throw new Error("The VOICEVOX engine did not start within two minutes.");
}

async function heard(base, text) {
  const response = await fetch(`${base}/audio_query?text=${encodeURIComponent(text)}&speaker=${SPEAKER}`, { method: "POST" });
  if (!response.ok) throw new Error(`audio_query failed for ${text}: HTTP ${response.status}`);
  const query = await response.json();
  return query.accent_phrases.map((phrase) => phrase.moras.map((mora) => mora.text).join("")).join("");
}

async function main() {
  const which = process.argv[2] || "all";
  const cards = deck.CARDS.filter((card) => which === "all" || card.group === which);
  if (which !== "all" && !groups.byId(which)) throw new Error(`No word group "${which}".`);
  if (!cards.length) { console.log(`No cards in ${which} yet.`); return; }
  const engine = await startEngine();
  const problems = [];
  try {
    for (const card of cards) {
      const word = course.wordById(card.wordId);
      // As Vocab writes it (ある, ご飯), which is what the card says aloud.
      const written = spelling.plain(spelling.spell(word)).replace(/[～~]/g, "");
      const wordSpoken = deck.wordText(card, written);
      const wordExpected = String(card.wordSay ? card.wordSay : word.kana).replace(/[～~]/g, "");
      const wordHeard = await heard(engine.base, wordSpoken);
      if (sounds(wordHeard) !== sounds(wordExpected)) problems.push(`${card.wordId}  word      ${written}: expected ${wordExpected}, heard ${wordHeard}  (add wordSay)`);
      const sentenceSpoken = deck.sentenceText(card);
      const sentenceExpected = deck.reading(card.sentence);
      const sentenceHeard = await heard(engine.base, sentenceSpoken);
      if (sounds(sentenceHeard) !== sounds(sentenceExpected)) problems.push(`${card.wordId}  sentence  ${deck.plain(card.sentence)}: expected ${sentenceExpected}, heard ${sentenceHeard}  (add say)`);
    }
  } finally {
    engine.stop();
  }
  if (problems.length) {
    console.log(`${problems.length} reading${problems.length === 1 ? "" : "s"} to fix:\n${problems.join("\n")}`);
    process.exitCode = 1;
  } else console.log(`All ${cards.length} card${cards.length === 1 ? "" : "s"} read as written (word and sentence), in VOICEVOX:玄野武宏.`);
}

if (require.main === module) main().catch((error) => { console.error(error.message); process.exitCode = 1; });
module.exports = { sounds };
