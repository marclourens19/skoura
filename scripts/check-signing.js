"use strict";

const { assertSigningReady } = require("./signing-readiness");

try {
  const configuration = assertSigningReady(process.env);
  process.stdout.write(`Windows signing preflight passed (${configuration.method}).\n`);
} catch (error) {
  process.stderr.write(`Windows signing preflight failed: ${error.message}\n`);
  process.exitCode = 1;
}
