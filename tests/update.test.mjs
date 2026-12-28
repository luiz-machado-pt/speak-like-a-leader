// Settings → Check: a newer version must open by itself, whether the phone already saved it or the site is still publishing.
import fs from "node:fs";
import path from "node:path";
import { check, profile, ROOT } from "./lib.mjs";

const update = (mode) => async ({ newPhone }) => {
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8"), app = fs.readFileSync(path.join(ROOT, "js/app.js"), "utf8");
  const cur = /const CACHE = "([^"]+)"/.exec(sw)[1], next = "sll-v" + (+cur.slice(5) + 2), v = /APP_VERSION = "([^"]+)"/.exec(app)[1];
  const newApp = app.replace(`APP_VERSION = "${v}"`, 'APP_VERSION = "99.1"'), newSw = sw.replace(cur, next);
  const p = await newPhone(); let asked = 0;
  await p.ctx.route(/api\.github\.com/, (r) => r.fulfill({ contentType: "text/plain", headers: { "access-control-allow-origin": "*" }, body: newApp }));
  await p.ctx.route(/js\/app\.js\?check=/, (r) => r.fulfill({ contentType: "text/javascript", body: mode === "saved" || ++asked >= 3 ? newApp : app }));
  await p.ctx.route(/sw\.js\?(check=|v=sll)/, (r) => r.fulfill({ contentType: "text/javascript", body: newSw }));
  await p.start({ profile: profile(), days: {} });
  await p.page.evaluate(async () => { await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready; });
  if (mode === "saved") await p.page.evaluate((c) => caches.open(c), next); // the automatic updater saved it already
  await p.open("#/settings");
  await p.page.click("[data-checkupd]");
  await p.page.waitForURL(/\?u=/, { timeout: 60000 }).catch(async () => check(false, `the new version never opened; Settings says: ${(await p.page.locator("[data-updmsg]").innerText().catch(() => "?")).slice(0, 90)}`));
};
export const tests = {
  "update: opens a version the phone already saved": update("saved"),
  "update: waits while the site is publishing, then opens it": update("publishing"),
};
