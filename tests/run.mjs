// node tests/run.mjs                 → every test
// node tests/run.mjs tries sync      → only tests whose name contains one of these words
import fs from "node:fs";
import path from "node:path";
import { ROOT, serveApp, launch, phone, check } from "./lib.mjs";

const words = process.argv.slice(2);
const files = fs.readdirSync(path.join(ROOT, "tests")).filter((f) => f.endsWith(".test.mjs")).sort();
const app = await serveApp(), browser = await launch();
let failed = 0, ran = 0;
for (const f of files) {
  const { tests } = await import(`./${f}`);
  for (const [name, run] of Object.entries(tests)) {
    if (words.length && !words.some((w) => `${f} ${name}`.includes(w))) continue;
    ran++; const t0 = Date.now(), phones = [];
    const newPhone = async (o) => { const p = await phone(browser, app.url, o); phones.push(p); return p; };
    let error = null, skipped = null;
    try {
      skipped = await run({ newPhone, url: app.url });
      const errs = phones.flatMap((p) => p.errors);
      check(!errs.length, `JavaScript errors on the page: ${errs.join(" | ")}`);
    } catch (e) { error = e; }
    if (error) {
      failed++;
      const errs = phones.flatMap((p) => p.errors);
      console.log(`FAIL  ${name}\n      ${String(error.message).split("\n").slice(0, 14).join("\n      ")}${errs.length ? `\n      page errors: ${errs.join(" | ")}` : ""}`);
    } else console.log(`${skipped ? "SKIP" : "ok  "}  ${name}${skipped ? `: ${skipped}` : ` (${((Date.now() - t0) / 1000).toFixed(1)} s)`}`);
    for (const p of phones) await p.ctx.close();
  }
}
await browser.close(); app.close();
console.log(!ran ? "No test matches." : failed ? `${failed} of ${ran} tests FAILED.` : `All ${ran} tests passed.`);
process.exit(failed || !ran ? 1 : 0);
