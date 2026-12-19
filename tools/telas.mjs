// Prints launch/tela-1…5.jpg (1080×1350) and launch/banner-vendas.jpg (1200×628) from launch/telas.html.
// Serve the repo first (python3 -m http.server 8765) and make the shots: node tools/marketing-shots.mjs --size tall --lang pt
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const b = await chromium.launch();
const jobs = [1, 2, 3, 4, 5].map((n) => [`?t=${n}`, `tela-${n}.jpg`, 1080, 1350]).concat([["?banner", "banner-vendas.jpg", 1200, 628]]);
for (const [q, file, w, h] of jobs) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.goto("http://localhost:8765/launch/telas.html" + q, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: new URL(`../launch/${file}`, import.meta.url).pathname, type: "jpeg", quality: 90 });
  console.log(file); await p.close();
}
await b.close();
