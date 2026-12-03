# Security policy

Skoura is an early public alpha. Security fixes are applied to the latest
published version only.

## Reporting a vulnerability

Please do not publish security vulnerabilities in a normal issue or Reddit
thread. Use GitHub's private vulnerability reporting feature on the Skoura
repository, or email **support@skoura.app**. Include:

- the affected Skoura version;
- the Windows version;
- clear reproduction steps;
- the impact you observed; and
- any suggested mitigation.

Do not include real study notes, Anki card content, deck names, backups, or
other personal data. Skoura does not have a bug bounty program and cannot
promise a response time, but credible reports will be reviewed before details
are made public.

## Security boundaries

Skoura loads its application interface from packaged local files. Renderer
processes are sandboxed and isolated from Node.js. External learning resources
open in the user's default browser. The optional AnkiConnect integration is
restricted to `127.0.0.1` and does not change Anki scheduling.

No software can be guaranteed completely secure. Only install Skoura releases
published by the official project and verify the published SHA-256 checksum.

