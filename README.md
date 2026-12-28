# Speak Like a Leader

A phone-first course for people who use English at work and want to speak like a leader: 24 days of speaking aloud, recording and
comparing. Live at https://speak.sharp-answers.com. Days 1 to 3 are free.

It is a static web app (plain JavaScript modules, no build step) on GitHub Pages, plus one small Cloudflare Worker for accounts,
progress backup, access codes and reminders. Speech recognition runs on the learner's phone, and course audio is pre-recorded.

## Start
- Run it: `python3 -m http.server 8080`, then open http://localhost:8080
- Test it: `node tools/release-check.mjs` and `node tests/run.mjs` (Node 22.5 or newer). Claude's cloud sessions have the test browser already.
  On your own computer, once: `npm install --no-save playwright@1.63.0 && npx playwright install chromium`
- Server on your computer: `node server/dev-server.mjs` (see `server/README.md`)

## Where things are
| | |
|---|---|
| `CLAUDE.md` | Working rules, release steps and how each part works. Read it first. |
| `docs/` | Product, design and security principles, and the targets we measure |
| `REVIEW.md` | What a code review must catch |
| `js/`, `css/`, `index.html`, `sw.js` | The app |
| `server/` | The Cloudflare Worker |
| `tests/`, `tools/` | Tests, and the scripts that record audio and check a release |
| `leader/`, `traveler/`, `leads/` | Course pages and the owner's leads page |
| `launch/` | Launch checklist and sales material |
| `BACKLOG.md` | Agreed work that is not built yet |

Merging into `main` publishes to learners within minutes, so every change goes through a pull request that the owner approves.
`next` holds the second course, Speak Like a Traveler, and is not published.
