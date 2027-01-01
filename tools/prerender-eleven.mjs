// Pre-records lesson audio with an ElevenLabs voice (the course's studio voice), with word timings
// for the karaoke highlight. Skips sentences already recorded, so it can be run again after content
// changes and only pays for the new sentences.
//   node tools/prerender-eleven.mjs el_adam --dry   # how many sentences / characters it would record
//   node tools/prerender-eleven.mjs el_adam         # record (key: ELEVENLABS_API_KEY, or the session proxy)
//   node tools/prerender-eleven.mjs el_adam --check [--fix]  # list (and remove) recordings with a noisy start or a beep
//   … --only "data center"   # only sentences containing these words      … --max 2000   # stop after about this many characters, retakes included
// Output: audio/<voice>/<hash>.mp3 and audio/<voice>/words.json ({ hash: [[start, end], …] } in seconds,
// one pair per word of the sentence split on spaces), then audio/manifest.json.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { allSentences, roleSentences, leaderSentences, tonedSentences } from "./sentences.mjs";
import { hashKey, COURSE_VOICES } from "../js/speechkey.js";
import { findBeep, BEEP_RATE } from "./beep.mjs";
import { startsNoisy, NOISE_RATE } from "./noise.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const CONF = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/eleven-voices.json"), "utf8"));
const KEY = process.env.ELEVENLABS_API_KEY || "proxy-injected"; // in this cloud session the proxy adds the key
const [voice, ...flags] = process.argv.slice(2);
const conf = CONF[voice];
if (!conf?.id) { console.error(`Unknown voice "${voice}". Voices: ${Object.keys(CONF).join(", ")}`); process.exit(1); }

const sentencesFor = () => (voice === "el_sarah" ? roleSentences() : voice === "el_matilda" ? leaderSentences() : allSentences()); // Matilda: Leader only (Traveler is recorded last) // the role-play voice records only its own lines
const dir = path.join(ROOT, "audio", voice);
fs.mkdirSync(dir, { recursive: true });
const wordsFile = path.join(dir, "words.json");
const words = fs.existsSync(wordsFile) ? JSON.parse(fs.readFileSync(wordsFile, "utf8")) : {};
// every recording this voice needs: a sentence, or a sentence with an intention ({ text, tone })
const LINES = [...sentencesFor().map((text) => ({ text, tone: "" })), ...(COURSE_VOICES.includes(voice) ? tonedSentences() : [])];
const keyOf = (x) => hashKey(voice, x.text, x.tone), fileOf = (x) => path.join(dir, `${keyOf(x)}.mp3`), nameOf = (x) => (x.tone ? `<${x.tone}> ${x.text}` : x.text);
const noisyStart = (file) => {
  const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-t", "0.8", "-ac", "1", "-ar", String(NOISE_RATE), "-f", "f32le", "-"]);
  return startsNoisy(new Float32Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + (pcm.length & ~3))));
};
// what is wrong with a recording ("noisy start", "beep at 2.52 s"), or null when it is clean
function fault(file) {
  if (noisyStart(file)) return "noisy start";
  const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", String(BEEP_RATE), "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  const at = findBeep(new Float32Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + (pcm.length & ~3))));
  return at == null ? null : `beep at ${at.toFixed(2)} s`;
}
if (flags.includes("--check")) {
  const bad = LINES.filter((x) => fs.existsSync(fileOf(x)) && fault(fileOf(x)));
  bad.forEach((x) => console.log(`${fault(fileOf(x))}: ${keyOf(x)} "${nameOf(x).slice(0, 70)}"`));
  console.log(`${bad.length} recordings with a noisy start or a beep${flags.includes("--fix") ? ": removed, run again without --check to record them" : ""}`);
  if (flags.includes("--fix")) bad.forEach((x) => fs.unlinkSync(fileOf(x)));
  process.exit(0);
}
const opt = (name) => { const i = flags.indexOf(name); return i < 0 ? null : flags[i + 1]; };
const only = opt("--only"), max = opt("--max") ? +opt("--max") : Infinity;
// a forgotten value must never mean "no limit"
if (flags.includes("--max") && !(max > 0 && isFinite(max))) { console.error("--max needs a number of characters"); process.exit(1); }
if (flags.includes("--only") && (!only || only.startsWith("--"))) { console.error("--only needs some words of the sentence"); process.exit(1); }
let sent = 0; // characters sent so far, tags and retakes included: what the recording costs
const todo = LINES.filter((x) => !fs.existsSync(fileOf(x)) && (!only || x.text.includes(only)));
const chars = todo.reduce((a, x) => a + x.text.length, 0);
console.log(`${voice}: ${todo.length} sentences to record, ${chars} characters (model ${conf.model})`);
if (flags.includes("--dry") || !todo.length) process.exit(0);
const limit = flags.includes("--sample") ? 12 : Infinity;

// Silence added before each sentence: phones swallow the first ~0.1 s when a new clip starts, and the
// studio voice starts speaking right away. Word times are shifted by the same amount.
const LEAD = 0.2;
// Sentences whose word in CAPITALS must sound stressed (tools/eleven-stress.json). The voice mostly ignores capitals, so
// the word gets an [emphasized] tag (never spoken) and stability 0 (v27.11, Day 10: every version had the same stressed word).
const STRESS = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, "tools/eleven-stress.json"), "utf8")));
const CAPS = /\b[A-Z][A-Z']+\b/g;
// How each intention is acted (tools/eleven-tones.json): tags for the voice before the sentence, never spoken.
const TONES = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/eleven-tones.json"), "utf8"));
const asked = ({ text: s, tone }) => (tone ? { text: `${TONES[tone].tags} ${s}`, voice_settings: { ...conf.settings, ...TONES[tone].settings } } : STRESS.has(s) ? { text: s.replace(CAPS, "[emphasized] $&"), voice_settings: { ...conf.settings, stability: 0 } } : { text: s, ...(conf.settings ? { voice_settings: conf.settings } : {}) });
// The API reports a tagged word up to 0.5 s late (the tag "uses" that time): its real start is the first sound after the
// quietest moment between the word before it and the reported start. file: the take without the added silence.
function realStarts(s, times, file) {
  if (!STRESS.has(s)) return times;
  const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  const x = new Float32Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + (pcm.length & ~3)));
  const db = (t) => { let e = 0; const i = Math.round(t * 16000); for (let j = i; j < i + 240; j++) e += (x[j] || 0) ** 2; return 10 * Math.log10(e / 240 + 1e-12); };
  s.split(" ").forEach((w, k) => {
    if (!w.match(CAPS)) return;
    const at = []; for (let t = Math.max(0, (k ? times[k - 1][1] : 0) - 0.03); t < times[k][0] + 0.02; t += 0.01) at.push([t, db(t)]);
    const low = at.reduce((m, a, i) => (a[1] < at[m][1] ? i : m), 0), on = at.slice(low).find((a) => a[1] > Math.max(-36, at[low][1] + 8));
    if (on) times[k][0] = Math.round(on[0] * 100) / 100;
  });
  return times;
}
// Character times from the API → one [start, end] per word (words = runs of non-space characters).
function wordTimes(al) {
  const out = []; let cur = null, tag = false;
  al.characters.forEach((c, i) => {
    if (c === "[") tag = true; // a tag for the voice is not a word
    if (tag) { if (c === "]") tag = false; return; }
    if (/\s/.test(c)) { if (cur) out.push(cur); cur = null; return; }
    const s = al.character_start_times_seconds[i], e = al.character_end_times_seconds[i];
    cur ? (cur[1] = e) : (cur = [s, e]);
  });
  if (cur) out.push(cur);
  return out.map(([s, e]) => [Math.round(s * 100) / 100, Math.round(e * 100) / 100]);
}

// The voice sometimes starts a sentence with a loud burst of noise (heard as a robotic sound before the
// first word). It comes from the API itself and depends on the seed, so every take is checked and, if its
// start is noisy, recorded again with another seed. Seeds that differ from the default are kept in
// tools/eleven-seeds.json so a re-recording gives the same clean take.
const seedsFile = path.join(ROOT, "tools/eleven-seeds.json");
const seeds = fs.existsSync(seedsFile) ? JSON.parse(fs.readFileSync(seedsFile, "utf8")) : {};
const SEED_TRIES = [conf.seed ?? 7, 11, 23, 31, 42, 57, 64, 77, 88, 99];
const reviewFile = path.join(ROOT, "tools/noisy-review.json"), review = [];
process.on("exit", () => { if (!review.length) return; const all = fs.existsSync(reviewFile) ? JSON.parse(fs.readFileSync(reviewFile, "utf8")) : {}; all[voice] = [...new Set([...(all[voice] || []), ...review])].sort(); fs.writeFileSync(reviewFile, JSON.stringify(all, null, 1) + "\n"); });
async function one(x) {
  const h = keyOf(x), s = nameOf(x);
  const order = seeds[h] != null ? [seeds[h], ...SEED_TRIES.filter((x) => x !== seeds[h])] : SEED_TRIES;
  // conf.tries (tools/eleven-voices.json) caps the seeds tried per sentence. Matilda: the check was made for Adam's voice
  // and also flags her clean vowel starts (the owner listened: all clean), so after the cap the take is kept and listed
  // in tools/noisy-review.json for a listen instead of spending credits on more seeds.
  const tries = order.slice(0, conf.tries || order.length);
  for (const seed of tries) {
    try { await take(x, seed); } catch (e) { fs.rmSync(fileOf(x), { force: true }); delete words[h]; throw e; } // stopped between two seeds: never keep the faulty take
    const bad = fault(fileOf(x));
    if (!bad) { if (seed !== (conf.seed ?? 7)) seeds[h] = seed; else delete seeds[h]; return; }
    if (seed !== tries[tries.length - 1]) console.log(`${bad}, trying another seed: "${s.slice(0, 50)}"`);
  }
  if (conf.tries) { if (tries[tries.length - 1] !== (conf.seed ?? 7)) seeds[h] = tries[tries.length - 1]; review.push(s); console.log(`kept for a listen: "${s.slice(0, 50)}"`); return; }
  throw new Error("noisy start or beep with every seed");
}
async function take(x, seed) {
  const s = x.text, body = { ...asked(x), model_id: conf.model, seed };
  if (sent + body.text.length > max) throw new Error("budget reached (--max)");
  sent += body.text.length;
  for (let attempt = 1; attempt <= 5; attempt++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${conf.id}/with-timestamps?output_format=mp3_44100_128`, {
      method: "POST", headers: { "xi-api-key": KEY, "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    if (r.ok) {
      const d = await r.json();
      const h = keyOf(x), tmp = path.join(os.tmpdir(), `el-${h}.mp3`);
      fs.writeFileSync(tmp, Buffer.from(d.audio_base64, "base64"));
      const times = realStarts(x.tone ? "" : s, wordTimes(d.normalized_alignment || d.alignment), tmp);
      // same loudness for every sentence (-16 LUFS, the usual level for speech on phones), mono
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-af", `loudnorm=I=-16:TP=-1.5:LRA=11,adelay=${LEAD * 1000}:all=1,apad=pad_dur=0.15`, "-ac", "1", "-ar", "44100", "-b:a", "64k", path.join(dir, `${h}.mp3`)]);
      fs.unlinkSync(tmp);
      words[h] = times.map(([a, b]) => [+(a + LEAD).toFixed(2), +(b + LEAD).toFixed(2)]);
      return;
    }
    const msg = await r.text();
    if (r.status === 429 || r.status >= 500) { await new Promise((ok) => setTimeout(ok, 2000 * attempt)); continue; }
    throw new Error(`${r.status} ${msg.slice(0, 300)}`);
  }
  throw new Error("gave up after 5 tries");
}

let done = 0, failed = 0;
const queue = todo.slice(0, limit);
async function worker() {
  while (queue.length) {
    const x = queue.shift();
    try { await one(x); done++; } catch (e) { failed++; console.error(`failed: "${nameOf(x)}": ${e.message}`); if (/quota|credits|payment|subscription|budget/i.test(e.message)) { queue.length = 0; } }
    if (done % 25 === 0) { fs.writeFileSync(wordsFile, JSON.stringify(words)); console.log(`${done} recorded…`); }
  }
}
await Promise.all([worker(), worker(), worker()]);
fs.writeFileSync(wordsFile, JSON.stringify(words));
fs.writeFileSync(seedsFile, JSON.stringify(seeds, null, 1) + "\n");
console.log(`${voice}: ${done} recorded, ${failed} failed, ${sent} characters sent. Now run: node tools/prerender.mjs --manifest`);
