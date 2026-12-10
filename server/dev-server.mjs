// Local copy of the code service, for testing the app's backup on a computer. Not deployed.
// D1 is replaced by an SQLite file (node:sqlite, Node 22+), KV by a JSON file, and emails are not
// sent: they are printed and appended to a log file (so you can open the magic links by hand).
//
//   node server/dev-server.mjs                 → http://localhost:8787  (data in /tmp/sll-dev)
//   PORT=8788 DATA=/some/dir node server/dev-server.mjs
//
// Then, in the app's browser console: localStorage["sll.devserver"] = "http://localhost:8787"; location.reload()
// Fake a Hotmart sale (HOTTOK is "dev"):
//   curl -X POST localhost:8787/hotmart -H 'content-type: application/json' \
//     -d '{"hottok":"dev","event":"PURCHASE_APPROVED","data":{"buyer":{"email":"ana@example.com","name":"Ana"},"purchase":{"transaction":"HP1"}}}'
import { DatabaseSync } from "node:sqlite";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import worker from "./worker.js";

// D1-like wrapper: env.DB.prepare(sql).bind(...).first() / .all() / .run(), env.DB.batch([...])
export function d1(file = ":memory:") {
  const db = new DatabaseSync(file);
  const fix = (v) => (v instanceof ArrayBuffer ? new Uint8Array(v) : v === undefined ? null : typeof v === "boolean" ? (v ? 1 : 0) : v);
  const plain = (r) => (r ? { ...r } : null);
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a.map(fix)),
    first: async (col) => { const r = plain(db.prepare(sql).get(...args)); return col ? r?.[col] ?? null : r; },
    all: async () => ({ results: db.prepare(sql).all(...args).map(plain), success: true }),
    run: async () => { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
  });
  return { prepare: (sql) => stmt(sql), batch: async (list) => Promise.all(list.map((s) => s.run())), exec: async (sql) => db.exec(sql), raw: db };
}
// KV-like wrapper over a Map (optionally saved to a JSON file)
export function kv(file) {
  const m = new Map(file && fs.existsSync(file) ? Object.entries(JSON.parse(fs.readFileSync(file, "utf8"))) : []);
  const flush = () => file && fs.writeFileSync(file, JSON.stringify(Object.fromEntries(m)));
  return {
    map: m,
    get: async (k, t) => { const v = m.get(k); return v == null ? null : t === "json" ? JSON.parse(v) : v; },
    put: async (k, v) => { m.set(k, v); flush(); },
    delete: async (k) => { m.delete(k); flush(); },
    list: async ({ prefix = "" } = {}) => ({ keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) }),
  };
}
// Resend stub: every email goes to `sent` (and to the log file); other fetches pass through.
export function stubEmail(sent, logFile) {
  const real = globalThis.fetch;
  globalThis.fetch = async (u, o) => {
    if (String(u).startsWith("https://api.resend.com/")) {
      const mail = JSON.parse(o.body);
      sent.push(mail);
      const link = (mail.text.match(/https?:\S+#\/(restore|unlock)\/\S+/) || [])[0] || "";
      if (logFile) fs.appendFileSync(logFile, JSON.stringify({ at: new Date().toISOString(), to: mail.to[0], subject: mail.subject, link }) + "\n");
      if (!process.env.QUIET) console.log(`[email] to ${mail.to[0]} · ${mail.subject}${link ? " · " + link : ""}`);
      return new Response(JSON.stringify({ id: "dev" }), { status: 200 });
    }
    return real(u, o);
  };
}
export function makeEnv({ dir, appUrl } = {}) {
  return {
    DB: d1(dir ? path.join(dir, "d1.sqlite") : ":memory:"),
    SALES: kv(dir ? path.join(dir, "kv.json") : null),
    HOTTOK: "dev", CODE_SECRET: "dev-secret", ADMIN_KEY: "dev-admin", RESEND_KEY: "re_dev",
    FROM: "Speak Like a Leader <support@sharp-answers.com>",
    APP_URL: appUrl || "http://localhost:8765/",
  };
}
// Serve worker.fetch over plain HTTP.
export function serve(env, port = 8787) {
  const server = http.createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const r = new Request(`http://localhost:${port}${req.url}`, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : body });
    let out;
    try { out = await worker.fetch(r, env); } catch (e) { console.error(e); out = new Response("error", { status: 500 }); }
    res.writeHead(out.status, Object.fromEntries(out.headers));
    res.end(Buffer.from(await out.arrayBuffer()));
  });
  return new Promise((ok) => server.listen(port, () => ok(server)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const dir = process.env.DATA || "/tmp/sll-dev";
  fs.mkdirSync(dir, { recursive: true });
  const port = +process.env.PORT || 8787;
  stubEmail([], process.env.EMAIL_LOG || path.join(dir, "emails.log"));
  await serve(makeEnv({ dir, appUrl: process.env.APP_URL }), port);
  console.log(`code service (dev) on http://localhost:${port} · data in ${dir} · emails in ${process.env.EMAIL_LOG || path.join(dir, "emails.log")}`);
}
