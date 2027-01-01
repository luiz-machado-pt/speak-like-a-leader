// Where buyers come from: anonymous counts per link label, from the course page to the app, against the real worker code.
import { check, same, profile, doneDays } from "./lib.mjs";
import { dailySummary } from "../server/worker.js";
import { serve, makeEnv, stubEmail } from "../server/dev-server.mjs";
process.env.QUIET = "1";
import { SOURCES, SOURCE_STEPS } from "../js/count.js";

// One database for the whole file, as in the live worker (it makes its tables once); the counts start empty in each test.
let shared = null;
async function counted(run, url) {
  const env = (shared ??= makeEnv({ appUrl: `${url}/` })); try { await env.DB.prepare("DELETE FROM events").run(); } catch {}
  const server = await serve(env, 0), at = `http://localhost:${server.address().port}`;
  const totals = async () => { try { return Object.fromEntries((await env.DB.prepare("SELECT name, SUM(n) AS n FROM events GROUP BY name ORDER BY name").all()).results.map((r) => [r.name, r.n])); } catch { return {}; } };
  const sees = async (want, what) => { let got; for (let i = 0; i < 40; i++) { got = await totals(); if (Object.entries(want).every(([k, v]) => got[k] === v)) return got; await new Promise((r) => setTimeout(r, 100)); } throw new Error(`${what}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); };
  try { await run({ at, env, totals, sees }); } finally { server.closeAllConnections(); server.close(); }
}
// a brand-new phone that sends its counts to the test server
async function visitor(newPhone, at, extra = {}) {
  const p = await newPhone();
  await p.ctx.addInitScript(([at, x]) => { localStorage.setItem("sll.devserver", at); for (const k in x) if (!localStorage.getItem(k)) localStorage.setItem(k, x[k]); }, [at, extra]);
  return p;
}
const from = (p) => p.page.evaluate(() => localStorage.getItem("sll.from"));

export const tests = {
  "source: a labeled link is counted from the course page to the Buy tap in the app": ({ newPhone, url }) => counted(async ({ at, sees, totals }) => {
    const p = await visitor(newPhone, at);
    await p.page.goto(`${url}/?from=linkedin`); // sent on to the course page, with the label
    await p.page.waitForURL(/\/leader\/.*from=linkedin/);
    await sees({ page_visit: 1, page_visit_from_linkedin: 1 }, "after opening the link");
    await p.page.locator(".langsw").click(); await p.page.waitForURL(/\/leader\/(?!en)/); await p.page.reload();
    await p.page.evaluate(() => { const b = document.getElementById("buynow"); b.removeAttribute("target"); b.href = "#x"; b.click(); });
    await sees({ page_visit: 1, page_buy: 1, page_buy_from_linkedin: 1 }, "after PT | EN, a reload and a Buy tap");
    await p.page.locator('a[href^="/?start"]:visible').first().click(); await p.page.locator("main").first().waitFor();
    await p.page.goto(`${url}/leader/en/`); // the welcome form, skipped: saved from outside the app, which would write over it
    await p.page.evaluate((pr) => localStorage.setItem("sll.progress.v1", JSON.stringify({ profile: pr })), profile({ unlockAll: false, tester: false }));
    await p.open("#/day/1/0");
    await sees({ day1_start: 1, day1_start_from_linkedin: 1 }, "after starting Day 1");
    await p.open("#/unlock");
    await p.page.evaluate(() => { const b = document.querySelector('a[href*="hotmart"]'); b.removeAttribute("target"); b.addEventListener("click", (e) => e.preventDefault()); b.click(); });
    await sees({ buy_click: 1, buy_click_from_linkedin: 1 }, "after Buy in the app");
    const odd = Object.keys(await totals()).filter((n) => n.includes("_from_") && !SOURCE_STEPS.some((s) => n === `${s}_from_linkedin`));
    same(odd, [], "counts that should not have a label");
    check(!(await p.page.evaluate(() => localStorage.getItem("sll.progress.v1"))).includes("linkedin"), "the label got into the saved progress, which is backed up");
  }, url),

  "source: an unknown label is never sent, and no label is counted without one": ({ newPhone, url }) => counted(async ({ at, sees, totals }) => {
    const p = await visitor(newPhone, at);
    await p.page.goto(`${url}/leader/en/?from=ana@example.com`);
    await sees({ page_visit: 1, page_visit_from_other: 1 }, "an email as the label");
    same(await from(p), "other", "label kept on the phone");
    const q = await visitor(newPhone, at);
    await q.page.goto(`${url}/leader/`);
    await sees({ page_visit: 2 }, "a link with no label");
    same(Object.keys(await totals()).filter((n) => n.includes("_from_")), ["page_visit_from_other"], "labels counted");
  }, url),

  "source: the first link wins, learners who already started get no label, testers aren't counted": ({ newPhone, url }) => counted(async ({ at, sees, totals }) => {
    const t = await visitor(newPhone, at, { "sll.notrack": "1" });
    await t.page.goto(`${url}/leader/?from=ads`); await t.page.waitForTimeout(500);
    same(await totals(), {}, "counts from a tester");
    const p = await visitor(newPhone, at);
    await p.page.goto(`${url}/leader/?from=linkedin`); await sees({ page_visit_from_linkedin: 1 }, "first link");
    await p.page.goto(`${url}/leader/?from=ads`); await p.page.waitForTimeout(300);
    same(await from(p), "linkedin", "label after a second link");
    const old = await visitor(newPhone, at, { "sll.progress.v1": JSON.stringify({ profile: profile(), days: doneDays(3) }) });
    await old.page.goto(`${url}/leader/?from=ads`); await sees({ page_visit: 2 }, "a learner's visit");
    same(await from(old), null, "label on a phone that already had the course");
  }, url),

  "source: every counted name fits what the live worker accepts": async () => {
    for (const s of SOURCES) for (const e of SOURCE_STEPS) check(/^[a-z0-9_]{1,40}$/.test(`${e}_from_${s}`), `the worker refuses ${e}_from_${s}`);
  },

  "source: the nightly summary shows visits per link on one line": ({ url }) => counted(async ({ at, env }) => {
    const real = globalThis.fetch, sent = []; stubEmail(sent);
    try {
      const day = new Date().toISOString().slice(0, 10);
      for (const e of ["page_visit", "page_visit", "page_visit_from_linkedin", "day1_start", "day1_start_from_linkedin"]) await fetch(`${at}/ev`, { method: "POST", body: JSON.stringify({ e }) });
      await dailySummary({ ...env, NOTIFY_EMAIL: "owner@example.com", RESEND_KEY: "x" }, day);
      const text = sent[0]?.text || "";
      check(/Visitas à página do curso: 2\n/.test(text) && /Visitas por link: linkedin 1/.test(text) && !/_from_/.test(text + sent[0].html), `the summary says: ${text}`);
    } finally { globalThis.fetch = real; }
  }, url),

  "source: the leads page adds up the sources": ({ newPhone, url }) => counted(async ({ at, env }) => {
    const p = await visitor(newPhone, at);
    const day = new Date().toISOString().slice(0, 10), T = { page_visit: 50, page_visit_from_linkedin: 30, page_visit_from_nagringa: 12, page_buy: 3, page_buy_from_linkedin: 2, buy_click: 2, buy_click_from_nagringa: 1, day1_start: 9, day1_start_from_linkedin: 6, day3_done: 2, code_ok: 1, code_ok_from_linkedin: 1 };
    await fetch(`${at}/ev`, { method: "POST", body: JSON.stringify({ e: "seed" }) }); // makes the table
    for (const k in T) await env.DB.prepare("INSERT INTO events (day, name, n) VALUES (?, ?, ?)").bind(day, k, T[k]).run();
    // The page talks to the worker directly, from another address as in real life: a request answered by the test (route.fulfill) gets
    // the permission to read it (CORS) from Playwright, which hid that /admin/stats lacked it (v27.22: "Couldn't load these numbers").
    await p.ctx.route(/\/js\/access\.js/, async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace(/CODES_URL = "[^"]+"/, `CODES_URL = "${at}"`) }); });
    await p.page.goto(`${url}/leads/`); await p.page.locator("[data-pw]").fill(env.ADMIN_KEY); await p.page.locator("[data-enter]").click();
    await p.page.locator(".src summary").click(); await p.page.locator(".src table").waitFor();
    same(await p.page.$$eval(".src tbody tr", (r) => r.map((x) => [...x.cells].map((c) => c.textContent).join(" "))), ["LinkedIn 30 6 0 2 1", "NaGringa 12 0 0 1 0", "No label 8 3 2 2 0"], "rows");
    check(await p.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "wider than the phone");
    if (process.env.SHOT) await p.page.screenshot({ path: process.env.SHOT });
  }, url),
};
