import { check, same, profile, doneDays, take } from "./lib.mjs";

// tap Say it, speak, tap again, and wait for the new row
async function sayIt(p, id, rows) {
  const b = p.page.locator(`[data-say="${id}"]:visible`);
  await b.click(); await p.page.waitForTimeout(2500); await b.click();
  await p.page.waitForFunction(([i, n]) => document.querySelectorAll(`[data-tries="${i}"] .try`).length === n, [id, rows]).catch(async () => { throw new Error(`after try ${rows}, ${await p.page.locator(`[data-tries="${id}"] .try`).count()} rows are on screen (scored but not shown was the v26.5 bug)`); });
}
const names = (box) => box.locator(".gplayer.slim b").allInnerTexts();

export const tests = {
  "tries: a tongue twister said in the Mouth Gym sheet shows its row": async ({ newPhone }) => {
    const p = await newPhone({ heard: ["Red lorry, yellow lorry."] });
    await p.start({ profile: profile(), days: doneDays(1) });
    await p.open("#/day/2/1");
    await p.page.click("[data-tw]");
    await sayIt(p, "t0", 1);
    same(await p.page.locator(".sheet .try .trscore").innerText(), "100%", "score");
  },

  "tries: three Leader Line tries show in the lesson and in Progress, and play": async ({ newPhone }) => {
    const p = await newPhone({ heard: ["Let me clear.", "Let me be clear."] });
    await p.start({ profile: profile(), days: doneDays(1) });
    await p.open("#/day/2/6");
    for (const n of [1, 2, 3]) await sayIt(p, "x0", n);
    check(await p.page.locator("[data-collect]").isEnabled(), "Collect card is still locked after 3 tries");
    await p.open("#/progress");
    const box = p.page.locator("[data-takes]");
    same(await names(box), ["Leader Line · try 1", "Leader Line · try 2", "Leader Line · try 3"], "rows in Progress");
    same(await box.locator(".trscore").allInnerTexts(), ["75%", "100%", "100%"], "scores in Progress");
    await box.locator("[data-pp]").first().click();
    await p.page.waitForFunction(() => window.__sllPlaying && !window.__sllPlaying.paused && window.__sllPlaying.currentTime > 0.2);
    check(await box.locator(".gplayer.slim.open .gseek").first().isVisible(), "the row didn't open into the full player");
  },

  "progress: summary, rows, table and details of a day": async ({ newPhone }) => {
    const p = await newPhone(), days = doneDays(6);
    days[5].steps = { 0: take("cold", 5, 0, 50), 5: take("hot", 5, 5, 51, { match: 99, wpm: 151, speakSeconds: 41, vm: { melody: 6.1, falling: 50, strongEnds: 80 } }) };
    await p.start({ profile: profile(), days });
    await p.open("#/progress");
    const box = p.page.locator("[data-takes]");
    same(await box.locator(".tsumh").innerText(), "Better on 4 of 8", "summary");
    same(await names(box), ["First Take", "Hot Take"], "rows");
    const table = await box.innerText();
    for (const w of ["Clarity", "Pace", "Melody", "Pitch at the end", "Volume at the end", "Power language"]) check(table.includes(w), `"${w}" is missing from the table`);
    await box.locator("[data-takedet]").first().click();
    same(await p.page.locator(".sheet h2").innerText(), "First Take · Day 5", "details title");
  },

  "progress: the First Take, the Hot Take and their table stay together, other recordings after them": async ({ newPhone }) => {
    const p = await newPhone(), days = doneDays(6);
    days[5].steps = { 0: take("cold", 5, 0, 50), 5: take("hot", 5, 5, 51, { match: 99 }) };
    await p.start({ profile: profile(), days });
    await p.open("#/progress");
    const line = await p.page.evaluate(async () => { const m = await import("/js/content.js"); return m.LEADER_LINES[5].replace(/\s*\[p\]\s*/g, " "); });
    await p.start({ profile: profile(), days, twTries: { [`x0:${line}`]: [1, 2, 3].map((k) => ({ clip: `try:x0:${line}:${k}`, match: 100 })) } });
    await p.open("#/progress");
    const box = p.page.locator("[data-takes]"), pair = box.locator(".tpair");
    same(await names(box), ["First Take", "Hot Take", "Leader Line · try 1", "Leader Line · try 2", "Leader Line · try 3"], "all rows");
    same(await names(pair), ["First Take", "Hot Take"], "rows in the comparison box");
    check(await pair.locator(".tsum").isVisible() && await pair.locator(".takecmp").isVisible(), "the summary or the table is outside the comparison box");
    const table = await pair.locator(".takecmp").boundingBox(), other = await box.getByText("Other recordings from this day").boundingBox(), first = await box.locator(".gplayer.slim").nth(2).boundingBox();
    check(table.y + table.height <= other.y && other.y < first.y, "other recordings must come after the table, under their label");
    check(await p.page.evaluate(() => document.documentElement.scrollWidth <= 390), "the page is wider than the phone");
  },

  "progress: a take still waiting for its score says why there is no comparison yet": async ({ newPhone }) => {
    const p = await newPhone(), days = doneDays(6);
    days[5].steps = { 0: take("cold", 5, 0, 50), 5: { ...take("hot", 5, 5, 51), pending: true } };
    await p.start({ profile: profile(), days });
    await p.open("#/progress");
    const pair = p.page.locator("[data-takes] .tpair");
    check((await pair.innerText()).includes("The comparison appears once both takes are scored."), "the box doesn't say why it has no comparison");
    same(await pair.locator(".takecmp").count(), 0, "tables");
  },

  "progress: a take that couldn't be scored never promises a comparison, and links to try again": async ({ newPhone }) => {
    const p = await newPhone(), days = doneDays(6);
    days[5].steps = { 0: take("cold", 5, 0, 50), 5: { role: "hot", clipId: "d5s5", at: 51, transcript: "", metrics: { speakSeconds: 0 }, unscored: true } };
    await p.start({ profile: profile(), days });
    await p.open("#/progress");
    const pair = p.page.locator("[data-takes] .tpair"), text = await pair.innerText();
    check(text.includes("One take couldn't be scored") && !text.includes("once both takes are scored"), "the box promises a comparison that never comes");
    await pair.locator(".tsumwait a").click();
    await p.page.locator("[data-rescore]").waitFor();
  },

  "progress: every recording shows its real length before it is played": async ({ newPhone }) => {
    const p = await newPhone(), days = doneDays(6), clips = { d5s0: 23, d5s5: 65, t1: 2, t2: 3, t3: 4, t4: 5, t5: 7 }; // more than the 6 prepared for playing
    days[5].steps = { 0: take("cold", 5, 0, 50), 5: take("hot", 5, 5, 51) };
    await p.start({ profile: profile(), days });
    const line = await p.page.evaluate(async () => (await import("/js/content.js")).LEADER_LINES[5].replace(/\s*\[p\]\s*/g, " "));
    await p.start({ profile: profile(), days, twTries: { [`x0:${line}`]: ["t1", "t2", "bad", "t3", "t4", "t5", "gone"].map((clip) => ({ clip, match: 100 })) } });
    await p.page.evaluate(async (list) => { // silent recordings of known length; the clip "gone" is not on this phone
      const { putClip } = await import("/js/store.js"), sr = 8000;
      for (const [id, s] of Object.entries(list)) {
        const n = s * sr, v = new DataView(new ArrayBuffer(44 + n * 2)), w = (o, t) => [...t].forEach((c, k) => v.setUint8(o + k, c.charCodeAt(0)));
        w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
        v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
        await putClip(id, new Blob([v.buffer], { type: "audio/wav" }));
      }
      await putClip("bad", new Blob(["not a recording"], { type: "audio/mp4" }));
    }, clips);
    await p.open("#/progress");
    const times = p.page.locator("[data-takes] [data-pt]");
    await p.page.waitForFunction(() => [...document.querySelectorAll("[data-takes] [data-pt]")].filter((e) => e.textContent).length === 7);
    same(await times.allInnerTexts(), ["0:23", "1:05", "0:02", "0:03", "", "0:04", "0:05", "0:07", ""], "lengths");
    await p.page.locator("[data-takes] [data-pp]").first().click();
    await p.page.waitForFunction(() => / \/ 0:23$/.test(document.querySelector("[data-takes] [data-pt]").textContent));
  },

  "progress: days after a Boss keep the learner's day number": async ({ newPhone }) => {
    const p = await newPhone(), days = doneDays(7);
    days[8] = { done: true, steps: { 0: take("cold", 8, 0, 3), 3: take("hot", 8, 3, 4) } };
    await p.start({ profile: profile(), days });
    await p.open("#/progress");
    const box = p.page.locator("[data-takes]");
    same(await box.locator(".dst span").allInnerTexts(), ["Day 6", "Day 7", "Day 8", "Day 9", "Day 10", "Boss"], "track of Week 2");
    check((await box.locator(".tdayh").innerText()).startsWith("Day 7"), "internal day 8 must read Day 7");
    await box.locator("[data-takedet]").first().click();
    same(await p.page.locator(".sheet h2").innerText(), "First Take · Day 7", "details title");
  },
};
