import { INDUSTRY_ORDER } from "../js/industries.js";
// Collect every sentence Listen mode can speak (all days, all industries) into tools/episode-sentences.json,
// so the recording list (tools/sentences.mjs) includes them and episodes play fully in the course voice.
// Run after changing lesson content (needs the app served on :8765, e.g. `python3 -m http.server 8765`):
//   node tools/episode-sentences.mjs
import { createRequire } from "node:module";
import fs from "node:fs";
import { splitForSpeech } from "../js/speechkey.js";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.argv[2] || "http://localhost:8765/";
const b = await chromium.launch(); const p = await b.newPage();
await p.goto(base + "?ep" + Date.now());
await p.evaluate(() => { localStorage.clear(); localStorage.setItem("sll.progress.v1", JSON.stringify({ profile: { name: "Ana", onboarded: true, lang: "en", industry: "general" }, days: {}, sounds: [] })); });
await p.goto(base + "?ep" + Date.now()); await p.waitForFunction(() => typeof window.__epTexts === "function");
const all = new Set();
for (const ind of INDUSTRY_ORDER)
  for (let r = 0; r < 12; r++) { // questions and cards are drawn at random: draw many times
    (await p.evaluate((i) => window.__epTexts(i), ind)).forEach((t) => all.add(t));
  }
await b.close();
// lines drawn at random keep their place: a list that lost one would make --manifest delete its paid recording
const file = new URL("./episode-sentences.json", import.meta.url), out = new Set(JSON.parse(fs.readFileSync(file, "utf8")));
for (const t of all) for (const it of splitForSpeech(t)) if (it.text) out.add(it.text);
fs.writeFileSync(file, JSON.stringify([...out].sort(), null, 1) + "\n");
console.log("episode sentences:", out.size);
