# Code service (one code per Hotmart buyer) and progress backup

`worker.js` is a Cloudflare Worker (free plan is enough). Hotmart calls it after each sale; it makes
the buyer's own code (`SLL-XXXX-XXXX`, the format in `js/access.js`), emails it in Portuguese and
English with the one-tap unlock link, and blocks the code after a refund or chargeback.

## Set up (once)
1. **Resend** (resend.com, free up to 3,000 emails a month): add the domain `sharp-answers.com`,
   put the DNS records it shows at your domain provider, wait for "Verified", create an API key.
2. **Cloudflare** (dash.cloudflare.com): Workers & Pages → Create → Worker "sll-codes" → paste `worker.js`
   → Deploy. Then Storage → KV → create namespace "sll-sales"; in the worker: Settings → Bindings →
   KV namespace, name `SALES`.
3. Worker → Settings → Variables and secrets:
   - `CODE_SECRET`, `ADMIN_KEY`: long random texts (secret)
   - `RESEND_KEY`: the Resend API key (secret)
   - `HOTTOK`: from Hotmart, step 4 (secret)
   - `FROM`: `Speak Like a Leader <support@sharp-answers.com>`
   - `APP_URL`: `https://speak.sharp-answers.com/`
   - `PRODUCT_ID`: the Hotmart product id (optional)
4. **Hotmart**: Tools → Webhook → new configuration, URL `https://sll-codes.<account>.workers.dev/hotmart`,
   version 2.0.0, your product, events: Purchase approved, Purchase complete, Refunded, Chargeback,
   Canceled, Dispute. Copy the hottok into `HOTTOK`. Send a test.
5. **Backup database**: Storage & Databases → D1 → Create database "sll-backup" (location: Western
   Europe or Eastern North America). In the worker: Settings → Bindings → Add → D1 database, name `DB`,
   database "sll-backup" → Deploy. The tables create themselves on first use (`schema.sql` shows them).
6. In `js/access.js` set `CODES_URL` to `https://sll-codes.<account>.workers.dev` and release. The same
   address serves the access codes, the refund list and the progress backup. With `CODES_URL` empty the
   app works only on the phone, as before.

## Progress backup (accounts)
Every learner gives an email on the welcome page. The app then keeps a copy of their progress (and the
two Day 1 recordings) in D1, so a phone change or Safari clearing its storage loses nothing.
- Each device gets its own random key; only its sha256 is stored. Nothing is handed out for an email alone:
  a known email gets a one-time link (`APP_URL#/restore/<token>`, 24 h) by email instead.
- A purchase code also restores everything on a new phone (`#/unlock/<code>` or typing it).
- A sale for an email that already has an account unlocks it automatically; a refund locks it again.
- Endpoints: `POST /acct/signup`, `/acct/link`, `/acct/claim`, `/acct/code`, `/acct/forgot`;
  `GET|PUT /acct/progress` (If-Match: rev, 409 on conflict); `GET|PUT /acct/clip/baseline-free|baseline-read`;
  `PUT /acct/prefs`; `PUT /acct/rank`; `DELETE /acct`; `GET /rank`. Details at the top of `worker.js`.
- Limits: progress ≤ 256 KB, each recording ≤ 1.9 MB (a D1 row holds 2 MB), links and "forgot my code"
  emails at least 60 s apart and at most 10 a day per email.
- Look at the data: D1 → sll-backup → Console, e.g. `SELECT email, code, created FROM accounts ORDER BY created DESC LIMIT 20`.
  Delete one learner on request: `DELETE FROM … WHERE id = '<id>'` for keys, progress, clips, tokens, ranking, rank_prefs and accounts
  (or ask them to use Settings → Delete all my data).
- Test on a computer: `node server/dev-server.mjs` (same worker, SQLite instead of D1, emails printed).

## Weekly ranking ("Ranking da semana")
One ranking for everyone (free and paid), by points or by minutes spoken this week. It starts again every
Monday at 00:00, São Paulo time. Nothing to set up: the tables (`ranking`, `rank_prefs`) create themselves.
- Every saved backup (`PUT /acct/progress`) updates the learner's row for this week. The first save of a week
  records the totals the week starts from (the last known totals, so everyone starts the week at 0).
- Only learners who joined (welcome page or Settings, `PUT /acct/rank {on, name}`) are listed, by their display
  name (2 to 24 letters, digits, spaces, dots, hyphens, apostrophes; no emails or links). Names need not be unique.
- `GET /rank?by=points|minutes`: top 10, public, cached 60 s. With the device key it also returns the learner's own
  numbers, position, the gap to the person above, and last week's position (top 3 shows "Líder da semana").
  Emails and ids are never returned.
- Caps (numbers come from the learner's phone, so the server keeps them sane):
  - one save adds at most 2,000 points (the rest of a bigger jump is ignored);
  - a week counts at most 1,500 points and 3 hours of speaking per day elapsed (Monday 1 day ... Sunday 7 days,
    so at most 10,500 points and 21 hours a week);
  - totals that go down are ignored and negative weekly numbers count as 0.
- Deleting an account deletes its ranking rows; the daily clean-up also removes them, and keeps only the
  latest row per learner once it is older than 8 weeks.
- See the ranking: `curl "https://…/rank?by=points"`. In D1: `SELECT * FROM ranking WHERE week = '2026-12-14'`.

## Support
- Find a buyer: `curl -H "x-admin-key: $ADMIN_KEY" "https://…/admin/find?q=ana@example.com"` (email, code or transaction)
- Send the email again: `curl -X POST -H "x-admin-key: $ADMIN_KEY" "https://…/admin/resend?t=HP123…"`
- A code by hand (gift, test): `curl -X POST -H "x-admin-key: $ADMIN_KEY" "https://…/admin/issue?email=x@y.com&name=Ana"`

## Daily clean-up (once)
Worker → Settings → Triggers → Cron Triggers → add `17 3 * * *`. Every night it deletes accounts with no
activity for 24 months (progress, recordings, device keys) and expired links, as the Privacy page promises.

## Daily practice reminders (once)
Worker → Settings → Triggers → Cron Triggers → add a second one: `*/15 * * * *`. Every 15 minutes it sends the reminders
whose time has come in each learner's time zone (a phone notification or an email, the learner's choice in Settings),
only on days they haven't practiced, at most one a day. Nothing else to set up: the push keys are made by the worker
the first time (kept in D1, table `settings`), and emails use the same Resend key.

## Launch numbers
The app counts a few anonymous steps (first_open, welcome_done, welcome_skip_steps, dayN_start, dayN_done,
unlock_view, buy_click, code_ok), and the course pages count page_visit and page_buy: daily totals only, no IDs.
A link that ends in `?from=linkedin` also adds `<step>_from_linkedin` for the main steps (labels and steps: `js/count.js`; links to
share: `launch/LINKS.md`). The leads page shows them under "Where people come from". Counting works with any worker version (any event name is accepted),
but showing the numbers on the leads page needs the worker of 1 Jan 2027 or later: before, `/admin/stats` didn't allow the page to read it. That update
also puts visits per link on one line of the nightly summary. Testers' phones are not counted.
`curl -H "x-admin-key: $ADMIN_KEY" "https://…/admin/stats?days=30"` → totals and per-day rows.

## Error reports
Anonymous error reports from learners' phones (message, place in the code, screen, phone type, app version;
emails and codes are masked). `curl -H "x-admin-key: $ADMIN_KEY" "https://…/admin/errors?days=7"` → most frequent first.

## Weekly tips list

`GET /admin/optins` (header `x-admin-key`, or `?key=` in a browser) downloads a CSV of everyone who checked
"dicas semanais" and hasn't turned it off: `email, first_name, lang, signed_up`. `?format=json` returns JSON.
Import it into a Resend audience; the emails are in `launch/dicas-semanais.md`.

## Owner notifications

Set the variable `NOTIFY_EMAIL` (your address) in the Worker settings:
- one email per new learner ("Novo aluno: Bia · Marketing"), as they finish the welcome page;
- every night (the existing cron), a summary of the day before: new learners, app events, sales, refunds,
  launch places left. Skipped on days with no activity.
To stop the per-learner emails (e.g. after launch) and keep only the daily summary, set `NOTIFY_EACH=0`.

## Codes list (leads page)
The Codes tab lists every access code: each Hotmart sale (added when the sale is approved; older sales are added the first
time the list is opened) and the codes made by hand. Kind "Student (paid)" is for a learner who paid outside Hotmart: it
counts as a purchase and takes one of the launch places (blocking it gives the place back).

