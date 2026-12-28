// node tests/speed.mjs → how long the app takes to open on a mid-range phone, and how much it downloads (about 40 s).
// Prints today's numbers next to the targets in docs/TARGETS.md and exits with 1 when one slips.
// Same simulated phone every time: 4x slower processor, 1.6 Mbit/s and 150 ms delay (a slow 4G connection), files gzipped
// as GitHub Pages does. Run it alone: anything else running on the computer makes the numbers worse.
import http from "node:http";
import zlib from "node:zlib";
import { serveApp, launch, phone, profile, doneDays } from "./lib.mjs";

const TARGETS = { first: 3000, back: 3000, size: 320 }; // ms, ms, KB: keep the same as docs/TARGETS.md
const RUNS = 5;

const app = await serveApp();
const packed = new Map(); // compressed once, so the server's own work doesn't count
const site = http.createServer(async (req, res) => {
  if (!packed.has(req.url)) {
    const r = await fetch(app.url + req.url), type = r.headers.get("content-type") || "";
    const raw = Buffer.from(await r.arrayBuffer()), gz = /html|javascript|css|json|svg/.test(type);
    packed.set(req.url, { status: r.status, body: gz ? zlib.gzipSync(raw) : raw, head: { "content-type": type, "cache-control": "no-store", ...(gz && { "content-encoding": "gzip" }) } });
  }
  const f = packed.get(req.url);
  res.writeHead(f.status, { ...f.head, "content-length": f.body.length }); res.end(f.body);
});
await new Promise((ok) => site.listen(0, "localhost", ok));
const url = `http://localhost:${site.address().port}`;
const browser = await launch();

// Opens `path` on a phone with `progress` saved (null: a new learner) and waits until `shows` is on the screen.
async function open(path, shows, progress) {
  const p = await phone(browser, url);
  if (progress) await p.start(progress);
  const cdp = await p.ctx.newCDPSession(p.page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  let bytes = 0; cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; });
  const t0 = Date.now();
  await p.page.goto(url + path, { waitUntil: "commit" });
  await p.page.locator(shows).first().waitFor({ timeout: 30000 });
  const ms = Date.now() - t0, kb = Math.round(bytes / 1024);
  if (p.errors.length) throw new Error(`JavaScript errors: ${p.errors.join(" | ")}`);
  await p.ctx.close();
  return { ms, kb };
}
const middle = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
async function measure(...what) {
  await open(...what); // warm-up, not counted
  const runs = []; for (let i = 0; i < RUNS; i++) runs.push(await open(...what));
  return { ms: middle(runs.map((r) => r.ms)), kb: middle(runs.map((r) => r.kb)) };
}

let slipped = 0;
const report = (name, got, target, unit) => { const ok = got <= target; if (!ok) slipped++; console.log(`${ok ? "ok     " : "SLIPPED"} ${name}: ${got} ${unit} (target: ${target} or less)`); };
try {
  const first = await measure("/?start#/start", "[data-name]", null);
  const back = await measure("/?t=1#/", "main", { profile: profile(), days: doneDays(3) });
  report("new learner sees the welcome form", first.ms, TARGETS.first, "ms");
  report("returning learner sees Today (nothing saved for offline yet)", back.ms, TARGETS.back, "ms");
  report("downloaded before the welcome form shows", first.kb, TARGETS.size, "KB");
} finally { await browser.close(); site.close(); site.closeAllConnections(); app.close(); }
process.exit(slipped ? 1 : 0);
