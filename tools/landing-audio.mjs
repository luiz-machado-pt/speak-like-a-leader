// Records the course page's sample lines (leader/index.html) in the course voice, with word timings
// for the highlight. Skips lines already recorded.
//   NODE_USE_ENV_PROXY=1 node tools/landing-audio.mjs
// Output: leader/audio/<name>.mp3 and leader/audio/words.json ({ name: [[start, end], …] } in seconds,
// one pair per word of the line split on spaces).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const conf = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/eleven-voices.json"), "utf8")).el_adam;
const KEY = process.env.ELEVENLABS_API_KEY || "proxy-injected"; // in the cloud session the proxy adds the key
const LINES = {
  before: "So… um… I think maybe we can start? Sorry, my internet is bad…",
  after: "Thanks for joining. The goal today is to agree on the budget.",
};
const dir = path.join(ROOT, "leader/audio");
fs.mkdirSync(dir, { recursive: true });
const wordsFile = path.join(dir, "words.json");
const words = fs.existsSync(wordsFile) ? JSON.parse(fs.readFileSync(wordsFile, "utf8")) : {};
const LEAD = 0.2; // silence before the voice (phones swallow the first ~0.1 s)

function wordTimes(al) {
  const out = []; let cur = null;
  al.characters.forEach((c, i) => {
    if (/\s/.test(c)) { if (cur) out.push(cur); cur = null; return; }
    const s = al.character_start_times_seconds[i], e = al.character_end_times_seconds[i];
    cur ? (cur[1] = e) : (cur = [s, e]);
  });
  if (cur) out.push(cur);
  return out.map(([s, e]) => [+(s + LEAD).toFixed(2), +(e + LEAD).toFixed(2)]);
}

for (const [name, text] of Object.entries(LINES)) {
  const out = path.join(dir, `${name}.mp3`);
  if (fs.existsSync(out) && words[name]) { console.log(`${name}: already recorded`); continue; }
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${conf.id}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST", headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: conf.model, seed: conf.seed ?? 7 }),
  });
  if (!r.ok) { console.error(`${name}: ${r.status} ${await r.text()}`); process.exit(1); }
  const d = await r.json(), tmp = path.join(os.tmpdir(), `landing-${name}.mp3`);
  fs.writeFileSync(tmp, Buffer.from(d.audio_base64, "base64"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-af", `loudnorm=I=-16:TP=-1.5:LRA=11,adelay=${LEAD * 1000}:all=1,apad=pad_dur=0.15`, "-ac", "1", "-ar", "44100", "-b:a", "64k", out]);
  fs.unlinkSync(tmp);
  words[name] = wordTimes(d.normalized_alignment || d.alignment);
  console.log(`${name}: ${words[name].length} words, ${text.split(" ").length} expected`);
}
fs.writeFileSync(wordsFile, JSON.stringify(words));
