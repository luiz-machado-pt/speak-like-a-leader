// Model voice. Two engines:
//  - "natural": Kokoro-82M running in the browser (kokoro-worker.js). Generated sentences are saved
//    on the device, so repeats are instant and work offline.
//  - "device": the browser's built-in speech synthesis (fallback, and when natural isn't downloaded).
let voices = [];
// Apple's novelty / robotic voices and effect voices are hidden: only human-like voices are offered.
const NOVELTY = /\b(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Junior|Kathy|Organ|Pipe Organ|Princess|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/i;
const QUALITY = (v) => (/(premium|enhanced|neural|natural|siri)/i.test(v.name) ? 0 : /(google|microsoft)/i.test(v.name) ? 1 : 2);
function refresh() {
  const english = (window.speechSynthesis?.getVoices() || []).filter(v => /^en[-_]/i.test(v.lang) && !NOVELTY.test(v.name));
  // Hide online voices (e.g. Chrome's "Google …" voices): they cut off sentences and
  // don't work offline. Keep them only if a device has no on-device English voice at all.
  const local = english.filter(v => v.localService !== false);
  const all = local.length ? local : english;
  const seen = new Set();
  voices = all.filter(v => !seen.has(v.name) && seen.add(v.name)).sort((a, b) => QUALITY(a) - QUALITY(b) || a.name.localeCompare(b.name));
}
if (window.speechSynthesis) { refresh(); speechSynthesis.onvoiceschanged = refresh; }

export function englishVoices() { refresh(); return voices; }

// ---------- natural voice (Kokoro) ----------
export const NATURAL_VOICES = [
  { id: "af_heart", label: "Heart · American, female (best)" },
  { id: "af_bella", label: "Bella · American, female" },
  { id: "am_michael", label: "Michael · American, male" },
  { id: "am_fenrir", label: "Fenrir · American, male" },
  { id: "bf_emma", label: "Emma · British, female" },
  { id: "bm_george", label: "George · British, male" },
  { id: "bm_fable", label: "Fable · British, male" }
];
const cfg = { engine: "device", kvoice: "af_heart" };
export function setEngine(c) { Object.assign(cfg, c); }
export const engineInUse = () => cfg.engine;

let kw = null, kseq = 0, kprog = () => {};
const kpend = new Map();
export function onNaturalProgress(fn) { kprog = fn; }
function kworker() {
  if (kw) return kw;
  kw = new Worker(new URL("./kokoro-worker.js", import.meta.url), { type: "module" });
  kw.onmessage = (e) => {
    const m = e.data;
    if (m.type === "progress") return kprog(m);
    const p = kpend.get(m.id); if (!p) return;
    kpend.delete(m.id);
    m.type === "error" ? p.reject(new Error(m.message)) : p.resolve(m.blob || true);
  };
  kw.onerror = (e) => { for (const p of kpend.values()) p.reject(new Error(e.message || "Natural voice failed to load")); kpend.clear(); kw = null; };
  return kw;
}
const kcall = (msg) => new Promise((resolve, reject) => { const id = ++kseq; kpend.set(id, { resolve, reject }); kworker().postMessage({ id, ...msg }); });
export const warmNatural = () => kcall({ warm: true });

// cache of generated sentences (IndexedDB)
let cdb;
function tdb() {
  if (!cdb) cdb = new Promise((res, rej) => { const r = indexedDB.open("sll-tts", 1); r.onupgradeneeded = () => r.result.createObjectStore("audio"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return cdb;
}
async function cacheGet(k) { try { const d = await tdb(); return await new Promise((res) => { const q = d.transaction("audio").objectStore("audio").get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); } catch { return null; } }
async function cachePut(k, v) { try { const d = await tdb(); d.transaction("audio", "readwrite").objectStore("audio").put(v, k); } catch {} }
async function naturalAudio(text, voice, speed) {
  const key = `${voice}|${speed}|${text}`;
  const hit = await cacheGet(key);
  if (hit) return hit;
  const blob = await kcall({ text, voice, speed });
  cachePut(key, blob);
  return blob;
}

// One reusable <audio> element, unlocked on the first tap: phones allow it to play later,
// even after waiting for the voice to be generated, and it plays with the silent switch on.
const player = typeof Audio !== "undefined" ? new Audio() : null;
let unlocked = false;
if (player) document.addEventListener("pointerdown", () => {
  if (unlocked) return; unlocked = true;
  player.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
  player.play().then(() => player.pause()).catch(() => {});
}, { capture: true });
let lastUrl = null;
function playBlob(blob, my) {
  return new Promise((res) => {
    if (my !== token || !player) return res();
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(blob);
    player.src = lastUrl;
    const fin = () => { clearInterval(iv); player.onended = player.onerror = null; res(); };
    player.onended = fin; player.onerror = fin;
    player.play().catch(fin);
    const iv = setInterval(() => { if (my !== token) { player.pause(); fin(); } }, 120);
  });
}
const ALT = ["am_michael", "bf_emma", "bm_george", "af_bella", "am_fenrir"];
function naturalVoiceFor(voiceName) {
  const m = /^@alt(\d+)$/.exec(voiceName || "");
  if (!m) return cfg.kvoice;
  const alts = ALT.filter((v) => v !== cfg.kvoice);
  return alts[(+m[1] - 1) % alts.length];
}

function pickVoice(name) {
  refresh();
  const alt = /^@alt(\d+)$/.exec(name || "");
  if (alt) { const others = voices.filter(v => v !== pickVoice("")); return others[(+alt[1] - 1) % (others.length || 1)] || pickVoice(""); }
  if (name) { const v = voices.find(v => v.name === name); if (v) return v; }
  const prefer = ["Premium", "Enhanced", "Ava", "Zoe", "Evan", "Samantha", "Daniel", "Karen", "Microsoft Aria", "Microsoft Jenny"];
  for (const p of prefer) { const v = voices.find(v => v.name.includes(p)); if (v) return v; }
  return voices.find(v => /en[-_]US/i.test(v.lang)) || voices[0] || null;
}

let token = 0, current = null;
// Only cancel when something is actually playing: in Chrome (especially with online
// "Google" voices) a late cancel can cut off the next sentence.
export function stop() {
  token++;
  try { if (player && !player.paused) player.pause(); } catch {}
  try { if (speechSynthesis.speaking || speechSynthesis.pending) { speechSynthesis.cancel(); return true; } } catch {}
  return false;
}

// speak("Hello [p] world [P] again", {slow:true})
export async function speak(text, { slow = false, voiceName = "" } = {}) {
  if (cfg.engine === "natural") {
    stop();
    const my = ++token;
    const ok = await speakNatural(text, slow, voiceName, my);
    if (ok || my !== token) return;
    // natural voice failed: fall back to the device voice
  }
  if (!window.speechSynthesis) return;
  const cancelled = stop();
  const my = ++token;
  // Chrome drops or cuts an utterance queued right after cancel(): give it a moment.
  if (cancelled) await wait(300);
  if (my !== token) return;
  const parts = text.split(/(\[p\]|\[P\])/);
  const voice = pickVoice(voiceName);
  for (const part of parts) {
    if (my !== token) return;
    if (part === "[p]") { await wait(400); continue; }
    if (part === "[P]") { await wait(900); continue; }
    const t = part.trim();
    if (!t) continue;
    await sayOne(t, voice, slow, my);
  }
}

// Natural voice: split into pauses and sentences, generate the next sentence while the
// current one plays. Returns false if the voice could not be generated.
async function speakNatural(text, slow, voiceName, my) {
  const voice = naturalVoiceFor(voiceName), speed = slow ? 0.8 : 1;
  const items = [];
  for (const part of text.split(/(\[p\]|\[P\])/)) {
    if (part === "[p]") items.push({ pause: 400 });
    else if (part === "[P]") items.push({ pause: 900 });
    else (part.match(/[^.!?]+[.!?]*/g) || []).map((x) => x.trim()).filter(Boolean).forEach((t) => items.push({ text: t }));
  }
  const gen = items.map(() => null);
  const get = (i) => (gen[i] ||= naturalAudio(items[i].text, voice, speed));
  try {
    for (let i = 0; i < items.length; i++) {
      if (my !== token) return true;
      const it = items[i];
      if (it.pause) { await wait(it.pause); continue; }
      const blob = await get(i);
      const nxt = items.findIndex((x, k) => k > i && x.text);
      if (nxt > -1) get(nxt).catch(() => {});
      await playBlob(blob, my);
    }
    return true;
  } catch (e) {
    console.warn("natural voice failed", e);
    return false;
  }
}

// Speak one chunk and resolve when it has really finished.
// Online voices (e.g. "Google UK English Male") don't always fire onend, and Chrome
// pauses long utterances after ~15 s, so we also watch speechSynthesis.speaking.
function sayOne(t, voice, slow, my) {
  return new Promise((res) => {
    let finished = false, started = false;
    const done = () => { if (finished) return; finished = true; clearInterval(poll); clearInterval(keep); clearTimeout(safety); res(); };
    const u = new SpeechSynthesisUtterance(t);
    current = u; // keep a reference: Chrome can garbage-collect a playing utterance and cut it off
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = "en-US";
    u.rate = slow ? 0.78 : 0.97;
    u.onstart = () => (started = true);
    u.onend = done;
    u.onerror = done;
    speechSynthesis.speak(u);
    const t0 = Date.now();
    const poll = setInterval(() => {
      if (my !== token) return done();
      if (speechSynthesis.speaking) started = true;
      else if (started || Date.now() - t0 > 4000) done();
    }, 150);
    const keep = setInterval(() => { if (speechSynthesis.speaking) { speechSynthesis.pause(); speechSynthesis.resume(); } }, 10000);
    const safety = setTimeout(done, 30000);
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
