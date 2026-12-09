# Code service (one code per Hotmart buyer)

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
5. In `js/access.js` set `CODES_URL` to `https://sll-codes.<account>.workers.dev` and release.

## Support
- Find a buyer: `curl -H "x-admin-key: $ADMIN_KEY" "https://…/admin/find?q=ana@example.com"` (email, code or transaction)
- Send the email again: `curl -X POST -H "x-admin-key: $ADMIN_KEY" "https://…/admin/resend?t=HP123…"`
- A code by hand (gift, test): `curl -X POST -H "x-admin-key: $ADMIN_KEY" "https://…/admin/issue?email=x@y.com&name=Ana"`
