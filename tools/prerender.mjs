// Pre-records lesson audio with Kokoro (Apache 2.0) so the app plays it instantly.
// Runs in GitHub Actions (see .github/workflows/prerender-audio.yml), or on any computer with Node + ffmpeg:
//   npm install --no-save kokoro-js@1.2.1
//   node tools/prerender.mjs af_heart          # record one voice (skips sentences already recorded)
//   node tools/prerender.mjs --manifest        # rebuild audio/manifest.json and remove outdated files
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { allSentences, roleSentences, leaderSentences, tonedSentences } from "./sentences.mjs";
import { hashKey, PRERECORDED_VOICES, COURSE_VOICES } from "../js/speechkey.js";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const AUDIO = path.join(ROOT, "audio");
const sentences = allSentences();

function writeManifest() {
  const voices = {};
  for (const v of PRERECORDED_VOICES) {
    const dir = path.join(AUDIO, v);
    if (!fs.existsSync(dir)) continue;
    const wanted = new Set((v === "el_sarah" ? roleSentences() : v === "el_matilda" ? leaderSentences() : sentences).map((s) => hashKey(v, s))); // the role-play voice has only its own lines
    if (COURSE_VOICES.includes(v)) tonedSentences().forEach((x) => wanted.add(hashKey(v, x.text, x.tone)));
    const have = [];
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith(".mp3")) continue; // words.json (word timings) stays
      const h = f.replace(/\.mp3$/, "");
      if (wanted.has(h)) have.push(h); else fs.unlinkSync(path.join(dir, f)); // sentence no longer in the course
    }
    voices[v] = have.sort();
    const wf = path.join(dir, "words.json"); // drop timings of sentences no longer in the course
    if (fs.existsSync(wf)) { const w = JSON.parse(fs.readFileSync(wf, "utf8")); for (const h of Object.keys(w)) if (!wanted.has(h)) delete w[h]; fs.writeFileSync(wf, JSON.stringify(w)); }
  }
  fs.mkdirSync(AUDIO, { recursive: true });
  fs.writeFileSync(path.join(AUDIO, "manifest.json"), JSON.stringify({ v: 1, format: "mp3", voices }));
  console.log("manifest:", Object.entries(voices).map(([v, a]) => `${v} ${a.length}/${sentences.length + (COURSE_VOICES.includes(v) ? tonedSentences().length : 0)}`).join(", "));
}

async function record(voices) {
  const { KokoroTTS } = await import("kokoro-js");
  const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
  const budgetMs = (+process.env.BUDGET_MIN || 330) * 60000, t0 = Date.now();
  const tmp = path.join(os.tmpdir(), `kokoro-${process.pid}.wav`);
  for (const voice of voices) {
    const dir = path.join(AUDIO, voice);
    fs.mkdirSync(dir, { recursive: true });
    let made = 0, skipped = 0;
    for (const s of sentences) {
      const out = path.join(dir, `${hashKey(voice, s)}.mp3`);
      if (fs.existsSync(out)) { skipped++; continue; }
      if (Date.now() - t0 > budgetMs) { console.log(`time budget reached: run again to continue (${voice}: ${made} new)`); return; }
      const audio = await tts.generate(s, { voice });
      await audio.save(tmp);
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-ac", "1", "-ar", "24000", "-b:a", "40k", out]);
      if (++made % 50 === 0) console.log(`${voice}: ${made} new, ${skipped} already done, ${Math.round((Date.now() - t0) / 60000)} min`);
    }
    console.log(`${voice}: done (${made} new, ${skipped} already done)`);
  }
}

const args = process.argv.slice(2);
if (args[0] === "--manifest") writeManifest();
else { await record(args[0] ? args[0].split(",") : PRERECORDED_VOICES.filter((v) => !v.startsWith("el_"))); writeManifest(); } // el_* voices: tools/prerender-eleven.mjs
