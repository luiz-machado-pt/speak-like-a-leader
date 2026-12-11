// Speak Like a Leader: access codes for Hotmart buyers (Cloudflare Worker, one file).
//
// Hotmart calls POST /hotmart after each sale (webhook, version 2.0.0):
//   purchase approved / complete      → make the buyer's own code and email it (PT + EN)
//   refund / chargeback / cancel      → block that code (the app checks GET /revoked)
// GET  /revoked                       → codes that were refunded (the app downloads this)
// /acct/...                           → learner accounts and the online backup of progress (see below)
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
//   APP_URL     e.g. "https://luiz-machado-pt.github.io/speak-like-a-leader/"
//   PRODUCT_ID  optional: only sales of this Hotmart product id make codes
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
  async scheduled(event, env) { if (env.DB) await cleanUp(env); },
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, "");
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors() });
    if (path.startsWith("/acct")) {
      if (!env.DB) return json({ error: "backup not set up" }, 503, cors());
      try { return await acct(req, env, path); }
      catch (e) { console.error(e); return json({ error: "server" }, 500, cors()); }
    }
    // Launch numbers: anonymous counters per day (no IDs, no IP, no personal data).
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
      if (!env.ADMIN_KEY || req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json({ error: "forbidden" }, 403);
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
        return json({ since, totals, rows });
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
const cors = () => ({ "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS", "access-control-allow-headers": "authorization,content-type,if-match", "access-control-max-age": "86400" });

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
    if (!s.counted) { s.counted = true; await promoCount(env, +1); } // launch places (first PROMO_LIMIT buyers)
    await save(env, s);
    await attachSale(env, s); // a learner who already has an account is unlocked on their next sync
    return json({ ok: true, code: s.code });
  }
  if (REVOKE.has(ev)) {
    if (!s) s = { transaction: t, email: d.buyer?.email || "", name: d.buyer?.name || "", code: await codeFor(env.CODE_SECRET, t), at: new Date().toISOString() };
    s.status = "revoked"; s.revokedAt = new Date().toISOString(); s.reason = ev;
    if (s.counted) { s.counted = false; await promoCount(env, -1); } // a refund frees a launch place
    await save(env, s);
    const list = (await env.SALES.get("revoked", "json")) || [];
    if (!list.includes(s.code)) { list.push(s.code); await env.SALES.put("revoked", JSON.stringify(list)); }
    if (env.DB) { try { await ready(env); await env.DB.prepare("UPDATE accounts SET code = NULL WHERE code = ?").bind(s.code).run(); } catch (e) { console.error(e); } }
    return json({ ok: true, revoked: s.code });
  }
  return json({ ignored: ev });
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
  const app = env.APP_URL || "https://luiz-machado-pt.github.io/speak-like-a-leader/";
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
  "CREATE INDEX IF NOT EXISTS keys_id ON keys (id)",
  "CREATE INDEX IF NOT EXISTS accounts_code ON accounts (code)",
];
let schemaReady = null;
function ready(env) {
  if (!schemaReady) schemaReady = (async () => { for (const q of SCHEMA) await env.DB.prepare(q).run(); })().catch((e) => { schemaReady = null; throw e; });
  return schemaReady;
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

async function acct(req, env, path) {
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
      return ok({ sk, code: acc?.code || null });
    }
    if (path === "/acct/link" && m === "POST") {
      const b = await body(), email = normEmail(b.email);
      const a = email && (await DB.prepare("SELECT * FROM accounts WHERE email = ?").bind(email).first());
      if (a) await sendLink(env, a, lng(b.lang));
      return ok({ ok: true }); // the same answer either way: nobody can test which emails have accounts
    }
    if (path === "/acct/claim" && m === "POST") {
      const b = await body(), token = String(b.token || "");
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
      return ok({ data: p ? JSON.parse(p.data) : null, rev: p?.rev || 0, updated: p?.updated || null, code: me.code || null, email: me.email, marketing: !!me.marketing });
    }
    if (path === "/acct/progress" && m === "PUT") {
      const len = +req.headers.get("content-length") || 0;
      if (len > MAX_PROGRESS) return ok({ error: "too big" }, 413);
      const text = await req.text();
      if (text.length > MAX_PROGRESS) return ok({ error: "too big" }, 413);
      let data; try { data = JSON.parse(text).data; } catch {}
      if (!data || typeof data !== "object" || Array.isArray(data)) return ok({ error: "data" }, 400);
      const want = parseInt(req.headers.get("if-match") || "0", 10) || 0, doc = JSON.stringify(data), t = now();
      // only one writer wins: the row changes only if its rev is still the one this device saw
      const r = want === 0
        ? await DB.prepare("INSERT INTO progress (id, data, rev, updated) VALUES (?, ?, 1, ?) ON CONFLICT (id) DO NOTHING").bind(me.id, doc, t).run()
        : await DB.prepare("UPDATE progress SET data = ?, rev = rev + 1, updated = ? WHERE id = ? AND rev = ?").bind(doc, t, me.id, want).run();
      if (!r.meta?.changes) {
        const p = await DB.prepare("SELECT data, rev FROM progress WHERE id = ?").bind(me.id).first();
        return ok({ error: "conflict", rev: p?.rev || 0, data: p ? JSON.parse(p.data) : null }, 409);
      }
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
    if (path === "/acct" && m === "DELETE") {
      await DB.prepare("UPDATE accounts SET marketing = 0 WHERE id = ?").bind(me.id).run();
      for (const t of ["keys", "progress", "clips", "tokens", "accounts"]) await DB.prepare(`DELETE FROM ${t} WHERE id = ?`).bind(me.id).run();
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
  return { sk: await newKey(env, a.id), email: a.email, code: a.code || null, name: a.name || "", marketing: !!a.marketing, clips, progress: { data: p ? JSON.parse(p.data) : null, rev: p?.rev || 0 } };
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
  const token = randomKey(24);
  await env.DB.prepare("INSERT INTO tokens (token, id, expires) VALUES (?, ?, ?)").bind(token, a.id, new Date(Date.now() + LINK_HOURS * 3600e3).toISOString()).run();
  const msg = linkEmailFor(env, token, lang, a.name);
  await sendMail(env, { to: a.email, subject: msg.subject, html: msg.html, text: msg.text, idem: `sll-link-${token}` });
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
export function linkEmailFor(env, token, lang = "pt", name = "") {
  const app = env.APP_URL || "https://luiz-machado-pt.github.io/speak-like-a-leader/";
  const link = `${app}#/restore/${token}`;
  const first = String(name || "").trim().split(/\s+/)[0] || "";
  const btn = (t) => `<a href="${esc(link)}" style="display:inline-block;background:#3b5bfd;color:#fff;text-decoration:none;font-weight:600;padding:14px 22px;border-radius:12px">${t}</a>`;
  const pt = `<p>Olá${first ? " " + esc(first) : ""},</p>
<p>Toque no botão abaixo <b>no celular em que você quer continuar</b>. Seu progresso no <b>Speak Like a Leader</b> volta para esse aparelho.</p>
<p>${btn("Continuar de onde parei")}</p>
<p style="font-size:14px;color:#555">O link vale por 24 horas e funciona uma vez. Se você não pediu este e-mail, pode ignorá-lo.</p>`;
  const en = `<p>Hi${first ? " " + esc(first) : ""},</p>
<p>Tap the button below <b>on the phone where you want to continue</b>. Your <b>Speak Like a Leader</b> progress comes back to that device.</p>
<p>${btn("Continue where I stopped")}</p>
<p style="font-size:14px;color:#555">The link works once, for 24 hours. If you didn't ask for this email, you can ignore it.</p>`;
  const [a, b] = lang === "en" ? [en, pt] : [pt, en];
  const html = `<div style="font:16px/1.55 -apple-system,Segoe UI,Roboto,sans-serif;color:#1a1c24;max-width:560px">
${a}
<hr style="border:none;border-top:1px solid #e5e7ef;margin:24px 0">
${b}
<p style="font-size:14px;color:#555">Dúvidas? / Questions? Reply to this email.<br>Sharp Answers LDA · Portugal</p></div>`;
  const tpt = `Olá${first ? " " + first : ""},\n\nAbra este link no celular em que você quer continuar. Seu progresso no Speak Like a Leader volta para esse aparelho:\n${link}\n\nO link vale por 24 horas e funciona uma vez. Se você não pediu este e-mail, pode ignorá-lo.`;
  const ten = `Hi${first ? " " + first : ""},\n\nOpen this link on the phone where you want to continue. Your Speak Like a Leader progress comes back to that device:\n${link}\n\nThe link works once, for 24 hours. If you didn't ask for this email, you can ignore it.`;
  const text = `${lang === "en" ? ten : tpt}\n\n---\n\n${lang === "en" ? tpt : ten}\n\nSharp Answers LDA · Portugal`;
  const subject = lang === "en" ? "Your link to continue Speak Like a Leader" : "Seu link para continuar no Speak Like a Leader";
  return { subject, html, text, link };
}

export async function cleanUp(env, months = 24) {
  await ready(env);
  const cut = new Date(); cut.setMonth(cut.getMonth() - months);
  const old = (await env.DB.prepare("SELECT a.id FROM accounts a LEFT JOIN progress p ON p.id = a.id WHERE COALESCE(p.updated, a.created) < ?").bind(cut.toISOString()).all()).results || [];
  for (const { id } of old) for (const t of ["keys", "progress", "clips", "tokens", "accounts"]) await env.DB.prepare(`DELETE FROM ${t} WHERE id = ?`).bind(id).run();
  await env.DB.prepare("DELETE FROM tokens WHERE expires < ?").bind(now()).run();
  return old.length;
}
