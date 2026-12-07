"use strict";

// Audio made ahead of time from VOICEVOX's WAV: reading it in, and writing it
// out as Ogg Opus (encoded by Chromium's WebCodecs in an Electron window, so
// no encoder ships). Shared by scripts/build-exam-audio.js,
// scripts/lib/clip-builder.js and the Skoura Books' build.

// Opus's own start-up delay, in 48 kHz samples, for the Ogg header.
const PRE_SKIP = 312;

// ---- WAV in ------------------------------------------------------------------

function readWav(buffer) {
  if (buffer.toString("ascii", 0, 4) !== "RIFF" || buffer.toString("ascii", 8, 12) !== "WAVE") throw new Error("VOICEVOX did not send WAV audio.");
  let offset = 12;
  let format = null;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString("ascii", offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (id === "fmt ") {
      format = {
        channels: buffer.readUInt16LE(body + 2),
        sampleRate: buffer.readUInt32LE(body + 4),
        bits: buffer.readUInt16LE(body + 14)
      };
    } else if (id === "data") {
      if (!format || format.bits !== 16) throw new Error("Expected 16-bit WAV audio.");
      const frames = Math.floor(size / 2 / format.channels);
      const samples = new Float32Array(frames);
      for (let frame = 0; frame < frames; frame += 1) {
        let sum = 0;
        for (let channel = 0; channel < format.channels; channel += 1) sum += buffer.readInt16LE(body + (frame * format.channels + channel) * 2);
        samples[frame] = sum / format.channels / 32768;
      }
      return { sampleRate: format.sampleRate, samples };
    }
    offset = body + size + (size % 2);
  }
  throw new Error("The WAV audio had no data.");
}

// ---- Ogg Opus out --------------------------------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index << 24;
    for (let bit = 0; bit < 8; bit += 1) value = value & 0x80000000 ? (value << 1) ^ 0x04c11db7 : value << 1;
    table[index] = value >>> 0;
  }
  return table;
})();

function crc(bytes) {
  let value = 0;
  for (const byte of bytes) value = ((value << 8) ^ CRC_TABLE[((value >>> 24) ^ byte) & 0xff]) >>> 0;
  return value;
}

function page(packets, { serial, sequence, granule, first = false, last = false }) {
  const lacing = [];
  packets.forEach((packet) => {
    let left = packet.length;
    while (left >= 255) { lacing.push(255); left -= 255; }
    lacing.push(left);
  });
  if (lacing.length > 255) throw new Error("Too many packets for one Ogg page.");
  const header = Buffer.alloc(27 + lacing.length);
  header.write("OggS", 0, "ascii");
  header[4] = 0;
  header[5] = (first ? 0x02 : 0) | (last ? 0x04 : 0);
  header.writeBigInt64LE(BigInt(granule), 6);
  header.writeUInt32LE(serial, 14);
  header.writeUInt32LE(sequence, 18);
  header.writeUInt32LE(0, 22);
  header[26] = lacing.length;
  lacing.forEach((value, index) => { header[27 + index] = value; });
  const whole = Buffer.concat([header, ...packets]);
  whole.writeUInt32LE(crc(whole), 22);
  return whole;
}

function oggOpus(packets, { sampleRate, frames, serial, packetsPerPage = 50 }) {
  const head = Buffer.alloc(19);
  head.write("OpusHead", 0, "ascii");
  head[8] = 1;
  head[9] = 1;
  head.writeUInt16LE(PRE_SKIP, 10);
  head.writeUInt32LE(sampleRate, 12);
  head.writeInt16LE(0, 16);
  head[18] = 0;
  const vendor = Buffer.from("Skoura", "utf8");
  const tags = Buffer.alloc(8 + 4 + vendor.length + 4);
  tags.write("OpusTags", 0, "ascii");
  tags.writeUInt32LE(vendor.length, 8);
  vendor.copy(tags, 12);
  tags.writeUInt32LE(0, 12 + vendor.length);
  const pages = [page([head], { serial, sequence: 0, granule: 0, first: true }), page([tags], { serial, sequence: 1, granule: 0 })];
  // The last page's granule trims Opus's padding: the clip ends where the audio does.
  const end = PRE_SKIP + Math.round((frames * 48000) / sampleRate);
  let granule = 0;
  let sequence = 2;
  for (let start = 0; start < packets.length; start += packetsPerPage) {
    const group = packets.slice(start, start + packetsPerPage);
    group.forEach((packet) => { granule += packet.samples48; });
    const last = start + packetsPerPage >= packets.length;
    pages.push(page(group.map((packet) => packet.data), { serial, sequence, granule: last ? Math.min(granule, end) : granule, last }));
    sequence += 1;
  }
  return Buffer.concat(pages);
}

async function encode(window, samples, sampleRate, bitrate = 32000) {
  const b64 = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength).toString("base64");
  const packets = await window.webContents.executeJavaScript(`(async () => {
    const bytes = Uint8Array.from(atob(${JSON.stringify(b64)}), (c) => c.charCodeAt(0));
    const pcm = new Float32Array(bytes.buffer);
    const out = [];
    let failure = null;
    const encoder = new AudioEncoder({
      output: (chunk) => {
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        let text = "";
        data.forEach((byte) => { text += String.fromCharCode(byte); });
        out.push({ data: btoa(text), duration: chunk.duration || 20000 });
      },
      error: (error) => { failure = String(error); }
    });
    encoder.configure({ codec: "opus", sampleRate: ${sampleRate}, numberOfChannels: 1, bitrate: ${bitrate} });
    encoder.encode(new AudioData({ format: "f32", sampleRate: ${sampleRate}, numberOfFrames: pcm.length, numberOfChannels: 1, timestamp: 0, data: pcm }));
    await encoder.flush();
    encoder.close();
    if (failure) throw new Error(failure);
    return out;
  })()`);
  return packets.map((packet) => ({ data: Buffer.from(packet.data, "base64"), samples48: Math.round((packet.duration * 48000) / 1e6) }));
}

// Mono samples (-1 to 1) as 16-bit WAV.
function writeWav(samples, sampleRate) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((value, index) => data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(value * 32767))), index * 2));
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

module.exports = { PRE_SKIP, readWav, writeWav, oggOpus, encode };
