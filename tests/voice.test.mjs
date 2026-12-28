// The course voice: recordings without the electronic beep the voice service sometimes adds (v27.5).
import { check, same, profile } from "./lib.mjs";
import { findBeep, BEEP_RATE } from "../tools/beep.mjs";

const HAD_BEEP = ["el_adam/0ba2e123", "el_adam/e280d0fc", "el_adam/eeb238bd", "el_adam/f266ed89", "el_matilda/ce38b360"];
// the clip as the phone decodes it
const decode = (p, url) => p.page.evaluate(async ([url, rate]) => {
  const buf = await (await fetch(url)).arrayBuffer();
  return [...(await new OfflineAudioContext(1, 1, rate).decodeAudioData(buf)).getChannelData(0)];
}, [url, BEEP_RATE]);

export const tests = {
  "voice: no beep before a word in the repaired recordings": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: {} });
    for (const h of HAD_BEEP) {
      const samples = await decode(p, `audio/${h}.mp3`);
      check(samples.length > BEEP_RATE, `${h} is too short`);
      same(findBeep(samples), null, `second where ${h} beeps`);
    }
  },
  "voice: a phone that saved the old recordings drops them": async ({ newPhone }) => {
    const p = await newPhone();
    await p.start({ profile: profile(), days: {} });
    const left = await p.page.evaluate(async (hs) => {
      const c = await caches.open("sll-audio3");
      for (const h of [...hs, "el_adam/keepthis"]) await c.put(`/audio/${h}.mp3`, new Response("old"));
      await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready;
      for (let i = 0; i < 100 && (await c.keys()).length > 1; i++) await new Promise((ok) => setTimeout(ok, 100));
      return (await c.keys()).map((r) => new URL(r.url).pathname);
    }, HAD_BEEP);
    same(left, ["/audio/el_adam/keepthis.mp3"], "recordings still saved on the phone");
  },
};
