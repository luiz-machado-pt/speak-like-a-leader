// Real app screenshots for the marketing material (landing pages, schools PDF, Hotmart, company site).
// Serve the app first:  python3 -m http.server 8765
// Then:                 node tools/marketing-shots.mjs [--size landing|tall] [--only name,name] [--lang pt|en]
//   landing: 390×760 at 2× (780×1520), the phone frames on /leader/ and in the PDF
//   tall:    390×844 at 3× (1170×2532), for the 1080×1350 Hotmart / Instagram images
// Example learner: "Ana", Marketing, Days 1 and 2 done, on Day 3. Writes launch/shots/<size>/<lang>/<name>.png.
// The "result" shot records a real Adam reading of the Day 1 text through the fake microphone
// (--read-wav <file>, made from the pre-recorded sentences) with the speech model stubbed to what was read.
import { createRequire } from "node:module";
import fs from "node:fs";
import { makeCode } from "../js/access.js";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SIZE = arg("--size", "landing"), ONLY = arg("--only", ""), LANGS = arg("--lang", "pt,en").split(","), WAV = arg("--read-wav", "");
// --photo <path from the repo root> [--photo-pos "50% 35%"] [--suffix -x]: show another photo on Home (the "today" shot)
const PHOTO = arg("--photo", ""), PHOTO_POS = arg("--photo-pos", "50% 35%"), SUFFIX = arg("--suffix", "");
const VIEW = SIZE === "tall" ? { width: 390, height: 844, scale: 3 } : { width: 390, height: 760, scale: 2 };
const BASE = "http://localhost:8765/";
const out = (lang, name) => { const d = new URL(`../launch/shots/${SIZE}/${lang}/`, import.meta.url); fs.mkdirSync(d, { recursive: true }); return new URL(`${name}${SUFFIX}.png`, d).pathname; };

const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const monday = () => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
const res = (match, extra = {}) => ({ at: Date.now() - 2 * 864e5, metrics: { match, wpm: 132, fillersPerMin: 1.2, words: 120, speakSeconds: 55, pauses: 6, ...extra } });
const STATE = (lang) => ({
  profile: { name: "Ana", industry: "marketing", onboarded: true, lang, voice: "", installHidden: true },
  license: { code: makeCode(() => 0), at: new Date().toISOString() }, // a buyer's view, with everything open (no "Locked" badges); the code belongs to nobody
  xp: 186, talkSeconds: 14 * 60, streak: 2, lastDay: day(0),
  week: { id: monday(), xp0: 60, talk0: 0 }, // 126 of the 300-point weekly goal on Home
  days: {
    1: { done: true, completedAt: Date.now() - 2 * 864e5, steps: { 0: res(null, { words: 95, wpm: 152, fillersPerMin: 4.1 }), 2: res(86) } },
    2: { done: true, completedAt: Date.now() - 864e5, steps: { 1: res(null, { words: 110, wpm: 138, fillersPerMin: 2.2 }), 3: res(93), 5: res(95) } },
  },
  baseline: { read: { metrics: { match: 86, wpm: 151 }, at: Date.now() - 2 * 864e5 }, free: { metrics: { fillersPerMin: 4.1, wpm: 152, words: 95 }, at: Date.now() - 2 * 864e5 } },
  cards: ["Thanks for waiting.", "Let me be clear."],
  twTries: { "tw-general-0-0:Think through these three things.": [
    { n: 1, match: 67, text: "Tink true these tree tings.", pts: 3, clip: "demo1" },
    { n: 2, match: 83, text: "Think through these tree things.", pts: 3, clip: "demo2" },
    { n: 3, match: 100, text: "Think through these three things.", pts: 5, clip: "demo3" }] },
  rank: { on: false },
});

const SHOTS = {
  today: { hash: "#/", industry: "general" }, // the business meeting photo on Home
  hello: { hash: "#/hello", fresh: true },
  pick: { hash: "#/day/2/", find: "[data-pick3]" },
  twisters: { hash: "#/twisters", scrollTo: ".tries", up: ".textcard, .card, .item, .tw", offset: 120 },
  course: { hash: "#/course" },
  gym: { hash: "#/day/2/1", gym: true }, // Mouth Gym: two exercises done, the third in its timed turn
  "studio-list": { hash: "#/studio" },
  "studio-speech": { hash: "#/studio/s/jobs-stanford", scrollTo: "[data-passage]", up: ".card", offset: 16 },
  "studio-technique": { hash: "#/studio/t/three" },
  read: { hash: "#/day/1/2", fresh: true, play: true },
  result: { hash: "#/day/1/2", fresh: true, record: true },
};

const stub = `export const transcribe = async () => { const s = document.querySelector('[data-script]')?.innerText || ''; return s.replace('strategic', 'strategy').replace('determine', 'decide'); };
export const transcribeWords = async () => ({ text: '', chunks: [] }); export const warmUp = async () => {}; export function onProgress() {}`;

const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", ...(WAV ? [`--use-file-for-fake-audio-capture=${WAV}`] : [])] });
for (const lang of LANGS) for (const [name, s] of Object.entries(SHOTS)) {
  if (ONLY && !ONLY.split(",").includes(name)) continue;
  const c = await b.newContext({ viewport: { width: VIEW.width, height: VIEW.height }, deviceScaleFactor: VIEW.scale, permissions: ["microphone"], locale: lang === "pt" ? "pt-BR" : "en-US" });
  await c.route(/workers\.dev|jsdelivr|huggingface/, (r) => r.abort());
  await c.route(/js\/asr\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: stub }));
  const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(BASE + "?a#/terms");
  const st = STATE(lang); if (s.industry) st.profile.industry = s.industry;
  if (s.fresh) { st.days = {}; st.baseline = {}; st.xp = name === "hello" ? 0 : 5; st.streak = name === "hello" ? 0 : 1; st.twTries = {}; st.cards = []; }
  await p.evaluate((st) => { localStorage.clear(); localStorage.setItem("sll.landed", "1"); localStorage.setItem("sll.progress.v1", JSON.stringify(st)); }, st);
  let hash = s.hash;
  if (s.find) { // the first step of the day that shows this element
    for (let i = 0; i < 8; i++) { await p.goto(BASE + `?s${i}` + s.hash + i); await p.waitForTimeout(900); if (await p.locator(s.find).count()) { hash = s.hash + i; break; } }
  } else { await p.goto(BASE + "?b" + hash); }
  await p.waitForTimeout(1500);
  if (PHOTO && name === "today") { await p.evaluate(([src, pos]) => { const h = document.querySelector(".hero"); h.style.setProperty("--hero-img", `url(${new URL(src, location.origin + "/").href})`); h.style.setProperty("--hero-pos", pos); }, [PHOTO, PHOTO_POS]); await p.waitForTimeout(800); }
  if (s.scrollTo) { await p.locator(s.scrollTo).first().evaluate((el, up) => { (up ? el.closest(up) || el : el).scrollIntoView({ block: "start" }); }, s.up || ""); await p.evaluate((d) => scrollBy(0, -d), s.offset ?? 90); await p.waitForTimeout(400); }
  if (s.gym) {
    await p.evaluate((lang) => {
      const rows = [...document.querySelectorAll("[data-g]")];
      rows.slice(0, 2).forEach((r) => r.classList.add("done"));
      const r = rows[2]; r.classList.add("on");
      const turn = r.querySelector("[data-gturn]"); turn.hidden = false;
      const bar = turn.querySelector("i"); bar.style.transition = "none"; bar.style.width = "55%";
      turn.querySelector(".gymlabel").textContent = lang === "pt" ? "Sua vez · 7 s" : "Your turn · 7 s";
      document.querySelector(".gymlist")?.previousElementSibling?.scrollIntoView({ block: "start" }); scrollBy(0, -100);
    }, lang);
    await p.waitForTimeout(400);
  }
  if (s.play) { await p.locator("[data-vp] button").first().click(); await p.waitForTimeout(5200); }
  if (s.record) {
    await p.click("[data-rec]"); await p.waitForTimeout(43500); await p.click("[data-rec]");
    await p.waitForSelector(".resultcard, [data-out] .card", { timeout: 60000 }); await p.waitForTimeout(1500);
    await p.locator("[data-out]").evaluate((el) => el.scrollIntoView({ block: "start" })); await p.evaluate(() => scrollBy(0, -20)); await p.waitForTimeout(600);
  }
  await p.screenshot({ path: out(lang, name) });
  console.log(lang, name, hash, errs.length ? errs : "");
  await c.close();
}
await b.close();
