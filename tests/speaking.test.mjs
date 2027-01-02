// Speaking time: each day's goal, the day a recording counts on, and the optional free take after the Hot Take.
import { check, same, profile, doneDays, take } from "./lib.mjs";

const until = async (ok, msg, ms = 12000) => { for (const t = Date.now(); Date.now() - t < ms; await new Promise((r) => setTimeout(r, 200))) if (await ok()) return; throw new Error(msg); };
const TEXT = "Our finance team closed the books two days faster this year and everyone noticed the difference.";
const sheet = ".sheet [data-rec]";
const recordIn = async (p, sel, ms = 2200) => { await p.page.click(sel); await p.page.waitForTimeout(ms); await p.page.click(sel); };
const hotDone = (more = {}) => ({ ...doneDays(1), 2: { at: 5, guide: 0, steps: { 0: { ...take("cold", 2, 0, 50), guide: 0 }, 5: take("hot", 2, 5, 51) }, ...more } });
const talk = async (p) => { const s = await p.saved(); return { total: s.talkSeconds || 0, days: Object.fromEntries(Object.entries(s.days).filter(([, d]) => d.talk > 0).map(([k, d]) => [k, d.talk])) }; };

export const tests = {
  "speaking: every day has its own goal, and the chart and the end of the day use it": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: { ...doneDays(24), 1: { done: true, steps: {}, talk: 144 }, 2: { done: true, steps: {}, talk: 30 } }, talkSeconds: 174 });
    await p.open("#/progress");
    await p.page.locator('[data-ptab="Time"], button:has-text("Time")').first().click();
    const goals = [];
    for (const w of [1, 2, 3, 4]) { await p.page.click(`[data-wk="${w}"]`); goals.push(...await p.page.locator("[data-talk] [data-goal]").evaluateAll((e) => e.map((x) => +x.dataset.goal))); }
    same(goals.length, 24, "one goal per day");
    check(goals.every((g) => g >= 1 && g < 7), `a goal the lesson can't reach: ${goals}`);
    check(new Set(goals).size > 3, `goals don't follow the content: ${goals}`);
    await p.open("#/done/1");
    check(/Goal for this day reached/.test(await p.page.innerText("main")), "Day 1 with 2.4 minutes should reach its goal");
    await p.open("#/done/2");
    check(/goal for this day: \d(\.5)? minutes?\)/.test(await p.page.innerText("main")), "Day 2 should name its goal");
  },

  "speaking: the chart shows a goal only on finished days (v27.27)": async ({ newPhone }) => {
    for (const lang of ["en", "pt"]) {
      const p = await newPhone();
      await p.start({ profile: profile({ lang }), days: { ...doneDays(2), 1: { done: true, steps: {}, talk: 144 }, 3: { at: 2, steps: {}, talk: 40 } }, talkSeconds: 184 });
      await p.open("#/progress");
      await p.page.locator('[data-ptab="Time"]').first().click(); await p.page.click('[data-wk="1"]');
      const tips = await p.page.locator("[data-talk] [data-tip]").evaluateAll((e) => e.map((x) => /goal|meta/.test(x.dataset.tip)));
      same(tips, [true, true, false, false, false, false], `${lang}: days whose details name a goal`);
      same(await p.page.locator("[data-talk] line[data-goal]").count(), 2, `${lang}: green lines in Week 1`);
      same((await p.page.locator("[data-talk] svg").getAttribute("aria-label")).match(/goal \d|meta \d/g).length, 2, `${lang}: goals read aloud`);
      same(await p.page.locator("[data-goalword]").allTextContents(), [lang === "en" ? "Goal" : "Meta"], `${lang}: the word, once`);
      const nums = await p.page.locator("[data-goalnum]").allTextContents(), lines = await p.page.locator("[data-talk] line[data-goal]").evaluateAll((e) => e.map((x) => x.dataset.goal + "m"));
      same(nums, lines.map((x) => (lang === "en" ? x : x.replace(".", ","))), `${lang}: goals in numbers`);
      check((await p.page.locator("[data-talk]").innerText()).includes("40s"), `${lang}: the day in progress lost its time`);
      if (process.env.SHOT) await p.page.screenshot({ path: `${process.env.SHOT}-${lang}.png` });
      const at = await p.page.locator("[data-goalnum]").first().boundingBox();
      await p.page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
      check(/goal|meta/.test(await p.page.locator("[data-tipbox]:visible").innerText()), `${lang}: a tap on the number shows no details`);
      await p.page.click('[data-wk="4"]');
      same(await p.page.locator("[data-talk] line[data-goal]").count(), 0, `${lang}: green lines in a week not started`);
      same(await p.page.locator("[data-goalword], [data-goalnum]").count(), 0, `${lang}: goal row in a week not started`);
    }
  },

  "speaking: practice outside a lesson counts on the day spoken in today, never on one only looked at": async ({ newPhone }) => {
    const p = await newPhone({ heard: ["Red lorry, yellow lorry."] });
    const say = "[data-say]:visible";
    const twister = async () => { const before = (await talk(p)).total; await p.page.evaluate(() => (location.hash = "#/twisters")); await p.page.waitForTimeout(600); const b = p.page.locator(say).first(); await b.click(); await p.page.waitForTimeout(2000); await b.click(); await until(async () => (await talk(p)).total > before, "the try was not counted"); };
    await p.start({ profile: profile(), days: doneDays(2) });
    await p.open("#/day/2/0"); // only looked at
    await twister();
    same((await talk(p)).days, {}, "days after looking at Day 2");
    await p.page.evaluate(() => { location.hash = "#/day/3/3"; }); await p.page.waitForTimeout(600);
    const b = p.page.locator(say).first(); await b.click(); await p.page.waitForTimeout(2000); await b.click();
    await until(async () => (await talk(p)).days[3] > 0, "the lesson's line was not counted on Day 3");
    const three = (await talk(p)).days[3];
    await p.open("#/"); // the app closed and opened again
    await twister();
    const after = await talk(p);
    same(Object.keys(after.days), ["3"], "days with time");
    check(after.days[3] > three, "the tongue twister should count on Day 3");
  },

  "speaking: the free take is saved, counted and listed, and changes no step": async ({ newPhone }) => {
    const p = await newPhone({ heard: [TEXT] });
    await p.start({ profile: profile(), days: hotDone() });
    await p.open("#/day/2/5");
    const before = (await p.saved()).days[2].steps;
    await p.page.click("[data-freeopt]");
    await recordIn(p, sheet);
    await p.page.locator("[data-freedone]").waitFor();
    const s = await p.saved();
    check(s.days[2].free?.clipId === "d2free" && s.days[2].free.metrics.speakSeconds > 0, "the take is not saved");
    check(Math.abs(s.days[2].talk - s.days[2].free.metrics.speakSeconds) < 0.01, "its time is not counted once");
    same(s.days[2].steps, before, "the day's steps");
    check(!s.pendingFree, "the safety copy was left behind");
    await p.page.click("[data-freedone]");
    check(await p.page.locator(".freeopt.done").count() === 1, "the option doesn't show it's done");
    await p.open("#/progress");
    check(/In your own words/.test(await p.page.innerText("[data-takes]")), "not in Your recordings");
  },

  "speaking: closing the free take while recording keeps it, and so does a closed app": async ({ newPhone }) => {
    const p = await newPhone({ heard: [TEXT] });
    await p.start({ profile: profile(), days: hotDone() });
    await p.open("#/day/2/5");
    await p.page.click("[data-freeopt]"); await p.page.click(sheet); await p.page.waitForTimeout(2200);
    await p.page.click(".sheet [data-close]");
    await until(async () => (await p.saved()).days[2].free?.metrics?.speakSeconds > 0, "LOST: closing the sheet threw the take away");
    const first = (await p.saved()).days[2].free.at;
    // the phone closed the app before the check: only the safety copy is there
    await p.page.evaluate(async () => { const st = await import("/js/store.js"); await st.putClip("pending-free", await st.getClip("d2free")); });
    await p.page.goto(p.page.url().replace(/\?.*$/, "?lose#/terms"));
    await p.page.evaluate(() => { const s = JSON.parse(localStorage.getItem("sll.progress.v1")); delete s.days[2].free; s.pendingFree = { day: 2, at: 1, secs: 2, tries: 0 }; localStorage.setItem("sll.progress.v1", JSON.stringify(s)); });
    await p.open("#/");
    await until(async () => (await p.saved()).days[2].free?.at > first, "LOST: the take was not recovered at start");
    // checking it closed the app a second time: kept without a score, not tried at every start
    await p.page.evaluate(async () => { const st = await import("/js/store.js"); await st.putClip("pending-free", await st.getClip("d2free")); });
    await p.page.goto(p.page.url().replace(/\?.*$/, "?again#/terms"));
    await p.page.evaluate(() => { const s = JSON.parse(localStorage.getItem("sll.progress.v1")); delete s.days[2].free; s.pendingFree = { day: 2, at: 1, secs: 2, tries: 1 }; localStorage.setItem("sll.progress.v1", JSON.stringify(s)); });
    await p.open("#/day/2/5");
    await until(async () => (await p.saved()).days[2].free?.unscored && !(await p.saved()).pendingFree, "LOST: the take was not kept without a score");
    await p.open("#/day/2/5"); await p.page.click("[data-freeopt]"); await p.page.click("[data-freerescore]");
    await until(async () => { const f = (await p.saved()).days[2].free; return f.transcript && !f.pending && !f.unscored; }, "the kept take can't be scored again");
  },

  "speaking: the free take is offered only after a Hot Take with an example, never in a finished day": async ({ newPhone }) => {
    const p = await newPhone();
    const seen = async (days, hash) => { await p.start({ profile: profile(), days }); await p.open(hash); return p.page.locator("[data-freeopt]:visible").count(); };
    same(await seen(hotDone(), "#/day/2/5"), 1, "Day 2 Hot Take");
    same(await seen(hotDone(), "#/day/2/0"), 0, "Day 2 First Take");
    same(await seen(hotDone({ done: true }), "#/day/2/5"), 0, "finished Day 2");
    same(await seen({ ...doneDays(3), 4: { at: 5, steps: { 5: take("hot", 4, 5, 51) } } }, "#/day/4/5"), 0, "Day 4, a text to read");
  },

  "speaking: the day spoken in today and a take still to be checked stay with their own course": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: { 5: { steps: {} } }, talkDay: { date: new Date().toDateString(), day: 5 }, pendingFree: { day: 5, at: 1, secs: 2, tries: 0 } });
    const got = await p.page.evaluate(async () => { const { activate } = await import("/js/store.js"); const a = { days: { 5: {} }, talkDay: { day: 5 }, pendingFree: { day: 5 } };
      const t = activate(structuredClone(a), "traveler"), back = activate(structuredClone(t), "leader"); return [t.talkDay ?? null, t.pendingFree ?? null, back.talkDay?.day, back.pendingFree?.day]; });
    same(got, [null, null, 5, 5], "Leader's day and take, seen from Traveler and back in Leader");
  }
};
