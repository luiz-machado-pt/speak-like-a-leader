# Security: what we protect and what we accept

A one-person business selling a low-priced course, with a static app and one small server (`server/worker.js`).
This repository is public: everything in it can be read by anyone.

## Protect
- **Learners' voices.** Recordings stay on the phone. Only the two Day 1 recordings are backed up (`CLIPS` in `js/sync.js`),
  as the Privacy page (`#/privacy`) promises. Sending any other audio anywhere needs the owner's yes and a new Privacy text first.
- **Learners' data on the server:** email, first name, progress, transcripts, access code, the two Day 1 recordings. Four things open
  it: the key on the learner's phone (the server stores only its hash), a link or 6-digit code emailed to them, their access
  code alone (so a shared code shares the account: treat codes like passwords), and the owner's pages with `ADMIN_KEY`.
  Deleting the account (`DELETE /acct`) deletes all of it except the purchase record (buyer's email, name and code, in `SALES`).
- **Learners' progress.** Losing or overwriting it counts as a security failure here, not only as a bug.
- **Server secrets:** `ADMIN_KEY`, `HOTTOK`, `CODE_SECRET`, `RESEND_KEY` live only in Cloudflare; the voice service key only in the
  environment's network secrets. Never in the repo, a log, a commit, a screenshot or the chat.
- **Real access codes** and the owner's own code and email: never in the repo, tests or examples.
- **Our sender name.** Email sending stays limited per address (`LINK_GAP_MS`, `LINKS_PER_DAY`), so nobody can use it to spam.

## Who might attack, and how
- **Someone who wants the course for free:** shares a code, or makes one from the public code. Accepted, see below.
- **Someone after learners' data:** guesses codes or emailed links, or finds a leaked `ADMIN_KEY`. Device keys are long and
  random, emailed links and codes work once and expire in 24 hours (5 wrong tries an hour), and an email address alone opens nothing.
  Known gap: wrong access codes at `/acct/code` are not limited (see `BACKLOG.md`).
- **Someone who sends false requests to the server:** a fake sale (stopped by `HOTTOK`), email spam in our name (limits above), or
  huge uploads (`MAX_PROGRESS`, `MAX_CLIP`).
- **Someone who gets hostile text into a page:** through a name, a ranking name or an error report. `esc()` everywhere.
- **Someone who changes the live site:** through the GitHub or Cloudflare account, or a bad change to `main`. Both need two-step
  sign-in, and every change to `main` goes through a pull request the owner approves.
- **Our own mistakes:** a release that loses progress is the most likely harm of all. Tests, code review and backups are the defense.

## Accept, on purpose
- Access codes are checked on the phone by a checksum, with no server, so the course opens offline. Someone technical can unlock it.
  Don't add checks that could lock out a paying learner to stop that person.
- Lesson text, audio and app code are public. Don't hide or obfuscate them.
- A learner can change their own points on their own phone. The weekly ranking is for fun; no prizes depend on it.
- The "Join the weekly ranking" box starts checked on the welcome form (owner, v27.23). The Privacy page says so; a test keeps the two in step.
- The API answers any origin (CORS `*`): requests carry a key, never a cookie.
- `/ev` and `/err` take anonymous counts and error messages. Where someone came from is one of a fixed list of labels (`js/count.js`), kept only on
  the phone and never added to the account or the backup. Emails and access codes (`SLL-`, and `SLT-` with Traveler)
  are removed before saving; a new kind of code must be added there too.

## Never
- Put a learner's name, email or recording in a request to another service, a test, or a public file.
- Ask anyone for a password or key in chat: use the secure credential form or the Cloudflare dashboard.
- Point tests at the live server. `tests/lib.mjs` blocks it.
- Insert text from learners or the server into a page without `esc()`.

## When unsure
Prefer the choice that keeps a paying learner in and their work safe. Ask the owner before anything that changes what data
leaves the phone, who can read it, or what the Privacy page says.
