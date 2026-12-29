import { check, same, profile, doneDays, take } from "./lib.mjs";

const oneLang = (lang) => async ({ newPhone }) => {
  const p = await newPhone();
  await p.start({ profile: profile({ lang }), days: doneDays(3) });
  for (const h of ["#/", "#/course", "#/progress", "#/calendar", "#/settings", "#/day/4/0"]) {
    await p.open(h);
    const text = await p.page.locator("main").first().innerText();
    check(text.trim().length > 40, `${h} is nearly empty`);
    check(!text.includes("—"), `${h} shows a long dash: "${(text.match(/.{0,30}—.{0,30}/) || [])[0]}"`);
    const wide = await p.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(wide <= 1, `${h} is ${wide} px wider than the phone`);
  }
};
export const tests = {
  "screens open in English": oneLang("en"),
  "screens open in Portuguese": oneLang("pt"),

  "a finished day is review only": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: { ...doneDays(7), 8: { done: true, steps: { 0: take("cold", 8, 0, 2), 3: take("hot", 8, 3, 3) } } } });
    await p.open("#/day/8/0");
    check(await p.page.locator("main.review").count(), "the day didn't open in review");
    check(await p.page.locator("main [data-player]").count(), "the saved recording has no player");
    same(await p.page.locator("[data-rec]:visible").count(), 0, "visible record buttons");
  },

  "calendar day details list course, studio and twisters": async ({ newPhone }) => {
    const p = await newPhone(), now = Date.now();
    await p.start({ profile: profile(), days: { 1: { done: true, listenedAt: now, steps: { 0: { at: now, metrics: {} } } } },
      twTries: { "tw-general-2-0:Unique New York.": [{ n: 1, at: now, match: 90 }] }, studio: { "obama-farewell": { done: true, last: { match: 90, at: now } } } });
    await p.open("#/calendar");
    const text = (await p.page.locator("[data-dayinfo]").innerText()).toLowerCase();
    for (const w of ["course", "leader studio", "tongue twisters"]) check(text.includes(w), `"${w}" is missing from: ${text.replace(/\n/g, " | ")}`);
  },

  "speech model shows Ready instead of Download": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile({ modelChosen: true, model: "base" }), days: {} });
    await p.open("#/settings");
    check((await p.page.locator("[data-dlrow]").innerText()).includes("Ready"), "no Ready tag");
    same(await p.page.locator("[data-dl]").count(), 0, "download buttons while the model is ready");
    await p.page.selectOption("[data-model]", { index: 0 }); await p.page.waitForTimeout(400);
    same(await p.page.locator("[data-dl]").count(), 1, "download buttons after choosing another model");
  },

  "the test report's date is day first, the diagnostics log keeps its technical dates": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile({ lang: "en" }), days: doneDays(3) }, { "sll.diag": JSON.stringify(["12-05 20:10:05 v27.8 saved take"]) });
    await p.open("#/settings"); await p.page.locator("[data-diag]").click();
    const log = await p.page.locator(".diaglog").innerText();
    check(log.includes("12-05 20:10:05 v27.8 saved take"), `the log says "${log.slice(0, 80)}"`);
    const report = await p.page.evaluate(async () => (await import("/js/store.js")).exportReport({ xp: 0, talkSeconds: 0, days: {}, feedback: [] }));
    check(/^Exported: \d{1,2} [A-Z][a-z]+ \d{4}, \d\d:\d\d UTC$/m.test(report), `the report says "${report.slice(0, 90)}"`);
  },

  "dates are day first and times use 24 hours, in English and Portuguese": async ({ newPhone }) => {
    const now = new Date(), day = `${now.getDate()} ${now.toLocaleDateString("en-US", { month: "long" })}`;
    for (const lang of ["en", "pt"]) {
      const p = await newPhone(), en = lang === "en";
      await p.start({ profile: profile({ lang }), days: doneDays(3), account: { sk: "k", email: "a@example.com", id: "a" }, reminder: { on: true, time: "19:00", email: true } });
      await p.open("#/");
      const date = await p.page.locator(".hdate").innerText();
      same(date.toLowerCase().includes(day.toLowerCase()), en, `"${day}" in the ${lang} date "${date}"`);
      await p.open("#/settings");
      const time = p.page.locator("[data-remtime]");
      same(await time.inputValue(), "19:00", "the saved reminder time");
      same((await time.locator("option:checked").innerText()).trim(), "19:00", `the ${lang} reminder time`);
      same((await time.locator("option").first().innerText()).trim(), "06:00", `the first ${lang} time`);
      await p.open("#/calendar");
      const label = await p.page.locator(".cal .today").getAttribute("aria-label");
      check(label.startsWith(en ? day : now.toLocaleDateString("pt-BR", { month: "long", day: "numeric" })), `the ${lang} calendar day label "${label}"`);
      await p.open("#/studio/s/jobs-stanford");
      check((await p.page.locator("main").innerText()).includes(en ? "12 June 2005" : "12 de junho de 2005"), `the ${lang} speech date`);
    }
  },

  "a reading counts kickoff however the speech model writes it": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: {} });
    const r = await p.page.evaluate(async () => { const { align, catLabel } = await import("/js/score.js");
      return [align("Thank you for joining this kickoff.", "Thank you for joining this kick-off.").match, align("the kickoff", "the kickoff").match, catLabel("Minimiser")]; });
    same(r, [100, 100, "Minimizer"], "kickoff scores and the old label");
  },
};
