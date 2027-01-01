// Customer mode (CUSTOMER_RELEASE in js/access.js): who can open the paid days, and what happens to phones that had the tester tools.
import { check, same, profile, doneDays, take } from "./lib.mjs";

// A phone from the test period: tester tools on, "Unlock all days" on, days done in any order.
const tester = (lang) => ({ profile: profile({ lang, tester: true, unlockAll: true }), xp: 420,
  days: { ...doneDays(5), 9: { done: true, steps: { 0: take("cold", 9, 0, 1) } }, 12: { done: false, at: 2, steps: {} }, 15: { done: false, steps: {}, listened: true } },
  feedback: [{ at: "2026-12-01", day: 2, where: "step 1", text: "my note" }] });
const course = (p) => p.page.evaluate(() => { document.querySelectorAll("details.week").forEach((d) => (d.open = true)); return [...document.querySelectorAll(".daylist a")].map((a) => a.getAttribute("href")); });
const locked = (p) => p.page.locator("[data-codeform]").count();
const noTools = async (p) => {
  await p.open("#/settings");
  same(await p.page.locator("[data-unlock], [data-report], [data-fb]").count(), 0, "tester tools on screen");
  for (let i = 0; i < 6; i++) await p.page.locator(".brandline").click({ delay: 10 });
  await p.page.waitForTimeout(300);
  same(await p.page.locator("[data-unlock], [data-report], [data-fb]").count(), 0, "tester tools after tapping the version line");
};

export const tests = {
  "access: a tester's phone without a code loses the tools and the paid days, never its progress": async ({ newPhone }) => {
    for (const lang of ["en", "pt"]) {
      const p = await newPhone(), before = tester(lang);
      await p.start({ ...before, license: null });
      await noTools(p);
      await p.open("#/course");
      const days = await course(p);
      same(days.slice(0, 3), ["#/day/1/0", "#/day/2/0", "#/day/3/0"], "free days");
      check(days.slice(3).every((h) => h === "#/unlock"), `a paid day opens without a code: ${days}`);
      for (const h of ["#/day/4/0", "#/day/9/0", "#/listen/12"]) { await p.open(h); check(await locked(p), `${h} opens without a code`); }
      const after = await p.saved();
      same([after.xp, after.days, after.feedback], [before.xp, before.days, before.feedback], "progress");
    }
  },

  "access: the same phone with a code keeps everything open, also days done out of order": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start(tester("en"));
    await noTools(p);
    await p.open("#/course");
    const days = await course(p);
    same([days[3], days[5], days[8], days[11], days[14]], ["#/day/4/0", "#/day/6/0", "#/day/9/0", "#/day/12/2", "#/day/15/0"], "days done, next, done early, in progress and listened to");
    same(days[19], "#/course", "a day not reached yet waits for the one before it");
    await p.open("#/day/9/0");
    check(!(await locked(p)), "a finished day is locked for a learner with a code");
  },

  "access: a backup file from the test period doesn't bring the tools or the paid days back": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: doneDays(3), license: null });
    await p.open("#/settings");
    const { license, ...file } = tester("en");
    await p.page.locator("[data-import]").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)) });
    await p.page.waitForFunction(() => JSON.parse(localStorage.getItem("sll.progress.v1")).xp === 420);
    await p.page.evaluate(() => { location.hash = "#/day/9/0"; }); await p.page.waitForTimeout(500);
    check(await locked(p), "a paid day opens after restoring a tester's file");
    same((await p.saved()).days[9].done, true, "restored progress");
  },
};
