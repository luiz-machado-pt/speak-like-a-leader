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
};
