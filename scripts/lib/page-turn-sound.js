"use strict";

// Skoura's page-turn sound, made here rather than downloaded, so it needs no
// licence: a soft paper rustle as the page lifts and sweeps over, then a
// small low flap as it lands. Filtered noise under two envelopes, from a
// seeded random source, so the same file comes out every time.
//
// The Skoura Books' build writes it to assets/sounds/page-turn.ogg.

const SAMPLE_RATE = 48000;
const LENGTH = 0.42;
// Soft: it plays on every page turn, under the narration's loudness.
const PEAK = 0.32;

// A small seeded random source (mulberry32).
function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// One-pole filters.
const lowPass = (cutoff) => {
  const a = Math.exp((-2 * Math.PI * cutoff) / SAMPLE_RATE);
  let last = 0;
  return (value) => (last = (1 - a) * value + a * last);
};
const highPass = (cutoff) => {
  const low = lowPass(cutoff);
  return (value) => value - low(value);
};

// A smooth bump from start to end (seconds), peaking at the given point.
function bump(time, start, top, end) {
  if (time <= start || time >= end) return 0;
  const rising = time < top;
  const x = rising ? (time - start) / (top - start) : (end - time) / (end - top);
  return Math.sin((Math.PI / 2) * x) ** (rising ? 2 : 3);
}

function pageTurnSamples(seed = 5122026) {
  const next = random(seed);
  const frames = Math.round(LENGTH * SAMPLE_RATE);
  const samples = new Float32Array(frames);
  // The rustle: bright noise, its loudness fluttering as the paper bends.
  const brightHigh = highPass(900);
  const brightLow = lowPass(7000);
  // The flap: darker noise, short.
  const darkHigh = highPass(120);
  const darkLow = lowPass(1400);
  let flutter = 0.6;
  let flutterTarget = 0.6;
  for (let index = 0; index < frames; index += 1) {
    const time = index / SAMPLE_RATE;
    if (index % 480 === 0) flutterTarget = 0.35 + next() * 0.65;
    flutter += (flutterTarget - flutter) * 0.004;
    const noise = next() * 2 - 1;
    const rustle = brightLow(brightHigh(noise)) * bump(time, 0, 0.13, 0.3) * flutter;
    const flap = darkLow(darkHigh(next() * 2 - 1)) * bump(time, 0.24, 0.27, 0.41) * 1.6;
    samples[index] = rustle + flap;
  }
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  return samples.map((value) => (value * PEAK) / peak);
}

module.exports = { SAMPLE_RATE, LENGTH, PEAK, pageTurnSamples };
