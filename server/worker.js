// Speak Like a Leader: access codes for Hotmart buyers (Cloudflare Worker, one file).
//
// Hotmart calls POST /hotmart after each sale (webhook, version 2.0.0):
//   purchase approved / complete      → make the buyer's own code and email it (PT + EN)
//   refund / chargeback / cancel      → block that code (the app checks GET /revoked)
// GET  /revoked                       → codes that were refunded (the app downloads this)
// /acct/...                           → learner accounts and the online backup of progress (see below)
// GET  /admin/codes · POST /admin/codes {label,kind,code?} · POST /admin/codes/block|remove {code}  (header x-admin-key) → every access code:
//      hand-made ones (gift, partner, test, the owner's, and "student": a learner who paid outside Hotmart) and each Hotmart sale
// GET  /admin/learners[?format=csv]            (header x-admin-key) → every learner and how far they got (leads page)
// GET  /admin/find?q=<email|code|transaction>   (header x-admin-key) → find a sale, for support
// POST /admin/resend?t=<transaction>            (header x-admin-key) → send the email again
// POST /admin/issue?email=&name=                (header x-admin-key) → a code by hand (gift, test)
//
// Settings (Cloudflare → Worker → Settings → Variables):
//   HOTTOK      secret: the "hottok" Hotmart shows on the webhook page
//   CODE_SECRET secret: any long random text (codes are made from it + the Hotmart transaction)
//   ADMIN_KEY   secret: any long random text, for the /admin pages
//   RESEND_KEY  secret: API key from resend.com (sends the emails)
//   FROM        e.g. "Speak Like a Leader <support@sharp-answers.com>"
//   APP_URL     e.g. "https://speak.sharp-answers.com/"
//   PRODUCT_ID  optional: only sales of this Hotmart product id make codes
//   NOTIFY_EMAIL optional: the owner's address. Gets an email for each new learner (unless NOTIFY_EACH=0)
//                and a summary of the day before, every night (cron).
//   PROMO_LIMIT optional: launch price for the first N buyers (default 50); GET /promo → {limit, sold, left}
//   KV binding  SALES (a KV namespace)
//   D1 binding  DB    (a D1 database: accounts and progress backup; tables are created by themselves)
//
// Accounts and backup (JSON; the app sends "Authorization: Bearer <sk>", sk = the device key):
//   POST /acct/signup {email,name,marketing,lang} → new email: {sk}; known email: emails a link, {exists:true}
//   POST /acct/link   {email,lang}               → emails a one-time link #/restore/<token> (24 h). Always {ok}
//   POST /acct/claim  {token}                    → {sk,email,code,marketing,progress:{data,rev}} (link used up)
//   POST /acct/code   {code,lang} (+ sk or not)  → attach a purchase code; without sk: restore by code
//   POST /acct/forgot {email,lang}               → emails the purchase code(s) again. Always {ok}
//   GET  /acct/progress  · PUT /acct/progress (If-Match: <rev>, {data})  → 409 {rev,data} when out of date
//   PUT|GET /acct/clip/baseline-free|baseline-read  → the two Day 1 recordings (raw audio)
//   PUT  /acct/prefs {marketing}                 · DELETE /acct → deletes the account and everything in it
//   POST /waitlist {email, course, lang}      → joins a course's waiting list (GET /admin/waitlist?course= exports it)
//   PUT  /acct/rank {on, name}                   → join or leave the weekly ranking, with a display name
//   PUT  /acct/reminder {on, time:"HH:MM", tz, channel:"push"|"email", sub, lang} → the daily practice reminder
//   GET  /acct/reminder/last → {push: {ok, status, detail, host, at}, hasSub}: what the push service answered last time
// GET  /push/key                                → the public key phones subscribe with (made once, kept in D1)
// GET  /reminder/off?id=&s=                     → the "turn off" link in a reminder email
// Reminders need a second cron trigger, every 15 minutes: "*/15 * * * *" (Settings → Triggers).
// GET  /rank?by=points|minutes                  → the weekly ranking (top 10, opt-in only; never emails or ids).
//                                                  With the device key: also "me" (own numbers, position, gap)

// ---- the code format: must match js/access.js ----
const ALPHA = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const SALT = "sll-access-2026:";
function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
const check = (b) => { const h = fnv(SALT + b); return ALPHA[h % 32] + ALPHA[(h >>> 5) % 32]; };
const fmt = (s) => `SLL-${s.slice(0, 4)}-${s.slice(4, 8)}`;
async function hmac(secret, text) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(text)));
}
// The same transaction always gives the same code (Hotmart may send a webhook twice).
export async function codeFor(secret, transaction, n = 0) {
  const b = await hmac(secret, `${transaction}#${n}`);
  let body = ""; for (let i = 0; i < 6; i++) body += ALPHA[b[i] % 32];
  return fmt(body + check(body));
}

const APPROVED = new Set(["PURCHASE_APPROVED", "PURCHASE_COMPLETE"]);
const REVOKE = new Set(["PURCHASE_REFUNDED", "PURCHASE_CHARGEBACK", "PURCHASE_CANCELED", "PURCHASE_PROTEST"]);
const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...extra } });
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export default {
  // Daily clean-up (Cloudflare → Worker → Settings → Triggers → Cron, e.g. "17 3 * * *"):
  // accounts with no activity for 24 months are deleted (as the Privacy page says), and old links.
  async scheduled(event, env) {
    // every 15 minutes: the daily practice reminders; the once-a-day jobs run on the daily trigger only
    if (String(event.cron || "").startsWith("*/")) { if (env.DB) { try { await sendReminders(env); } catch (e) { console.error(e); } } return; }
    if (env.DB) await cleanUp(env);
    try { await dailySummary(env); } catch (e) { console.error(e); }
  },
  async fetch(req, env, ctx) {
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, "");
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors() });
    if (path.startsWith("/acct")) {
      if (!env.DB) return json({ error: "backup not set up" }, 503, cors());
      try { return await acct(req, env, path, ctx); }
      catch (e) { console.error(e); return json({ error: "server", detail: String(e?.message || e).slice(0, 160) }, 500, cors()); } // detail: shown in the app (Settings) so problems are clear
    }
    // Launch numbers: anonymous counters per day (no IDs, no IP, no personal data).
    // Waiting list for a course that isn't out yet (e.g. /traveler): {email, course, lang} → {ok}
    if (path === "/waitlist" && req.method === "POST") {
      if (!env.DB) return json({ error: "not set up" }, 503, cors());
      const b = await req.json().catch(() => ({}));
      const email = normEmail(b.email), course = String(b.course || "");
      if (!email) return json({ error: "email" }, 400, cors());
      if (!/^[a-z]{2,20}$/.test(course)) return json({ error: "course" }, 400, cors());
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS waitlist (course TEXT, email TEXT, lang TEXT, created TEXT, PRIMARY KEY (course, email))").run();
      const r = await env.DB.prepare("INSERT OR IGNORE INTO waitlist (course, email, lang, created) VALUES (?, ?, ?, ?)").bind(course, email, b.lang === "en" ? "en" : "pt", now()).run();
      if (r.meta?.changes) await bump(env, `waitlist_${course}`); // counted once per email, in the nightly summary
      return json({ ok: true }, 200, cors());
    }
    if (path === "/ev" && req.method === "POST") {
      if (!env.DB) return new Response(null, { status: 204, headers: cors() });
      const b = await req.json().catch(() => ({}));
      const e = String(b.e || "");
      if (!/^[a-z0-9_]{1,40}$/.test(e)) return json({ error: "bad event" }, 400, cors());
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS events (day TEXT, name TEXT, n INTEGER, PRIMARY KEY (day, name))").run();
      await env.DB.prepare("INSERT INTO events (day, name, n) VALUES (?, ?, 1) ON CONFLICT (day, name) DO UPDATE SET n = n + 1").bind(now().slice(0, 10), e).run();
      return new Response(null, { status: 204, headers: cors() });
    }
    // Error reports from learners' phones: anonymous (message, screen, phone type, app version), counted per day.
    if (path === "/err" && req.method === "POST") {
      if (!env.DB) return new Response(null, { status: 204, headers: cors() });
      const b = await req.json().catch(() => ({}));
      const cut = (x, n) => String(x ?? "").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "<email>").replace(/SLL-[A-Z0-9]{4}-[A-Z0-9]{4}/gi, "<code>").slice(0, n);
      const row = { msg: cut(b.msg, 300), where: cut(b.where, 200), screen: cut(b.screen, 60), ua: cut(b.ua, 60), v: cut(b.v, 12) };
      if (!row.msg) return json({ error: "empty" }, 400, cors());
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS errors (day TEXT, k TEXT, msg TEXT, place TEXT, screen TEXT, ua TEXT, v TEXT, n INTEGER, PRIMARY KEY (day, k))").run();
      const k = (await sha256(row.msg + "|" + row.where + "|" + row.v)).slice(0, 16);
      await env.DB.prepare("INSERT INTO errors (day, k, msg, place, screen, ua, v, n) VALUES (?, ?, ?, ?, ?, ?, ?, 1) ON CONFLICT (day, k) DO UPDATE SET n = n + 1, screen = excluded.screen, ua = excluded.ua")
        .bind(now().slice(0, 10), k, row.msg, row.where, row.screen, row.ua, row.v).run();
      return new Response(null, { status: 204, headers: cors() });
    }
    if (path === "/push/key" && req.method === "GET") {
      if (!env.DB) return json({ error: "not set up" }, 503, cors());
      try { await ready(env); return json({ key: (await vapid(env)).pub }, 200, cors()); }
      catch (e) { console.error(e); return json({ error: "server" }, 500, cors()); }
    }
    if (path === "/reminder/off" && req.method === "GET") {
      const id = url.searchParams.get("id") || "", sig = url.searchParams.get("s") || "";
      const okSig = env.DB && id && sig === await offSig(env, id);
      if (okSig) { await ready(env); await env.DB.prepare("UPDATE reminders SET on_ = CASE WHEN channel = 'both' THEN 1 ELSE 0 END, channel = CASE WHEN channel = 'both' THEN 'push' ELSE channel END, updated = ? WHERE id = ?").bind(now(), id).run(); } // emails stop; a phone notification stays
      const msg = okSig ? "Lembretes por e-mail desligados. Você pode ligar de novo no app, em Ajustes. · Email reminders turned off. You can turn them on again in the app, in Settings." : "Link inválido · Invalid link";
      return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font:17px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:48px auto;padding:0 20px;color:#1a1c24"><p>${msg}</p><p><a href="${esc(env.APP_URL || "https://speak.sharp-answers.com/")}#/settings">Speak Like a Leader</a></p>`, { headers: { "content-type": "text/html; charset=utf-8" } });
    }
    if (path === "/rank" && req.method === "GET") {
      if (!env.DB) return json({ error: "no ranking" }, 503, cors());
      try { return await rankGet(req, env, url.searchParams.get("by")); }
      catch (e) { console.error(e); return json({ error: "server" }, 500, cors()); }
    }
    if (path === "/promo" && req.method === "GET") { // launch price for the first PROMO_LIMIT buyers
      const limit = Number(env.PROMO_LIMIT) || 50, sold = Number(await env.SALES.get("promo_sold")) || 0;
      return json({ limit, sold, left: Math.max(0, limit - sold) }, 200, { ...cors(), "cache-control": "public, max-age=60" });
    }
    if (path === "/revoked" && req.method === "GET") {
      const list = (await env.SALES.get("revoked", "json")) || [];
      return json({ codes: list }, 200, { ...cors(), "cache-control": "public, max-age=600" });
    }
    if (path === "/hotmart" && req.method === "POST") return hotmart(req, env);
    if (path.startsWith("/admin/")) {
      // the key comes in the x-admin-key header; read-only pages (GET) also take ?key= so they open in a browser
      const key = req.headers.get("x-admin-key") || (req.method === "GET" ? url.searchParams.get("key") : null);
      if (!env.ADMIN_KEY || key !== env.ADMIN_KEY) return json({ error: "forbidden" }, 403, cors());
      const ajson = (o, st = 200) => json(o, st, { ...cors(), "cache-control": "no-store" }); // read by the leads page (/leads/)
      if (path === "/admin/waitlist") { // ?course=traveler → CSV of the waiting list (?format=json for JSON)
        if (!env.DB) return json({ error: "no DB" }, 503);
        const course = url.searchParams.get("course") || "traveler";
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS waitlist (course TEXT, email TEXT, lang TEXT, created TEXT, PRIMARY KEY (course, email))").run();
        const rows = (await env.DB.prepare("SELECT email, lang, created FROM waitlist WHERE course = ? ORDER BY created").bind(course).all()).results || [];
        if (url.searchParams.get("format") === "json") return ajson({ course, count: rows.length, rows });
        const csv = ["email,lang,signed_up", ...rows.map((r) => [r.email, r.lang || "pt", (r.created || "").slice(0, 10)].join(","))].join("\n") + "\n";
        return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="lista-de-espera-${course}.csv"`, "cache-control": "no-store" } });
      }
      if (path === "/admin/optins") { // learners who checked "dicas semanais": CSV for a Resend audience (?format=json for JSON)
        if (!env.DB) return json({ error: "no DB" }, 503);
        await ready(env);
        const rows = (await env.DB.prepare("SELECT email, name, lang, created FROM accounts WHERE marketing = 1 ORDER BY created").all()).results || [];
        if (url.searchParams.get("format") === "json") return ajson({ count: rows.length, rows });
        const cell = (v) => { const t = String(v ?? ""); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
        const csv = ["email,first_name,lang,signed_up", ...rows.map((r) => [r.email, (r.name || "").split(" ")[0], r.lang || "pt", (r.created || "").slice(0, 10)].map(cell).join(","))].join("\n") + "\n";
        return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="dicas-semanais-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" } });
      }
      if (path === "/admin/learners") { // every learner who started (welcome page done), with how far they got; ?format=csv for a CSV
        if (!env.DB) return json({ error: "no DB" }, 503);
        await ready(env);
        const res = (await env.DB.prepare("SELECT a.email, a.name, a.lang, a.created, a.marketing, a.code, p.data, p.updated FROM accounts a LEFT JOIN progress p ON p.id = a.id ORDER BY a.created").all()).results || [];
        const rows = await Promise.all(res.map(async (r) => {
          let d = {}; try { d = (await unpack(r.data)) || {}; } catch {}
          let gift = false; if (r.code) { try { const t = await env.SALES.get(`code:${r.code}`); const sl = t && (await env.SALES.get(`sale:${t}`, "json")); gift = !!(sl?.gift && sl.kind !== "student"); } catch {} }
          const days = Object.entries(d.days || {}).filter(([, x]) => x && typeof x === "object");
          const done = days.filter(([, x]) => x.done).map(([k]) => +k).sort((x, y) => x - y);
          const open = days.filter(([, x]) => !x.done && x.at > 0).map(([k, x]) => ({ day: +k, step: x.at })).sort((x, y) => y.day - x.day)[0] || null;
          return { email: r.email, name: r.name || "", lang: r.lang || "pt", created: r.created || "", active: r.updated || "", marketing: !!r.marketing, bought: !!r.code && !gift, gift,
            done, open, industry: d.profile?.industry || "", tester: !!d.profile?.tester, talkMin: Math.round((d.talkSeconds || 0) / 60) };
        }));
        if (url.searchParams.get("format") !== "csv") return ajson({ count: rows.length, rows });
        const cell = (v) => { const t = String(v ?? ""); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
        const csv = ["email,name,lang,signed_up,last_active,days_done,last_day_done,in_progress_day,bought,weekly_tips,industry,talk_minutes,tester",
          ...rows.map((r) => [r.email, r.name, r.lang, r.created.slice(0, 10), r.active.slice(0, 10), r.done.length, r.done.length ? Math.max(...r.done) : "", r.open ? r.open.day : "", r.bought ? "yes" : "no", r.marketing ? "yes" : "no", r.industry, r.talkMin, r.tester ? "yes" : "no"].map(cell).join(","))].join("\n") + "\n";
        return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="alunos-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store", ...cors() } });
      }
      if (path === "/admin/codes" && req.method === "GET") { // every code, with who used it: hand-made ones and each Hotmart sale
        await indexSales(env);
        const list = (await env.SALES.get("gifts", "json")) || [];
        const rows = [];
        for (const t of list) {
          const s = await env.SALES.get(`sale:${t}`, "json"); if (!s) continue;
          let usedBy = "";
          if (env.DB) { try { await ready(env); usedBy = (await env.DB.prepare("SELECT email FROM accounts WHERE code = ?").bind(s.code).first())?.email || ""; } catch {} }
          const hotmart = !s.gift;
          rows.push({ code: s.code, label: hotmart ? s.name || s.email || "" : s.name || "", email: s.email || "", kind: hotmart ? "student" : s.kind || "gift", source: hotmart ? "hotmart" : "hand",
            created: s.at || "", status: s.status, usedBy, link: `${(env.APP_URL || "").replace(/\/?$/, "/")}#/unlock/${s.code}` });
        }
        return ajson({ count: rows.length, rows });
      }
      if (path === "/admin/codes" && req.method === "POST") { // {label, kind, code?}: a new code, or register one made with tools/codes.mjs
        const b = await req.json().catch(() => ({}));
        const label = String(b.label || "").trim().slice(0, 80), kind = ["student", "gift", "partner", "owner", "test"].includes(b.kind) ? b.kind : "gift";
        if (!label) return ajson({ error: "label" }, 400);
        let code = String(b.code || "").trim().toUpperCase();
        if (code && !/^SLL-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/.test(code)) return ajson({ error: "code format" }, 400);
        if (code) { const raw = code.slice(4).replace("-", ""); if (check(raw.slice(0, 6)) !== raw.slice(6)) return ajson({ error: "not a valid code" }, 400); }
        if (code && (await env.SALES.get(`code:${code}`))) return ajson({ error: "already registered" }, 409);
        const t = code ? `gift-${code}` : `gift-${Date.now()}`;
        if (!code) code = await codeFor(env.CODE_SECRET, t);
        const s = { transaction: t, email: /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(label) ? label.toLowerCase() : "", name: label, code, status: "approved", gift: true, kind, at: new Date().toISOString() };
        if (kind === "student") { s.counted = true; await promoCount(env, +1); await bump(env, "sale"); } // a sale outside Hotmart: takes a launch place like any sale
        await save(env, s);
        const list = (await env.SALES.get("gifts", "json")) || []; list.push(t); await env.SALES.put("gifts", JSON.stringify(list));
        return ajson({ ok: true, code, link: `${(env.APP_URL || "").replace(/\/?$/, "/")}#/unlock/${code}` });
      }
      if (path === "/admin/codes/remove" && req.method === "POST") { // {code}: take a blocked code off the list (it stays blocked)
        const b = await req.json().catch(() => ({})), code = String(b.code || "").trim().toUpperCase();
        const t = code && (await env.SALES.get(`code:${code}`)), s = t && (await env.SALES.get(`sale:${t}`, "json"));
        if (!s) return ajson({ error: "unknown code" }, 404);
        if (s.status !== "revoked") return ajson({ error: "block it first" }, 409);
        const list = ((await env.SALES.get("gifts", "json")) || []).filter((x) => x !== t);
        await env.SALES.put("gifts", JSON.stringify(list));
        return ajson({ ok: true });
      }
      if (path === "/admin/codes/block" && req.method === "POST") { // {code}: stop a hand-made code (it locks on the phone at the next check)
        const b = await req.json().catch(() => ({})), code = String(b.code || "").trim().toUpperCase();
        const t = code && (await env.SALES.get(`code:${code}`)), s = t && (await env.SALES.get(`sale:${t}`, "json"));
        if (!s || !s.gift) return ajson({ error: "not a hand-made code" }, 404); // Hotmart sales are blocked by their refund
        s.status = "revoked"; if (s.counted) { s.counted = false; await promoCount(env, -1); } await save(env, s);
        const list = (await env.SALES.get("revoked", "json")) || [];
        if (!list.includes(code)) { list.push(code); await env.SALES.put("revoked", JSON.stringify(list)); }
        if (env.DB) { try { await ready(env); await env.DB.prepare("UPDATE accounts SET code = NULL WHERE code = ?").bind(code).run(); } catch {} }
        return ajson({ ok: true });
      }
      if (path === "/admin/find") return json(await find(env, url.searchParams.get("q") || ""));
      if (path === "/admin/errors") { // ?days=7 → most frequent errors first
        if (!env.DB) return json({ error: "no DB" }, 503);
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS errors (day TEXT, k TEXT, msg TEXT, place TEXT, screen TEXT, ua TEXT, v TEXT, n INTEGER, PRIMARY KEY (day, k))").run();
        const since = new Date(Date.now() - (Number(url.searchParams.get("days")) || 7) * 864e5).toISOString().slice(0, 10);
        return json((await env.DB.prepare("SELECT msg, place, v, SUM(n) AS n, MAX(day) AS last, MAX(screen) AS screen, MAX(ua) AS ua FROM errors WHERE day >= ? GROUP BY k ORDER BY n DESC LIMIT 100").bind(since).all()).results || []);
      }
      if (path === "/admin/stats") { // ?days=30 → totals per event, and per day
        if (!env.DB) return json({ error: "no DB" }, 503);
        const since = new Date(Date.now() - (Number(url.searchParams.get("days")) || 30) * 864e5).toISOString().slice(0, 10);
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS events (day TEXT, name TEXT, n INTEGER, PRIMARY KEY (day, name))").run();
        const rows = (await env.DB.prepare("SELECT day, name, n FROM events WHERE day >= ? ORDER BY day, name").bind(since).all()).results || [];
        const totals = {}; rows.forEach((r) => (totals[r.name] = (totals[r.name] || 0) + r.n));
        return ajson({ since, totals, rows }); // ajson: the leads page reads it ("Where people come from")
      }
      if (path === "/admin/resend" && req.method === "POST") {
        const s = await env.SALES.get(`sale:${url.searchParams.get("t")}`, "json");
        if (!s) return json({ error: "no such sale" }, 404);
        await sendCode(env, s); return json({ sent: s.email, code: s.code });
      }
      if (path === "/admin/issue" && req.method === "POST") {
        const email = url.searchParams.get("email"); if (!email) return json({ error: "email needed" }, 400);
        const t = `manual-${Date.now()}`;
        const s = { transaction: t, email, name: url.searchParams.get("name") || "", code: await codeFor(env.CODE_SECRET, t), status: "approved", at: new Date().toISOString() };
        await save(env, s); if (url.searchParams.get("send") !== "0") await sendCode(env, s);
        return json(s);
      }
    }
    return json({ error: "not found" }, 404);
  },
};
const cors = () => ({ "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS", "access-control-allow-headers": "authorization,content-type,if-match,x-admin-key", "access-control-max-age": "86400" });

async function hotmart(req, env) {
  const body = await req.json().catch(() => null);
  const tok = req.headers.get("x-hotmart-hottok") || body?.hottok;
  if (!env.HOTTOK || tok !== env.HOTTOK) return json({ error: "bad hottok" }, 401);
  const ev = body?.event, d = body?.data || {};
  const t = d.purchase?.transaction;
  if (!ev || !t) return json({ ignored: "no event or transaction" });
  if (env.PRODUCT_ID && String(d.product?.id) !== String(env.PRODUCT_ID)) return json({ ignored: "other product" });
  const key = `sale:${t}`;
  let s = await env.SALES.get(key, "json");
  if (APPROVED.has(ev)) {
    if (!s) s = { transaction: t, email: d.buyer?.email, name: d.buyer?.name || "", code: await codeFor(env.CODE_SECRET, t), at: new Date().toISOString() };
    if (!s.email) return json({ error: "no buyer email" }, 400);
    if (s.status === "revoked") return json({ ignored: "already refunded" });
    s.status = "approved";
    if (!s.sentAt) { await sendCode(env, s); s.sentAt = new Date().toISOString(); } // only once, even if Hotmart repeats
    if (!s.counted) { s.counted = true; await promoCount(env, +1); await bump(env, "sale"); } // launch places (first PROMO_LIMIT buyers)
    await save(env, s);
    await listCode(env, t); // shown on the leads page (Codes), with the hand-made ones
    await attachSale(env, s); // a learner who already has an account is unlocked on their next sync
    return json({ ok: true, code: s.code });
  }
  if (REVOKE.has(ev)) {
    if (!s) s = { transaction: t, email: d.buyer?.email || "", name: d.buyer?.name || "", code: await codeFor(env.CODE_SECRET, t), at: new Date().toISOString() };
    s.status = "revoked"; s.revokedAt = new Date().toISOString(); s.reason = ev;
    if (s.counted) { s.counted = false; await promoCount(env, -1); await bump(env, "refund"); } // a refund frees a launch place
    await save(env, s);
    const list = (await env.SALES.get("revoked", "json")) || [];
    if (!list.includes(s.code)) { list.push(s.code); await env.SALES.put("revoked", JSON.stringify(list)); }
    if (env.DB) { try { await ready(env); await env.DB.prepare("UPDATE accounts SET code = NULL WHERE code = ?").bind(s.code).run(); } catch (e) { console.error(e); } }
    return json({ ok: true, revoked: s.code });
  }
  return json({ ignored: ev });
}
// The Codes list on the leads page: one KV list ("gifts", its first name) of transactions, hand-made codes and Hotmart sales.
async function listCode(env, t) {
  const list = (await env.SALES.get("gifts", "json")) || [];
  if (!list.includes(t)) { list.push(t); await env.SALES.put("gifts", JSON.stringify(list)); }
}
// Once: Hotmart sales made before they were listed join the list.
async function indexSales(env) {
  if (await env.SALES.get("sales_listed")) return;
  const list = (await env.SALES.get("gifts", "json")) || [];
  let cursor;
  do {
    const page = await env.SALES.list({ prefix: "sale:", cursor });
    for (const k of page.keys) { const t = k.name.slice(5); if (!t.startsWith("gift-") && !list.includes(t)) list.push(t); }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  await env.SALES.put("gifts", JSON.stringify(list));
  await env.SALES.put("sales_listed", new Date().toISOString());
}
async function promoCount(env, d) { const n = (Number(await env.SALES.get("promo_sold")) || 0) + d; await env.SALES.put("promo_sold", String(Math.max(0, n))); }
async function save(env, s) {
  await env.SALES.put(`sale:${s.transaction}`, JSON.stringify(s));
  await env.SALES.put(`code:${s.code}`, s.transaction);
  if (s.email) await env.SALES.put(`email:${s.email.toLowerCase()}:${s.transaction}`, s.code);
}
async function find(env, q) {
  q = q.trim(); if (!q) return { error: "q needed" };
  if (/^sll-/i.test(q)) { const t = await env.SALES.get(`code:${q.toUpperCase()}`); return t ? [await env.SALES.get(`sale:${t}`, "json")] : []; }
  if (q.includes("@")) {
    const { keys } = await env.SALES.list({ prefix: `email:${q.toLowerCase()}:` });
    return Promise.all(keys.map((k) => env.SALES.get(`sale:${k.name.split(":").pop()}`, "json")));
  }
  const s = await env.SALES.get(`sale:${q}`, "json"); return s ? [s] : [];
}

// ---- the purchase email (Portuguese first: most buyers are in Brazil) ----
export function emailFor(env, s) {
  const app = env.APP_URL || "https://speak.sharp-answers.com/";
  const link = `${app}#/unlock/${s.code}`;
  const first = String(s.name || "").trim().split(/\s+/)[0] || "";
  const box = `<div style="font:600 26px/1.2 ui-monospace,Menlo,monospace;letter-spacing:2px;background:#f2f4ff;border-radius:12px;padding:16px 20px;display:inline-block;margin:8px 0">${esc(s.code)}</div>`;
  const btn = (t) => `<a href="${esc(link)}" style="display:inline-block;background:#3b5bfd;color:#fff;text-decoration:none;font-weight:600;padding:14px 22px;border-radius:12px">${t}</a>`;
  const html = `<div style="font:16px/1.55 -apple-system,Segoe UI,Roboto,sans-serif;color:#1a1c24;max-width:560px">
<p>Olá${first ? " " + esc(first) : ""},</p>
<p>Obrigado pela compra do <b>Speak Like a Leader</b>! Este é o seu código de acesso pessoal:</p>
${box}
<p>${btn("Liberar o curso completo")}</p>
<p style="font-size:14px;color:#555">Se o app continuar bloqueado (por exemplo, se você já o instalou na tela de início do celular): abra o app, toque em <b>Liberar o curso completo</b> e digite o código. Guarde este e-mail: o código também serve para um celular novo.</p>
<hr style="border:none;border-top:1px solid #e5e7ef;margin:24px 0">
<p>Hi${first ? " " + esc(first) : ""},</p>
<p>Thank you for buying <b>Speak Like a Leader</b>! Here is your personal access code: <b>${esc(s.code)}</b></p>
<p>${btn("Unlock the full course")}</p>
<p style="font-size:14px;color:#555">If the app still shows locked (for example, if you already added it to your phone's home screen): open it, tap <b>Unlock the full course</b> and type the code. Keep this email: the code also works on a new phone.</p>
<p style="font-size:14px;color:#555">Dúvidas? / Questions? Reply to this email.<br>Sharp Answers LDA · Portugal</p></div>`;
  const text = `Olá${first ? " " + first : ""},\n\nObrigado pela compra do Speak Like a Leader! Seu código de acesso pessoal: ${s.code}\nLiberar o curso: ${link}\n\nSe o app continuar bloqueado (por exemplo, se você já o instalou na tela de início): abra o app, toque em "Liberar o curso completo" e digite o código. Guarde este e-mail.\n\n---\n\nHi${first ? " " + first : ""},\n\nThank you for buying Speak Like a Leader! Your personal access code: ${s.code}\nUnlock the course: ${link}\n\nIf the app still shows locked (for example, if you already added it to your home screen): open it, tap "Unlock the full course" and type the code. Keep this email.\n\nSharp Answers LDA · Portugal`;
  return { subject: "Seu acesso ao Speak Like a Leader · Your access code", html, text, link };
}
async function sendCode(env, s) {
  const m = emailFor(env, s);
  await sendMail(env, { to: s.email, subject: m.subject, html: m.html, text: m.text, idem: `sll-${s.transaction}-${s.sentAt ? Date.now() : "first"}` });
}
async function sendMail(env, { to, subject, html, text, idem }) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_KEY}`, "content-type": "application/json", "idempotency-key": idem || `sll-${crypto.randomUUID()}` },
    body: JSON.stringify({ from: env.FROM || "Speak Like a Leader <support@sharp-answers.com>", to: [to], reply_to: "support@sharp-answers.com", subject, html, text }),
  });
  if (!r.ok) throw new Error(`email failed: ${r.status} ${await r.text()}`); // Hotmart retries the webhook later
}

// =================== accounts and online backup (D1 binding DB) ===================
// One account per email. Each device holds its own random key (sk); only sha256(sk) is stored.
// Progress is one JSON document per account with a revision number (rev): a device sends the rev it
// last saw, and gets 409 + the newer copy if another device saved in between (the app merges, retries).
const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, email TEXT UNIQUE, code TEXT, marketing INTEGER, lang TEXT, name TEXT, created TEXT, link_count INTEGER, link_day TEXT, last_link TEXT)",
  "CREATE TABLE IF NOT EXISTS keys (id TEXT, sk_hash TEXT PRIMARY KEY, created TEXT)",
  "CREATE TABLE IF NOT EXISTS progress (id TEXT PRIMARY KEY, data TEXT, rev INTEGER, updated TEXT)",
  "CREATE TABLE IF NOT EXISTS clips (id TEXT, name TEXT, type TEXT, data BLOB, updated TEXT, PRIMARY KEY (id, name))",
  "CREATE TABLE IF NOT EXISTS tokens (token TEXT PRIMARY KEY, id TEXT, expires TEXT)",
  // weekly ranking: one row per account and week (week = that Monday in São Paulo, "YYYY-MM-DD")
  "CREATE TABLE IF NOT EXISTS ranking (week TEXT, id TEXT, name TEXT, xp_start INTEGER, talk_start INTEGER, xp INTEGER, talk INTEGER, updated TEXT, PRIMARY KEY (week, id))",
  "CREATE TABLE IF NOT EXISTS rank_prefs (id TEXT PRIMARY KEY, name TEXT, opt_in INTEGER, updated TEXT)",
  "CREATE INDEX IF NOT EXISTS ranking_id ON ranking (id)",
  // daily practice reminder: time "HH:MM" in the learner's time zone; last_sent = the local date it was last sent
  "CREATE TABLE IF NOT EXISTS reminders (id TEXT PRIMARY KEY, on_ INTEGER, time TEXT, tz TEXT, channel TEXT, sub TEXT, lang TEXT, last_sent TEXT, updated TEXT)",
  "CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT)",
  "CREATE INDEX IF NOT EXISTS keys_id ON keys (id)",
  "CREATE INDEX IF NOT EXISTS accounts_code ON accounts (code)",
];
// Tables are created once per worker instance. Only a "done" flag is shared between requests: Cloudflare does not
// let one request wait on a promise started by another (if that request ends first, the wait fails with
// "This promise was created by a request that has since ended"). CREATE ... IF NOT EXISTS is safe to repeat.
let schemaDone = false;
async function ready(env) {
  if (schemaDone) return;
  for (const q of SCHEMA) await env.DB.prepare(q).run();
  schemaDone = true;
}
// Progress is stored gzip-compressed (base64, prefixed "gz:"): 5-10x smaller, far below D1's size limits.
// Rows saved before this change are plain JSON and still read fine.
async function pack(text) {
  const cs = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  const buf = new Uint8Array(await new Response(cs).arrayBuffer());
  let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return "gz:" + btoa(bin);
}
async function unpack(v) {
  if (v == null) return null;
  if (!String(v).startsWith("gz:")) return JSON.parse(v);
  const bin = atob(String(v).slice(3)), buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  const ds = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
  return JSON.parse(await new Response(ds).text());
}
const MAX_PROGRESS = 256 * 1024, MAX_CLIP = 1_900_000; // a D1 row holds at most 2,000,000 bytes
const CLIP_NAMES = new Set(["baseline-free", "baseline-read"]);
const LINK_HOURS = 24, LINK_GAP_MS = 60_000, LINKS_PER_DAY = 10;
const now = () => new Date().toISOString();
const ok = (o, status = 200) => json(o, status, cors());
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const randomKey = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));
async function sha256(text) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join(""); }
export function normEmail(e) {
  const s = String(e || "").trim().toLowerCase();
  return s.length <= 254 && /^[^\s@]+@[^\s@]+\.[a-z0-9-]{2,}$/i.test(s) ? s : "";
}
const normCode = (c) => { let s = String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); if (s.length === 11 && s.startsWith("SLL")) s = s.slice(3); return s.length === 8 ? fmt(s) : ""; };
const lng = (l) => (l === "en" ? "en" : "pt");

async function acct(req, env, path, ctx) {
  await ready(env);
  const DB = env.DB, m = req.method;
  const body = async () => { const t = await req.text(); if (t.length > MAX_PROGRESS + 1024) throw Object.assign(new Error("big"), { big: true }); try { return JSON.parse(t || "{}"); } catch { return {}; } };
  const me = await auth(req, env);
  try {
    if (path === "/acct/signup" && m === "POST") {
      const b = await body(), email = normEmail(b.email);
      if (!email) return ok({ error: "email" }, 400);
      const a = await DB.prepare("SELECT * FROM accounts WHERE email = ?").bind(email).first();
      if (a) { await sendLink(env, a, lng(b.lang)); return ok({ exists: true }); } // the key is never handed out for an email alone
      const id = randomKey(12);
      await DB.prepare("INSERT INTO accounts (id, email, code, marketing, lang, name, created, link_count, link_day, last_link) VALUES (?, ?, ?, ?, ?, ?, ?, 0, '', '')")
        .bind(id, email, await saleCodeFor(env, email), b.marketing ? 1 : 0, lng(b.lang), String(b.name || "").slice(0, 80), now()).run();
      const sk = await newKey(env, id);
      const acc = await DB.prepare("SELECT code FROM accounts WHERE id = ?").bind(id).first();
      const note = notifyNew(env, { email, name: b.name, lang: lng(b.lang), marketing: !!b.marketing, industry: b.industry }).catch((e) => console.error(e));
      if (ctx?.waitUntil) ctx.waitUntil(note); else await note; // never slows down or breaks the sign-up
      return ok({ sk, code: acc?.code || null });
    }
    if (path === "/acct/link" && m === "POST") {
      const b = await body(), email = normEmail(b.email);
      const a = email && (await DB.prepare("SELECT * FROM accounts WHERE email = ?").bind(email).first());
      if (a) await sendLink(env, a, lng(b.lang));
      return ok({ ok: true }); // the same answer either way: nobody can test which emails have accounts
    }
    if (path === "/acct/claim" && m === "POST") {
      const b = await body();
      if (b.email && b.code) {
      // the 6-digit code from the email, typed in the app: tied to that email, 5 tries an hour
      const email = normEmail(b.email), code = String(b.code || "").replace(/\D/g, "");
      const a = email && (await DB.prepare("SELECT * FROM accounts WHERE email = ?").bind(email).first());
      if (!a || code.length !== 6) return ok({ error: "invalid" }, 404);
      const tk = `codetry:${a.id}`, tries = Number(await env.SALES.get(tk)) || 0;
      if (tries >= 5) return ok({ error: "tries" }, 429);
      const t = await DB.prepare("SELECT * FROM tokens WHERE token = ?").bind(`c:${a.id}:${code}`).first();
      if (!t) { await env.SALES.put(tk, String(tries + 1), { expirationTtl: 3600 }); return ok({ error: "invalid" }, 404); }
      await DB.prepare("DELETE FROM tokens WHERE token LIKE ?").bind(`c:${a.id}:%`).run();
      if (t.expires < now()) return ok({ error: "expired" }, 410);
      return ok(await restoreFor(env, a));
      }
      const token = String(b.token || "");
      const t = token && (await DB.prepare("SELECT * FROM tokens WHERE token = ?").bind(token).first());
      if (!t) return ok({ error: "invalid" }, 404);
      await DB.prepare("DELETE FROM tokens WHERE token = ?").bind(token).run(); // one use only
      if (t.expires < now()) return ok({ error: "expired" }, 410);
      const a = await DB.prepare("SELECT * FROM accounts WHERE id = ?").bind(t.id).first();
      if (!a) return ok({ error: "invalid" }, 404);
      return ok(await restoreFor(env, a));
    }
    if (path === "/acct/code" && m === "POST") {
      const b = await body(), code = normCode(b.code);
      const tr = code && (await env.SALES.get(`code:${code}`));
      const sale = tr && (await env.SALES.get(`sale:${tr}`, "json"));
      if (!sale) return ok({ error: "unknown" }, 404);
      if (sale.status === "revoked") return ok({ error: "revoked" }, 410);
      const holder = await DB.prepare("SELECT * FROM accounts WHERE code = ?").bind(code).first();
      if (me) {
        if (holder && holder.id !== me.id) return ok({ attached: false, other: true, code });
        await DB.prepare("UPDATE accounts SET code = ? WHERE id = ?").bind(code, me.id).run();
        return ok({ attached: true, code });
      }
      // a new phone with only the code: the code is the proof of purchase, so it opens the account
      let a = holder;
      const email = normEmail(sale.email);
      if (!a && email) a = await DB.prepare("SELECT * FROM accounts WHERE email = ?").bind(email).first();
      if (!a) {
        const id = randomKey(12);
        await DB.prepare("INSERT INTO accounts (id, email, code, marketing, lang, name, created, link_count, link_day, last_link) VALUES (?, ?, ?, 0, ?, ?, ?, 0, '', '')")
          .bind(id, email || `code-${code.toLowerCase()}`, code, lng(b.lang), String(sale.name || "").split(/\s+/)[0].slice(0, 80), now()).run();
        a = await DB.prepare("SELECT * FROM accounts WHERE id = ?").bind(id).first();
      } else if (a.code !== code && !holder) {
        await DB.prepare("UPDATE accounts SET code = ? WHERE id = ?").bind(code, a.id).run(); a.code = code;
      }
      return ok({ attached: true, ...(await restoreFor(env, a)) });
    }
    if (path === "/acct/forgot" && m === "POST") {
      const b = await body(), email = normEmail(b.email);
      if (email && (await allowForgot(env, email))) {
        const { keys } = await env.SALES.list({ prefix: `email:${email}:` });
        for (const k of keys) {
          const s = await env.SALES.get(`sale:${k.name.split(":").pop()}`, "json");
          if (s && s.status !== "revoked") await sendCode(env, s);
        }
      }
      return ok({ ok: true });
    }
    // ---- everything below needs the device key ----
    if (!me) return ok({ error: "auth" }, 401);
    if (path === "/acct/progress" && m === "GET") {
      const p = await DB.prepare("SELECT data, rev, updated FROM progress WHERE id = ?").bind(me.id).first();
      return ok({ data: p ? await unpack(p.data) : null, rev: p?.rev || 0, updated: p?.updated || null, code: me.code || null, email: me.email, marketing: !!me.marketing });
    }
    if (path === "/acct/progress" && m === "PUT") {
      const len = +req.headers.get("content-length") || 0;
      if (len > MAX_PROGRESS) return ok({ error: "too big" }, 413);
      const text = await req.text();
      if (text.length > MAX_PROGRESS) return ok({ error: "too big" }, 413);
      let data; try { data = JSON.parse(text).data; } catch {}
      if (!data || typeof data !== "object" || Array.isArray(data)) return ok({ error: "data" }, 400);
      const want = parseInt(req.headers.get("if-match") || "0", 10) || 0, doc = await pack(JSON.stringify(data)), t = now();
      // only one writer wins: the row changes only if its rev is still the one this device saw
      const r = want === 0
        ? await DB.prepare("INSERT INTO progress (id, data, rev, updated) VALUES (?, ?, 1, ?) ON CONFLICT (id) DO NOTHING").bind(me.id, doc, t).run()
        : await DB.prepare("UPDATE progress SET data = ?, rev = rev + 1, updated = ? WHERE id = ? AND rev = ?").bind(doc, t, me.id, want).run();
      if (!r.meta?.changes) {
        const p = await DB.prepare("SELECT data, rev FROM progress WHERE id = ?").bind(me.id).first();
        return ok({ error: "conflict", rev: p?.rev || 0, data: p ? await unpack(p.data) : null }, 409);
      }
      try { await rankTouch(env, me.id, data); } catch (e) { console.error("rank", e); } // never fails the backup
      return ok({ rev: want + 1, updated: t, code: me.code || null });
    }
    const cm = path.match(/^\/acct\/clip\/([\w-]+)$/);
    if (cm) {
      if (!CLIP_NAMES.has(cm[1])) return ok({ error: "name" }, 400);
      if (m === "PUT") {
        if ((+req.headers.get("content-length") || 0) > MAX_CLIP) return ok({ error: "too big" }, 413);
        const buf = await req.arrayBuffer();
        if (!buf.byteLength) return ok({ error: "empty" }, 400);
        if (buf.byteLength > MAX_CLIP) return ok({ error: "too big" }, 413);
        const type = (req.headers.get("content-type") || "application/octet-stream").slice(0, 100);
        await DB.prepare("INSERT INTO clips (id, name, type, data, updated) VALUES (?, ?, ?, ?, ?) ON CONFLICT (id, name) DO UPDATE SET type = excluded.type, data = excluded.data, updated = excluded.updated")
          .bind(me.id, cm[1], type, buf, now()).run();
        return ok({ ok: true });
      }
      if (m === "GET") {
        const c = await DB.prepare("SELECT type, data FROM clips WHERE id = ? AND name = ?").bind(me.id, cm[1]).first();
        if (!c) return ok({ error: "none" }, 404);
        const bytes = c.data instanceof ArrayBuffer ? c.data : new Uint8Array(c.data);
        return new Response(bytes, { headers: { ...cors(), "content-type": c.type || "application/octet-stream", "cache-control": "no-store" } });
      }
    }
    if (path === "/acct/prefs" && m === "PUT") {
      const b = await body();
      if (typeof b.marketing === "boolean") await DB.prepare("UPDATE accounts SET marketing = ? WHERE id = ?").bind(b.marketing ? 1 : 0, me.id).run();
      if (b.lang) await DB.prepare("UPDATE accounts SET lang = ? WHERE id = ?").bind(lng(b.lang), me.id).run();
      return ok({ ok: true });
    }
    if (path === "/acct/rank" && m === "PUT") {
      const b = await body(), on = !!b.on;
      const name = rankName(b.name);
      const old = await DB.prepare("SELECT name FROM rank_prefs WHERE id = ?").bind(me.id).first();
      if (on && !name) return ok({ error: "name" }, 400);
      const keep = name || old?.name || "";
      await DB.prepare("INSERT INTO rank_prefs (id, name, opt_in, updated) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name, opt_in = excluded.opt_in, updated = excluded.updated")
        .bind(me.id, keep, on ? 1 : 0, now()).run();
      await DB.prepare("UPDATE ranking SET name = ? WHERE id = ?").bind(keep, me.id).run();
      return ok({ ok: true, on, name: keep });
    }
    if (path === "/acct/reminder/last" && m === "GET") { // the last phone notification's result
      const row = await DB.prepare("SELECT v FROM settings WHERE k = ?").bind("push:" + me.id).first();
      const rem = await DB.prepare("SELECT sub IS NOT NULL AS has FROM reminders WHERE id = ?").bind(me.id).first();
      return ok({ push: row?.v ? JSON.parse(row.v) : null, hasSub: !!rem?.has });
    }
    if (path === "/acct/reminder" && m === "PUT") {
      const b = await body();
      const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(b.time || "") ? b.time : "19:00";
      let tz = String(b.tz || "UTC").slice(0, 64); try { new Intl.DateTimeFormat("en", { timeZone: tz }); } catch { tz = "UTC"; }
      const channel = ["email", "push", "both"].includes(b.channel) ? b.channel : "email";
      const wantsPush = channel !== "email";
      let sub = null;
      if (wantsPush && b.sub?.endpoint && /^https:\/\//.test(b.sub.endpoint) && b.sub.keys?.p256dh && b.sub.keys?.auth) sub = JSON.stringify({ endpoint: String(b.sub.endpoint).slice(0, 800), keys: { p256dh: String(b.sub.keys.p256dh).slice(0, 200), auth: String(b.sub.keys.auth).slice(0, 100) } });
      if (b.on && channel === "push" && !sub && !(await DB.prepare("SELECT sub FROM reminders WHERE id = ?").bind(me.id).first())?.sub) return ok({ error: "sub" }, 400);
      await DB.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('origin', ?)").bind(new URL(req.url).origin).run(); // for the "turn off" link in emails sent by the cron
      await DB.prepare("INSERT INTO reminders (id, on_, time, tz, channel, sub, lang, last_sent, updated) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?) ON CONFLICT (id) DO UPDATE SET on_ = excluded.on_, time = excluded.time, tz = excluded.tz, channel = excluded.channel, sub = CASE WHEN excluded.channel = 'email' THEN NULL ELSE COALESCE(excluded.sub, reminders.sub) END, lang = excluded.lang, updated = excluded.updated")
        .bind(me.id, b.on ? 1 : 0, time, tz, channel, sub, lng(b.lang || me.lang), now()).run();
      if (b.test && b.on) { // "send a test now" from Settings
        const r = await DB.prepare("SELECT * FROM reminders WHERE id = ?").bind(me.id).first();
        // a phone notification is sent after a few seconds, so the learner can leave the app and see it arrive like a real one
        const wait = Math.min(20, Math.max(0, +b.delay || 0));
        let queued = false;
        if (wait && wantsPush) {
          const job = (async () => { await new Promise((res) => setTimeout(res, wait * 1000)); try { await remindOne(env, r, me, { test: true, only: "push" }); } catch (e) { console.error("test push", e?.message); } })();
          if (ctx?.waitUntil) ctx.waitUntil(job);
          queued = true;
        }
        if (queued && channel === "push") return ok({ ok: true, test: "queued" });
        try { await remindOne(env, r, me, { test: true, only: queued ? "email" : null }); return ok({ ok: true, test: "sent" }); }
        catch (e) { return ok({ ok: true, test: "failed", detail: String(e?.message || e).slice(0, 120) }); }
      }
      return ok({ ok: true });
    }
    if (path === "/acct" && m === "DELETE") {
      await DB.prepare("UPDATE accounts SET marketing = 0 WHERE id = ?").bind(me.id).run();
      for (const t of ["keys", "progress", "clips", "tokens", "ranking", "rank_prefs", "reminders", "accounts"]) await DB.prepare(`DELETE FROM ${t} WHERE id = ?`).bind(me.id).run();
      return ok({ ok: true });
    }
    return ok({ error: "not found" }, 404);
  } catch (e) {
    if (e.big) return ok({ error: "too big" }, 413);
    throw e;
  }
}
async function auth(req, env) {
  const h = req.headers.get("authorization") || "", sk = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (sk.length < 20) return null;
  const k = await env.DB.prepare("SELECT id FROM keys WHERE sk_hash = ?").bind(await sha256(sk)).first();
  return k ? env.DB.prepare("SELECT * FROM accounts WHERE id = ?").bind(k.id).first() : null;
}
async function newKey(env, id) {
  const sk = randomKey(32);
  await env.DB.prepare("INSERT INTO keys (id, sk_hash, created) VALUES (?, ?, ?)").bind(id, await sha256(sk), now()).run();
  return sk;
}
// A new device key plus everything the app needs to continue where the learner stopped.
async function restoreFor(env, a) {
  const p = await env.DB.prepare("SELECT data, rev FROM progress WHERE id = ?").bind(a.id).first();
  const clips = (await env.DB.prepare("SELECT name FROM clips WHERE id = ?").bind(a.id).all()).results.map((r) => r.name);
  return { sk: await newKey(env, a.id), email: a.email, code: a.code || null, name: a.name || "", marketing: !!a.marketing, clips, progress: { data: p ? await unpack(p.data) : null, rev: p?.rev || 0 } };
}
// The newest approved (not refunded) purchase code for an email, if any.
async function saleCodeFor(env, email) {
  try {
    const { keys } = await env.SALES.list({ prefix: `email:${email}:` });
    let best = null;
    for (const k of keys) { const s = await env.SALES.get(`sale:${k.name.split(":").pop()}`, "json"); if (s && s.status === "approved" && (!best || s.at > best.at)) best = s; }
    return best?.code || null;
  } catch { return null; }
}
async function attachSale(env, s) {
  if (!env.DB) return;
  try {
    await ready(env);
    const email = normEmail(s.email); if (!email) return;
    await env.DB.prepare("UPDATE accounts SET code = ? WHERE email = ? AND (code IS NULL OR code = '')").bind(s.code, email).run();
  } catch (e) { console.error("attach", e); } // never fail the webhook for this
}
// Links: at least a minute apart and at most 10 a day per email (counted on the account row).
async function sendLink(env, a, lang) {
  const day = now().slice(0, 10), count = a.link_day === day ? a.link_count || 0 : 0;
  if (a.last_link && Date.now() - Date.parse(a.last_link) < LINK_GAP_MS) return false;
  if (count >= LINKS_PER_DAY) return false;
  await env.DB.prepare("UPDATE accounts SET link_count = ?, link_day = ?, last_link = ? WHERE id = ?").bind(count + 1, day, now(), a.id).run();
  await env.DB.prepare("DELETE FROM tokens WHERE expires < ?").bind(now()).run();
  const exp = new Date(Date.now() + LINK_HOURS * 3600e3).toISOString();
  // also a 6-digit code to type in the app (an app on the Home Screen doesn't get links opened in it)
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
  await env.DB.prepare("DELETE FROM tokens WHERE token LIKE ?").bind(`c:${a.id}:%`).run(); // one valid code at a time
  await env.DB.prepare("INSERT INTO tokens (token, id, expires) VALUES (?, ?, ?)").bind(`c:${a.id}:${code}`, a.id, exp).run();
  const msg = linkEmailFor(env, "", lang, a.name, code);
  await sendMail(env, { to: a.email, subject: msg.subject, html: msg.html, text: msg.text, idem: `sll-code-${a.id}-${code}` });
  return true;
}
// "Forgot my code": the same limits, kept in KV (the buyer may have no account yet).
async function allowForgot(env, email) {
  const key = `forgot:${email}`, day = now().slice(0, 10);
  const f = (await env.SALES.get(key, "json")) || {};
  const count = f.day === day ? f.n || 0 : 0;
  if (f.at && Date.now() - Date.parse(f.at) < LINK_GAP_MS) return false;
  if (count >= LINKS_PER_DAY) return false;
  await env.SALES.put(key, JSON.stringify({ at: now(), day, n: count + 1 }), { expirationTtl: 2 * 86400 });
  return true;
}
// ---- the "continue where you stopped" email (Portuguese first, like the purchase email) ----
// The "continue where you stopped" email: only a 6-digit code, typed in the app (links open in the browser,
// not in an app installed on the Home Screen, so a code works everywhere). Old links (#/restore/...) still work.
export function linkEmailFor(env, token, lang = "pt", name = "", code = "") {
  const first = String(name || "").trim().split(/\s+/)[0] || "";
  const big = `<p><span style="display:inline-block;font:600 30px/1.2 ui-monospace,Menlo,monospace;letter-spacing:4px;background:#f2f4ff;border-radius:12px;padding:14px 20px">${code.slice(0, 3)} ${code.slice(3)}</span></p>`;
  const pt = `<p>Olá${first ? " " + esc(first) : ""},</p>
<p>Este é o seu código para continuar no <b>Speak Like a Leader</b>:</p>
${big}
<p>Abra o app no celular em que você quer continuar e digite o código em <b>Ajustes → Conta e backup</b> (ou na tela <b>Hoje</b>). Seu progresso volta para esse aparelho.</p>
<p style="font-size:14px;color:#555">O código vale por 24 horas e funciona uma vez. Se você não pediu este e-mail, pode ignorá-lo.</p>`;
  const en = `<p>Hi${first ? " " + esc(first) : ""},</p>
<p>Here is your code to continue <b>Speak Like a Leader</b>:</p>
${big}
<p>Open the app on the phone where you want to continue and type the code in <b>Settings → Account and backup</b> (or on the <b>Today</b> screen). Your progress comes back to that device.</p>
<p style="font-size:14px;color:#555">The code works once, for 24 hours. If you didn't ask for this email, you can ignore it.</p>`;
  const [a, b] = lang === "en" ? [en, pt] : [pt, en];
  const html = `<div style="font:16px/1.55 -apple-system,Segoe UI,Roboto,sans-serif;color:#1a1c24;max-width:560px">
${a}
<hr style="border:none;border-top:1px solid #e5e7ef;margin:24px 0">
${b}
<p style="font-size:14px;color:#555">Dúvidas? / Questions? Reply to this email.<br>Sharp Answers LDA · Portugal</p></div>`;
  const tpt = `Olá${first ? " " + first : ""},\n\nSeu código para continuar no Speak Like a Leader: ${code}\n\nAbra o app no celular em que você quer continuar e digite o código em Ajustes → Conta e backup (ou na tela Hoje). O código vale por 24 horas e funciona uma vez. Se você não pediu este e-mail, pode ignorá-lo.`;
  const ten = `Hi${first ? " " + first : ""},\n\nYour code to continue Speak Like a Leader: ${code}\n\nOpen the app on the phone where you want to continue and type the code in Settings → Account and backup (or on the Today screen). The code works once, for 24 hours. If you didn't ask for this email, you can ignore it.`;
  const text = `${lang === "en" ? ten : tpt}\n\n---\n\n${lang === "en" ? tpt : ten}\n\nSharp Answers LDA · Portugal`;
  const subject = lang === "en" ? `${code} is your Speak Like a Leader code` : `${code} é seu código do Speak Like a Leader`;
  return { subject, html, text, link: "" };
}

export async function cleanUp(env, months = 24) {
  await ready(env);
  const cut = new Date(); cut.setMonth(cut.getMonth() - months);
  const old = (await env.DB.prepare("SELECT a.id FROM accounts a LEFT JOIN progress p ON p.id = a.id WHERE COALESCE(p.updated, a.created) < ?").bind(cut.toISOString()).all()).results || [];
  for (const { id } of old) for (const t of ["keys", "progress", "clips", "tokens", "ranking", "rank_prefs", "reminders", "accounts"]) await env.DB.prepare(`DELETE FROM ${t} WHERE id = ?`).bind(id).run();
  await env.DB.prepare("DELETE FROM tokens WHERE expires < ?").bind(now()).run();
  // weekly rows older than 8 weeks are not shown anywhere: keep only the latest one per account (the start of its next week)
  const keepFrom = weekOf(Date.now() - 56 * 864e5).week;
  await env.DB.prepare("DELETE FROM ranking WHERE week < ? AND week < (SELECT MAX(r2.week) FROM ranking r2 WHERE r2.id = ranking.id)").bind(keepFrom).run();
  return old.length;
}

// =================== weekly ranking ===================
// Every saved backup updates the learner's row for this week: the first save of the week records the
// totals the week starts from (xp_start, talk_start: the last known totals, so everyone starts at 0),
// later saves only move xp / talk. Week points = xp - xp_start, week seconds = talk - talk_start.
// Anti-cheat caps (a learner can only edit numbers on their own phone, so the server keeps them sane):
//   - one save adds at most RANK_JUMP points; anything above is ignored (the start moves up instead)
//   - a week counts at most RANK_PTS_DAY points and RANK_TALK_DAY seconds per day elapsed in the week
//     (Monday = 1 day ... Sunday = 7 days → at most 10,500 points and 21 hours a week)
//   - totals that go down are ignored (unless the course was restarted after the row's last update:
//     then the week starts again from the new totals); negative weekly values count as 0
// Only learners who opted in (rank_prefs.opt_in = 1, with a display name) are listed. Emails and ids never leave.
const RANK_JUMP = 2000, RANK_PTS_DAY = 1500, RANK_TALK_DAY = 3 * 3600, RANK_TOP = 10;
const RANK_TZ = "America/Sao_Paulo";
// The time the ranking uses. env.NOW (ms or ISO text) exists only for tests.
const rankNow = (env) => { const n = env?.NOW; const v = n == null ? NaN : typeof n === "number" ? n : Date.parse(n); return isNaN(v) ? Date.now() : v; };
// → {week: "YYYY-MM-DD" (Monday, São Paulo time), days: 1..7 (days elapsed in the week, today included)}
export function weekOf(ms) {
  const p = {};
  for (const x of new Intl.DateTimeFormat("en-US", { timeZone: RANK_TZ, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" }).formatToParts(new Date(ms))) p[x.type] = x.value;
  const wd = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday);
  const monday = Date.UTC(+p.year, +p.month - 1, +p.day) - wd * 864e5;
  return { week: new Date(monday).toISOString().slice(0, 10), days: wd + 1 };
}
const prevWeek = (week) => new Date(Date.parse(week + "T00:00:00Z") - 7 * 864e5).toISOString().slice(0, 10);
const total = (x) => (typeof x === "number" && isFinite(x) && x > 0 ? Math.floor(x) : 0);
// Display names: 2-24 letters, digits, spaces, dots, hyphens, apostrophes; nothing that looks like an email or a link.
export function rankName(v) {
  const s = String(v ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
  if (s.length < 2 || s.length > 24) return "";
  if (!/^[\p{L}\p{M}\p{N} .'’-]+$/u.test(s) || !/\p{L}/u.test(s)) return "";
  if (/https?|www\.|\.\.|\.(com|net|org|br|io|me|co|app|link|xyz|info|site|ly|gg|tv|pt)\b/i.test(s)) return "";
  return s;
}
async function rankTouch(env, id, data) {
  const DB = env.DB, xp = total(data.xp), talk = total(data.talkSeconds);
  const { week } = weekOf(rankNow(env)), t = new Date(rankNow(env)).toISOString();
  const row = await DB.prepare("SELECT * FROM ranking WHERE week = ? AND id = ?").bind(week, id).first();
  const pref = await DB.prepare("SELECT name FROM rank_prefs WHERE id = ?").bind(id).first();
  if (!row) {
    const prev = await DB.prepare("SELECT xp, talk FROM ranking WHERE id = ? AND week < ? ORDER BY week DESC LIMIT 1").bind(id, week).first();
    // the week starts from the last known totals (or, for a new learner, from now)
    let xs = Math.min(prev ? total(prev.xp) : xp, xp), ts = Math.min(prev ? total(prev.talk) : talk, talk);
    if (xp - xs > RANK_JUMP) xs = xp - RANK_JUMP;
    await DB.prepare("INSERT INTO ranking (week, id, name, xp_start, talk_start, xp, talk, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (week, id) DO NOTHING")
      .bind(week, id, pref?.name || "", xs, ts, xp, talk, t).run();
    return;
  }
  // weekly goal bonuses taken back when the goal was hidden (app: dropGoalBonus): the week's points go down by that much only
  if (xp < row.xp && row.xp - xp <= total(data.goalBonusRemoved)) {
    await DB.prepare("UPDATE ranking SET xp = ?, xp_start = MIN(xp_start, ?), updated = ? WHERE week = ? AND id = ?").bind(xp, xp, t, week, id).run();
    return;
  }
  // the learner restarted the course (changed industry) after this row's last update: their week starts again from the new totals
  if ((xp < row.xp || talk < row.talk) && total(data.restartedAt) > Date.parse(row.updated)) {
    await DB.prepare("UPDATE ranking SET xp_start = 0, talk_start = 0, xp = ?, talk = ?, updated = ? WHERE week = ? AND id = ?").bind(xp, talk, t, week, id).run();
    return;
  }
  const nx = Math.max(xp, row.xp), nt = Math.max(talk, row.talk);
  if (nx === row.xp && nt === row.talk) return;
  const skip = Math.max(0, nx - row.xp - RANK_JUMP); // an absurd jump: only RANK_JUMP of it counts
  await DB.prepare("UPDATE ranking SET xp = ?, talk = ?, xp_start = xp_start + ?, updated = ? WHERE week = ? AND id = ?")
    .bind(nx, nt, skip, t, week, id).run();
}
// SQL for the capped weekly values (days is an integer we computed, safe to inline)
const ptsSQL = (days) => `MIN(MAX(r.xp - r.xp_start, 0), ${RANK_PTS_DAY * days})`;
const secSQL = (days) => `MIN(MAX(r.talk - r.talk_start, 0), ${RANK_TALK_DAY * days})`;
const mins = (sec) => Math.round(sec / 60);
// Where an account stands in a week (among opted-in learners): → {rank|null, val, pts, sec, row}
async function rankPlace(env, week, days, id, by) {
  const P = ptsSQL(days), T = secSQL(days), V = by === "minutes" ? T : P;
  const r = await env.DB.prepare(`SELECT ${P} AS pts, ${T} AS sec, ${V} AS val, r.updated FROM ranking r WHERE r.week = ? AND r.id = ?`).bind(week, id).first();
  if (!r) return { rank: null, val: 0, pts: 0, sec: 0 };
  const pref = await env.DB.prepare("SELECT opt_in FROM rank_prefs WHERE id = ?").bind(id).first();
  const listed = !!pref?.opt_in && (by === "minutes" ? mins(r.sec) > 0 : r.pts > 0);
  if (!listed) return { rank: null, val: r.val, pts: r.pts, sec: r.sec };
  const above = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ranking r JOIN rank_prefs p ON p.id = r.id AND p.opt_in = 1 WHERE r.week = ? AND r.id <> ? AND (${V} > ? OR (${V} = ? AND r.updated < ?))`)
    .bind(week, id, r.val, r.val, r.updated).first();
  return { rank: (above?.n || 0) + 1, val: r.val, pts: r.pts, sec: r.sec, updated: r.updated };
}
async function rankGet(req, env, by) {
  await ready(env);
  by = by === "minutes" ? "minutes" : "points";
  const DB = env.DB, { week, days } = weekOf(rankNow(env));
  const P = ptsSQL(days), T = secSQL(days), V = by === "minutes" ? T : P;
  const min = by === "minutes" ? 30 : 1; // a row needs at least 1 point (or 1 rounded minute)
  const rows = (await DB.prepare(`SELECT r.id, p.name, ${P} AS pts, ${T} AS sec FROM ranking r JOIN rank_prefs p ON p.id = r.id AND p.opt_in = 1 WHERE r.week = ? AND ${V} >= ? ORDER BY ${V} DESC, r.updated ASC LIMIT ${RANK_TOP}`)
    .bind(week, min).all()).results || [];
  const me = await auth(req, env);
  const top = rows.map((r) => ({ name: r.name, points: r.pts, minutes: mins(r.sec), ...(me && r.id === me.id ? { me: true } : {}) }));
  const out = { week, by, days, top };
  if (!me) return json(out, 200, { ...cors(), "cache-control": "public, max-age=60" });
  const pref = await DB.prepare("SELECT name, opt_in FROM rank_prefs WHERE id = ?").bind(me.id).first();
  const pl = await rankPlace(env, week, days, me.id, by);
  let next = null;
  if (pl.rank > 1) {
    const n = await DB.prepare(`SELECT p.name, ${V} AS val FROM ranking r JOIN rank_prefs p ON p.id = r.id AND p.opt_in = 1 WHERE r.week = ? AND r.id <> ? AND (${V} > ? OR (${V} = ? AND r.updated < ?)) ORDER BY ${V} ASC, r.updated DESC LIMIT 1`)
      .bind(week, me.id, pl.val, pl.val, pl.updated).first();
    // the gap to pass them: points, or whole minutes
    if (n) next = { name: n.name, gap: by === "minutes" ? Math.max(1, Math.ceil((n.val - pl.val + 1) / 60)) : n.val - pl.val + 1 };
  }
  // past weeks: last week's place and the medals (top 3 by points) of the last 12 weeks the learner took part in
  let last = null; const medals = [];
  if (pref?.opt_in) {
    const weeks = (await DB.prepare("SELECT week FROM ranking WHERE id = ? AND week < ? ORDER BY week DESC LIMIT 12").bind(me.id, week).all()).results || [];
    for (const { week: w } of weeks) {
      const p = await rankPlace(env, w, 7, me.id, "points");
      if (w === prevWeek(week) && p.rank) last = { rank: p.rank, points: p.pts };
      if (p.rank && p.rank <= 3) medals.push({ week: w, rank: p.rank, points: p.pts });
    }
  }
  out.me = { rank: pl.rank, points: pl.pts, minutes: mins(pl.sec), on: !!pref?.opt_in, name: pref?.name || "", next, last, medals };
  return json(out, 200, { ...cors(), "cache-control": "private, no-store" });
}

// =================== owner notifications (NOTIFY_EMAIL) ===================
// a counter in the launch numbers, from the server side (sales and refunds)
async function bump(env, name) {
  if (!env.DB) return;
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS events (day TEXT, name TEXT, n INTEGER, PRIMARY KEY (day, name))").run();
    await env.DB.prepare("INSERT INTO events (day, name, n) VALUES (?, ?, 1) ON CONFLICT (day, name) DO UPDATE SET n = n + 1").bind(now().slice(0, 10), name).run();
  } catch (e) { console.error(e); }
}
const INDUSTRY_PT = { general: "Geral", tech: "Tecnologia", sales: "Vendas", marketing: "Marketing", finance: "Finanças", hr: "RH", ops: "Operações", health: "Saúde", food: "Alimentação" };
const EVENT_PT = { page_visit: "Visitas à página do curso", page_buy: "Tocaram em Comprar na página do curso", first_open: "Abriram o app", welcome_done: "Terminaram a página de boas-vindas", welcome_skip_steps: "Começaram sem baixar o modelo", day1_start: "Começaram o Dia 1", day1_done: "Concluíram o Dia 1", day2_done: "Concluíram o Dia 2", day3_done: "Concluíram o Dia 3 (fim do grátis)", unlock_view: "Viram a tela de compra", buy_click: "Tocaram em Comprar", code_ok: "Ativaram um código", installed: "Instalaram na Tela de Início", sale: "Vendas", refund: "Reembolsos", waitlist_traveler: "Lista de espera: Traveler" };
const mailBox = (title, rows) => `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0F1222">
  <h2 style="margin:0 0 16px;font-size:20px">${title}</h2><table style="border-collapse:collapse;width:100%;font-size:15px">${rows}</table>
  <p style="color:#6B7280;font-size:12px;margin-top:24px">Speak Like a Leader · aviso para o dono do curso</p></div>`;
const mailRow = (k, v) => `<tr><td style="padding:8px 0;border-bottom:1px solid #EEF0F4;color:#6B7280">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #EEF0F4;text-align:right;font-weight:600">${esc(v)}</td></tr>`;

// one email per new learner (welcome page done), while NOTIFY_EACH isn't "0"
async function notifyNew(env, a) {
  if (!env.NOTIFY_EMAIL || String(env.NOTIFY_EACH) === "0" || !env.RESEND_KEY) return;
  const name = String(a.name || "").trim() || "(sem nome)";
  const area = INDUSTRY_PT[a.industry] || a.industry || "não informada";
  const rows = [["Nome", name], ["E-mail", a.email], ["Área", area], ["Idioma do app", a.lang === "en" ? "Inglês" : "Português"], ["Dicas semanais", a.marketing ? "Sim" : "Não"]];
  await sendMail(env, {
    to: env.NOTIFY_EMAIL, subject: `Novo aluno: ${name} · ${area}`, idem: `new-${a.email}`,
    html: mailBox("Novo aluno no Speak Like a Leader", rows.map(([k, v]) => mailRow(k, v)).join("")),
    text: "Novo aluno no Speak Like a Leader\n\n" + rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
  });
}

// every night (cron): what happened the day before (UTC). Sent only when something happened.
export async function dailySummary(env, day = new Date(Date.now() - 864e5).toISOString().slice(0, 10)) {
  if (!env.NOTIFY_EMAIL || !env.RESEND_KEY || !env.DB) return null;
  await ready(env);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS events (day TEXT, name TEXT, n INTEGER, PRIMARY KEY (day, name))").run();
  const next = new Date(Date.parse(day) + 864e5).toISOString().slice(0, 10);
  const people = (await env.DB.prepare("SELECT name, email, marketing FROM accounts WHERE created >= ? AND created < ? ORDER BY created").bind(day, next).all()).results || [];
  const all = (await env.DB.prepare("SELECT name, n FROM events WHERE day = ? ORDER BY name").bind(day).all()).results || [];
  // "<step>_from_<label>" repeats people already in the totals (js/count.js): one line for the visits, the rest is on the leads page
  const evs = all.filter((e) => !e.name.includes("_from_")), links = all.filter((e) => e.name.startsWith("page_visit_from_")).sort((a, b) => b.n - a.n).map((e) => `${e.name.slice(16)} ${e.n}`).join(" · ");
  const total = (await env.DB.prepare("SELECT COUNT(*) AS n FROM accounts").first())?.n || 0;
  if (!people.length && !evs.length) return null;
  const order = Object.keys(EVENT_PT), ev = [...evs].sort((a, b) => ((order.indexOf(a.name) + 1) || 99) - ((order.indexOf(b.name) + 1) || 99));
  const limit = Number(env.PROMO_LIMIT) || 50, sold = Number(await env.SALES?.get("promo_sold")) || 0;
  const [y, m, d] = day.split("-");
  const rows = [mailRow("Novos alunos", people.length), mailRow("Alunos no total", total)]
    .concat(ev.map((e) => mailRow(EVENT_PT[e.name] || e.name, e.n)))
    .concat(links ? [mailRow("Visitas por link", links)] : [])
    .concat(env.SALES ? [mailRow("Vagas do preço de lançamento", `restam ${Math.max(0, limit - sold)} de ${limit}`)] : []);
  const list = people.length ? `<h3 style="font-size:16px;margin:24px 0 8px">Quem chegou</h3><ul style="padding-left:18px;margin:0;font-size:15px;line-height:1.6">${people.map((p) => `<li>${esc(p.name || "(sem nome)")} · ${esc(p.email)}${p.marketing ? " · dicas" : ""}</li>`).join("")}</ul>` : "";
  const html = mailBox(`Resumo de ${d}/${m}/${y}`, rows.join("")).replace("</table>", "</table>" + list);
  const text = `Resumo de ${d}/${m}/${y}\n\nNovos alunos: ${people.length}\nAlunos no total: ${total}\n` + ev.map((e) => `${EVENT_PT[e.name] || e.name}: ${e.n}`).join("\n") + (links ? `\nVisitas por link: ${links}` : "") + (people.length ? "\n\nQuem chegou:\n" + people.map((p) => `- ${p.name || "(sem nome)"} · ${p.email}`).join("\n") : "");
  await sendMail(env, { to: env.NOTIFY_EMAIL, subject: `Resumo de ontem: ${people.length} ${people.length === 1 ? "novo aluno" : "novos alunos"}`, html, text, idem: `summary-${day}` });
  return { people: people.length, events: evs.length };
}

// =================== daily practice reminders ===================
// Each learner who turns it on picks a time; every 15 minutes the cron looks for reminders whose time has come in
// the learner's own time zone, and sends one (a phone notification or an email) only if they haven't practised
// that day and haven't had one that day. Practised = finished a day or a Listen episode (progress.lastDay).
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(s).length + 3) % 4)), (c) => c.charCodeAt(0));
const cat = (...a) => { const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of a) { out.set(x, o); o += x.length; } return out; };
const enc = (t) => new TextEncoder().encode(t);
async function hmacRaw(key, data) { const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", k, data)); }
async function offSig(env, id) { return b64u((await hmacRaw(enc(env.CODE_SECRET || env.ADMIN_KEY || "sll"), enc("reminder-off:" + id))).slice(0, 16)); }
// The VAPID key pair (identifies this server to Apple, Google and Mozilla push services). Made once, kept in D1.
async function vapid(env) {
  let row = await env.DB.prepare("SELECT v FROM settings WHERE k = 'vapid'").first();
  if (!row) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey), pub = b64u(await crypto.subtle.exportKey("raw", kp.publicKey));
    await env.DB.prepare("INSERT OR IGNORE INTO settings (k, v) VALUES ('vapid', ?)").bind(JSON.stringify({ jwk, pub })).run();
    row = await env.DB.prepare("SELECT v FROM settings WHERE k = 'vapid'").first();
  }
  return JSON.parse(row.v);
}
// Web Push (RFC 8291 encryption, RFC 8292 VAPID), with the Web Crypto API only.
// The answer of the last phone notification (Apple's / Google's push service), shown in Settings after a test
async function notePush(env, id, o) {
  try { await env.DB.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES (?, ?)").bind("push:" + id, JSON.stringify({ ...o, at: new Date().toISOString() })).run(); } catch {}
}
export async function webPush(env, sub, payload, ttl = 4 * 3600) {
  const v = await vapid(env), endpoint = new URL(sub.endpoint);
  const key = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64u(enc(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64u(enc(JSON.stringify({ aud: endpoint.origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "mailto:support@sharp-answers.com" })));
  const sig = b64u(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc(head + "." + claims)));
  // encrypt the message for this phone
  const uaPub = unb64u(sub.keys.p256dh), authSecret = unb64u(sub.keys.auth);
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, eph.privateKey, 256));
  const prkKey = await hmacRaw(authSecret, shared);
  const ikm = await hmacRaw(prkKey, cat(enc("WebPush: info\0"), uaPub, asPub, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmacRaw(salt, ikm);
  const cek = (await hmacRaw(prk, cat(enc("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmacRaw(prk, cat(enc("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, cat(enc(JSON.stringify(payload)), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // record size 4096
  const bodyBytes = cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
  return fetch(sub.endpoint, { method: "POST", headers: { authorization: `vapid t=${head}.${claims}.${sig}, k=${v.pub}`, "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: String(ttl), urgency: "normal" }, body: bodyBytes });
}
// The learner's local date and time in their time zone → {date: "Tue Dec 22 2026" (like the app's lastDay), mins}
function localNow(tz, t = Date.now()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  const d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
  return { date: new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).toDateString(), mins: +p.hour * 60 + +p.minute };
}
function reminderText(lang, first, streak) {
  const pt = lang !== "en";
  const title = pt ? "Hora do seu treino de inglês" : "Time for your English practice";
  const keep = streak >= 2 ? (pt ? ` Mantenha sua sequência de ${streak} dias 🔥` : ` Keep your ${streak}-day streak going 🔥`) : "";
  const body = (pt ? `${first ? first + ", s" : "S"}eu treino de hoje leva uns 15 minutos falando em voz alta.` : `${first ? first + ", y" : "Y"}our practice today takes about 15 minutes of speaking out loud.`) + keep;
  return { title, body };
}
async function remindOne(env, r, acc, { test = false, t: at = Date.now(), only = null } = {}) {
  let data = {};
  try { const p = await env.DB.prepare("SELECT data FROM progress WHERE id = ?").bind(r.id).first(); if (p?.data) data = (await unpack(p.data)) || {}; } catch {}
  const first = String(data?.profile?.name || acc?.name || "").trim().split(/\s+/)[0].slice(0, 30);
  const alive = data?.lastDay === localNow(r.tz || "UTC", at - 864e5).date; // a streak counts only if they practiced yesterday
  const t = reminderText(r.lang, first, alive ? data?.streak || 0 : 0);
  const app = env.APP_URL || "https://speak.sharp-answers.com/";
  // channel: "push", "email" or "both" (both are sent; one failing doesn't stop the other)
  const doPush = (only || "push") === "push" && (r.channel === "push" || r.channel === "both"), doEmail = (only || "email") === "email" && (r.channel === "email" || r.channel === "both");
  const errs = []; let sentAny = false;
  if (doPush) try {
    if (!r.sub) throw new Error("no subscription");
    const res = await webPush(env, JSON.parse(r.sub), { title: t.title, body: t.body, url: app + "#/", tag: "daily" });
    const detail = res.ok ? "" : (await res.text().catch(() => "")).slice(0, 120);
    await notePush(env, r.id, { ok: res.ok, status: res.status, detail, host: new URL(JSON.parse(r.sub).endpoint).host, test: !!test });
    if (res.status === 404 || res.status === 410) { await env.DB.prepare("UPDATE reminders SET sub = NULL WHERE id = ?").bind(r.id).run(); throw new Error("subscription gone"); }
    if (!res.ok) throw new Error(`push ${res.status} ${detail.slice(0, 80)}`);
    sentAny = true;
  } catch (e) { errs.push(e); if (!/^push \d|subscription gone/.test(e?.message || "")) await notePush(env, r.id, { ok: false, status: 0, detail: String(e?.message || e).slice(0, 120), test: !!test }); }
  if (doEmail) try {
    if (!env.RESEND_KEY || !acc?.email) throw new Error("no email");
    const origin = (await env.DB.prepare("SELECT v FROM settings WHERE k = 'origin'").first())?.v || "";
    const off = `${origin}/reminder/off?id=${encodeURIComponent(r.id)}&s=${await offSig(env, r.id)}`;
    const pt = r.lang !== "en";
    const btn = `<a href="${esc(app)}#/" style="display:inline-block;background:#3b5bfd;color:#fff;text-decoration:none;font-weight:600;padding:14px 22px;border-radius:12px">${pt ? "Treinar agora" : "Practice now"}</a>`;
    const offLine = origin ? `<a href="${esc(off)}" style="color:#777">${pt ? "Desligar estes lembretes" : "Turn off these reminders"}</a>` : (pt ? "Para desligar: Ajustes → Lembrete diário, no app." : "To turn off: Settings → Daily reminder, in the app.");
    const html = `<div style="font:16px/1.55 -apple-system,Segoe UI,Roboto,sans-serif;color:#1a1c24;max-width:560px"><p>${esc(t.body)}</p><p>${btn}</p><p style="font-size:13px;color:#777">${offLine}</p></div>`;
    await sendMail(env, { to: acc.email, subject: t.title, html, text: `${t.body}\n\n${app}#/`, idem: test ? undefined : `sll-rem-${r.id}-${localNow(r.tz || "UTC", at).date}` });
    sentAny = true;
  } catch (e) { errs.push(e); }
  if (!sentAny && errs.length) throw errs[0];
  return sentAny;
}
export async function sendReminders(env, t = Date.now()) {
  await ready(env);
  const rows = (await env.DB.prepare("SELECT r.*, a.email, a.name FROM reminders r JOIN accounts a ON a.id = r.id WHERE r.on_ = 1").all()).results || [];
  let sent = 0;
  for (const r of rows) {
    const ln = localNow(r.tz || "UTC", t), [h, m] = String(r.time || "19:00").split(":").map(Number), at = h * 60 + m;
    if (r.last_sent === ln.date || ln.mins < at || ln.mins > at + 180) continue; // its time, or up to 3 hours late (a missed cron)
    let practised = false;
    try {
      const p = await env.DB.prepare("SELECT data FROM progress WHERE id = ?").bind(r.id).first();
      const d = (p?.data ? await unpack(p.data) : null) || {};
      practised = [d.lastDay, ...Object.values(d.parked || {}).map((x) => x?.lastDay)].includes(ln.date);
    } catch {}
    await env.DB.prepare("UPDATE reminders SET last_sent = ? WHERE id = ?").bind(ln.date, r.id).run(); // once a day, sent or not
    if (practised) continue;
    try { await remindOne(env, r, r, { t }); sent++; } catch (e) { console.error("reminder", r.id, e?.message); }
  }
  return sent;
}
