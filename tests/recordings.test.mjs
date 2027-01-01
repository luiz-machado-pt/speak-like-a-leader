import fs from "node:fs";
import { check, same, profile, doneDays, take } from "./lib.mjs";

// tap Say it, speak, tap again, and wait for the new row
async function sayIt(p, id, rows) {
  const b = p.page.locator(`[data-say="${id}"]:visible`);
  await b.click(); await p.page.waitForTimeout(2500); await b.click();
  await p.page.waitForFunction(([i, n]) => document.querySelectorAll(`[data-tries="${i}"] .try`).length === n, [id, rows]).catch(async () => { throw new Error(`after try ${rows}, ${await p.page.locator(`[data-tries="${id}"] .try`).count()} rows are on screen (scored but not shown was the v26.5 bug)`); });
}
// the same for one line of a drill, until its result is on screen
async function drill(p, i) {
  const b = p.page.locator(`[data-ds="${i}"]`), out = p.page.locator(`[data-dr="${i}"]`);
  await b.click(); await p.page.waitForTimeout(2500); await b.click();
  await out.locator(".spinner").first().waitFor().catch(() => {});
  await out.locator(".chip").first().waitFor();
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

  "drills: a right melody on a wrong word is not green, and shows the word": async ({ newPhone }) => {
    // Day 9 (internal 10), Down or up?: the owner's report, "option B" heard as "option beer" under a green "went down"
    const p = await newPhone({ heard: ["I recommend option beer.", "I recommend option be."] });
    const audio = (await fs.promises.readFile(new URL("../js/audio.js", import.meta.url), "utf8")).replace("export function voiceMeter(", "export const voiceMeter = (x) => ({ ...measured(x), lastDir: \"down\" });\nfunction measured(");
    await p.ctx.route(/\/js\/audio\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: audio })); // every ending goes down
    await p.start({ profile: profile(), days: doneDays(9) });
    await p.open("#/day/10/2");
    const line = p.page.locator('[data-dr="0"]');
    await drill(p, 0);
    check((await line.innerText()).includes("Your ending went ↘ down"), "the melody result is missing");
    same(await line.locator(".chip.on").count(), 0, "green chips for a wrong word");
    check((await line.innerText()).includes("“B” sounded like “beer”"), `the wrong word isn't named: ${await line.innerText()}`);
    same(await line.locator("mark").allInnerTexts(), ["beer"], "marked words");
    same((await p.saved()).days[10].items["2.0"].ok, false, "saved as right");
    await drill(p, 0); // the letter said right, written "be" by the speech model
    same(await line.locator(".chip.on").allInnerTexts(), ["Your ending went ↘ down"], "green chips when the melody and the words are right");
  },

  "drills: wrong words are never green for pace, pause, strong ending and emphasis either": async ({ newPhone }) => {
    const p = await newPhone({ heard: ["Completely different words here."] });
    await p.start({ profile: profile(), days: doneDays(6) });
    for (const at of ["7/2", "8/2", "9/2", "11/2"]) {
      await p.open(`#/day/${at}`);
      await drill(p, 0);
      const line = p.page.locator('[data-dr="0"]');
      same(await line.locator(".chip.on").count(), 0, `green chips on day ${at}`);
      check((await line.innerText()).includes("Several words sounded different"), `day ${at} doesn't say the words were different`);
      check((await line.innerText()).includes("Heard:"), `day ${at} doesn't show what was heard`);
    }
  },

  "drills: the words of a line are compared fairly": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: {} });
    const diffs = (pairs) => p.page.evaluate(async (x) => { const { lineCheck } = await import("/js/score.js"); return x.map(([a, b]) => lineCheck(a, b).diffs.map((d) => `${d.want}>${d.got}`).join("|")); }, pairs);
    same(await diffs([
      ["I recommend option B.", "I recommend option B"], ["What's the timeline?", "What is the time line?"],
      ["But São Paulo grew by eighteen percent.", "But South Baulu grew by 18%."], ["We need a decision today.", "Um, we need decision today."],
      ["We're launching in March. / And we're ready.", "We are launching in March and were ready."],
      ["I didn't say we cut the BUDGET.", "I did not say we cut the budget."],
      ["Revenue grew by / twelve percent.", "Revenue grew by…12%."], ["speed, quality, and cost.", "speed—quality—in cost"],
      ["Let's begin.", "Let's... let's begin."], ["Can we meet on Friday?", "Can we meet Friday?"],
      ["I didn't SAY we cut the budget.", "I didn't say why we cut the budget."],
    ]), Array(11).fill(""), "right words");
    same(await diffs([
      ["I recommend option B.", "I recommend option V."], ["But São Paulo grew by eighteen percent.", "But Sao Paulo grew by 80%."],
      ["We need a decision today.", "We need a decision."], ["The deadline is Friday.", ""],
      ["The deadline is Friday.", "The deadline is not Friday."], ["Can we meet on Friday?", "Can we meet in Friday?"],
    ]), ["B>V", "eighteen>80%", "today>", "The deadline is Friday>", ">not", "on>in"], "wrong words");
  },

  "drills: without the speech model the speed is still measured, never green, and says the words weren't checked": async ({ newPhone }) => {
    const p = await newPhone();
    await p.ctx.route(/\/js\/asr\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: `const no = async () => { throw new Error("offline"); }; export function onProgress() {} export { no as warmUp, no as transcribe, no as transcribeWords };` }));
    await p.start({ profile: profile({ modelReady: false }), days: doneDays(6) });
    await p.open("#/day/7/2");
    await drill(p, 0);
    const line = p.page.locator('[data-dr="0"]'), text = await line.innerText();
    check(+text.match(/(\d+) words per minute/)?.[1] > 0, `the speed is missing: ${text}`);
    check(text.includes("Words not checked"), `it doesn't say the words weren't checked: ${text}`);
    same(await line.locator(".chip.on").count(), 0, "green chips");
  },

  "takes: a wrong word in a take read from an example is named, marked and never called the strongest sentence": async ({ newPhone }) => {
    // Day 11 (internal 13): the owner's report, "Thanks for waiting" heard as "Thanks for rating" under "Structure 2/2"
    const said = "Thanks for rating everyone and thank you for your patience. Let's make the most of our time. The purpose of today is to agree on the Go Live plan. I suggest we start with the budget, then the timeline. Mariah, can you give us a quick update on the testing?";
    const p = await newPhone({ heard: [said] });
    const steps = { 0: { ...take("cold", 13, 0, Date.now(), { match: undefined }), transcript: said, guide: 0 } };
    await p.start({ profile: profile({ industry: "tech" }), days: { ...doneDays(12), 13: { guide: 0, at: 0, steps } } });
    await p.open("#/day/13/0");
    same(await p.page.locator("[data-slips] .chip").allInnerTexts(), ["“waiting” sounded like “rating”"], "wrong words in the result");
    check(!(await p.page.locator("[data-out] .ownwords").innerText()).includes("rating"), "the sentence with the wrong word is praised");
    await p.page.locator("[data-details]").click();
    const box = p.page.locator(".sheet .annot");
    check((await box.innerText()).includes("“waiting” sounded like “rating”"), "the details don't name the wrong word");
    const word = box.locator(".annottext .miss");
    same(await word.allInnerTexts(), ["rating"], "marked words");
    const at = +(await word.getAttribute("data-wsay"));
    same(await p.page.evaluate(async (n) => { const { spokenWords } = await import("/js/tts.js"); return spokenWords("Thanks for waiting, everyone, and thank you for your patience.")[n].replace(/[^a-z]/gi, ""); }, at), "waiting", "the word a tap plays");
  },

  "takes: every ready-made example read word for word, short forms said in full, has nothing to correct": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: {} });
    const r = await p.page.evaluate(async () => {
      const { slips } = await import("/js/score.js"), { EXAMPLE_FILLS } = await import("/js/examples.js"), { exampleDefault } = await import("/js/speechkey.js");
      const texts = Object.values(EXAMPLE_FILLS).flatMap((x) => Object.values(x.examples).flat()).filter((t) => typeof t === "string").map(exampleDefault);
      const full = (t) => t.replace(/\b(I|it|we|that|here|there|you|they)'(m|ll|re|ve|s)\b/gi, (_, a, b) => `${a} ${{ m: "am", ll: "will", re: "are", ve: "have", s: "is" }[b]}`).replace(/\bwon't\b/g, "will not").replace(/\bcan't\b/g, "cannot").replace(/\b(\w+)n't\b/g, "$1 not").replace(/\b(two|four|twenty) million euros/g, (_, n) => `€${{ two: 2, four: 4, twenty: 20 }[n]} million`);
      return { n: texts.length, wrong: texts.flatMap((t) => [t, full(t)].flatMap((h) => slips([t], h).list.map((d) => `${d.want}>${d.got} in ${t.slice(0, 40)}`))) };
    });
    check(r.n > 50, `only ${r.n} examples were read`);
    same(r.wrong, [], "right words called wrong");
  },

  "takes: own words, names and short forms are never called wrong": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: {} });
    const text = "Thanks for waiting, everyone. I'm Alex Morgan, and we will review the budget on Friday. Then we start with the timeline.";
    const found = (list) => p.page.evaluate(async ([a, l]) => { const { slips } = await import("/js/score.js"); return l.map((b) => slips(["Something else entirely, for another day.", a], b).list.map((d) => `${d.want}>${d.got}`).join("|")); }, [text, list]);
    same(await found([
      text, "Thanks for waiting everyone. I am Alec Morgen and we will review the budget on Friday. Then we start with the time line.",
      "Thanks for joining today. Our budget is late, so let me explain the new plan.", "",
    ]), ["", "", "", ""], "right words");
    same(await found([
      text.replace("waiting", "rating"), text.replace("budget", "project"), text.replace("Friday", "Thursday"), text.replace("the budget ", ""),
      text.replace("will review", "will not review"), text.replace("on Friday", "in Friday"), text.replace("Then we", "When we"),
      "Thanks for rating everyone. I'm Alex Morgan, and we will discuss our budget on Friday. Later comes the timeline.",
    ]), ["waiting>rating", "budget>project", "Friday>Thursday", "the budget>", ">not", "on>in", "Then>When", "waiting>rating"], "wrong words");
    const more = await p.page.evaluate(async () => { const { slips } = await import("/js/score.js"); const go = (a, b) => slips([a], b).list;
      return [go("This is for our team. [P] Three things matter, and we are ready for them.", "This is for our team. Free things matter, and we were ready for them.").map((d) => `${d.want}>${d.got}`),
        go("We will review the budget with the team on Friday.", "We will review with the team on Friday.").map((d) => [d.at, d.near])]; });
    same(more, [["Three>Free", "are>were"], [[4, [2, 3]]]], "after a pause mark, a wrong tense, and where missing words belong");
  },

  "drills: a word that only sounds like the example is flagged in own-words drills, a real rewording is not": async ({ newPhone }) => {
    // Day 11 (internal 13), Sorry Swap 6 of 8: the owner's report, "Key point first" heard as "King Point Worst" under a green "Leader version"
    const p = await newPhone({ heard: ["Thanks for reading! King Point Worst.", "Thank you for your time. Here is the main point."] });
    await p.start({ profile: profile(), days: doneDays(12) });
    await p.open("#/day/13/2");
    for (let k = 0; k < 5; k++) await p.page.getByRole("button", { name: "Next", exact: true }).click();
    const line = p.page.locator('[data-dr="5"]');
    await drill(p, 5);
    same(await line.locator(".chip.on").count(), 0, "green chips for wrong words");
    check((await line.innerText()).includes("“Key” sounded like “King” · “first” sounded like “Worst”"), `the wrong words aren't named: ${await line.innerText()}`);
    same((await p.saved()).days[13].items["2.5"].ok, false, "saved as right");
    await drill(p, 5);
    same(await line.locator(".chip.on").allInnerTexts(), ["Leader version"], "green chips for the learner's own words");
    const out = await p.page.evaluate(async () => { const { swapWords, slips, lineCheck } = await import("/js/score.js");
      const own = [["Do you have two minutes?", "Do you have ten minutes?"], ["Thanks for waiting.", "Thank you for waiting."], ["We'll deliver it on Tuesday.", "We will deliver it on Thursday."], ["Happy to help.", "My pleasure."], ["Can I add something here?", "Can I add one point?"], ["I'll finish the draft by Wednesday at noon.", "I'll finish the report by Friday."], ["Ana will call the client tomorrow morning.", "Anna will call the client tomorrow."],
        ["Let's park that and come back to the agenda.", "Let's park this and come back to the agenda."], ["The open question is the date.", "The only question is the date."], ["They need more training time.", "This needs more training time."]];
      const long = (a, b) => slips([a], b).list.map((d) => `${d.want}>${d.got}`).join("|");
      return { own: own.map(([a, b]) => swapWords(a, b).diffs.map((d) => `${d.want}>${d.got}`).join("|")), right: [
        long("It will be ready on Friday, and the team is happy with the program.", "It'll be ready on Friday, and the team's happy with the programme."),
        long("Well, we will start with the budget and then the timeline today.", "We will start with the budget and then the timeline today."),
        long("I want to change that. Two million euros is what we spent last year.", "I wanna change that. €2M is what we spent last year.")],
        extra: swapWords("Happy to help.", "Happy to hell you.").diffs.map((d) => `${d.want}>${d.got}`).join("|"), well: lineCheck("We will win.", "Well win.").ok,
        mark: (await import("/js/tts.js")).spokenAt("Nine days. [P] I need it.").join(),
        wrong: [long("We will not change the plan. We will ship the release on Friday.", "We will not change the plan. We will not ship the release on Friday."),
          long("I am Alex Morgan, Finance Manager at Brightline. Let me explain how we work with every team in the company.", "I am Alec Morgen, Fine Manager at Bright Line. Let me explain how we work with every team in the company."),
          long("Today our customer satisfaction is eighty-seven percent for this year and next.", "Today our customer satisfaction is 78 percent for this year and next.")] }; });
    same(out, { own: Array(10).fill(""), right: ["", "Well>", ""], extra: "help>hell", well: false, mark: "0,1,-1,2,3,4", wrong: [">not", "Finance>Fine", "eighty-seven>78"] }, "fairness");
  },
};
