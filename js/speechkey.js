// Shared by the app (tts.js) and the pre-recording script (tools/prerender.mjs):
// how a text is split into spoken sentences, and the file name of each pre-recorded sentence.

// Split "Hello. [p] How are you?" into [{text:"Hello."},{pause:400},{text:"How are you?"}]
// Course notation is turned into speech first: "//" is a long pause, " / " a short breath (a comma,
// so the phrase stays one natural recording), "[pause]" a long pause, "·" separates examples,
// "(up)"/"(down)" are notes for the reader. Quotation marks are not spoken.
export function splitForSpeech(text) {
  const items = [];
  const t = String(text || "")
    .replace(/\[pause\]/gi, " [P] ")
    .replace(/\s*\/\/\s*/g, " [P] ")
    .replace(/([.!?…]["”]?)\s+\/(?=\s|$)/g, "$1 [p] ") // "/" after a full stop: a real pause
    .replace(/(^|\s)\/(?=\s|$)/g, ", ")
    .replace(/\s+·\s+/g, " ")
    .replace(/\s*\((?:up|down)\)/gi, "");
  for (const part of t.split(/(\[p\]|\[P\]|\[w:\d+\])/)) {
    const w = /^\[w:(\d+)\]$/.exec(part);
    if (w) items.push({ pause: +w[1] });
    else if (part === "[p]") items.push({ pause: 400 });
    else if (part === "[P]") items.push({ pause: 900 });
    else (part.match(/[^.!?]+[.!?]*["”')\]]*/g) || []).map(clean).filter((x) => /[a-z0-9]/i.test(x)).forEach((t) => items.push({ text: t }));
  }
  return items;
}
// one spoken sentence: no quotation marks, no comma left at the start, no space before punctuation
const clean = (x) => normalize(x.replace(/["“”]/g, "")).replace(/^[,;:\s]+/, "").replace(/\s+([,.!?;:])/g, "$1").replace(/([,;:])(?=[,.!?])/g, "").trim();
export const normalize = (t) => String(t).replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();

// FNV-1a 32-bit, as 8 hex characters. Same result in the browser and in Node.
// tone: the same sentence recorded with another intention (Week 2 Boss, Round 3) is another file.
export function hashKey(voice, sentence, tone = "") {
  const s = `${voice}|${tone ? `<${tone}> ` : ""}${normalize(sentence)}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}

// Voices that get pre-recorded lesson audio (US/UK, female/male).
// el_adam: the course's studio voice (ElevenLabs, tools/prerender-eleven.mjs), with word timings.
// el_sarah: Speak Like a Traveler's role-play voice (the other person: officer, agent, receptionist), only those lines.
// el_matilda: Speak Like a Leader's female course voice, a choice next to Adam (Settings → Voice).
export const PRERECORDED_VOICES = ["el_adam", "el_matilda", "af_heart", "am_michael", "bf_emma", "bm_george", "el_sarah"];
// The course voices the learner can choose (Settings → Voice).
export const COURSE_VOICES = ["el_adam", "el_matilda"];
export const DEFAULT_VOICE = "el_adam";
// Bump when recordings are replaced under the same names: the new number makes new addresses, so
// no server or phone cache can hand back an old copy (v9.5: 0.2 s of silence added to Adam's clips).
export const AUDIO_REV = 2;
export const audioUrl = (voice, h) => `audio/${voice}/${h}.mp3?r=${AUDIO_REV}`;

// Example texts: {name}/{role}/{company} come from the profile, and [hint|example] is a blank the
// learner can change. Until they change it, the example is shown and spoken, so a lesson example
// that nobody edited plays in the pre-recorded voice. [Middle…] only marks a part that is skipped.
export const PROFILE_EX = { name: "Alex Morgan", role: "Head of Operations", company: "Brightline" };
export const blankOf = (inner) => { const i = inner.indexOf("|"); return i < 0 ? { hint: inner, ex: "" } : { hint: inner.slice(0, i), ex: inner.slice(i + 1) }; };
export const isMarker = (hint) => /^Middle\b/.test(hint);
export const isPauseMark = (inner) => /^(p|P|w:\d+)$/.test(inner);
// What an example says when nothing was changed (used by the pre-recording list).
export function exampleDefault(t) {
  return String(t).replace(/\{(name|role|company)\}|\[([^\]]+)\]/g, (m, k, inner) => {
    if (k) return PROFILE_EX[k];
    if (isPauseMark(inner)) return m;
    const { hint, ex } = blankOf(inner);
    return isMarker(hint) ? "[P]" : ex || "[p]";
  });
}
