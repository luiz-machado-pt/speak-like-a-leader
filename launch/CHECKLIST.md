# Launch checklist: Speak Like a Leader

Work through it in order. Each step says who does it.

## A. Weekend: domain and accounts (owner)
1. **DNS:** at the DNS provider of sharp-answers.com, add a record: type `CNAME`, name `speak`, value `luiz-machado-pt.github.io`.
2. **Resend** (resend.com): create the account, add the domain `sharp-answers.com`, then copy the DNS records it shows into the same DNS screen. Wait for "Verified", then create an API key.
3. **Cloudflare** (dash.cloudflare.com): create an account (free plan).
4. **Hotmart:** create the producer account as Sharp Answers LDA (Portugal). Add the Revolut Business IBAN and ask Hotmart support to confirm that payouts to Revolut work.
5. **ElevenLabs:** confirm on the Adam voice page that commercial use is allowed on your plan.

## B. After the DNS record exists (Claude)
6. Check that `speak.sharp-answers.com` points to GitHub, then merge the `domain-speak` branch. The old github.io link redirects by itself.
7. **Owner, one click:** GitHub → repository Settings → Pages → check **Enforce HTTPS** as soon as it's offered.
8. Open https://speak.sharp-answers.com on your iPhone, then do Ajustes → "Apagar todos os meus dados" and start as a new learner.

## C. Code service (owner and Claude together, about 15 minutes)
9. In Cloudflare, create the Worker `sll-codes` and paste `server/worker.js`.
10. In Cloudflare, create the KV namespace `sll-sales` and bind it as `SALES`. Create the D1 database `sll-backup` and bind it as `DB`.
11. Add the variables `CODE_SECRET`, `ADMIN_KEY`, `RESEND_KEY` and `HOTTOK` (secrets), plus `FROM`, `APP_URL=https://speak.sharp-answers.com/`, `PRODUCT_ID` and `PROMO_LIMIT=50`.
12. Add the cron trigger `17 3 * * *` for the nightly clean-up.
13. Claude puts the worker address in `CODES_URL` (js/access.js) and releases. Backup, codes, refunds and the launch counter all switch on.

## D. Hotmart product (owner, with the texts in launch/hotmart-produto.md)
14. Create the product: name, description, cover and images from `launch/`, the 15-day refund period (Hotmart requires 15 for EU buyers), and the thank-you page text.
15. Create two offers:
    - **Lançamento:** R$ 397. If Hotmart allows it, limit it to 50 sales. Otherwise close it by hand when the app shows "restam 0".
    - **Regular:** R$ 497.
16. Webhook: Tools → Webhook → URL `https://<worker>/hotmart`, version 2.0.0. Select the events Purchase approved, Purchase complete, Refunded, Chargeback, Canceled and Dispute. Copy the hottok into `HOTTOK`.
16b. In the same product, create two more offers priced in euros (VAT included): **Launch EUR: €119** and **Regular EUR: €149**. English-speaking buyers see these.
17. Send Claude all four offer links (R$ 397, R$ 497, €119, €149). Claude sets `CHECKOUT_URL_PROMO` (R$ 397) and `CHECKOUT_URL` (R$ 497), which turns on the Comprar button.

## E. Test as a real customer (owner)
18. On a phone that has never used the app, open the link, go through the welcome page, finish Day 1, and check that the backup shows "salvo na nuvem".
19. **Buy with a real card**, at R$ 397 on the launch offer:
    - The email with your code arrives, from support@sharp-answers.com. Check spam too.
    - The app unlocks by itself, or via the email link.
    - The app shows "restam 49 de 50".
20. On a second phone, enter the same email, open the link that arrives, and check that your progress comes back.
21. **Refund the test purchase** in Hotmart. The code stops working, and the app shows "restam 50" again.
22. Check the numbers: `/admin/stats` lists first_open, day1_start, unlock_view and buy_click.

## F. Launch day (Claude, then owner)
23. Customer mode (`CUSTOMER_RELEASE = true`, v27.20) is on: no tester tools for anyone. Owner: check that your own phone still opens Day 4.
24. Owner: post the announcement (WhatsApp, LinkedIn, Instagram) with the link https://speak.sharp-answers.com. Check that the link preview shows the image.
25. Optional: in Cloudflare, set `NOTIFY_EACH=0` to stop the email per new learner (the daily summary keeps coming).
26. First week: answer support emails within a day. Check `/admin/stats` and the sales every day.

## G. Weekly tips (owner, every week after launch)
27. Download the opted-in list: `https://sll-codes.luiz-machado.workers.dev/admin/optins?key=<ADMIN_KEY>` (CSV).
28. Import it into a Resend audience and send that week's email from `launch/dicas-semanais.md` as a Broadcast.

## Still open (not blocking)
- The Portuguese wording review (BACKLOG.md).
- Marketing content: ads and 3 short videos, as in the launch plan doc.
