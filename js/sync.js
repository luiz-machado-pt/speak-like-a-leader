// Online backup of the learner's progress (and the two Day 1 recordings), so nothing depends on the
// browser keeping its storage (iPhone Safari can erase it after ~7 days without a visit) or on the phone.
// Server: the code service (server/worker.js, /acct/...). With no server address every function here
// does nothing and the app works only on the phone, as before.
//
// The phone stays the main copy: everything is saved locally first, then sent a few seconds later.
// Two phones can both change things: the server keeps a revision number, and when a phone is out of
// date it gets the newer copy back, merges it with its own (mergeProgress) and sends again.
import { save, getClip, putClip, activate, SCOPED } from "./store.js";
import { CODES_URL, isValidCode, formatCode } from "./access.js";
import { lang } from "./i18n.js";

// Dev override for testing only: localStorage["sll.devserver"] = "http://localhost:8787"
export function serverURL() {
  let dev = ""; try { dev = localStorage.getItem("sll.devserver") || ""; } catch {}
  return (dev || CODES_URL || "").replace(/\/+$/, "");
}
export const syncOn = () => !!serverURL();
// Error reports: anonymous (message, place in the code, screen, phone type, app version), at most 5 per visit.
let errSent = 0; const errSeen = new Set();
export function reportErrors(version) {
  const screen = () => (location.hash || "#/").replace(/\/(unlock|restore)\/.+/, "/$1/…").replace(/\d+/g, "N").slice(0, 60);
  const ua = () => { const u = navigator.userAgent; const os = /iPhone|iPad/.test(u) ? "iOS " + ((u.match(/OS (\d+)_/) || [])[1] || "") : /Android (\d+)/.test(u) ? "Android " + RegExp.$1 : /Mac/.test(u) ? "Mac" : /Windows/.test(u) ? "Windows" : "other"; const br = /CriOS|Chrome/.test(u) ? "Chrome" : /FxiOS|Firefox/.test(u) ? "Firefox" : /Safari/.test(u) ? "Safari" : "other"; return os + " · " + br + (matchMedia?.("(display-mode: standalone)").matches ? " · app" : ""); };
  const send = (msg, where) => {
    try {
      if (!syncOn() || errSent >= 5) return;
      const k = msg + where; if (errSeen.has(k)) return; errSeen.add(k); errSent++;
      fetch(serverURL() + "/err", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ msg, where, screen: screen(), ua: ua(), v: version }), keepalive: true }).catch(() => {});
    } catch {}
  };
  const place = (stack) => { const m = String(stack || "").match(/\/(js\/[\w.-]+\.js):(\d+):(\d+)/); return m ? `${m[1]}:${m[2]}` : ""; };
  window.addEventListener("error", (e) => { if (e.message && !/^Script error/.test(e.message)) send(String(e.message), place(e.error?.stack) || `${(e.filename || "").replace(/^.*\//, "")}:${e.lineno || 0}`); });
  window.addEventListener("unhandledrejection", (e) => { const r = e.reason; const msg = r?.message || String(r || ""); if (msg && !/abort|network|fetch|load failed/i.test(msg)) send(msg, place(r?.stack)); });
}
// Launch numbers: anonymous counters (no ID, nothing personal). `once` events are counted once per phone.
export function track(e, once = false) {
  try {
    if (!syncOn() || localStorage.getItem("sll.notrack")) return;
    if (once) { const k = "sll.ev." + e; if (localStorage.getItem(k)) return; localStorage.setItem(k, "1"); }
    fetch(serverURL() + "/ev", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ e }), keepalive: true }).catch(() => {});
  } catch {}
}
export const CLIPS = ["baseline-free", "baseline-read"]; // the only recordings that are backed up
export const validEmail = (e) => { const s = String(e || "").trim(); return s.length <= 254 && /^[^\s@]+@[^\s@]+\.[a-z0-9-]{2,}$/i.test(s); };

// ---------------- merge (pure: no browser needed, unit-tested) ----------------
// Settings that belong to one phone only, never uploaded and never taken from the backup.
const DEVICE_ONLY = ["ttsSpeed", "modelReady", "micOk", "naturalReady", "voice", "model", "modelChosen", "unlockAll", "tester", "installHidden"];
const isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const num = (x) => (typeof x === "number" && isFinite(x) ? x : 0);
const blank = (v) => v === undefined || v === null || v === "";
const when = (d) => { const t = Date.parse(d || ""); return isNaN(t) ? 0 : t; };
// same key on both sides → pick(local, remote); otherwise whichever side has it
function mergeMap(a, b, pick) {
  if (!isObj(a) && !isObj(b)) return a ?? b;
  a = isObj(a) ? a : {}; b = isObj(b) ? b : {};
  const out = { ...b, ...a };
  for (const k of Object.keys(a)) if (k in b) out[k] = pick(a[k], b[k]);
  return out;
}
// one step result: the newer one (local on a tie)
const newer = (a, b) => (a == null ? b : b == null ? a : !isObj(a) || !isObj(b) ? a : num(b.at) > num(a.at) ? b : a);
function mergeDay(a, b) {
  if (!isObj(a)) return b; if (!isObj(b)) return a;
  const n = (d) => Object.keys(d.steps || {}).length;
  let main = a, other = b; // the done one, else the one further along
  if (!!a.done !== !!b.done) { if (b.done) [main, other] = [b, a]; }
  else if (n(b) > n(a) || (n(b) === n(a) && num(b.at) > num(a.at))) [main, other] = [b, a];
  const out = { ...other, ...main, done: !!(a.done || b.done), steps: mergeMap(a.steps, b.steps, newer) || {} };
  if (a.items || b.items) out.items = mergeMap(a.items, b.items, newer);
  for (const k of ["xp", "talk"]) if (k in a || k in b) out[k] = Math.max(num(a[k]), num(b[k]));
  return out;
}
const union = (a, b) => [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])];
const codeValid = (lic) => !!lic?.code && isValidCode(lic.code);

export function mergeProgress(local, remote) {
  local = isObj(local) ? local : {};
  if (!isObj(remote)) return { ...local };
  // several courses (store.js activate): line the backup up with the course on this phone, merge the
  // course on screen as below and every parked course the same way
  remote = activate(remote, local.course || "leader");
  if (isObj(local.parked) || isObj(remote.parked)) {
    const lp = isObj(local.parked) ? local.parked : {}, rp = isObj(remote.parked) ? remote.parked : {}, parked = {};
    for (const c of new Set([...Object.keys(lp), ...Object.keys(rp)])) {
      const m = mergeProgress({ ...(lp[c] || {}), course: c }, { ...(rp[c] || {}), course: c });
      parked[c] = Object.fromEntries(SCOPED.filter((k) => k in m).map((k) => [k, m[k]]));
    }
    const out = mergeProgress({ ...local, parked: undefined }, { ...remote, parked: undefined });
    out.parked = parked; delete out.course; if (local.course) out.course = local.course;
    return out;
  }
  const out = { ...remote, ...local }; // anything unknown: the phone's own copy, else the backup's
  delete out.account; delete out.feedback;
  // profile: this phone's non-empty fields win; empty ones are filled from the backup
  const lp = isObj(local.profile) ? local.profile : {}, rp = isObj(remote.profile) ? remote.profile : {};
  const profile = { ...lp };
  for (const [k, v] of Object.entries(rp)) if (!DEVICE_ONLY.includes(k) && blank(profile[k])) profile[k] = v;
  if (lp.onboarded || rp.onboarded) profile.onboarded = true;
  out.profile = profile;
  out.days = mergeMap(local.days, remote.days, mergeDay) || {};
  for (const k of ["xp", "talkSeconds", "streak"]) out[k] = Math.max(num(local[k]), num(remote[k]));
  // weekly goal bonuses were taken back (goal hidden): a copy that still has them counts without them
  if (local.goalBonusRemoved || remote.goalBonusRemoved) {
    const net = (o) => num(o.xp) - (isObj(o.xpBy) ? num(o.xpBy.bonus) : 0);
    out.xp = Math.max(net(local), net(remote));
    out.goalBonusRemoved = Math.max(num(local.goalBonusRemoved), num(remote.goalBonusRemoved));
    if (isObj(out.xpBy) && out.xpBy.bonus) out.xpBy = { ...out.xpBy, bonus: 0 };
  }
  out.lastDay = when(remote.lastDay) > when(local.lastDay) ? remote.lastDay : local.lastDay ?? remote.lastDay ?? null;
  out.cards = union(local.cards, remote.cards);
  out.sounds = Array.isArray(local.sounds) && local.sounds.length ? local.sounds : Array.isArray(remote.sounds) ? remote.sounds : [];
  if (local.linesLater || remote.linesLater) out.linesLater = union(local.linesLater, remote.linesLater);
  if (local.studio || remote.studio) out.studio = mergeMap(local.studio, remote.studio, (a, b) => (isObj(a) && isObj(b) ? { ...b, ...a, done: !!(a.done || b.done), last: newer(a.last, b.last), ...(a.dates || b.dates ? { dates: union(a.dates, b.dates).slice(-60) } : {}) } : a ?? b));
  out.baseline = { ...(isObj(remote.baseline) ? remote.baseline : {}), ...(isObj(local.baseline) ? local.baseline : {}) };
  out.rating = { ...(isObj(remote.rating) ? remote.rating : {}), ...(isObj(local.rating) ? local.rating : {}) };
  // a restart (new industry) starts the course over: the copy that restarted later wins, so old progress doesn't come back
  const lr = num(local.restartedAt), rr = num(remote.restartedAt);
  if (lr !== rr) { // a restart resets the whole course: points, time, streak, Leader Studio and practice too
    const w = lr > rr ? local : remote;
    out.days = isObj(w.days) ? w.days : {}; out.baseline = isObj(w.baseline) ? w.baseline : {}; out.cards = Array.isArray(w.cards) ? w.cards : []; out.rating = isObj(w.rating) ? w.rating : {};
    for (const k of ["xp", "talkSeconds", "streak"]) out[k] = num(w[k]);
    out.lastDay = w.lastDay ?? null; out.sounds = Array.isArray(w.sounds) ? w.sounds : [];
    for (const k of ["studio", "twTries", "linesLater"]) { if (k in w) out[k] = w[k]; else delete out[k]; }
  }
  if (lr || rr) out.restartedAt = Math.max(lr, rr);
  if (isObj(local.rank) || isObj(remote.rank)) out.rank = newer(isObj(local.rank) ? local.rank : null, isObj(remote.rank) ? remote.rank : null); // the latest choice wins
  out.license = codeValid(local.license) ? local.license : codeValid(remote.license) ? remote.license : local.license ?? remote.license;
  if (out.license === undefined) delete out.license;
  if ("feedback" in local) out.feedback = local.feedback;
  if ("account" in local) out.account = local.account;
  return out;
}
// What goes online: everything except tester notes, the account (device key) and phone-only settings.
export function forUpload(state) {
  // the backup always keeps Speak Like a Leader at the top level (older phones and the weekly ranking read it there)
  const { account, feedback, ...rest } = activate(state || {}, "leader") || {};
  const profile = { ...(rest.profile || {}) };
  for (const k of DEVICE_ONLY) delete profile[k];
  // Waveform shapes (peaks) are only for drawing on this phone: leave them out of the backup (they were most of its size).
  const slim = (r) => { if (!r || typeof r !== "object") return r; const { peaks, ...x } = r; return x; };
  const days = {};
  for (const [k, d] of Object.entries(rest.days || {})) days[k] = d && d.steps ? { ...d, steps: Object.fromEntries(Object.entries(d.steps).map(([i, r]) => [i, slim(r)])) } : d;
  const baseline = Object.fromEntries(Object.entries(rest.baseline || {}).map(([k, r]) => [k, slim(r)]));
  const studio = rest.studio && Object.fromEntries(Object.entries(rest.studio).map(([k, r]) => [k, slim(r)]));
  const parked = isObj(rest.parked) ? Object.fromEntries(Object.entries(rest.parked).map(([c, p]) => { const { profile: _, ...x } = forUpload(p); return [c, x]; })) : null;
  return { ...rest, profile, ...(rest.days ? { days } : {}), ...(rest.baseline ? { baseline } : {}), ...(studio ? { studio } : {}), ...(parked ? { parked } : {}) };
}

// ---------------- the sync engine ----------------
let S = null, H = {}, timer = null, seq = 0, chain = Promise.resolve(), lastError = "", rankCache = {};
const acc = () => S?.account;
const ready = () => syncOn() && !!acc()?.sk;
const online = () => (typeof navigator === "undefined" ? true : navigator.onLine !== false);
const store = () => save(S); // a local save that doesn't schedule another upload
const emit = () => { try { window.dispatchEvent(new Event("sll-sync")); } catch {} };
// one network job at a time (pull, push, restore), so revisions never cross
function exclusive(fn) { const p = chain.then(fn); chain = p.catch(() => {}); return p; }
async function api(method, path, { json, raw, type, headers = {}, keepalive = false, auth = true } = {}) {
  const h = { ...headers };
  if (auth && acc()?.sk) h.authorization = `Bearer ${acc().sk}`;
  if (json !== undefined) h["content-type"] = "application/json";
  else if (raw) h["content-type"] = type || "application/octet-stream";
  const r = await fetch(serverURL() + path, { method, headers: h, body: json !== undefined ? (typeof json === "string" ? json : JSON.stringify(json)) : raw, keepalive, cache: "no-store" });
  let j = null;
  if ((r.headers.get("content-type") || "").includes("json")) j = await r.json().catch(() => null);
  return { r, j: j || {} };
}
// Apply a merged copy IN PLACE: screens that are open keep references to S.days[n] and its steps (a lesson writes its takes
// into them). Replacing those objects (v≤25.9) made every take recorded after the app came back to the screen (sync on
// "visible") go into a detached object and get lost. Objects are updated key by key, so references stay live.
const plain = (o) => o && typeof o === "object" && !Array.isArray(o);
function into(target, src) {
  for (const k of Object.keys(target)) if (!(k in src)) delete target[k];
  for (const [k, v] of Object.entries(src)) {
    if (plain(v) && plain(target[k])) into(target[k], v);
    else target[k] = v;
  }
}
function apply(merged) {
  for (const k of Object.keys(merged)) {
    if (k === "account") continue;
    if (plain(merged[k]) && plain(S[k])) into(S[k], merged[k]); else S[k] = merged[k];
  }
}
function adoptCode(code) {
  if (!code || !isValidCode(code) || codeValid(S.license)) return false;
  S.license = { code: formatCode(code), at: new Date().toISOString(), from: "account" };
  return true;
}
const fingerprint = () => JSON.stringify(forUpload(S));

export function initSync(state, hooks = {}) {
  S = state; H = hooks;
  if (!syncOn() || typeof window === "undefined") return;
  window.addEventListener("online", () => syncNow());
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); else if (ready()) syncNow(); });
  window.addEventListener("pagehide", flush);
  setTimeout(() => syncNow(), 800);
}
// Called by the app on every local save.
export function changed() {
  if (!syncOn() || !acc()) return;
  seq++; acc().dirty = true;
  if (!ready()) return;
  clearTimeout(timer); timer = setTimeout(() => push(), 4000);
}
export function push() { clearTimeout(timer); timer = null; return exclusive(() => doPush(true)); }
async function doPush(again) {
  if (!ready() || !online()) return emit();
  const mine = seq, body = JSON.stringify({ data: forUpload(S) });
  if (body.length > 250 * 1024) { lastError = "big"; return emit(); }
  try {
    const { r, j } = await api("PUT", "/acct/progress", { json: body, headers: { "if-match": String(acc().rev || 0) } });
    if (r.status === 409) {
      const before = fingerprint();
      apply(mergeProgress(S, j.data || {})); acc().rev = j.rev || 0; store();
      if (fingerprint() !== before) H.onChange?.("merged");
      if (again) return doPush(false);
    } else if (r.ok) {
      acc().rev = j.rev; acc().syncedAt = Date.now(); lastError = "";
      if (seq === mine) acc().dirty = false;
      if (adoptCode(j.code)) H.onChange?.("code");
      store(); rankCache = {};
      await sendRank();
    } else if (r.status === 401) lost();
    else lastError = (j.error || String(r.status)) + (j.detail ? ": " + j.detail : "");
  } catch { lastError = "net"; }
  emit();
}
// The server doesn't know this device key any more (account deleted on another phone).
function lost() { acc().sk = null; acc().lost = true; acc().rev = 0; store(); }

// Leave quickly: send what's left with keepalive, so it still arrives after the page closes.
function flush() {
  if (!ready() || !acc().dirty || !online()) return;
  const body = JSON.stringify({ data: forUpload(S) });
  if (body.length > 60000) { push(); return; } // keepalive bodies are limited to 64 KB
  clearTimeout(timer); timer = null;
  const mine = seq;
  exclusive(async () => {
    try {
      const { r, j } = await api("PUT", "/acct/progress", { json: body, keepalive: true, headers: { "if-match": String(acc().rev || 0) } });
      if (r.ok) { acc().rev = j.rev; acc().syncedAt = Date.now(); if (seq === mine) acc().dirty = false; store(); }
    } catch {}
  });
}

// Pull, merge, push: on app start, when the phone is back online, and from Settings → Save now.
export function syncNow() {
  if (!syncOn()) return Promise.resolve();
  return exclusive(async () => {
    if (!online()) return emit();
    await ensureAccountInner();
    if (!ready()) return emit();
    try {
      const { r, j } = await api("GET", "/acct/progress");
      if (r.status === 401) { lost(); return emit(); }
      if (!r.ok) { lastError = (j.error || String(r.status)) + (j.detail ? ": " + j.detail : ""); return emit(); }
      const before = fingerprint();
      if (j.data) apply(mergeProgress(S, j.data));
      acc().rev = j.rev || 0;
      if (typeof j.marketing === "boolean" && acc().marketing == null) acc().marketing = j.marketing;
      const gotCode = adoptCode(j.code);
      store();
      if (fingerprint() !== before || gotCode) H.onChange?.(gotCode ? "code" : "merged");
      if (!j.data || JSON.stringify(j.data) !== fingerprint() || acc().dirty) await doPush(true);
      else { acc().syncedAt = Date.now(); acc().dirty = false; store(); }
      if (!j.code && codeValid(S.license) && acc().codeSent !== S.license.code) { acc().codeSent = S.license.code; store(); await codeInner(S.license.code); } // attach this phone's code to the account
    } catch { lastError = "net"; }
    await uploadClips();
    emit();
  });
}

// ---------------- account ----------------
// Saved locally by the welcome page (and Settings); signing up happens in the background.
export function setAccount(email, marketing) {
  const e = String(email || "").trim().toLowerCase();
  const a = acc();
  if (a?.email === e) { a.marketing = !!marketing; a.lost = false; return; }
  S.account = { email: e, marketing: !!marketing, pending: a?.pending || [], dirty: true };
}
// → "created" | "exists" | null (offline, no server)
export function ensureAccount() { return exclusive(ensureAccountInner); }
async function ensureAccountInner() {
  const a = acc();
  if (!syncOn() || !a?.email || a.sk || a.waiting || a.lost || !S.profile?.onboarded || !online()) return null;
  try {
    const { r, j } = await api("POST", "/acct/signup", { auth: false, json: { email: a.email, name: S.profile.name || "", marketing: !!a.marketing, lang: lang(), industry: S.profile.industry || "" } });
    if (j.sk) {
      Object.assign(a, { sk: j.sk, rev: 0, lost: false, waiting: false, dirty: true });
      if (adoptCode(j.code)) H.onChange?.("code");
      // the Day 1 recordings made before the account existed
      for (const n of CLIPS) if (S.baseline?.[n.slice(9)] && !(a.pending ||= []).includes(n)) a.pending.push(n);
      store(); await doPush(true); emit();
      return "created";
    }
    if (j.exists) { a.waiting = true; a.linkAt = Date.now(); store(); emit(); H.onNotice?.("exists"); return "exists"; }
    lastError = (j.error || String(r.status)) + (j.detail ? ": " + j.detail : "");
  } catch { lastError = "net"; }
  return null;
}
export async function requestLink(email) {
  if (!syncOn()) return false;
  try { const { r } = await api("POST", "/acct/link", { auth: false, json: { email: String(email || acc()?.email || "").trim(), lang: lang() } }); if (r.ok && acc()) { acc().linkAt = Date.now(); store(); } return r.ok; } catch { return false; }
}
export async function forgotCode(email) {
  if (!syncOn()) return false;
  try { return (await api("POST", "/acct/forgot", { auth: false, json: { email: String(email || "").trim(), lang: lang() } })).r.ok; } catch { return false; }
}
// A link from the email: #/restore/<token> → {ok} or {error: "invalid"|"expired"|"net"|"off"}
export function claim(token) {
  if (!syncOn()) return Promise.resolve({ error: "off" });
  return exclusive(async () => {
    try {
      const { r, j } = await api("POST", "/acct/claim", { auth: false, json: { token } });
      if (!r.ok || !j.sk) return { error: j.error || "net" };
      await restoreFrom(j);
      return { ok: true };
    } catch { return { error: "net" }; }
  });
}
// The 6-digit code from the same email, typed in the app (for an app on the Home Screen: links open in the browser instead).
export function claimCode(code) {
  if (!syncOn()) return Promise.resolve({ error: "off" });
  const email = acc()?.email;
  if (!email) return Promise.resolve({ error: "invalid" });
  return exclusive(async () => {
    try {
      const { r, j } = await api("POST", "/acct/claim", { auth: false, json: { email, code: String(code || "").replace(/\D/g, "") } });
      if (!r.ok || !j.sk) return { error: j.error || "net" };
      await restoreFrom(j);
      return { ok: true };
    } catch { return { error: "net" }; }
  });
}
// The server handed this device a key and the saved progress: merge it in, fetch the Day 1 recordings.
async function restoreFrom(j) {
  if (j.progress?.data) apply(mergeProgress(S, j.progress.data));
  const pending = acc()?.pending || [];
  S.account = { email: j.email, sk: j.sk, marketing: !!j.marketing, rev: j.progress?.rev || 0, pending, dirty: true, syncedAt: null };
  adoptCode(j.code);
  if (!S.profile.name && j.name) S.profile.name = j.name;
  store();
  const have = new Set(j.clips || []);
  for (const n of CLIPS) {
    try {
      if (have.has(n) && !(await getClip(n))) {
        const { r } = await api("GET", "/acct/clip/" + n);
        if (r.ok) await putClip(n, await r.blob());
      } else if (!have.has(n) && S.baseline?.[n.slice(9)] && !pending.includes(n)) pending.push(n); // only this phone has it
    } catch {}
  }
  await doPush(true);
  await uploadClips();
  H.onChange?.("restored");
}
// Access codes: attach to the account; with no account on this phone, the code restores it.
// → null (offline / no server) | {revoked} | {restored} | the server's answer
export function sendCode(code) { if (!syncOn() || !online()) return Promise.resolve(null); return exclusive(() => codeInner(code)); }
async function codeInner(code) {
  try {
    const { j } = await api("POST", "/acct/code", { json: { code, lang: lang() } });
    if (j.error === "revoked") {
      try { const l = JSON.parse(localStorage.getItem("sll.revoked") || "[]"); const c = formatCode(code); if (!l.includes(c)) { l.push(c); localStorage.setItem("sll.revoked", JSON.stringify(l)); } } catch {}
      H.onChange?.("revoked");
      return { revoked: true };
    }
    if (j.sk) { await restoreFrom(j); return { restored: true }; }
    return j;
  } catch { return null; }
}
export async function setMarketing(on) {
  if (!acc()) return;
  acc().marketing = !!on; store();
  if (ready() && online()) { try { await api("PUT", "/acct/prefs", { json: { marketing: !!on } }); } catch {} }
}
// Deletes the online copy. → true when the server confirmed (or there is nothing online)
export async function deleteAccount() {
  if (!ready()) return true;
  try { const { r } = await api("DELETE", "/acct"); return r.ok || r.status === 401; } catch { return false; }
}
export const hasOnlineCopy = () => ready();

// ---------------- weekly ranking ----------------
// S.rank = {on, name, at}: the learner's choice, saved with the progress (so it comes back on a new phone).
// The server keeps its own copy (PUT /acct/rank); it is sent after the account exists and again after any change.
export function validRankName(v) {
  const s = String(v ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
  if (s.length < 2 || s.length > 24) return "";
  if (!/^[\p{L}\p{M}\p{N} .'\u2019-]+$/u.test(s) || !/\p{L}/u.test(s)) return "";
  if (/https?|www\.|\.\.|\.(com|net|org|br|io|me|co|app|link|xyz|info|site|ly|gg|tv|pt)\b/i.test(s)) return "";
  return s;
}
// "Ana Souza" → "Ana S."; "Ana" → "Ana"
export function defaultRankName(full) {
  const w = String(full || "").trim().split(/\s+/).filter(Boolean);
  if (!w.length) return "";
  const first = w[0][0].toUpperCase() + w[0].slice(1);
  return (w.length > 1 ? `${first} ${w[w.length - 1][0].toUpperCase()}.` : first).slice(0, 24);
}
// → {ok} | {error: "name"} | null (offline / no account yet: sent later, after the next save)
export function rankSet(on, name) {
  S.rank = { on: !!on, name: validRankName(name) || S.rank?.name || "", at: Date.now() };
  rankCache = {};
  store(); changed();
  if (!ready() || !online()) return Promise.resolve(null);
  return exclusive(sendRank);
}
async function sendRank() {
  const a = acc(), r0 = S?.rank;
  if (!ready() || !online() || !r0?.at || (a.rankAt || 0) >= r0.at) return null;
  try {
    const { r, j } = await api("PUT", "/acct/rank", { json: { on: !!r0.on, name: r0.name || "" } });
    if (r.ok || r.status === 400) { a.rankAt = r0.at; store(); rankCache = {}; } // 400: a name the server refuses; not retried
    if (r.status === 401) lost();
    return r.ok ? { ok: true } : j.error ? { error: j.error } : null;
  } catch { return null; }
}
// The weekly ranking. → {week, by, top: [{name, points, minutes, me?}], me?} or null (offline, no server)
export async function rankGet(by = "points") {
  await null; // the app draws its first screen before initSync: let it run, so the device key is known
  if (!syncOn() || !online()) return null;
  const k = by + (ready() ? ":me" : ""), c = rankCache[k];
  if (c && Date.now() - c.at < 30000) return c.j;
  try {
    const { r, j } = await api("GET", "/rank?by=" + (by === "minutes" ? "minutes" : "points"), { auth: ready() });
    if (!r.ok || !Array.isArray(j.top)) return null;
    rankCache[k] = { at: Date.now(), j };
    return j;
  } catch { return null; }
}
export const rankCached = (by = "points") => (ready() ? rankCache[by + ":me"] : rankCache[by])?.j || null;

// ---------------- Day 1 recordings ----------------
export function queueClip(name) {
  if (!syncOn() || !acc() || !CLIPS.includes(name)) return;
  const p = (acc().pending ||= []);
  if (!p.includes(name)) p.push(name);
  store();
  exclusive(uploadClips).then(emit);
}
async function uploadClips() {
  const p = acc()?.pending;
  if (!ready() || !online() || !p?.length) return;
  for (const n of [...p]) {
    try {
      const blob = await getClip(n);
      const done = () => { acc().pending = acc().pending.filter((x) => x !== n); store(); };
      if (!blob) { done(); continue; }
      const { r } = await api("PUT", "/acct/clip/" + n, { raw: blob, type: blob.type || "audio/webm" });
      if (r.ok || r.status === 413 || r.status === 400) done(); // too big: it stays on the phone only
      if (r.status === 401) { lost(); return; }
    } catch { return; }
  }
}

// For Settings: where the backup stands.
// → {state: "off"|"none"|"waiting"|"pending"|"offline"|"saving"|"saved"|"error", at, email}
export function syncStatus() {
  const a = acc();
  if (!syncOn()) return { state: "off" };
  if (!a?.email) return { state: "none" };
  const base = { email: a.email, at: a.syncedAt || null };
  if (!a.sk && a.waiting) return { ...base, state: "waiting" };
  if (!a.sk) return { ...base, state: online() ? "pending" : "offline" };
  if (!online() && (a.dirty || a.pending?.length)) return { ...base, state: "offline" };
  if (a.dirty || a.pending?.length) return { ...base, state: lastError ? "error" : "saving", why: lastError };
  return { ...base, state: a.syncedAt ? "saved" : "saving" };
}

// ---------------- daily practice reminder ----------------
// S.reminder = {on, time: "HH:MM", channel: "push"|"email", endpoint?}: the learner's choice (saved with the progress).
// The server sends it at that time in the phone's time zone, only on days without practice.
export async function pushKey() {
  if (!syncOn() || !online()) return null;
  try { const { r, j } = await api("GET", "/push/key", { auth: false }); return r.ok ? j.key : null; } catch { return null; }
}
// What Apple's / Google's push service answered to the last phone notification
export async function reminderLast() {
  if (!ready() || !online()) return null;
  try { const { r, j } = await api("GET", "/acct/reminder/last"); return r.ok ? j : null; } catch { return null; }
}
export async function reminderSave({ on, time, channel, sub = null, test = false, delay = 0, lang = "pt" }) {
  if (!ready()) return { error: "account" };
  if (!online()) return { error: "offline" };
  let tz = "UTC"; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch {}
  try {
    const { r, j } = await api("PUT", "/acct/reminder", { json: { on: !!on, time, channel, sub, tz, lang, test, delay } });
    if (r.status === 401) lost();
    return r.ok ? { ok: true, test: j.test, detail: j.detail } : { error: j.error || "server" };
  } catch { return { error: "offline" }; }
}
