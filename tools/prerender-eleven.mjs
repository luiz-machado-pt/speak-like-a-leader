// Pre-records lesson audio with an ElevenLabs voice (the course's studio voice), with word timings
// for the karaoke highlight. Skips sentences already recorded, so it can be run again after content
// changes and only pays for the new sentences.
//   node tools/prerender-eleven.mjs el_adam --dry   # how many sentences / characters it would record
//   node tools/prerender-eleven.mjs el_adam         # record (key: ELEVENLABS_API_KEY, or the session proxy)
// Output: audio/<voice>/<hash>.mp3 and audio/<voice>/words.json ({ hash: [[start, end], …] } in seconds,
// one pair per word of the sentence split on spaces), then audio/manifest.json.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { allSentences } from "./sentences.mjs";
import { hashKey } from "../js/speechkey.js";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const CONF = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/eleven-voices.json"), "utf8"));
const KEY = process.env.ELEVENLABS_API_KEY || "proxy-injected"; // in this cloud session the proxy adds the key
const [voice, ...flags] = process.argv.slice(2);
const conf = CONF[voice];
if (!conf?.id) { console.error(`Unknown voice "${voice}". Voices: ${Object.keys(CONF).join(", ")}`); process.exit(1); }

const dir = path.join(ROOT, "audio", voice);
fs.mkdirSync(dir, { recursive: true });
const wordsFile = path.join(dir, "words.json");
const words = fs.existsSync(wordsFile) ? JSON.parse(fs.readFileSync(wordsFile, "utf8")) : {};
const todo = allSentences().filter((s) => !fs.existsSync(path.join(dir, `${hashKey(voice, s)}.mp3`)));
const chars = todo.reduce((a, s) => a + s.length, 0);
console.log(`${voice}: ${todo.length} sentences to record, ${chars} characters (model ${conf.model})`);
if (flags.includes("--dry") || !todo.length) process.exit(0);
const limit = flags.includes("--sample") ? 12 : Infinity;

// Silence added before each sentence: phones swallow the first ~0.1 s when a new clip starts, and the
// studio voice starts speaking right away. Word times are shifted by the same amount.
const LEAD = 0.2;
// Character times from the API → one [start, end] per word (words = runs of non-space characters).
function wordTimes(al) {
  const out = []; let cur = null;
  al.characters.forEach((c, i) => {
    if (/\s/.test(c)) { if (cur) out.push(cur); cur = null; return; }
    const s = al.character_start_times_seconds[i], e = al.character_end_times_seconds[i];
    cur ? (cur[1] = e) : (cur = [s, e]);
  });
  if (cur) out.push(cur);
  return out.map(([s, e]) => [Math.round(s * 100) / 100, Math.round(e * 100) / 100]);
}

async function one(s) {
  const body = { text: s, model_id: conf.model, seed: conf.seed ?? 7, ...(conf.settings ? { voice_settings: conf.settings } : {}) };
  for (let attempt = 1; attempt <= 5; attempt++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${conf.id}/with-timestamps?output_format=mp3_44100_128`, {
      method: "POST", headers: { "xi-api-key": KEY, "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    if (r.ok) {
      const d = await r.json();
      const h = hashKey(voice, s), tmp = path.join(os.tmpdir(), `el-${h}.mp3`);
      fs.writeFileSync(tmp, Buffer.from(d.audio_base64, "base64"));
      // same loudness for every sentence (-16 LUFS, the usual level for speech on phones), mono
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-af", `loudnorm=I=-16:TP=-1.5:LRA=11,adelay=${LEAD * 1000}:all=1,apad=pad_dur=0.15`, "-ac", "1", "-ar", "44100", "-b:a", "64k", path.join(dir, `${h}.mp3`)]);
      fs.unlinkSync(tmp);
      words[h] = wordTimes(d.normalized_alignment || d.alignment).map(([a, b]) => [+(a + LEAD).toFixed(2), +(b + LEAD).toFixed(2)]);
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
    const s = queue.shift();
    try { await one(s); done++; } catch (e) { failed++; console.error(`failed: "${s}": ${e.message}`); if (/quota|credits|payment|subscription/i.test(e.message)) { queue.length = 0; } }
    if (done % 25 === 0) { fs.writeFileSync(wordsFile, JSON.stringify(words)); console.log(`${done} recorded…`); }
  }
}
await Promise.all([worker(), worker(), worker()]);
fs.writeFileSync(wordsFile, JSON.stringify(words));
console.log(`${voice}: ${done} recorded, ${failed} failed. Now run: node tools/prerender.mjs --manifest`);
