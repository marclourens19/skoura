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

Notes' own window has the same isolation as the main window and more: its
own in-memory session that refuses every permission, its own preload that
offers only the notes calls, and its own page. It can't navigate or open
windows, and the main process answers it on the notes channels only.
Notes are stored as structured documents, never as HTML; pasted content is
cleaned before it is read, and only web and Skoura links are kept. Pictures
added to notes are decoded and encoded again in the main process, limited in
size, and shown through Skoura's own `skoura-note-file:` protocol, which
serves nothing but those pictures and is never cached. A restored backup's
pictures are kept only if each is a PNG or JPEG of that size holding nothing
but the picture.

No software can be guaranteed completely secure. Only install Skoura releases
published by the official project and verify the published SHA-256 checksum.

