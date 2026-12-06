// Shared by the app (tts.js) and the pre-recording script (tools/prerender.mjs):
// how a text is split into spoken sentences, and the file name of each pre-recorded sentence.

// Split "Hello. [p] How are you?" into [{text:"Hello."},{pause:400},{text:"How are you?"}]
export function splitForSpeech(text) {
  const items = [];
  for (const part of String(text || "").split(/(\[p\]|\[P\]|\[w:\d+\])/)) {
    const w = /^\[w:(\d+)\]$/.exec(part);
    if (w) items.push({ pause: +w[1] });
    else if (part === "[p]") items.push({ pause: 400 });
    else if (part === "[P]") items.push({ pause: 900 });
    else (part.match(/[^.!?]+[.!?]*/g) || []).map((x) => normalize(x)).filter((x) => /[a-z0-9]/i.test(x)).forEach((t) => items.push({ text: t }));
  }
  return items;
}
export const normalize = (t) => String(t).replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();

// FNV-1a 32-bit, as 8 hex characters. Same result in the browser and in Node.
export function hashKey(voice, sentence) {
  const s = `${voice}|${normalize(sentence)}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}

// Voices that get pre-recorded lesson audio (US/UK, female/male).
export const PRERECORDED_VOICES = ["af_heart", "am_michael", "bf_emma", "bm_george"];
