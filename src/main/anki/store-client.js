"use strict";

const path = require("path");
const fs = require("fs");
const { Worker } = require("worker_threads");

function resolveWorkerPath(baseDirectory = __dirname) {
  const archived = path.join(baseDirectory, "history-worker.js");
  const unpacked = archived.replace(
    `${path.sep}app.asar${path.sep}`,
    `${path.sep}app.asar.unpacked${path.sep}`
  );
  return unpacked !== archived && fs.existsSync(unpacked) ? unpacked : archived;
}

class AnkiStoreClient {
  constructor({ databasePath, legacyJsonPath }) {
    this.nextId = 0;
    this.pending = new Map();
    this.closed = false;
    this.failure = null;
    this.worker = new Worker(resolveWorkerPath(), {
      workerData: { databasePath, legacyJsonPath }
    });
    this.worker.on("message", ({ id, result, error }) => {
      const request = this.pending.get(id);
      if (!request) return;
      this.pending.delete(id);
      clearTimeout(request.timer);
      if (error) request.reject(new Error(error));
      else request.resolve(result);
    });
    const fail = (error) => {
      this.failure = error instanceof Error ? error : new Error(String(error));
      for (const request of this.pending.values()) {
        clearTimeout(request.timer);
        request.reject(this.failure);
      }
      this.pending.clear();
    };
    this.worker.on("error", fail);
    this.worker.on("exit", (code) => {
      this.closed = true;
      if (code !== 0 && !this.failure) fail(new Error(`Anki database worker stopped with code ${code}.`));
      else if (this.pending.size) fail(new Error("Anki database worker stopped before completing a request."));
    });
  }

  request(method, payload = {}, timeoutMs = 60000) {
    if (this.closed) return Promise.reject(new Error("Anki database worker is closed."));
    if (this.failure) return Promise.reject(this.failure);
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!this.pending.delete(id)) return;
        reject(new Error(`Anki database request timed out: ${method}.`));
      }, timeoutMs);
      timer.unref?.();
      this.pending.set(id, { resolve, reject, timer });
      try {
        this.worker.postMessage({ id, method, payload });
      } catch (error) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(error);
      }
    });
  }

  async close() {
    if (this.closed) return;
    try {
      // Worker messages are FIFO. A shutdown request therefore lets every
      // queued SQLite write finish before the connection is closed.
      await this.request("shutdown", {}, 5000);
    } finally {
      this.closed = true;
      for (const request of this.pending.values()) {
        clearTimeout(request.timer);
        request.reject(new Error("Anki database worker is closed."));
      }
      this.pending.clear();
      await this.worker.terminate().catch(() => {});
    }
  }
}

module.exports = { AnkiStoreClient, resolveWorkerPath };
