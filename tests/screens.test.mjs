import fs from "node:fs";
import path from "node:path";
import { ROOT, check, same, profile, doneDays, take } from "./lib.mjs";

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
  "screens: the Privacy page and Settings say what the app does (ranking box starts checked, transcripts are backed up)": async ({ newPhone }) => {
    for (const [lang, old, now, saved] of [["en", "off unless", "starts checked", "the text of what you said"], ["pt", "vem desligado", "já vem marcada", "o texto do que você falou"]]) {
      const p = await newPhone();
      await p.start({ profile: { lang } });
      await p.open("#/start");
      check(await p.page.locator("[data-rankon]").isChecked(), "the ranking box no longer starts checked: correct the Privacy page too");
      await p.page.locator("[data-rankon]").uncheck(); // the first thing touched
      await p.page.reload();
      check(!(await p.page.locator("[data-rankon]").isChecked()), "an unchecked ranking box comes back checked");
      await p.open("#/privacy");
      const text = await p.page.locator("main").innerText();
      check(text.includes(now) && !text.includes(old), `${lang}: the Privacy page doesn't say the ranking box starts checked`);
      await p.start({ profile: profile({ lang }), days: {}, account: { email: "ana@example.com", sk: "x", rev: 0, marketing: false } });
      await p.open("#/settings");
      const line = await p.page.locator("[data-relinkmsg]").first().textContent();
      check(line.includes(saved), `${lang}: Settings leaves out the transcripts: ${line}`);
    }
  },

  "screens open in English": oneLang("en"),
  "screens open in Portuguese": oneLang("pt"),

  "Today shows how much of the course is done, the same number as the Course tab": async ({ newPhone }) => {
    const p = await newPhone(), line = p.page.locator(".cline");
    const seen = async (days, lang = "en") => { await p.start({ profile: profile({ lang }), days }); await p.open("#/"); return { text: (await line.innerText()).replace(/\s+/g, " "), weeks: await line.locator("u").evaluateAll((u) => u.map((x) => x.style.width).join(" ")) }; };
    const is = async (days, text, weeks, lang) => { const got = await seen(days, lang); same(got.text, text, "the line"); same(got.weeks, weeks, "the bar"); };
    await is({}, "0% 24 days to go", "0% 0% 0% 0%");
    await is({ ...doneDays(23) }, "96% falta 1 dia", "100% 100% 100% 83%", "pt");
    await is(doneDays(24), "100% Course complete", "100% 100% 100% 100%");
    await is({ 1: { done: true, steps: {} }, 2: { steps: {} }, 20: { done: true, steps: {} } }, "8% 22 days to go", "17% 0% 0% 17%"); // out of order; a started day isn't done
    await is(doneDays(13), "54% 11 days to go", "100% 100% 17% 0%"); // both Boss days count
    await line.click();
    await p.page.locator(".mapsum").waitFor();
    check((await p.page.locator(".mapsum").innerText()).includes("13 of 24 days · 54%"), "the Course tab shows another number");
  },

  "a finished day is review only": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: { ...doneDays(7), 8: { done: true, steps: { 0: take("cold", 8, 0, 2), 3: take("hot", 8, 3, 3) } } } });
    await p.open("#/day/8/0");
    check(await p.page.locator("main.review").count(), "the day didn't open in review");
    check(await p.page.locator("main [data-player]").count(), "the saved recording has no player");
    same(await p.page.locator("[data-rec]:visible").count(), 0, "visible record buttons");
  },

  "no finished day shows a button that records, on any step": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), sounds: ["TH", "R"], days: doneDays(40) });
    await p.open("#/day/1/0");
    const r = await p.page.evaluate(async () => {
      const days = [...(await import("/js/content.js")).WEEK1, ...(await import("/js/content2.js")).WEEKS234], wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const mic = (root) => [...root.querySelectorAll("button")].filter((b) => (/Say it|Once more/.test(b.textContent) || b.matches("[data-rec]")) && !b.closest("[data-recbox]") && getComputedStyle(b).display !== "none");
      const shown = []; let steps = 0, sheets = 0;
      for (const d of days) for (let i = 0; i < d.steps.length; i++) {
        const at = `#/day/${d.day}/${i}`; location.hash = at; await wait(60); steps++;
        const main = document.querySelector("main.review"); if (!main) { shown.push(`${at} not in review`); continue; }
        if (mic(main).length || [...main.querySelectorAll("[data-recbox]")].some((x) => getComputedStyle(x).display !== "none")) shown.push(`${at} ${d.steps[i].type}`);
        const tw = main.querySelector("[data-tw]"); // tongue twisters open in a sheet, outside the page
        if (tw) { tw.click(); await wait(100); sheets++; const sh = [...document.querySelectorAll("[data-rt^=t]")].pop()?.closest(".review"); if (!sh || mic(sh).length) shown.push(`${at} tongue twisters`); }
      }
      return { shown, steps, sheets };
    });
    check(r.steps > 100 && r.sheets > 0, `only ${r.steps} steps and ${r.sheets} sheets checked`);
    same(r.shown, [], "finished steps that can still record");
    // listening stays, and a day in progress still records
    await p.open("#/day/12/3");
    check(await p.page.locator('[data-dl="0"]').isVisible(), "Listen is gone from the finished Boss round");
    await p.start({ profile: profile(), days: doneDays(11) }); await p.open("#/day/12/3");
    check(await p.page.locator('[data-ds="0"]').isVisible(), "no Say it button on a day in progress");
  },

  "calendar day details list course, studio and twisters": async ({ newPhone }) => {
    const p = await newPhone(), now = Date.now();
    await p.start({ profile: profile(), days: { 1: { done: true, listenedAt: now, steps: { 0: { at: now, metrics: {} } } } },
      twTries: { "tw-general-2-0:Unique New York.": [{ n: 1, at: now, match: 90 }] }, studio: { "obama-farewell": { done: true, last: { match: 90, at: now } } } });
    await p.open("#/calendar");
    const text = (await p.page.locator("[data-dayinfo]").innerText()).toLowerCase();
    for (const w of ["course", "leader studio", "tongue twisters"]) check(text.includes(w), `"${w}" is missing from: ${text.replace(/\n/g, " | ")}`);
  },

  "Today: the tongue twisters card counts the ones done": async ({ newPhone }) => {
    const p = await newPhone({ heard: ["Think through these three things."] }), now = Date.now();
    const line = async () => { await p.open("#/"); return p.page.locator(".ptw .small").innerText(); };
    const t = (x = {}) => [{ n: 1, at: now, match: 90, ...x }];
    const TH = "tw-general-0-0:Think through these three things.", PT = "tw-pt-0-0:Three thoughtful leaders think through the threats together.";
    await p.start({ profile: profile(), days: {} });
    same(await line(), "35 twisters · 2 min", "nothing said yet");
    await p.open("#/twisters");
    const b = p.page.locator("[data-say]").first();
    await b.click(); await p.page.waitForTimeout(2500); await b.click();
    await p.page.locator(".try").first().waitFor();
    same(await line(), "1 of 35 done", "after saying one");
    // three later tries where nothing was heard push the good one out (only 3 are kept): it stays done
    await p.page.route(/\/js\/asr\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: `export function onProgress() {} export const warmUp = async () => true; export const transcribe = async () => ""; export const transcribeWords = async () => ({ text: "", chunks: [] });` }));
    await p.page.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => new AudioContext().createMediaStreamDestination().stream; });
    await p.open("#/twisters");
    for (let k = 2; k <= 4; k++) { await b.click(); await p.page.waitForTimeout(1500); await b.click(); await p.page.locator(`[data-trydel="${k}"]`).first().waitFor(); }
    check((await p.saved()).twTries[TH].every((x) => x.miss), "the three kept tries should be the silent ones");
    same(await line(), "1 of 35 done", "after three silent tries");
    // said twice = one; nothing heard, all tries deleted and a Leader Line don't count
    const twTries = { [TH]: [...t(), ...t({ n: 2 })], [PT]: t({ match: undefined, msg: "Saved, no score offline" }), "tw-general-4-0:Red lorry, yellow lorry.": t({ match: undefined, miss: true }),
      "tw-general-7-0:Peter Piper picked a peck of pickled peppers.": [], "x0:I recommend we start now.": t() };
    await p.start({ profile: profile(), days: {}, twTries });
    same(await line(), "2 of 35 done", "two different twisters");
    await p.start({ profile: profile({ lang: "pt" }), days: {}, twTries });
    same(await line(), "2 de 35 feitos", "in Portuguese");
    await p.start({ profile: profile(), days: {}, twTries, license: null });
    same(await line(), "1 of 3 done", "free trial");
    await p.start({ profile: profile(), days: {}, license: null });
    same(await line(), "3 free · 2 min", "free trial, nothing said yet");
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

  "studio: the words that were not understood are shown, small ones too": async ({ newPhone }) => {
    // the owner's report: "95% understood", with nothing saying which word
    const p = await newPhone({ heard: ["Today I want to tell you three stories from the life. That's it. No big deal. Just three stories.", "Today I want to tell you three stories from my life. That's it. No big deal. Just three stories."] });
    const say = async () => { await p.page.click("[data-recbox] button"); await p.page.waitForTimeout(2500); await p.page.click("[data-recbox] button"); await p.page.locator("[data-out] .resultcard").waitFor(); };
    await p.start({ profile: profile(), days: doneDays(1), studio: { "jobs-stanford": { done: true, last: { match: 95, wpm: 120, pauses: 4, at: Date.now() } } } });
    await p.open("#/studio/s/jobs-stanford");
    check((await p.page.locator("[data-out]").innerText()).includes("Record the line again"), "an older result doesn't say how to see the words");
    await p.page.evaluate(() => (document.querySelector("[data-out]").innerHTML = ""));
    await say();
    const box = p.page.locator("[data-out] .notheard");
    check((await p.page.locator("[data-out]").innerText()).includes("95% understood"), "the score");
    same(await box.locator(".miss").allInnerTexts(), ["my"], "words not understood");
    same(await box.locator("mark").allInnerTexts(), ["the"], "what was heard in their place");
    await p.open("#/studio/s/jobs-stanford"); // still there on the next visit
    same(await box.locator(".miss").allInnerTexts(), ["my"], "words not understood, after coming back");
    same(await box.locator(".miss").getAttribute("aria-label"), "Hear “my”", "what a screen reader says");
  },

  "studio: a tapped word and the voice player never cut each other off": async ({ newPhone }) => {
    const p = await newPhone(), text = "Today I want to tell you three stories from the life. That's it. No big deal. Just three stories.";
    await p.page.addInitScript(() => { const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__el = this; return play.call(this); }; });
    await p.start({ profile: profile(), days: doneDays(1), studio: { "jobs-stanford": { done: true, last: { match: 95, wpm: 120, pauses: 4, text, at: Date.now() } } } });
    const word = p.page.locator("[data-out] .miss"), hear = p.page.locator("[data-vp] button").first(), at = () => p.page.evaluate(() => ({ paused: __el.paused, t: __el.currentTime }));
    await p.open("#/studio/s/jobs-stanford");
    await hear.click(); await p.page.waitForTimeout(1500);
    await word.click(); await p.page.waitForTimeout(700); // the word, while the voice plays
    check(!(await at()).paused, "the voice cut the word off");
    await p.open("#/studio/s/jobs-stanford");
    await word.click(); await p.page.waitForTimeout(500);
    await hear.click(); // the voice, while the word plays: it must go on past the place where the word ends (2.7 s)
    await p.page.waitForFunction(() => !__el.paused && __el.currentTime > 3.3, null, { timeout: 10000 }).catch(async () => { const v = await at(); throw new Error(`the word cut the voice off at ${v.t} s (paused: ${v.paused})`); });
  },

  "studio: a tapped word stays silent while the learner records, and never plays past its end (v27.13)": async ({ newPhone }) => {
    const p = await newPhone(), text = "Today I want to tell you three stories from the life. That's it. No big deal. Just three stories.";
    await p.page.addInitScript(() => { const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__el = this; if (/^blob:/.test(this.src)) window.__plays = (window.__plays || 0) + 1; const r = play.call(this); return window.__slow ? r.then(() => new Promise((ok) => setTimeout(ok, window.__slow))) : r; }; });
    await p.start({ profile: profile(), days: doneDays(1), studio: { "jobs-stanford": { done: true, last: { match: 95, wpm: 120, pauses: 4, text, at: Date.now() } } } });
    await p.open("#/studio/s/jobs-stanford");
    await p.page.click("[data-recbox] button"); await p.page.locator(".recdot").waitFor();
    const before = await p.page.evaluate(() => window.__plays || 0);
    await p.page.locator("[data-out] .miss").click(); await p.page.waitForTimeout(1200);
    same(await p.page.evaluate(() => window.__plays || 0), before, "voices started while recording");
    await p.page.click("[data-reccancel]");
    // a second word tapped before the first one has started: the first must not play on to the end of its sentence
    const left = await p.page.evaluate(async () => {
      const { sayWord } = await import("/js/tts.js"), line = "Today I want to tell you three stories from my life."; window.__slow = 400; const n0 = window.__plays || 0;
      const first = sayWord(line, 8); while ((window.__plays || 0) === n0) await new Promise((ok) => setTimeout(ok, 10));
      await sayWord(line, 999); await first; return !window.__el.paused;
    });
    same(left, false, "the first word still playing");
  },

  "read aloud: a tapped word plays that word, also after pause marks (v27.14)": async ({ newPhone }) => {
    // the owner's report: "we're" marked, and the voice said "Starting in January" (every "/" on screen moved it one word on)
    const p = await newPhone(), r = take("read", 11, 3, Date.now(), { vm: null });
    r.transcript = "Last quarter we had two major outages. The reason was a single point of failure. So this quarter changing the architecture. Starting in January, every critical system will have a backup region. That's the commitment I'm making today.";
    await p.page.addInitScript(() => { const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (/^blob:/.test(this.src)) window.__el = this; return play.call(this); }; });
    const files = []; p.page.on("request", (q) => { const m = /audio\/(\w+)\/([0-9a-f]{8})\.mp3/.exec(q.url()); if (m) files.push(m[2]); });
    await p.start({ profile: profile({ industry: "tech" }), days: { ...doneDays(10), 11: { steps: { 3: r } } } });
    await p.open("#/day/11/3");
    await p.page.click("[data-details]");
    const word = p.page.locator(".sheet .miss[data-wsay]");
    same(await word.allInnerTexts(), ["we're"], "marked words");
    await word.click(); await p.page.waitForFunction(() => window.__el && !__el.paused && __el.currentTime > 0.1);
    const { hashKey } = await import("../js/speechkey.js");
    same(files.at(-1), hashKey("el_adam", "So this quarter, we're changing the architecture."), "the recording that plays");
    await p.page.waitForFunction(() => __el.paused);
    const [from, to] = JSON.parse(fs.readFileSync(path.join(ROOT, "audio/el_adam/words.json"), "utf8"))[files.at(-1)][3], at = await p.page.evaluate(() => __el.currentTime);
    check(at > to && at < to + 0.6, `it stopped at ${at} s; "we're" is at ${from} to ${to} s`);
    // every word of every text to read aloud, in every industry
    const bad = await p.page.evaluate(async () => {
      const { spokenAt, spokenWords } = await import("/js/tts.js"), { INDUSTRIES } = await import("/js/industries.js"), { TEXTS } = await import("/js/content2.js"), c = await import("/js/content.js");
      const all = [...Object.values(c).filter((x) => typeof x === "string" && x.length > 200), ...Object.values(TEXTS), ...Object.values(INDUSTRIES).flatMap((i) => Object.values(i.texts))], out = [], low = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      if (all.length < 40) out.push(`only ${all.length} texts`);
      for (const t of all) { const toks = t.split(/\s+/).filter(Boolean), voice = spokenWords(t); spokenAt(t).forEach((at, k) => { if (low(toks[k]) ? !low(toks[k]).startsWith(low(voice[at] || "?")) || !low(voice[at]) : at !== -1) out.push(`"${toks[k]}" plays "${voice[at]}"`); }); }
      return out;
    });
    same(bad, [], "words that play another word");
  },

  "studio: a score under 100% always has a word to show": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: {} });
    const bad = await p.page.evaluate(async () => {
      const { align, unheard } = await import("/js/score.js"), { SPEECHES } = await import("/js/studio.js"), out = [];
      for (const s of SPEECHES) {
        const plain = s.passage.replace(/\s*\/+\s*/g, " "), toks = plain.split(/\s+/);
        if (align(plain, plain).match !== 100 || unheard(plain, plain).miss.size) out.push(`${s.id}: right words`);
        toks.forEach((_, k) => { for (const w of [[], ["banana"]]) { // each word dropped, then replaced
          const heard = [...toks.slice(0, k), ...w, ...toks.slice(k + 1)].join(" "), u = unheard(plain, heard);
          if (align(plain, heard).match >= 100 || u.miss.size !== 1 || u.got.size !== w.length) out.push(`${s.id} ${k} ${w}: ${[...u.miss]} / ${[...u.got]}`);
        } });
      }
      return out;
    });
    same(bad, [], "lines without a word to show");
  },

  "boss results: the banner and Continue cover nothing (v27.15)": async ({ newPhone }) => {
    const p = await newPhone();
    await p.page.setViewportSize({ width: 390, height: 640 }); // short, so every one of these screens scrolls
    // Week 1, 2 and 3 Boss results, the Final Boss result, and Round 3 of the Week 2 Boss (cards)
    for (const [day, step, own] of [[6, 3, "a.btn.small"], [12, 4, "a.btn.small"], [18, 5, "a.btn.small"], [24, 5, "a.btn.ghost"], [12, 3, "[data-pages] button"]]) {
      await p.start({ profile: profile(), days: doneDays(day - 1) });
      await p.open(`#/day/${day}/${step}`);
      const bad = await p.page.evaluate((own) => {
        const box = (e) => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5, out = [];
        const line = document.querySelector("main > .label"), hero = document.querySelector(".hero-dark"), go = document.querySelector("[data-next], .stepbar"), btns = [...document.querySelectorAll(`main ${own}`)];
        if (hero && hit(box(line), box(hero))) out.push("the banner covers the step line");
        if (hero && (box(hero).left < 0 || box(hero).right > innerWidth)) out.push("the banner is wider than the screen");
        if (!btns.length) out.push("no buttons found");
        for (let y = 0; y <= document.documentElement.scrollHeight - innerHeight + 40; y += 40) { scrollTo(0, y); for (const b of btns) if (hit(box(b), box(go))) out.push(`"${b.innerText}" is under "${go.innerText}"`); }
        const sizes = new Set([...document.querySelectorAll(".star")].map((s) => Math.round(box(s).width))); if (sizes.size > 1) out.push("stars of different sizes");
        return [...new Set(out)];
      }, own);
      same(bad, [], `day ${day}, step ${step}`);
    }
  },

  "Mouth Gym is in every day: a step or an option, three routines in turn (v27.25)": async ({ newPhone }) => {
    for (const lang of ["en", "pt"]) for (const finished of [false, true]) {
      const p = await newPhone();
      await p.start({ profile: profile({ lang }), sounds: ["TH", "R"], days: finished ? doneDays(40) : {} });
      await p.open("#/day/1/0");
      const r = await p.page.evaluate(async () => {
        const { WEEK1, gymFor } = await import("/js/content.js"), days = [...WEEK1, ...(await import("/js/content2.js")).WEEKS234], bad = [], where = [];
        for (const d of days) {
          let n = 0;
          for (let i = 0; i < d.steps.length; i++) {
            location.hash = `#/day/${d.day}/${i}`; await new Promise((ok) => setTimeout(ok, 40));
            const o = document.querySelector("main [data-gymopt]"), step = d.steps[i].type === "gym";
            if (o) { where.push(`${d.day}/${i}`); if (o.scrollWidth > o.clientWidth || o.offsetHeight > 76) bad.push(`${d.day}/${i}: the line doesn't fit`); o.click(); }
            if (!o && !step) continue;
            if (document.querySelector(".sheet [data-all]")?.offsetHeight < 44) bad.push(`${d.day}/${i}: the play button is squeezed`);
            n++;
            const box = document.querySelector(o ? ".sheet" : "main"), says = [...box.querySelectorAll("[data-gsay]")];
            if (says.length !== gymFor(d.day).moves.length || !says[1].textContent.startsWith(gymFor(d.day).moves[1].say.slice(0, 20))) bad.push(`${d.day}/${i}: not this day's routine`);
            box.querySelector("[data-close]")?.click();
          }
          if (n !== 1) bad.push(`day ${d.day}: Mouth Gym ${n} times`);
          if (d.day > 1 && gymFor(d.day) === gymFor(d.day - 1)) bad.push(`day ${d.day}: same routine as the day before`);
        }
        return { bad, where };
      });
      same(r.bad, [], `${lang}, ${finished ? "finished" : "in progress"}`);
      // always after the takes said without preparation: First Takes, the Day 1 starting line, the Final Boss rounds compared with it
      same(r.where, ["1/3", "4/2", "7/1", "8/1", "9/1", "10/1", "11/1", "12/1", "13/1", "14/1", "15/1", "16/2", "17/1", "18/0", "19/2", "20/3", "21/3", "22/5", "23/5", "24/2"], "where the option is");
    }
  },

  "Mouth Gym option: not while recording, and the phone's Back button closes it (v27.25)": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: doneDays(23) });
    await p.open("#/day/24/2");
    await p.page.click("[data-rec]");
    await p.page.waitForSelector(".recdot");
    await p.page.click("[data-gymopt]");
    same(await p.page.locator(".sheet").count(), 0, "sheets open while recording");
    check(await p.page.locator(".recdot").count(), "the recording stopped");
    await p.open("#/day/24/1");
    await p.page.evaluate(() => { location.hash = "#/day/24/2"; });
    await p.page.click("[data-gymopt]");
    await p.page.click(".sheet [data-all]");
    await p.page.goBack();
    await p.page.waitForSelector(".sheet", { state: "detached" });
  },

  "Mouth Gym option: the routine plays to the end, closing it stops it, and the day's progress doesn't change (v27.25)": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: doneDays(6) });
    await p.open("#/day/7/1");
    const before = await p.saved();
    await p.page.evaluate(() => { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms / 50, ...a); HTMLMediaElement.prototype.play = function () { st(() => this.onended?.(new Event("ended")), 5); return Promise.resolve(); }; });
    await p.page.click("[data-gymopt]");
    await p.page.click(".sheet [data-g='1']");
    await p.page.waitForSelector(".sheet [data-g='1'] [data-gturn]:not([hidden])");
    await p.page.click(".sheet [data-close]");
    await p.page.waitForTimeout(600);
    check(!(await p.page.locator(".gymopt.done").count()), "closing the sheet counted as done");
    await p.page.click("[data-gymopt]");
    await p.page.click(".sheet [data-all]");
    await p.page.waitForSelector(".gymopt.done", { state: "attached", timeout: 60000 });
    same(await p.page.locator(".sheet .gymrow.done").count(), 6, "exercises done");
    await p.page.click(".sheet [data-close]");
    const after = await p.saved();
    same([after.days, after.xp], [before.days, before.xp], "progress after the option");
  },

  "one Next button on every step, in progress and finished (v27.19)": async ({ newPhone }) => {
    for (const lang of ["en", "pt"]) for (const finished of [false, true]) {
      const p = await newPhone();
      await p.start({ profile: profile({ lang }), sounds: ["TH", "R"], days: finished ? doneDays(40) : {} });
      await p.open("#/day/1/0");
      if (lang === "pt") await p.page.addStyleTag({ content: "* { font-family: 'DejaVu Sans', Verdana, sans-serif !important; }" }); // no Inter on the phone: a wider font
      const r = await p.page.evaluate(async (finished) => {
        const days = [...(await import("/js/content.js")).WEEK1, ...(await import("/js/content2.js")).WEEKS234], bad = []; let bars = 0;
        const seen = (e) => e.offsetParent !== null, blue = (e) => getComputedStyle(e).backgroundColor === getComputedStyle(Object.assign(document.body.appendChild(document.createElement("i")), { className: "btn primary probe" })).backgroundColor;
        for (const d of days) for (let i = 0; i < d.steps.length; i++) {
          const at = `#/day/${d.day}/${i}`; location.hash = at; await new Promise((ok) => setTimeout(ok, 40));
          const go = [...document.querySelectorAll("main [data-pn], main [data-next]")].filter(seen), all = [...document.querySelectorAll("main .btn")].filter((b) => seen(b) && !b.disabled && blue(b));
          document.querySelectorAll(".probe").forEach((x) => x.remove());
          if (go.length > 1 || (finished && go.length !== 1)) bad.push(`${at}: ${go.length} Next buttons`);
          if (all.length > 1) bad.push(`${at}: blue buttons ${all.map((b) => b.innerText).join(" | ")}`);
          const bar = document.querySelector("main .stepbar"); if (!bar) continue; bars++;
          const r = bar.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth) bad.push(`${at}: the bar is wider than the screen`);
          // every step name fits on the button
          for (let k = 0; k < 12 && !bar.querySelector("[data-pn] span"); k++) { if (i + 1 === d.steps.length) break; bar.querySelector("[data-pn]").click(); }
          const t = bar.querySelector("[data-pn] span"); if (t && (t.offsetHeight > 48 || t.scrollWidth > t.clientWidth)) bad.push(`${at}: cut off: ${t.innerText}`);
        }
        return { bad, bars };
      }, finished);
      check(r.bars > (finished ? 100 : 30), `only ${r.bars} bars checked`);
      same(r.bad, [], `${lang}, ${finished ? "finished" : "in progress"}`);
    }
  },

  "Next turns the cards, then opens the next step; ‹ goes back the same way (v27.19)": async ({ newPhone }) => {
    for (const finished of [true, false]) {
      const p = await newPhone({ heard: ["Thanks for waiting."] }), card = () => p.page.locator("[data-pages] > :not(.page-hidden) .cardcount span").first().innerText(), at = () => p.page.evaluate(() => location.hash);
      await p.start({ profile: profile(), days: doneDays(finished ? 13 : 12) });
      await p.open("#/day/13/1");
      const go = p.page.locator("[data-pn]"), back = p.page.locator("[data-pv]");
      same(await card(), "Card 1 of 7", "first card");
      for (let k = 2; k <= 7; k++) { await go.click(); same(await card(), `Card ${k} of 7`, "after Next"); }
      same((await go.innerText()).replace(/\s+/g, " "), "Next: Sorry Swap ›", "the last card's button");
      await go.click(); await p.page.waitForTimeout(200); same([await at(), await card()], ["#/day/13/2", "Card 1 of 8"], "the next step");
      await back.click(); await p.page.waitForTimeout(200); same([await at(), await card()], ["#/day/13/1", "Card 7 of 7"], "back to the last card of the step before");
      await back.click(); same(await card(), "Card 6 of 7", "one card back");
      if (finished) continue;
      // a tap on Next while recording stops and keeps the recording, on the same card
      const say = p.page.locator("[data-pages] > :not(.page-hidden) [data-mic]");
      await say.click(); await p.page.waitForTimeout(1500); await go.click();
      await p.page.locator("[data-pages] > :not(.page-hidden) .try").waitFor();
      same(await card(), "Card 6 of 7", "the card after stopping with Next");
      await go.click(); same(await card(), "Card 7 of 7", "Next after the recording");
    }
  },

  "cards in a sheet: one bar, and Close on the last one (v27.19)": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: doneDays(1) });
    await p.open("#/day/2/1"); await p.page.click("[data-tw]");
    const go = p.page.locator(".sheet [data-pn]"); let n = 0;
    same(await p.page.locator(".sheet [data-pn]").count(), 1, "Next buttons in the sheet");
    while (!/Close/.test(await go.innerText()) && n++ < 30) await go.click();
    check(n > 1, "the sheet has no cards to turn"); await go.click();
    same(await p.page.locator(".sheet").count(), 0, "open sheets after Close");
  },

  "a card already said is still said after going back, a silent one is not (v27.19)": async ({ newPhone }) => {
    const p = await newPhone({ heard: ["", "Thanks for waiting."] }), cur = "[data-pages] > :not(.page-hidden)";
    const blue = () => p.page.evaluate(() => getComputedStyle(document.querySelector("[data-pn]")).color === "rgb(255, 255, 255)");
    const record = async () => { await p.page.click(`${cur} [data-mic]`); await p.page.waitForTimeout(1500); await p.page.click(`${cur} [data-mic]`); };
    await p.start({ profile: profile(), days: doneDays(12) });
    await p.open("#/day/13/2");
    await record(); await p.page.locator(`${cur} .chip.miss`).waitFor();
    same(await blue(), false, "Next is blue after a recording nobody can hear");
    await record(); await p.page.locator(`${cur} [data-player]`).waitFor();
    same(await blue(), true, "Next is blue once the line is said");
    await p.page.click("[data-pv]"); await p.page.waitForTimeout(200); // the step before, on its last card: a line to repeat
    await record(); await p.page.locator(`${cur} .try`).waitFor();
    await p.page.click("[data-pn]"); await p.page.waitForTimeout(200);
    same([await p.page.locator(`${cur} [data-player]`).count(), await blue()], [1, true], "the drill card after coming back (player, blue Next)");
    await p.page.click("[data-pv]"); await p.page.waitForTimeout(200);
    same([await p.page.locator(`${cur} .try`).count(), /1\/3/.test(await p.page.locator(`${cur} [data-mic]`).innerText())], [1, true], "the repeat card after coming back (try, count)");
  },

  "the Update ready bar never covers the step bar (v27.19)": async ({ newPhone }) => {
    const p = await newPhone();
    for (const [n, hash] of [[12, "#/day/13/1"], [13, "#/day/13/0"], [13, "#/day/13/1"]]) {
      await p.start({ profile: profile(), days: doneDays(n) }); await p.open(hash);
      same(await p.page.evaluate(() => {
        const u = document.createElement("button"); u.className = "updbar"; u.textContent = "Update ready · tap to refresh"; document.body.append(u);
        scrollTo(0, 1e5); const a = u.getBoundingClientRect(), b = document.querySelector(".stepbar").getBoundingClientRect(); return b.bottom <= a.top;
      }), true, `${hash}: the step bar is clear of the update bar`);
    }
  },

  "You vs. your Day 1: every skill, right colors, nothing invented (v27.28)": async ({ newPhone }) => {
    const p = await newPhone(), DAY = 864e5, t0 = Date.now() - 20 * DAY;
    const m = (x, vm) => ({ words: 90, speakSeconds: 38, ...x, ...(vm ? { vm } : {}) }), vm = (melody, falling, strongEnds) => ({ melody, falling, strongEnds, endings: [{ dir: "down", strong: true }] });
    const start = async (free, read, later, lang = "en") => {
      const days = doneDays(later.length + 1), f = free && { at: t0, metrics: free }, r = read && { at: t0 + 1, metrics: read };
      days[1].steps = { ...(f ? { 1: f } : {}), ...(r ? { 2: r } : {}) };
      later.forEach((x, k) => { days[k + 2].steps = Object.fromEntries(x.map((y, j) => [j + 1, { at: t0 + (k + 1) * DAY + j, metrics: y.pending ? m({ wpm: 60 }) : y, ...(y.pending ? { pending: true } : {}) }])); });
      await p.start({ profile: profile({ lang }), xp: 300, talkSeconds: 600, baseline: { ...(f ? { free: f } : {}), ...(r ? { read: r } : {}) }, days });
      await p.open("#/");
      return p.page.evaluate(() => { const c = document.querySelector(".vscard"); return c && { head: c.querySelector(".vsh")?.textContent, seg: [...c.querySelectorAll(".vsseg i")].map((i) => i.className).join(" "), tip: c.querySelector(".vstip")?.innerText.replace(/\s+/g, " "), wide: document.documentElement.scrollWidth,
        rows: [...c.querySelectorAll(".vsrow1")].map((r) => [r.querySelector(".vsn").textContent, r.querySelector(".vsv").firstElementChild.textContent + r.querySelector(".vsv b").textContent].join(": ")),
        cut: [...c.querySelectorAll(".vsn, .vsv, .vsh, .vstip")].filter((e) => e.scrollWidth > e.clientWidth + 1).length, track: Math.min(...[...c.querySelectorAll(".vstrack")].map((e) => e.clientWidth)),
        right: [...c.querySelectorAll(".vstrack")].every((e) => { const [was, now] = e.querySelectorAll("i"); return !now || (e.classList.contains("up") ? parseFloat(now.style.left) > parseFloat(was.style.left) : parseFloat(now.style.left) < parseFloat(was.style.left)); }) }; });
    };
    const free1 = m({ wpm: 140, fillersPerMin: 0 }, vm(3.1, 33, 72)), read1 = m({ match: 95, wpm: 150 }, vm(3, 10, 10));
    // the owner's own numbers; a take still waiting for its score never counts
    const a = await start(free1, read1, [[m({ wpm: 100, fillersPerMin: 9 }, vm(1, 1, 1)), m({ match: 60 })], [m({ wpm: 173, fillersPerMin: 0 }, vm(5.2, 62, 88)), m({ match: 99, wpm: 90 })], [{ pending: true }]]);
    same([a.head, a.seg], ["Better on 4 of 6", "up up up up same down"], "headline and bar");
    same(a.rows, ["Clarity: 95 → 99% ✓", "Melody: 3.1 → 5.2 ✓", "Pitch at the end: 33 → 62% ✓", "Volume at the end: 72 → 88% ✓", "Fillers: 0 → 0 =", "Pace: 140 → 173 ✗"], "rows");
    same(a.tip, "To work on Pace: a little fast. Aim for about 140 words per minute.", "what to work on");
    same([a.right, a.cut, a.wide], [true, 0, 390], "dots further right when better, nothing cut");
    // wide numbers, in Portuguese
    const w = await start(m({ wpm: 210, fillersPerMin: 12.4 }, vm(10.5, 100, 100)), m({ match: 100 }), [[m({ wpm: 205, fillersPerMin: 10.2 }, vm(12.5, 100, 50)), m({ match: 88 })]], "pt");
    same([w.head, w.cut, w.wide, w.track >= 60, w.right], ["Melhor em 3 de 6", 0, 390, true, true], "wide numbers in Portuguese");
    check(/^Para trabalhar Volume no final/.test(w.tip) && w.rows.includes("Vícios de linguagem: 12,4 → 10,2 ✓"), `Portuguese card: ${JSON.stringify(w)}`);
    // older recordings without voice measures, and a sound-only take: those skills are left out
    const o = await start(m({ wpm: 150, fillersPerMin: 2 }), null, [[m({ wpm: 142, fillersPerMin: 1 }, vm(4, 50, 50))]]);
    same([o.head, o.rows.length, o.tip], ["Better on 2 of 2", 2, "Nothing went down. Keep it up!"], "older recordings");
    // the biggest step back is named, also past the end of its scale
    const k = await start(m({ wpm: 140, fillersPerMin: 10 }, vm(4, 50, 50)), null, [[m({ wpm: 140, fillersPerMin: 20 }, vm(4, 49, 50))]]);
    same([k.tip, k.right], ["To work on Fillers: pause in silence instead.", true], "fillers doubled");
    // only Day 1 so far, one take said again: the speaking time card, no comparison of Day 1 with itself
    await start(free1, read1, []);
    await p.page.evaluate(() => { const s = JSON.parse(localStorage.getItem("sll.progress.v1")); s.days[1].steps[1].at += 6e4; s.days[1].steps[1].metrics.wpm = 170; localStorage.setItem("sll.progress.v1", JSON.stringify(s)); });
    await p.open("#/");
    const d1 = await p.page.evaluate(() => ({ head: document.querySelector(".vsh")?.textContent, rows: [...document.querySelectorAll(".vsrow1")] }));
    same([d1.head, d1.rows.length], [undefined, 0], "after Day 1 only");
  },
};
