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

import { splitForSpeech, hashKey, normalize, PRERECORDED_VOICES, DEFAULT_VOICE, AUDIO_REV, audioUrl } from "./speechkey.js";
// ---------- natural voice (Kokoro) ----------
export const NATURAL_VOICES = [
  { id: "el_adam", label: "Adam · American, male (studio voice)" },
  { id: "el_matilda", label: "Matilda · American, female (studio voice)" },
  { id: "af_heart", label: "Heart · American, female" },
  { id: "af_bella", label: "Bella · American, female" },
  { id: "am_michael", label: "Michael · American, male" },
  { id: "am_fenrir", label: "Fenrir · American, male" },
  { id: "bf_emma", label: "Emma · British, female" },
  { id: "bm_george", label: "George · British, male" },
  { id: "bm_fable", label: "Fable · British, male" }
];
// engine "natural": pre-recorded lesson audio first; live Kokoro (if downloaded) for anything else;
// device voice for sentences that are neither. `live` = Kokoro engine downloaded on this device.
const cfg = { engine: "device", kvoice: DEFAULT_VOICE, live: false };
// Studio voices can't be made on the phone: the learner's own words use the closest on-device voice.
const LIVE_TWIN = { el_adam: "am_michael", el_matilda: "af_heart" };
export { PRERECORDED_VOICES };

// Pre-recorded lesson audio (made by tools/prerender.mjs), listed in audio/manifest.json.
let manifestP = null;
function prerecorded() {
  return (manifestP ||= fetch("audio/manifest.json").then((r) => (r.ok ? r.json() : { voices: {} })).then((m) => {
    const map = {};
    for (const [v, arr] of Object.entries(m.voices || {})) map[v] = new Set(arr);
    return map;
  }).catch(() => ({})));
}
setTimeout(() => prerecorded(), 0); // load the list early: the first tap shouldn't wait for it
export async function prerecordedInfo() { const m = await prerecorded(); return Object.fromEntries(Object.entries(m).map(([v, set]) => [v, set.size])); }
// Save one voice's lesson audio for offline use (the service worker keeps every file it fetches).
export async function saveLessonAudioOffline(voice, onStep) {
  const m = await prerecorded(); const list = [...(m[voice] || [])];
  let done = 0;
  for (let i = 0; i < list.length; i += 6) {
    await Promise.all(list.slice(i, i + 6).map((h) => fetch(audioUrl(voice, h)).catch(() => {})));
    done = Math.min(list.length, i + 6); onStep && onStep(done, list.length);
  }
  return list.length;
}
export function setEngine(c) {
  Object.assign(cfg, c);
  // The downloaded engine is NOT started here: it is heavy on phones and slows down the
  // pre-recorded lesson audio. It starts only when a text that isn't recorded needs it.
}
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
export const warmNatural = () => kcall({ warm: true }).then((r) => { kready = true; return r; });

// cache of generated sentences (IndexedDB)
let cdb;
function tdb() {
  if (!cdb) cdb = new Promise((res, rej) => { const r = indexedDB.open("sll-tts", 1); r.onupgradeneeded = () => r.result.createObjectStore("audio"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return cdb;
}
async function cacheGet(k) { try { const d = await tdb(); return await new Promise((res) => { const q = d.transaction("audio").objectStore("audio").get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); } catch { return null; } }
async function cachePut(k, v) { try { const d = await tdb(); d.transaction("audio", "readwrite").objectStore("audio").put(v, k); } catch {} }
// Returns { blob, rate } or null when no natural audio is available for this sentence.
// `patient`: in the middle of a text, wait for the engine instead of switching to the device voice.
async function naturalAudio(text, voice, speed, patient = false, tone = "") {
  const pre = await prerecorded();
  // a course voice still being recorded (Matilda): any sentence she hasn't recorded yet plays in Adam's voice
  if (voice !== DEFAULT_VOICE && voice.startsWith("el_") && !pre[voice]?.has(hashKey(voice, text, tone)) && pre[DEFAULT_VOICE]?.has(hashKey(DEFAULT_VOICE, text, tone))) voice = DEFAULT_VOICE;
  const h = hashKey(voice, text, tone);
  if (pre[voice]?.has(h)) {
    try { const [r, times] = await Promise.all([fetch(audioUrl(voice, h)), wordTimes(voice).then((w) => w[h] || null)]); if (r.ok) return { blob: await r.blob(), rate: speed, times }; } catch {}
  }
  // offline, with only the plain lesson audio saved on the phone: the course voice without the intention beats the robotic one
  if (tone) { const a = await naturalAudio(text, voice, speed, patient); return a && { ...a, plain: true }; }
  if (!cfg.live) return null;
  // The engine takes a while to start (longer on phones). Until it's ready, use the device voice.
  if (!kready) { warmOnce(); return null; }
  const blob = await Promise.race([liveAudio(text, LIVE_TWIN[voice] || voice, speed), wait(patient ? 120000 : 15000).then(() => null)]);
  return blob ? { blob, rate: 1 } : null;
}
// Word start/end times of the recorded sentences (audio/<voice>/words.json), for the highlight.
const timesP = {};
function wordTimes(voice) { return (timesP[voice] ||= fetch(`audio/${voice}/words.json?r=${AUDIO_REV}`).then((r) => (r.ok ? r.json() : {})).catch(() => { delete timesP[voice]; return {}; })); }
let kready = false, kwarming = null;
function warmOnce() {
  return (kwarming ||= Promise.race([warmNatural(), wait(120000).then(() => { throw new Error("timeout"); })])
    .then(() => { kready = true; }).catch(() => { kwarming = null; }));
}
export function naturalReadyNow() { return kready; }
const inflight = new Map(); // the same sentence asked twice (e.g. prepared, then played) is made once
function liveAudio(text, voice, speed) {
  const key = `${voice}|${speed}|${text}`;
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    const hit = await cacheGet(key);
    if (hit) return hit;
    const blob = await kcall({ text, voice, speed });
    cachePut(key, blob);
    return blob;
  })().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}
// Make (and save on the device) every sentence of a text in the natural voice, without playing it,
// so that Listen starts at once later. Used for the guide as soon as it is on screen.
export async function prepare(text, { slow = false, voiceName = "", onProgress = null } = {}) {
  if (cfg.engine !== "natural") return;
  const items = splitForSpeech(text).filter((x) => x.text);
  const voice = await recordedVoice(naturalVoiceFor(voiceName), items), speed = slow ? 0.8 : 1;
  const pre = await prerecorded();
  if (items.every((it) => pre[voice]?.has(hashKey(voice, it.text)))) { // all recorded: just download the files ahead
    // 4 at a time: on a slow mobile connection the wait is mostly latency, not size
    const urls = items.map((it) => audioUrl(voice, hashKey(voice, it.text)));
    wordTimes(voice).catch?.(() => {}); // the word timings too, so the highlight is ready
    await Promise.all(Array.from({ length: Math.min(4, urls.length) }, async () => { while (urls.length) await fetch(urls.shift()).catch(() => {}); }));
    return;
  }
  if (!cfg.live) return;
  await Promise.race([warmOnce(), wait(90000)]);
  if (!kready) return;
  for (let i = 0; i < items.length; i++) { await naturalAudio(items[i].text, voice, speed, true).catch(() => null); onProgress && onProgress(i + 1, items.length); }
}

// One reusable <audio> element, unlocked on the first tap: phones allow it to play later,
// even after waiting for the voice to be generated, and it plays with the silent switch on.
const player = typeof Audio !== "undefined" ? new Audio() : null;
// iPhone only counts a finished tap (touchend / click) as permission to play sound, not the touch-down.
let unlocked = false, synthUnlocked = false;
function unlock() {
  if (player && !unlocked && player.paused && player.dataset.live !== "1") { // never while a voice is paused: the silent clip replaced it, and Continue jumped to the next line (v27.10)
    player.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
    player.play().then(() => { unlocked = true; player.pause(); }).catch(() => {});
  }
  // speech synthesis on iOS also needs one utterance started inside a tap
  if (!synthUnlocked && window.speechSynthesis && !speechSynthesis.speaking) {
    synthUnlocked = true;
    try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch {}
  }
}
for (const ev of ["touchend", "click", "keydown"]) document.addEventListener(ev, unlock, { capture: true });
// ---------- word-by-word progress (for highlighting the words being said) ----------
// Words are whitespace-separated tokens of each spoken sentence, as split by splitForSpeech.
const wordsOf = (t) => normalize(t).split(/\s+/).filter(Boolean);
// Say one word of a recorded text in the course voice: the n-th spoken word, cut from its sentence's clip.
// A tapped word plays from inside its sentence's recording (word timings in words.json), through the same shared <audio>
// element as every course voice (`player`, unlocked by the app's tap handler, plays with the silent switch on): Web Audio
// is muted by the iPhone's silent switch, and a second element was not reliable there (v24.9). The file is a blob, so it seeks.
let wordStop = null, wordSeq = 0; // wordSeq: only the last thing tapped plays (a word, or any other voice: halt)
export async function sayWord(text, n, voiceName = "") {
  if (!player) return "no player";
  try { if (navigator.audioSession && navigator.audioSession.type !== "playback") navigator.audioSession.type = "playback"; } catch {}
  unlock();
  wordStop?.();
  let my = ++wordSeq;
  const items = splitForSpeech(text).filter((x) => x.text);
  let it = null, k = n;
  for (const x of items) { const c = wordsOf(x.text).length; if (k < c) { it = x; break; } k -= c; }
  if (!it) return "word not found";
  let voice = await recordedVoice(naturalVoiceFor(voiceName), [it]);
  const pre = await prerecorded();
  if (!pre[voice]?.has(hashKey(voice, it.text)) && pre[DEFAULT_VOICE]?.has(hashKey(DEFAULT_VOICE, it.text))) voice = DEFAULT_VOICE; // not recorded in this voice yet
  const h = hashKey(voice, it.text);
  if (!pre[voice]?.has(h)) return "not recorded";
  try {
    const [r, w] = await Promise.all([fetch(audioUrl(voice, h)), wordTimes(voice)]);
    if (!r.ok) return `file ${r.status}`; const t = w[h]?.[k]; if (!t) return "no timing";
    const blob = await r.blob();
    if (my !== wordSeq) return true; // something else was tapped while the file loaded
    stop(); my = wordSeq; // whatever the course voice was saying
    // start about 1.2 s before the word (the words around it, from the start of the sentence at most): phones swallow the
    // first moments of a clip, and the word is easier to hear in context; end just after it
    const a = Math.max(0, t[0] - 1.2), z = t[1] + 0.2;
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    const url = (lastUrl = URL.createObjectURL(blob));
    player.onended = player.onerror = player.onplaying = null;
    player.dataset.live = ""; player.playbackRate = 1;
    player.src = lastUrl;
    await new Promise((res) => { const ok = () => res(); player.addEventListener("loadedmetadata", ok, { once: true }); player.load(); setTimeout(ok, 4000); });
    if (my !== wordSeq) return true;
    try { player.currentTime = a; } catch {}
    await player.play();
    if (my !== wordSeq) { if (player.src === url) player.pause(); return true; } // another tap took over while this one started
    if (player.currentTime < a - 0.3) try { player.currentTime = a; } catch {} // some phones only seek once playing
    return await new Promise((res) => {
      let done = false;
      const end = (v) => { if (done) return; done = true; clearInterval(iv); clearTimeout(to); try { player.pause(); } catch {} wordStop = null; res(v); };
      const iv = setInterval(() => { if (player.currentTime >= z || player.ended) end(true); }, 30);
      const to = setTimeout(() => end(true), (z - a) * 1000 + 2500);
      wordStop = () => end(true);
    });
  } catch (e) { return my !== wordSeq || `play: ${e?.name || e}`; }
}
// Where each word on screen (split at spaces) is among the spoken words, for sayWord: pause marks ("/", "//") are on screen but
// never spoken (v27.14: counting them played a later word). Matched by letters, because "4.2" is one word on screen and two in the voice.
export function spokenAt(text) {
  const size = (w) => (w.match(/[\p{L}\p{N}]/gu) || []).length, ends = []; let sum = 0, n = 0;
  for (const w of spokenWords(text)) ends.push((sum += size(w)));
  return String(text || "").split(/\s+/).filter(Boolean).map((t) => { const c = /^\[(p|P|w:\d+)\]$/.test(t) ? 0 : size(t); if (!c) return -1; const at = ends.findIndex((e) => e > n); n += c; return at; });
}
export const spokenWords = (text) => splitForSpeech(text).filter((x) => x.text).flatMap((x) => wordsOf(x.text));
// Where the speech really starts and ends inside a clip (clips begin and end with silence),
// as fractions of its length. Measured once per clip, so the highlight starts and stops on time.
const boundsOf = new WeakMap();
let decodeCtx = null;
async function speechBounds(blob) {
  if (boundsOf.has(blob)) return boundsOf.get(blob);
  let b = { lead: 0.03, tail: 0.05 };
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    decodeCtx ||= new AC();
    const buf = await decodeCtx.decodeAudioData(await blob.arrayBuffer());
    const d = buf.getChannelData(0), win = Math.max(1, Math.round(buf.sampleRate * 0.01));
    let peak = 0; for (let i = 0; i < d.length; i += 4) { const v = Math.abs(d[i]); if (v > peak) peak = v; }
    const thr = Math.max(0.01, peak * 0.06);
    const loud = (from) => { let s2 = 0; for (let i = from; i < Math.min(d.length, from + win); i++) s2 += d[i] * d[i]; return Math.sqrt(s2 / win) > thr; };
    let a = 0; while (a < d.length - win && !loud(a)) a += win;
    let z = d.length - win; while (z > a && !loud(z)) z -= win;
    if (z > a) b = { lead: a / d.length, tail: 1 - (z + win) / d.length };
    b.dur = buf.duration;
  } catch {}
  boundsOf.set(blob, b);
  return b;
}
// Estimate which word is playing from how far through the sentence we are (0..1):
// longer words and words before punctuation take more time.
function wordAtFraction(ws, frac) {
  const wt = ws.map((w) => w.length + 1 + (/[.!?]["']?$/.test(w) ? 4 : /[,;:—-]$/.test(w) ? 3 : 0));
  const total = wt.reduce((a, b) => a + b, 0) || 1;
  let acc = 0; const at = Math.max(0, Math.min(1, frac)) * total;
  for (let i = 0; i < wt.length; i++) { acc += wt[i]; if (at < acc) return i; }
  return ws.length - 1;
}
// Listening speed chosen by the learner (the speed button next to Pause). Multiplies every voice.
let speedMul = 1;
export const getSpeed = () => speedMul;
export function setSpeed(r) {
  speedMul = r;
  // change the sentence that is playing now too (device voice picks it up from the next sentence)
  try { if (player && player.dataset.live === "1") player.playbackRate = (+player.dataset.base || 1) * r; } catch {}
}
let lastUrl = null;
function playBlob(blob, my, rate = 1, track = null, from = 0, whole = false) {
  return new Promise((res) => {
    if (my !== token || !player) return res(true);
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    const url = lastUrl = URL.createObjectURL(blob), mine = () => player.src === url; // a tapped word may have taken the player over
    player.src = lastUrl;
    player.dataset.base = rate;
    player.playbackRate = rate * speedMul; // slow version / chosen speed (pitch is preserved)
    player.dataset.live = "1";
    let played = false;
    const fin = () => { clearInterval(iv); if (mine()) { player.dataset.live = ""; player.onended = player.onerror = null; } res(played); };
    player.onplaying = () => { played = true; if (my === token) setState("playing"); };
    player.onended = fin; player.onerror = fin;
    if (from > 0) player.addEventListener("loadedmetadata", () => { try { player.currentTime = Math.min(from * rate, (player.duration || 1) - 0.05); } catch {} }, { once: true });
    player.play().then(() => { played = true; if (paused) player.pause(); }).catch(fin);
    const iv = setInterval(() => {
      if (my !== token) { if (mine()) player.pause(); fin(); return; }
      if (seekReq && isFinite(player.duration)) {
        const r = player.playbackRate || 1, now = player.currentTime / r, to = now + seekReq, len = player.duration / r;
        if (whole) { player.currentTime = Math.max(0, Math.min(len - 0.1, to)) * r; seekReq = 0; } // one track for the whole text: stay inside it
        else if (to >= 0 && to < len - 0.1) { player.currentTime = to * r; seekReq = 0; }
        else { seekPos = now; player.pause(); fin(); return; } // outside this sentence: the loop moves on
      }
      // the audio starts and ends with a little silence: map the middle part to the words
      const d = player.duration;
      if (track && played && isFinite(d) && d > 0) track(player.currentTime / d, player.currentTime);
    }, 50);
  });
}
const ALT = ["am_michael", "bf_emma", "bm_george", "af_bella", "am_fenrir"];
function naturalVoiceFor(voiceName) {
  const main = PRERECORDED_VOICES.includes(cfg.kvoice) || (cfg.live && !LIVE_TWIN[cfg.kvoice]) ? cfg.kvoice : DEFAULT_VOICE;
  if (/^el_/.test(voiceName || "") && PRERECORDED_VOICES.includes(voiceName)) return voiceName; // a named studio voice (Traveler role-play)
  const m = /^@alt(\d+)$/.exec(voiceName || "");
  if (!m) return main;
  const alts = (cfg.live ? ALT : PRERECORDED_VOICES).filter((v) => v !== main && !/^el_/.test(v));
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
function halt() {
  token++; wordSeq++;
  try { wordStop?.(); } catch {}
  try { activeSay?.end(); } catch {}
  try { if (player && !player.paused) player.pause(); } catch {}
  try { if (speechSynthesis.speaking || speechSynthesis.pending) { speechSynthesis.cancel(); return true; } } catch {}
  return false;
}

// speak("Hello [p] world [P] again", {slow:true})
// Speech state for the "loading / playing" indicator: "loading" → "playing" → "idle".
let stateFn = () => {}, speakSeq = 0, stateNow = "idle";
const speakSeqNow = () => speakSeq;
export function onSpeechState(fn) { stateFn = fn; }
// How far through the current text the voice is (0..1), for the player's progress line.
let progFn = () => {};
export function onSpeechProgress(fn) { progFn = fn; }
const prog = (f) => { try { progFn(Math.max(0, Math.min(1, f))); } catch {} };
const setState = (st, meta = {}) => { if (st !== stateNow) { stateNow = st; try { stateFn(st, meta); } catch {} } };
export function stop() { speakSeq++; paused = false; seekReq = 0; setState("idle"); return halt(); }
// 10 s back / forward: the playing loop picks up the request (seconds, + or -) and moves through
// the sentences and gaps of the current text using their real or estimated lengths.
let seekReq = 0, seekPos = 0;
export function seek(sec) { if (stateNow === "idle") return; seekReq += sec; }
const isPauseItem = (it) => it.pause != null;
const estSecs = (it) => (isPauseItem(it) ? it.pause / 1000 : it.dur || Math.max(0.8, wordsOf(it.text).length / 2.6)) / speedMul;
// From item i, `pos` seconds in, apply the pending seek: returns the item to play and the offset in it.
function resolveSeek(items, i, pos) {
  let t = pos + seekReq, j = i; seekReq = 0;
  while (t < 0 && j > 0) { j--; t += estSecs(items[j]); }
  if (t < 0) t = 0;
  while (j < items.length && t >= estSecs(items[j]) - 0.05) { t -= estSecs(items[j]); j++; }
  return { j, off: Math.max(0, t) };
}
// ---- one track for a whole text ----
const JOIN_SR = 24000;
const joinedCache = new Map(); // text key → { blob, segs, dur, rate } (the last few, so replays start at once)
async function decodeClip(blob) {
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ctx = new Ctx(1, JOIN_SR, JOIN_SR); // decoding resamples to 24 kHz mono-friendly buffers
  const ab = await blob.arrayBuffer();
  return new Promise((res, rej) => { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
}
function wavBlob(samples) {
  const n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); str(8, "WAVE"); str(12, "fmt "); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, JOIN_SR, true); v.setUint32(28, JOIN_SR * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const x = Math.max(-1, Math.min(1, samples[i])); v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
  return new Blob([buf], { type: "audio/wav" });
}
async function joinClips(items, todo, clips, leadSecs) {
  const bufs = await Promise.all(clips.map((a) => decodeClip(a.blob)));
  const lead = Math.round(leadSecs * JOIN_SR); // silence first: a sound output that was off loses the first moment
  let total = lead;
  items.forEach((it, i) => { if (isPauseItem(it)) total += Math.round((it.pause / 1000) * JOIN_SR); else { const k = todo.indexOf(i); if (k >= 0) total += bufs[k].length; } });
  const out = new Float32Array(total), segs = [];
  let at = lead;
  items.forEach((it, i) => {
    if (isPauseItem(it)) { at += Math.round((it.pause / 1000) * JOIN_SR); return; }
    const k = todo.indexOf(i); if (k < 0) return;
    const b = bufs[k], d = b.getChannelData(0);
    if (b.numberOfChannels > 1) { const d2 = b.getChannelData(1); for (let j = 0; j < d.length; j++) out[at + j] = (d[j] + d2[j]) / 2; } else out.set(d, at);
    const start = at / JOIN_SR, len = b.length / JOIN_SR, t = clips[k].times;
    segs.push({ i, start, len, times: t && t.length === it.words.length ? t.map(([s0, e0]) => [s0 + start, e0 + start]) : null });
    at += b.length;
  });
  return { blob: wavBlob(out), segs, dur: total / JOIN_SR, rate: clips[0].rate || 1 };
}
async function playJoined(items, todo, get, my, emit, onPrepare, voice) {
  const leadSecs = outputWarm() ? 0.15 : 0.6; // the output was off: give it time to switch on
  const key = `${voice}|${leadSecs}|${clipsKey(items)}`;
  let J = joinedCache.get(key);
  if (!J) {
    let done = 0;
    const clips = await Promise.all(todo.map((i) => get(i).then((a) => { done++; try { onPrepare && onPrepare(done, todo.length); } catch {} return a; })));
    if (my !== token) return true;
    if (clips.some((a) => !a)) return null; // a file is missing: play clip by clip instead
    try { J = await joinClips(items, todo, clips, leadSecs); } catch { return null; }
    if (my !== token) return true;
    if (!clips.some((a) => a.plain)) joinedCache.set(key, J); if (joinedCache.size > 4) joinedCache.delete(joinedCache.keys().next().value);
  }
  const { segs, dur } = J;
  const track = (f, ct) => {
    prog(ct / dur);
    if (!emit) return;
    let s = segs[0]; for (const x of segs) if (x.start <= ct + 0.04) s = x;
    const it = items[s.i];
    const w = s.times ? Math.max(0, s.times.findLastIndex((x) => x[0] <= ct + 0.04)) : wordAtFraction(it.words, (ct - s.start) / Math.max(0.2, s.len));
    emit(it.w0 + w);
  };
  if (emit) emit(items[segs[0].i].w0);
  await playBlob(J.blob, my, J.rate, track, 0, true);
  if (my === token) seekReq = 0;
  return true;
}
const clipsKey = (items) => items.map((it) => (isPauseItem(it) ? `[${it.pause}]` : `${it.tone ? `<${it.tone}> ` : ""}${it.text}`)).join("|");
// Pause / resume the voice that is playing now.
// The device voice is not paused with speechSynthesis.pause(): phones (iPhone especially) often
// drop the sentence or report it finished, so playback jumped ahead. Instead the sentence is
// cancelled and, on resume, said again from the word where it stopped (see sayOne).
let paused = false, activeSay = null;
export const isPaused = () => paused;
export const isSpeaking = () => stateNow !== "idle";
export function pause() {
  if (paused || stateNow === "idle") return;
  paused = true;
  try { if (player && !player.paused) player.pause(); } catch {}
  try { activeSay?.pause(); } catch {}
  setState("paused");
}
export function resume() {
  if (!paused) return;
  paused = false;
  try { if (player && player.src && player.paused && !player.ended && player.dataset.live === "1") player.play().catch(() => {}); } catch {}
  setState("playing");
  try { activeSay?.resume(); } catch {}
}
// medium / long audio gets a pause button
const isLong = (t) => /\[w:\d+\]/.test(t) || String(t).replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter(Boolean).length >= 9 || splitForSpeech(t).filter((x) => x.text).length >= 3;
// ---- keep the sound output awake ----
// Phones, Macs and Bluetooth headphones switch the sound output off when nothing plays and need
// a moment to switch it back on: the first part of the next audio is lost (the first word was cut
// when a text started). A silent sound kept running while the learner uses audio keeps it on;
// it stops a minute after the last audio. Before the very first start the track gets more silence.
let wakeCtx = null, wakeSrc = null, wakeTimer = 0, lastSound = 0;
function wakeAudio() {
  clearTimeout(wakeTimer);
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!wakeCtx) {
      wakeCtx = new Ctx();
      const b = wakeCtx.createBuffer(1, wakeCtx.sampleRate, wakeCtx.sampleRate);
      const g = wakeCtx.createGain(); g.gain.value = 0.0001; g.connect(wakeCtx.destination);
      wakeSrc = wakeCtx.createBufferSource(); wakeSrc.buffer = b; wakeSrc.loop = true; wakeSrc.connect(g); wakeSrc.start();
    }
    if (wakeCtx.state !== "running") wakeCtx.resume().catch(() => {});
  } catch {}
}
function sleepAudioSoon() {
  lastSound = performance.now();
  clearTimeout(wakeTimer);
  wakeTimer = setTimeout(() => { try { wakeCtx?.suspend(); } catch {} }, 60000);
}
const outputWarm = () => wakeCtx?.state === "running" && performance.now() - lastSound < 55000 && lastSound > 0;
export async function speak(text, opts = {}) {
  wakeAudio(); // in the tap itself: browsers only allow sound to start there
  const mine = ++speakSeq;
  if (!opts.cont) paused = false; // a new tap plays at once; the next line of a dialogue respects Pause
  setState(paused ? "paused" : "loading", { long: !!opts.long || isLong(text) });
  try { await speakInner(text, opts); } finally { sleepAudioSoon(); if (mine === speakSeq) setState("idle"); try { opts.onWord?.(-1); } catch {} }
}
async function speakInner(text, { slow = false, voiceName = "", tone = "", onWord = null, onPrepare = null } = {}) {
  let lastWord = -2;
  const emit = onWord ? (i) => { if (i !== lastWord) { lastWord = i; try { onWord(i); } catch {} } } : null;
  while (paused && speakSeq === speakSeqNow()) await wait(100);
  if (cfg.engine === "natural") {
    halt();
    const my = ++token;
    const ok = await speakNatural(text, slow, voiceName, my, emit, onPrepare, tone);
    if (ok || my !== token) return;
    // natural voice failed: fall back to the device voice
  }
  if (!window.speechSynthesis) return;
  const cancelled = halt();
  const my = ++token;
  // Chrome drops or cuts an utterance queued right after cancel(): give it a moment.
  if (cancelled) await wait(300);
  if (my !== token) return;
  const voice = pickVoice(voiceName);
  let base = 0;
  const devItems = splitForSpeech(text);
  devItems.forEach((it) => { if (!isPauseItem(it)) { it.w0 = base; base += wordsOf(it.text).length; } });
  let di = 0, off = 0;
  while (di < devItems.length) {
    if (my !== token) return;
    const it = devItems[di];
    prog(di / devItems.length);
    if (isPauseItem(it)) await pwait(it.pause, off * 1000 * speedMul);
    else {
      const n = wordsOf(it.text).length, b0 = it.w0;
      await sayOne(it.text, voice, slow, my, (i) => { prog((di + Math.min(1, (i + 1) / Math.max(1, n))) / devItems.length); emit && emit(b0 + Math.min(i, n - 1)); }, off / estSecs(it));
    }
    if (my !== token) return;
    if (seekReq) { const r = resolveSeek(devItems, di, seekPos); di = r.j; off = r.off; continue; }
    di++; off = 0;
  }
  if (my === token) prog(1);
}

// Natural voice: split into pauses and sentences, generate the next sentence while the
// current one plays. Returns false if the voice could not be generated.
// Voices without pre-recorded lessons borrow the closest recorded one when the whole text is
// recorded there: lessons then start at once instead of being made on the phone (slow).
const PRE_TWIN = { af_bella: "af_heart", am_fenrir: "am_michael", bm_fable: "bm_george" };
async function recordedVoice(voice, items) {
  if (PRERECORDED_VOICES.includes(voice) || !PRE_TWIN[voice]) return voice;
  const pre = await prerecorded(), has = (v) => items.every((it) => !it.text || pre[v]?.has(hashKey(v, it.text)));
  return !has(voice) && has(PRE_TWIN[voice]) ? PRE_TWIN[voice] : voice;
}
async function speakNatural(text, slow, voiceName, my, emit = null, onPrepare = null, tone = "") {
  const items = splitForSpeech(text);
  const voice = await recordedVoice(naturalVoiceFor(voiceName), items), speed = slow ? 0.8 : 1;
  // said with an intention ("celebrate"): its own recordings, or the plain ones in a voice that doesn't have them
  if (tone) { const pre = await prerecorded(); if (items.every((it) => !it.text || pre[voice]?.has(hashKey(voice, it.text, tone)))) items.forEach((it) => { if (it.text) it.tone = tone; }); }
  const gen = items.map(() => null);
  // Not every sentence is pre-recorded and the downloaded engine is still starting (e.g. just after
  // opening the app): wait for it, with "loading" showing, rather than use the robotic device voice.
  if (cfg.live && !kready) {
    const pre = await prerecorded();
    if (!items.every((it) => !it.text || pre[voice]?.has(hashKey(voice, it.text, it.tone)))) {
      await Promise.race([warmOnce(), wait(90000)]);
      if (my !== token) return true;
    }
  }
  const patient = cfg.live && kready; // the whole text is in the natural voice: never switch mid-way
  const get = (i) => (gen[i] ||= naturalAudio(items[i].text, voice, speed, patient, items[i].tone).catch(() => null));
  const dev = pickVoice(voiceName);
  // One voice for the whole text: if some sentences have no natural audio (e.g. the learner's own
  // words, not pre-recorded) and the natural engine isn't ready to make them, use the device voice
  // for everything instead of switching voices from sentence to sentence.
  if (!(cfg.live && kready)) {
    const pre = await prerecorded();
    const all = items.every((it) => !it.text || pre[voice]?.has(hashKey(voice, it.text, it.tone)));
    if (!all) { if (cfg.live) warmOnce(); return false; }
  }
  let base = 0;
  items.forEach((it) => { if (it.text) { it.w0 = base; it.words = wordsOf(it.text); base += it.words.length; } });
  // Make the sentences in order in the background and start playing as soon as the part that is
  // ready lasts longer than the time needed to make the rest: no long wait, and no stop mid-way.
  // (Sentences already made are saved on the device and come back at once.)
  const todo = items.map((it, i) => (it.text ? i : -1)).filter((i) => i >= 0);
  let done = 0, readySecs = 0;
  const t0 = performance.now();
  setState("loading", { cont: true });
  const preNow = await prerecorded();
  const allRec = todo.every((i) => preNow[voice]?.has(hashKey(voice, items[i].text, items[i].tone)));
  // Every sentence is recorded: join them into ONE track and play it in one go. Phones (iPhone
  // Safari) lose the start of each new clip when one audio element switches from clip to clip,
  // which cut the first word after every full stop. One track has no switches.
  // (One sentence too: it then gets the silence it needs before it.)
  if (allRec && todo.length >= 1) { const r = await playJoined(items, todo, get, my, emit, onPrepare, `${voice}|${speed}`); if (r !== null) return r; }
  const made = (async () => {
    for (const [n, i] of todo.entries()) {
      if (my !== token) return;
      if (allRec) todo.slice(n + 1, n + 4).forEach((k) => get(k)); // recorded files: download the next ones at the same time
      let a = await get(i);
      if (!a && patient && my === token) { gen[i] = null; a = await get(i); } // one more try
      if (a) { a.bounds = await speechBounds(a.blob); if (a.bounds.dur) items[i].dur = a.bounds.dur / (a.rate || 1); }
      readySecs += estSecs(items[i]);
      done++; try { onPrepare && onPrepare(done, todo.length); } catch {}
    }
  })();
  while (my === token && done < todo.length) {
    const left = todo.slice(done).reduce((x, k) => x + estSecs(items[k]), 0);
    const speedNow = readySecs / Math.max(0.1, (performance.now() - t0) / 1000); // seconds of audio made per second
    if (done >= 1 && (allRec || left / Math.max(0.05, speedNow) * 1.2 <= readySecs)) break;
    await Promise.race([made, wait(150)]);
  }
  if (my !== token) return true;
  let i = 0, off = 0;
  while (i < items.length) {
    if (my !== token) return true;
    const it = items[i];
    if (isPauseItem(it)) {
      prog(i / items.length); await pwait(it.pause, off * 1000 * speedMul);
    } else {
      let a = await Promise.race([get(i), wait(200).then(() => "wait")]);
      if (a === "wait") { setState("loading", { cont: true }); a = await get(i); }
      const bd = a?.bounds || { lead: 0.03, tail: 0.05 };
      const tm = a?.times?.length === it.words.length ? a.times : null; // measured word times (studio voice)
      const track = (f, ct) => { prog((i + f) / items.length); emit && emit(it.w0 + (tm && ct != null ? Math.max(0, tm.findLastIndex((w) => w[0] <= ct + 0.04)) : wordAtFraction(it.words, (f - bd.lead) / Math.max(0.2, 1 - bd.lead - bd.tail)))); };
      prog(i / items.length);
      if (emit) emit(it.w0);
      const played = a ? await playBlob(a.blob, my, a.rate, track, off) : false;
      if (my !== token) return true;
      if (a && player && isFinite(player.duration) && player.duration > 0) it.dur = player.duration / (a.rate || 1);
      if (!played && !seekReq && window.speechSynthesis) await sayOne(it.text, dev, slow, my, emit && ((k) => emit(it.w0 + Math.min(k, it.words.length - 1))), off / estSecs(it)); // no natural audio for this sentence, or it couldn't play
    }
    if (my !== token) return true;
    if (seekReq) { const r = resolveSeek(items, i, seekPos); i = r.j; off = r.off; continue; }
    i++; off = 0;
  }
  return true;
}

// Speak one sentence and resolve when it has really finished.
// Online voices (e.g. "Google UK English Male") don't always fire onend, and Chrome
// pauses long utterances after ~15 s, so we also watch speechSynthesis.speaking.
// Pause cancels the utterance; resume speaks the rest of the sentence from the current word.
function sayOne(t, voice, slow, my, track = null, fromFrac = 0) {
  return new Promise((res) => {
    let finished = false, u = null, poll = null, keep = null, cutAt = 0;
    let wordAt = 0; // character index (in t) of the word being said now
    const starts = [...t.matchAll(/\S+/g)].map((m) => m.index);
    const setWord = (charIdx) => {
      let k = 0; while (k + 1 < starts.length && starts[k + 1] <= charIdx) k++;
      wordAt = starts[k] ?? 0; track && track(k);
    };
    const done = () => { if (finished) return; finished = true; u = null; clearInterval(poll); clearInterval(keep); if (activeSay === ctl) activeSay = null; res(); };
    function start() {
      if (finished) return;
      if (my !== token) return done();
      const offset = wordAt, rest = t.slice(offset);
      if (!rest.trim()) return done();
      const utt = new SpeechSynthesisUtterance(rest);
      u = utt; current = utt; // keep a reference: Chrome can garbage-collect a playing utterance and cut it off
      if (voice) { utt.voice = voice; utt.lang = voice.lang; } else utt.lang = "en-US";
      utt.rate = (slow ? 0.78 : 0.97) * speedMul;
      let started = false, active = 0, spokenMs = 0, gotBoundary = false;
      utt.onstart = () => { if (utt !== u) return; started = true; if (my === token) setState("playing"); };
      // an utterance cancelled by Pause also ends: ignore it (utt !== u)
      utt.onend = utt.onerror = () => { if (utt === u && !paused) done(); };
      utt.onboundary = (e) => { if (utt !== u || (e.name && e.name !== "word")) return; gotBoundary = true; setWord(offset + e.charIndex); };
      speechSynthesis.speak(utt);
      clearInterval(poll); clearInterval(keep);
      poll = setInterval(() => {
        if (my !== token) return done();
        if (seekReq && utt === u) { // 10 s back / forward: hand over to the loop with where we are
          seekPos = (wordAt / Math.max(1, t.length)) * Math.max(0.8, wordsOf(t).length / 2.6) / speedMul;
          u = null; try { speechSynthesis.cancel(); } catch {} return done();
        }
        if (paused || utt !== u) return;
        active += 150;
        if (speechSynthesis.speaking) { started = true; setState("playing"); }
        else if (started || active > 4000) return done();
        // no word boundaries from this voice: estimate the word from the time spoken
        if (started && !gotBoundary) { spokenMs += 150; setWord(offset + Math.min(rest.length - 1, Math.floor((spokenMs / 1000) * 13 * utt.rate))); }
        if (active > 30000) done();
      }, 150);
      keep = setInterval(() => { if (!paused && utt === u && speechSynthesis.speaking) { speechSynthesis.pause(); speechSynthesis.resume(); } }, 10000);
    }
    const ctl = {
      end() { done(); },
      pause() { if (!u) return; u = null; cutAt = Date.now(); try { speechSynthesis.cancel(); } catch {} },
      // Chrome drops an utterance queued right after cancel(): leave a moment in between
      resume() { if (finished) return; setTimeout(() => { if (!paused) start(); }, Math.max(0, 350 - (Date.now() - cutAt))); }
    };
    activeSay = ctl;
    if (fromFrac > 0) setWord(Math.floor(Math.min(0.95, fromFrac) * t.length)); else if (track) track(0);
    if (!paused) start(); // if paused already, resume() starts it
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
// like wait(), but time stops while the voice is paused
const pwait = (ms, from = 0) => new Promise((r) => { let left = ms - from; const iv = setInterval(() => { if (!paused) left -= 100 * speedMul; if (seekReq) { seekPos = (ms - left) / 1000 / speedMul; clearInterval(iv); return r(); } if (left <= 0 || speakSeq !== seqAtWait) { clearInterval(iv); r(); } }, 100); const seqAtWait = speakSeq; });
