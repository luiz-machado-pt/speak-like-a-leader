// Listen mode: one set of controls, however the part was started (v27.10).
import { check, same, profile } from "./lib.mjs";

const look = (p) => p.page.evaluate(() => ({
  bars: document.querySelectorAll(".pausebar").length,
  back10: [...document.querySelectorAll('[data-pzjump="-10"]')].filter((x) => x.offsetParent).length,
  speed: [...document.querySelectorAll("[data-pzspeed]")].filter((x) => x.offsetParent).length,
  arrows: ["[data-prev]", "[data-nextseg]"].map((s) => { const b = document.querySelector(s); return !!b.querySelector("svg")?.getClientRects().length && !b.querySelector(".spk"); }),
}));
const ONE = { bars: 0, back10: 1, speed: 1, arrows: [true, true] };
const part = (p, title) => p.page.locator("[data-stage] .label", { hasText: title }).waitFor();

export const tests = {
  "listen: Next, Back, All parts and a tap on the text never add a second player": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile({ mode: "listen" }), days: {} });
    await p.open("#/listen/10");
    const parts = async (title) => {
      await p.page.click("[data-parts]");
      const seg = p.page.locator("[data-seg]", { hasText: title }).first(), n = +(await seg.getAttribute("data-seg"));
      await seg.click(); await part(p, title);
      return n;
    };
    const n = await parts("A model answer");
    await p.page.waitForTimeout(1200);
    same(await look(p), ONE, "after All parts");
    // from the part before, Next opens the model answer; from the part after, Back does
    for (const [from, button] of [[n - 1, "[data-nextseg]"], [n + 1, "[data-prev]"]]) {
      await p.page.click("[data-parts]"); await p.page.click(`[data-seg="${from}"]`); await p.page.waitForTimeout(300);
      await p.page.click(button); await part(p, "A model answer");
      await p.page.waitForTimeout(1200);
      same(await look(p), ONE, `after ${button}`);
    }
    check(await p.page.locator("[data-pp]").getAttribute("aria-label") === "Pause", "the round button should offer Pause");
    // a tap on the text just before a new line starts
    await p.page.evaluate(() => { document.querySelector("[data-stage]").click(); document.querySelector("[data-nextseg]").click(); document.querySelector("[data-prev]").click(); document.querySelector("[data-stage]").click(); });
    await p.page.waitForTimeout(1200);
    same(await look(p), ONE, "after a tap on the text");
    check(!(await p.page.locator("[data-stage] .spk").count()), "no playing mark inside the text");
  },
  "listen: a finished part waits for play, and ‹ repeats it": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile({ mode: "listen" }), days: {} });
    await p.open("#/listen/10");
    const text = () => p.page.locator("[data-stage]").innerText(), n = () => p.page.locator("[data-epn]").innerText();
    const skip = async () => { for (let i = 0; i < 60 && !/part 1 of 7 done/i.test(await text()); i++) { await p.page.evaluate(() => document.querySelector('[data-pzjump="10"]').click()); await p.page.waitForTimeout(500); } };
    await p.page.click("[data-pp]"); await skip();
    check(/part 1 of 7 done/i.test(await text()) && /Next: A model answer/.test(await text()), `the part should end on a card, got: ${await text()}`);
    await p.page.waitForTimeout(4000);
    check(/part 1 of 7 done/i.test(await text()), "it went on by itself");
    check(await p.page.locator("[data-pp]").getAttribute("aria-label") === "Play", "the round button should offer Play");
    await p.page.click("[data-prev]"); await part(p, "Welcome"); same(await n(), "1/7", "part after ‹");
    await skip();
    await p.page.click("[data-pp]"); await part(p, "A model answer"); same(await n(), "2/7", "part after play");
  },
  "listen: pause continues in place, and All parts doesn't skip a line": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile({ mode: "listen" }), days: {} });
    await p.open("#/listen/10");
    const text = () => p.page.locator("[data-stext]").innerText();
    await p.page.evaluate(() => { const o = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__a = this; return o.call(this); }; });
    const time = () => p.page.evaluate(() => window.__a.currentTime);
    await p.page.click("[data-nextseg]"); await part(p, "A model answer"); await p.page.waitForTimeout(3000);
    const first = await text();
    await p.page.click("[data-pp]"); const t0 = await time(); await p.page.waitForTimeout(1500);
    check(t0 > 0.5 && Math.abs((await time()) - t0) < 0.2, "pause should hold the voice where it is");
    await p.page.click("[data-pp]"); await p.page.waitForTimeout(1200);
    const t1 = await time(); check(t1 > t0 + 0.4 && t1 < t0 + 3, `play should go on from ${t0}, got ${t1}`);
    await p.page.click("[data-parts]"); await p.page.waitForTimeout(1500);
    same(await text(), first, "line behind the list of parts");
    await p.page.click(".sheet [data-close]"); await p.page.click("[data-pp]"); await p.page.waitForTimeout(1000);
    same(await text(), first, "line after closing the list and tapping play");
  },
  "listen: an ear game waits for a tap after the answer": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile({ mode: "listen" }), days: {} });
    await p.open("#/listen/11");
    await p.page.evaluate(() => { window.__plays = 0; const o = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (this.src.startsWith("blob:")) window.__plays++; return o.call(this); }; });
    const plays = () => p.page.evaluate(() => window.__plays);
    const open = async () => { await p.page.click("[data-parts]"); await p.page.locator("[data-seg]", { hasText: "Ear games" }).click(); };
    await p.page.setViewportSize({ width: 390, height: 664 }); // a short phone, or Safari with its bars
    await open();
    await part(p, /ear game 1 of/i); await p.page.waitForTimeout(2500);
    check((await plays()) >= 1, "the first game's sentence should play at once, in the recorded voice");
    const before = await plays(); await p.page.click("[data-qp]"); await p.page.waitForTimeout(1500);
    check((await plays()) > before, "Play should play it again");
    let points = 0;
    for (const round of [1, 2]) { // the second time counts from zero again
      const total = +(await p.page.locator("[data-stage] .label").innerText()).match(/of (\d+)/i)[1];
      for (let k = 1; k <= total; k++) {
        await part(p, new RegExp(`ear game ${k} of`, "i"));
        check(!(await p.page.locator("[data-qnext]").isVisible()), "no Next before an answer");
        check(await p.page.locator("[data-qp]").count() >= 1, `ear game ${k} has nothing to hear`);
        await p.page.locator("[data-qa]").first().click();
        await p.page.evaluate(() => document.querySelector("[data-qa]").click()); // a second answer (keyboard) never counts
        const y = await p.page.locator("[data-qnext]").evaluate((b) => [b.getBoundingClientRect().top, innerHeight - b.getBoundingClientRect().bottom]);
        check(y[0] > 0 && y[1] > 80, `the Next button should be in view, above the menu: ${y}`);
        if (k === 1) { await p.page.waitForTimeout(3500); await part(p, /ear game 1 of/i); }
        await p.page.click("[data-qnext]");
      }
      const t = await p.page.locator("[data-stage]").innerText();
      check(new RegExp(`\\d/${total} correct`).test(t) && /part \d of 8 done/i.test(t), `result card, round ${round}: ${t}`);
      check(await p.page.locator("[data-pp]").isVisible(), "the round button is back after the games");
      points = 25 + 2 * +t.match(/(\d)\/\d correct/)[1];
      if (round === 1) await p.page.click("[data-prev]");
    }
    // opened again and left without answering: the finished round still counts
    await open(); await part(p, /ear game 1 of/i);
    await p.page.click("[data-parts]"); await p.page.locator("[data-seg]").last().click();
    await p.page.getByText("Episode complete").waitFor({ timeout: 40000 });
    same((await p.saved()).xp, points, "points with the finished round");
  },
  "listen: the last part finishes the episode once": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile({ mode: "listen" }), days: {} });
    await p.open("#/listen/10");
    await p.page.click("[data-parts]"); await p.page.locator("[data-seg]").last().click();
    await p.page.getByText("Episode complete").waitFor({ timeout: 40000 });
    const s = await p.saved(); check(s.days[10].listened, "the day should count as listened"); same(s.xp, 25, "points");
  },
};
