// Speak Like a Leader: access codes for Hotmart buyers (Cloudflare Worker, one file).
//
// Hotmart calls POST /hotmart after each sale (webhook, version 2.0.0):
//   purchase approved / complete      → make the buyer's own code and email it (PT + EN)
//   refund / chargeback / cancel      → block that code (the app checks GET /revoked)
// GET  /revoked                       → codes that were refunded (the app downloads this)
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
//   KV binding  SALES (a KV namespace)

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
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, "");
    if (req.method === "OPTIONS") return new Response(null, { headers: cors() });
    if (path === "/revoked" && req.method === "GET") {
      const list = (await env.SALES.get("revoked", "json")) || [];
      return json({ codes: list }, 200, { ...cors(), "cache-control": "public, max-age=600" });
    }
    if (path === "/hotmart" && req.method === "POST") return hotmart(req, env);
    if (path.startsWith("/admin/")) {
      if (!env.ADMIN_KEY || req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json({ error: "forbidden" }, 403);
      if (path === "/admin/find") return json(await find(env, url.searchParams.get("q") || ""));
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
const cors = () => ({ "access-control-allow-origin": "*", "access-control-allow-methods": "GET", "access-control-allow-headers": "content-type" });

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
    await save(env, s);
    return json({ ok: true, code: s.code });
  }
  if (REVOKE.has(ev)) {
    if (!s) s = { transaction: t, email: d.buyer?.email || "", name: d.buyer?.name || "", code: await codeFor(env.CODE_SECRET, t), at: new Date().toISOString() };
    s.status = "revoked"; s.revokedAt = new Date().toISOString(); s.reason = ev;
    await save(env, s);
    const list = (await env.SALES.get("revoked", "json")) || [];
    if (!list.includes(s.code)) { list.push(s.code); await env.SALES.put("revoked", JSON.stringify(list)); }
    return json({ ok: true, revoked: s.code });
  }
  return json({ ignored: ev });
}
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
<p style="font-size:14px;color:#555">No iPhone, se você já instalou o app na tela de início e ele continuar bloqueado: abra o app, toque em <b>Unlock the full course</b> e digite o código. Guarde este email: o código também serve para um celular novo.</p>
<hr style="border:none;border-top:1px solid #e5e7ef;margin:24px 0">
<p>Hi${first ? " " + esc(first) : ""},</p>
<p>Thank you for buying <b>Speak Like a Leader</b>! Here is your personal access code: <b>${esc(s.code)}</b></p>
<p>${btn("Unlock the full course")}</p>
<p style="font-size:14px;color:#555">On iPhone, if the app is already on your Home Screen and still shows locked: open it, tap <b>Unlock the full course</b> and type the code. Keep this email: the code also works on a new phone.</p>
<p style="font-size:14px;color:#555">Dúvidas? / Questions? Reply to this email.<br>Sharp Answers LDA · Portugal</p></div>`;
  const text = `Olá${first ? " " + first : ""},\n\nObrigado pela compra do Speak Like a Leader! Seu código de acesso pessoal: ${s.code}\nLiberar o curso: ${link}\n\nNo iPhone, se o app já está na tela de início e continua bloqueado: abra o app, toque em "Unlock the full course" e digite o código. Guarde este email.\n\n---\n\nHi${first ? " " + first : ""},\n\nThank you for buying Speak Like a Leader! Your personal access code: ${s.code}\nUnlock the course: ${link}\n\nOn iPhone, if the app is already on your Home Screen and still shows locked: open it, tap "Unlock the full course" and type the code. Keep this email.\n\nSharp Answers LDA · Portugal`;
  return { subject: "Seu acesso ao Speak Like a Leader · Your access code", html, text, link };
}
async function sendCode(env, s) {
  const m = emailFor(env, s);
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_KEY}`, "content-type": "application/json", "idempotency-key": `sll-${s.transaction}-${s.sentAt ? Date.now() : "first"}` },
    body: JSON.stringify({ from: env.FROM || "Speak Like a Leader <support@sharp-answers.com>", to: [s.email], reply_to: "support@sharp-answers.com", subject: m.subject, html: m.html, text: m.text }),
  });
  if (!r.ok) throw new Error(`email failed: ${r.status} ${await r.text()}`); // Hotmart retries the webhook later
}
