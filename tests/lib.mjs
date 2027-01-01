// Shared by every test: a local copy of the app, a phone-sized browser with a fake microphone (a clip of the course
// voice), a stand-in for the speech model, and saved progress to start from. Nothing here touches the live site.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { makeCode } from "../js/access.js";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = createRequire(import.meta.url)("playwright");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".woff2": "font/woff2", ".wasm": "application/wasm" };

export function check(ok, message) { if (!ok) throw new Error(message); }
export function same(got, want, what) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g !== w) throw new Error(`${what}: expected ${w}, got ${g}`);
}

// Listens on this computer only: it serves the whole project folder.
export function serveApp() {
  const server = http.createServer((req, res) => {
    let file = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(0, "localhost", () => ok({ url: `http://localhost:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } })));
}

// The browser can't reach any address but this computer: requests sent while a page closes skip the routes below.
export const launch = () => chromium.launch({ args: ["--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${path.join(ROOT, "tests/fixtures/speech.wav")}`] });

// One fresh phone. heard: what the stand-in speech model answers, one per recording (the last one repeats).
// fonts: false = Google Fonts can't be reached.
export async function phone(browser, url, { heard = ["Hello."], fonts = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["microphone"] });
  // only the local app is reachable: no test can ever write to the live backup
  await ctx.route((u) => u.hostname !== "localhost", (r) => {
    const host = new URL(r.request().url()).hostname;
    if (/workers\.dev$/.test(host)) return r.fulfill({ status: 200, body: "{}" });
    if (fonts && /^fonts\./.test(host)) return r.fulfill({ contentType: "text/css", body: "" });
    return r.abort();
  });
  await ctx.route(/\/js\/asr\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: `const h = ${JSON.stringify(heard)}; let k = 0; const next = () => h[Math.min(k++, h.length - 1)];
    export function onProgress() {} export const warmUp = async () => true; export const transcribe = async () => next(); export const transcribeWords = async () => ({ text: next(), chunks: [] });` }));
  const page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => errors.push(e.message));
  let visit = 0;
  return {
    ctx, page, errors,
    open: async (hash) => { await page.goto(`${url}/?t=${++visit}${hash}`); await page.locator("main").first().waitFor(); await page.waitForTimeout(700); },
    // progress as saved on a learner's phone; extra: other localStorage keys
    start: async (progress, extra = {}) => {
      await page.goto(`${url}/?seed#/terms`);
      await page.evaluate(([p, x]) => { localStorage.clear(); localStorage.setItem("sll.landed", "1"); for (const k in x) localStorage.setItem(k, x[k]); localStorage.setItem("sll.progress.v1", JSON.stringify(p)); }, [{ license: BUYER, ...progress }, extra]);
    },
    saved: () => page.evaluate(() => JSON.parse(localStorage.getItem("sll.progress.v1"))),
  };
}

// Tests run as a buyer: a well-formed code that belongs to nobody. Pass license: null for someone who hasn't bought.
export const BUYER = { code: makeCode(() => 0), at: "2026-12-01T12:00:00.000Z" };
export const profile = (more = {}) => ({ name: "Ana", onboarded: true, lang: "en", modelReady: true, ...more });
export const doneDays = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, { done: true, steps: {} }]));
export const take = (role, day, step, at, metrics = {}) => ({ role, clipId: `d${day}s${step}`, at, transcript: "I learned a lot.", metrics: { wpm: 149, fillersPerMin: 0, speakSeconds: 38, match: 95, power: 100, vm: { melody: 5.2, falling: 33, strongEnds: 80 }, ...metrics } });
