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
   - `APP_URL`: `https://luiz-machado-pt.github.io/speak-like-a-leader/`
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
  `PUT /acct/prefs`; `DELETE /acct`. Details at the top of `worker.js`.
- Limits: progress ≤ 256 KB, each recording ≤ 1.9 MB (a D1 row holds 2 MB), links and "forgot my code"
  emails at least 60 s apart and at most 10 a day per email.
- Look at the data: D1 → sll-backup → Console, e.g. `SELECT email, code, created FROM accounts ORDER BY created DESC LIMIT 20`.
  Delete one learner on request: `DELETE FROM … WHERE id = '<id>'` for keys, progress, clips, tokens and accounts
  (or ask them to use Settings → Delete all my data).
- Test on a computer: `node server/dev-server.mjs` (same worker, SQLite instead of D1, emails printed).

## Support
- Find a buyer: `curl -H "x-admin-key: $ADMIN_KEY" "https://…/admin/find?q=ana@example.com"` (email, code or transaction)
- Send the email again: `curl -X POST -H "x-admin-key: $ADMIN_KEY" "https://…/admin/resend?t=HP123…"`
- A code by hand (gift, test): `curl -X POST -H "x-admin-key: $ADMIN_KEY" "https://…/admin/issue?email=x@y.com&name=Ana"`

## Daily clean-up (once)
Worker → Settings → Triggers → Cron Triggers → add `17 3 * * *`. Every night it deletes accounts with no
activity for 24 months (progress, recordings, device keys) and expired links, as the Privacy page promises.

## Launch numbers
The app counts a few anonymous steps (first_open, welcome_done, welcome_skip_steps, dayN_start, dayN_done,
unlock_view, buy_click, code_ok): daily totals only, no IDs. Testers' phones are not counted.
`curl -H "x-admin-key: $ADMIN_KEY" "https://…/admin/stats?days=30"` → totals and per-day rows.

## Error reports
Anonymous error reports from learners' phones (message, place in the code, screen, phone type, app version;
emails and codes are masked). `curl -H "x-admin-key: $ADMIN_KEY" "https://…/admin/errors?days=7"` → most frequent first.
