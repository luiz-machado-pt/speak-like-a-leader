// The online backup, against the real worker code running on this computer with an empty in-memory database.
import { check, same, profile, doneDays, ROOT } from "./lib.mjs";
import { serve, makeEnv, stubEmail } from "../server/dev-server.mjs";
import { sendReminders } from "../server/worker.js";
process.env.QUIET = "1";

// One database for the whole file, as in the live worker (it makes its tables once, on the first request); each test has its own learner.
let env = null, learners = 0;
async function backup(run, url) {
  const real = globalThis.fetch; stubEmail([]);
  const server = await serve(env ??= makeEnv({ appUrl: `${url}/` }), 0), at = `http://localhost:${server.address().port}`;
  const email = `ana${++learners}@example.com`;
  try {
    const r = await fetch(`${at}/acct/signup`, { method: "POST", headers: { "content-type": "application/json", origin: url }, body: JSON.stringify({ email, name: "Ana", lang: "en" }) });
    const { sk } = await r.json(); check(sk, `signup gave no key (HTTP ${r.status})`);
    await run({ at, sk, email });
  } finally { globalThis.fetch = real; server.closeAllConnections(); server.close(); }
}
const comeBack = (p) => p.page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
const onServer = async ({ at, sk }) => (await (await fetch(`${at}/acct/progress`, { headers: { authorization: `Bearer ${sk}` } })).json()).data;
async function record(p) { const b = p.page.locator("[data-rec]"); await b.click(); await p.page.waitForTimeout(3500); await b.click(); }
const until = async (f, what) => { for (let i = 0; i < 60; i++) { if (await f()) return; await new Promise((r) => setTimeout(r, 250)); } throw new Error(what); };

export const tests = {
  "sync: a take recorded after switching apps is kept (v26.0 bug)": ({ newPhone, url }) => backup(async (acct) => {
    const p = await newPhone({ heard: ["I learned a lot from one mistake."] });
    await p.start({ profile: profile(), xp: 100, days: doneDays(7), account: { email: acct.email, sk: acct.sk, rev: 0, marketing: false } }, { "sll.devserver": acct.at });
    await p.open("#/day/8/0");
    await until(async () => (await onServer(acct))?.days?.[7], "progress never reached the backup");
    const pulled = p.page.waitForResponse((r) => r.url().includes("/acct/progress"));
    await comeBack(p); await pulled; await p.page.waitForTimeout(1000);
    await record(p);
    await until(async () => (await p.saved()).days[8]?.steps?.[0]?.metrics, "LOST: the take is not in the saved progress");
  }, url),

  // The test above can't see this alone: recording steps now also look the day up again when they save (a second defense).
  "sync: a backup is applied to the progress on screen, never in its place (v26.0 bug)": ({ newPhone, url }) => backup(async (acct) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: {} }, { "sll.devserver": acct.at });
    await p.open("#/terms");
    const got = await p.page.evaluate(async ([email, sk, days, prof]) => {
      const sync = await import("./js/sync.js?own"); // its own copy: the app's progress is not involved
      const S = { profile: prof, xp: 100, days, account: { email, sk, rev: 0, marketing: false } };
      const day = S.days[1], steps = day.steps;
      sync.initSync(S); await sync.syncNow(); await sync.syncNow();
      return { synced: S.account.rev > 0, sameDay: S.days[1] === day, sameSteps: S.days[1].steps === steps };
    }, [acct.email, acct.sk, doneDays(2), profile()]);
    same(got, { synced: true, sameDay: true, sameSteps: true }, "after the backup");
  }, url),

  "sync: a result lost by an old version comes back from its recording": async ({ newPhone, url }) => {
    const p = await newPhone({ heard: ["I learned a lot from one mistake."] });
    await p.start({ profile: profile(), days: doneDays(7) });
    await p.open("#/day/8/0"); await record(p);
    await until(async () => (await p.saved()).days[8]?.steps?.[0]?.metrics, "the take was not saved");
    await p.page.goto(`${url}/?lose#/terms`);
    await p.page.evaluate(() => { const s = JSON.parse(localStorage.getItem("sll.progress.v1")); s.days[8] = { ...s.days[8], done: true, completedAt: Date.now(), steps: {} }; localStorage.setItem("sll.progress.v1", JSON.stringify(s)); });
    same(Object.keys((await p.saved()).days[8].steps), [], "steps before recovery");
    await p.open("#/");
    await until(async () => (await p.saved()).days[8]?.steps?.[0]?.metrics?.speakSeconds > 0, "the take did not come back with a score");
  },

  // A day takes about 15 minutes, but only 1 to 6 of them are the learner's own voice (v27.26).
  "sync: the reminder email never promises 15 minutes of speaking": ({ url }) => backup(async ({ email }) => {
    const { id } = await env.DB.prepare("SELECT id FROM accounts WHERE email = ?").bind(email).first(), texts = [];
    for (const lang of ["en", "pt"]) {
      const sent = []; stubEmail(sent);
      await env.DB.prepare("INSERT OR REPLACE INTO reminders (id, on_, time, tz, channel, lang) VALUES (?, 1, '12:00', 'UTC', 'email', ?)").bind(id, lang).run();
      await sendReminders(env, Date.UTC(2027, 0, 4, 12, 5));
      same(sent.map((m) => m.to[0]), [email], `reminders sent (${lang})`);
      texts.push(sent[0].text.split("\n")[0]); check(sent[0].html.includes(texts.at(-1)), `the ${lang} email shows another text`);
    }
    await env.DB.prepare("DELETE FROM reminders WHERE id = ?").bind(id).run();
    same(texts, ["Ana, your practice today takes about 15 minutes: listen, practice and record yourself.", "Ana, seu treino de hoje leva uns 15 minutos: ouvir, praticar e gravar."], "the reminder");
  }, url),
};
