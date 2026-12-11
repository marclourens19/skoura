"use strict";

// Skoura's study records on disk: the durable copy of what the page keeps in
// local storage. Each record is its own file, so a save writes only the
// records that changed, and a small index says which file holds each one:
//
//   index.json                  { schema: 2, savedAt, single, records: { key: { file, bytes, sha1 } } }
//   index.previous.json         the index as it was before the last save
//   <key>.<generation>.txt      a record's text, exactly as local storage holds it
//
// A record gets a new file each time it changes. A save writes its records'
// new files, then commits by renaming: index.json becomes
// index.previous.json, and the new index takes its place. Files that neither
// index names are removed afterwards. However a save is cut short, one of the
// two indexes is whole and names files that are all there, so a save lands
// whole, across all its records, or not at all.
//
// Opening checks every file the index names (its length and SHA-1). If one
// fails, the store opens one save back (index.previous.json), then from the
// single data file earlier versions wrote (study-desk-data.json), which is
// moved in once and then left where it is, never written again. The index
// remembers which save of that file it moved in (its savedAt); if the file
// holds another save at the next start, an earlier version was put back and
// used, so the file is newer and is moved in again. This never compares
// times, so a clock set back can't make an old file look new.
//
// Saves run one at a time. Changes that arrive while one is writing go
// together in the next. A change that couldn't be saved (a full disk, a file
// held open) waits and goes with the next save, so nothing is dropped; what
// data() gives is only ever what is on disk.
//
// Backups stay single files in the earlier shape (schema 1), made from the
// last committed state by snapshotText().

const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const { renameWithRetry, RENAME_RETRY_DELAYS_MS } = require("./lifecycle");
const { readRecord: readSingleFile } = require("./auto-backups");

const STORE_SCHEMA = 2;
// The single file's shape, which backups and earlier versions read.
const SINGLE_FILE_SCHEMA = 1;
const INDEX = "index.json";
const PREVIOUS = "index.previous.json";
const MAX_INDEX_BYTES = 4 * 1024 * 1024;
const MAX_KEY_LENGTH = 200;
const PLAIN_KEY = /^[A-Za-z0-9_-][A-Za-z0-9._-]{0,99}$/;
const RECORD_FILE = /^[A-Za-z0-9_-][A-Za-z0-9._-]{0,99}\.[a-z0-9]{6,40}\.txt$/;
const TEMPORARY_INDEX = /^index\.[a-z0-9]+\.tmp$/;
const SHA1 = /^[0-9a-f]{40}$/;
const NEWER = "These study records were saved by a newer Skoura, so this one leaves them alone.";

const sha1 = (text) => crypto.createHash("sha1").update(text, "utf8").digest("hex");
// A key is its own file name when it is plain; anything else is hashed, as
// is a name Windows keeps for a device (CON, NUL, COM1...), with or without
// a dot after it.
const DEVICE_NAME = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)/i;
const fileStem = (key) => (PLAIN_KEY.test(key) && !DEVICE_NAME.test(key) ? key : `k-${sha1(key).slice(0, 24)}`);
const validKey = (key) => typeof key === "string" && key.length > 0 && key.length <= MAX_KEY_LENGTH;
const timeOf = (stamp) => {
  const time = Date.parse(stamp);
  return Number.isFinite(time) ? time : null;
};

function createStudyDataStore({
  directory,
  singleFile,
  maxBytes,
  io = fs,
  now = () => new Date(),
  retryDelays = RENAME_RETRY_DELAYS_MS
}) {
  const indexPath = path.join(directory, INDEX);
  const previousPath = path.join(directory, PREVIOUS);
  // What is on disk: key -> { file, bytes, sha1, text }.
  let records = new Map();
  // The files index.previous.json names, kept when unnamed files are removed.
  let previousFiles = new Set();
  let savedAt = null;
  // The single file's savedAt last moved in, and the one the index on disk has.
  let singleSeen = null;
  let committedSingle = null;
  let opened = false;
  // Set when the index was written by a newer Skoura: nothing is written.
  let readOnly = false;
  let generation = 0;
  // Changes not on disk yet (text, or null to remove), and who waits for them.
  const unsaved = new Map();
  let waiting = [];
  let active = null;
  let paused = false;
  let beforeWrite = null;

  const stamp = () => {
    const date = now();
    return (date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date()).toISOString();
  };
  const fileFor = (key) => {
    generation += 1;
    return `${fileStem(key)}.${Date.now().toString(36)}${generation.toString(36).padStart(3, "0")}${crypto.randomBytes(3).toString("hex")}.txt`;
  };
  const totalBytes = (map) => [...map.values()].reduce((sum, entry) => sum + entry.bytes, 0);

  // ---- Reading ------------------------------------------------------------------

  // An index and the text of every record it names, each checked; or why not.
  async function readIndex(file, { checkRecords = true } = {}) {
    let text;
    try {
      const stats = await io.stat(file);
      if (!stats.isFile() || stats.size > MAX_INDEX_BYTES) return { ok: false, damaged: true };
      text = await io.readFile(file, "utf8");
    } catch (error) {
      return error?.code === "ENOENT" ? { ok: false, missing: true } : { ok: false, damaged: true };
    }
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { ok: false, damaged: true };
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ok: false, damaged: true };
    if (Number.isInteger(parsed.schema) && parsed.schema > STORE_SCHEMA) return { ok: false, newer: true };
    if (parsed.schema !== STORE_SCHEMA || timeOf(parsed.savedAt) === null) return { ok: false, damaged: true };
    if (parsed.single !== undefined && typeof parsed.single !== "string") return { ok: false, damaged: true };
    const listed = parsed.records;
    if (!listed || typeof listed !== "object" || Array.isArray(listed)) return { ok: false, damaged: true };
    const found = new Map();
    for (const [key, entry] of Object.entries(listed)) {
      if (!validKey(key) || !entry || typeof entry !== "object") return { ok: false, damaged: true };
      const { file: name, bytes, sha1: digest } = entry;
      if (typeof name !== "string" || !RECORD_FILE.test(name) || !Number.isInteger(bytes) || bytes < 0 || typeof digest !== "string" || !SHA1.test(digest)) {
        return { ok: false, damaged: true };
      }
      found.set(key, { file: name, bytes, sha1: digest, text: null });
    }
    if (checkRecords) {
      for (const entry of found.values()) {
        try {
          const stats = await io.stat(path.join(directory, entry.file));
          if (!stats.isFile() || stats.size !== entry.bytes) return { ok: false, damaged: true };
          const recordText = await io.readFile(path.join(directory, entry.file), "utf8");
          if (Buffer.byteLength(recordText, "utf8") !== entry.bytes || sha1(recordText) !== entry.sha1) return { ok: false, damaged: true };
          entry.text = recordText;
        } catch {
          return { ok: false, damaged: true };
        }
      }
    }
    return { ok: true, savedAt: parsed.savedAt, single: parsed.single ?? null, records: found };
  }

  // The single data file of earlier versions, if there is a whole one.
  async function readSingle() {
    if (!singleFile) return null;
    try {
      const stats = await io.stat(singleFile);
      if (!stats.isFile() || stats.size > maxBytes) return null;
      return readSingleFile(await io.readFile(singleFile, "utf8"), SINGLE_FILE_SCHEMA);
    } catch {
      return null;
    }
  }

  // Opens the store: the last save that is whole, or the single file moved
  // in. Gives what was found and from where.
  async function open() {
    if (opened) return { ok: true, data: data(), from: "open" };
    const current = await readIndex(indexPath);
    if (current.newer) return refuseNewer();
    let chosen = current.ok ? current : null;
    let from = "index";
    const damaged = Boolean(current.damaged);
    if (!chosen) {
      const previous = await readIndex(previousPath);
      if (previous.newer) return refuseNewer();
      if (previous.ok) {
        chosen = previous;
        from = "previous";
      }
    }
    const single = await readSingle();
    opened = true;
    if (chosen) {
      records = chosen.records;
      savedAt = chosen.savedAt;
      singleSeen = chosen.single;
      committedSingle = chosen.single;
      if (from === "previous") {
        // index.json is damaged or gone: write it again from the save before,
        // keeping index.previous.json as it is.
        previousFiles = new Set([...records.values()].map((entry) => entry.file));
        await commit(records, { rotate: false }).catch(() => {});
      } else {
        const previous = await readIndex(previousPath, { checkRecords: false });
        previousFiles = previous.ok ? new Set([...previous.records.values()].map((entry) => entry.file)) : new Set();
      }
      await removeUnnamed();
      if (single && single.savedAt !== singleSeen) {
        const moved = await moveIn(single);
        return { ...moved, from: "single file, saved again since it was moved in" };
      }
      return { ok: true, data: data(), from, damaged };
    }
    if (single) {
      const moved = await moveIn(single);
      return { ...moved, from: "single file", damaged };
    }
    return { ok: true, data: {}, from: damaged ? "nothing whole" : "new", damaged };
  }

  function refuseNewer() {
    opened = true;
    readOnly = true;
    return { ok: false, newer: true, error: NEWER, data: null };
  }

  // The single file becomes the store's whole content, checked by reading
  // the store back from disk. The file itself stays as it is.
  async function moveIn(single) {
    const changes = new Map(Object.entries(single.data));
    records.forEach((_entry, key) => { if (!changes.has(key)) changes.set(key, null); });
    const seenBefore = singleSeen;
    singleSeen = typeof single.savedAt === "string" ? single.savedAt : "";
    const result = await writeChanges(changes);
    if (!result.ok) {
      singleSeen = seenBefore;
      return { ok: false, error: `The study records could not be moved: ${result.error}`, data: data() };
    }
    const back = await readIndex(indexPath);
    const same = back.ok && back.records.size === Object.keys(single.data).length
      && Object.entries(single.data).every(([key, text]) => back.records.get(key)?.text === text);
    if (!same) return { ok: false, error: "The study records were moved but didn't read back the same.", data: data() };
    return { ok: true, data: data(), moved: true };
  }

  // ---- Writing --------------------------------------------------------------------

  // Writes the new index and makes it the current one: the current index
  // becomes index.previous.json first (rotate), unless there is none.
  async function commit(next, { rotate }) {
    const index = {
      schema: STORE_SCHEMA,
      savedAt: stamp(),
      ...(singleSeen === null ? {} : { single: singleSeen }),
      records: Object.fromEntries([...next].map(([key, entry]) => [key, { file: entry.file, bytes: entry.bytes, sha1: entry.sha1 }]))
    };
    const temporary = path.join(directory, `index.${Date.now().toString(36)}${crypto.randomBytes(4).toString("hex")}.tmp`);
    await io.mkdir(directory, { recursive: true });
    await io.writeFile(temporary, JSON.stringify(index), "utf8");
    let rotated = false;
    try {
      if (rotate) {
        try {
          await renameWithRetry(io, indexPath, previousPath, retryDelays);
          rotated = true;
        } catch (error) {
          if (error?.code !== "ENOENT") throw error;
        }
      }
      await renameWithRetry(io, temporary, indexPath, retryDelays);
    } catch (error) {
      await io.rm(temporary, { force: true }).catch(() => {});
      // The rotation went through: index.previous.json is the last save.
      if (rotated) previousFiles = new Set([...records.values()].map((entry) => entry.file));
      throw error;
    }
    if (rotated) previousFiles = new Set([...records.values()].map((entry) => entry.file));
    committedSingle = singleSeen;
    return index.savedAt;
  }

  // Writes these changes as one save. Nothing in memory changes unless the
  // save is committed.
  async function writeChanges(changes) {
    const next = new Map(records);
    const fresh = [];
    for (const [key, text] of changes) {
      if (text === null) {
        next.delete(key);
        continue;
      }
      if (records.get(key)?.text === text) continue;
      const entry = { file: fileFor(key), bytes: Buffer.byteLength(text, "utf8"), sha1: sha1(text), text };
      next.set(key, entry);
      fresh.push(entry);
    }
    const same = next.size === records.size && [...next].every(([key, entry]) => records.get(key) === entry);
    if (same && committedSingle === singleSeen) return { ok: true, savedAt, keys: records.size, bytes: 0, unchanged: true };
    if (totalBytes(next) > maxBytes) return { ok: false, error: "too large" };
    if (beforeWrite) {
      try { await beforeWrite(); } catch { /* a backup never stops a save */ }
    }
    const written = [];
    let committedAt;
    try {
      await io.mkdir(directory, { recursive: true });
      for (const entry of fresh) {
        await io.writeFile(path.join(directory, entry.file), entry.text, "utf8");
        written.push(entry.file);
      }
      committedAt = await commit(next, { rotate: true });
    } catch (error) {
      // The index on disk still names only files that are there; the new
      // ones it never named go.
      await Promise.all(written.map((file) => io.rm(path.join(directory, file), { force: true }).catch(() => {})));
      return { ok: false, error: error?.message || String(error) };
    }
    records = next;
    savedAt = committedAt;
    await removeUnnamed();
    return { ok: true, savedAt, keys: records.size, bytes: fresh.reduce((sum, entry) => sum + entry.bytes, 0) };
  }

  // Record files neither index names, and indexes a crash left half made.
  async function removeUnnamed() {
    const named = new Set([...records.values()].map((entry) => entry.file));
    previousFiles.forEach((file) => named.add(file));
    let names = [];
    try {
      names = await io.readdir(directory);
    } catch {
      return;
    }
    await Promise.all(names
      .filter((name) => (RECORD_FILE.test(name) && !named.has(name)) || TEMPORARY_INDEX.test(name))
      .map((name) => io.rm(path.join(directory, name), { force: true }).catch(() => {})));
  }

  function settle(callers, result) {
    callers.forEach((resolve) => resolve(result));
  }

  function pump() {
    if (active || paused || !waiting.length) return;
    const batch = new Map(unsaved);
    const callers = waiting;
    waiting = [];
    active = writeChanges(batch)
      .catch((error) => ({ ok: false, error: error?.message || String(error) }))
      .then((result) => {
        // What went to disk is no longer waiting, unless it changed again.
        if (result.ok) batch.forEach((text, key) => { if (unsaved.get(key) === text) unsaved.delete(key); });
        active = null;
        settle(callers, result);
        pump();
      });
  }

  // Saves these changes ({ key: text, or null to remove }): only records
  // whose text changed are written. Resolves once they are on disk, or with
  // why not (they then go with the next save).
  function save(changes) {
    if (!opened) return Promise.resolve({ ok: false, error: "The study records aren't open." });
    if (readOnly) return Promise.resolve({ ok: false, error: NEWER });
    if (paused) return Promise.resolve({ ok: false, error: "Saving is paused while local data is deleted." });
    if (changes && typeof changes === "object" && !Array.isArray(changes)) {
      Object.entries(changes).forEach(([key, text]) => {
        if (validKey(key) && (typeof text === "string" || text === null)) unsaved.set(key, text);
      });
    }
    return new Promise((resolve) => {
      waiting.push(resolve);
      pump();
    });
  }

  // The whole set, as a full snapshot gives it (a restore, or the page's old
  // way of saving): records missing from it are removed.
  function replaceAll(next) {
    const changes = {};
    if (next && typeof next === "object" && !Array.isArray(next)) {
      Object.entries(next).forEach(([key, text]) => { if (typeof text === "string") changes[key] = text; });
    }
    records.forEach((_entry, key) => { if (!(key in changes)) changes[key] = null; });
    unsaved.forEach((_text, key) => { if (!(key in changes)) changes[key] = null; });
    return save(changes);
  }

  // ---- Everything else ------------------------------------------------------------------

  function data() {
    return Object.fromEntries([...records].map(([key, entry]) => [key, entry.text]));
  }

  // The last committed state in the single file's shape: for backups.
  function snapshotText() {
    if (!records.size) return null;
    return JSON.stringify({ schema: SINGLE_FILE_SCHEMA, savedAt: savedAt || stamp(), data: data() });
  }

  // "Delete all data": a save in progress finishes and waiting ones are
  // dropped; nothing is written until resume().
  async function pause() {
    paused = true;
    settle(waiting, { ok: false, error: "Saving was cancelled because local data is being deleted." });
    waiting = [];
    unsaved.clear();
    while (active) await active;
  }

  function resume() {
    paused = false;
  }

  // Waits for a save that is writing, and any waiting behind it.
  async function flush() {
    while (active) await active;
  }

  // Removes every record, leaving an empty index, so an older copy of the
  // folder underneath (Windows can lay an app's folder over one) never
  // shows through. Call while paused.
  async function removeAll() {
    while (active) await active;
    unsaved.clear();
    await io.rm(directory, { recursive: true, force: true });
    records = new Map();
    previousFiles = new Set();
    singleSeen = null;
    savedAt = await commit(records, { rotate: false });
    readOnly = false;
    opened = true;
  }

  return {
    open,
    save,
    replaceAll,
    data,
    snapshotText,
    pause,
    resume,
    flush,
    removeAll,
    setBeforeWrite: (callback) => { beforeWrite = typeof callback === "function" ? callback : null; },
    savedAt: () => savedAt,
    waitingKeys: () => [...unsaved.keys()],
    directory
  };
}

module.exports = { createStudyDataStore, STORE_SCHEMA, SINGLE_FILE_SCHEMA };
