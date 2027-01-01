import fs from "node:fs";
// Collects every fixed sentence the app can speak, from the lesson content files.
// Used by tools/prerender.mjs. Run `node tools/sentences.mjs` to print a summary.
import { WEEK1, BASELINE_PASSAGE, BOSS_PASSAGE, DAY2_READ, DAY3_READ, MOUTH_GYMS, TONGUE_TWISTERS, TWISTER_SETS, SOUND_PATTERNS, COGNATES, LEADER_LINES } from "../js/content.js";
import { WEEKS234, TEXTS, DECKS, LINES2 } from "../js/content2.js";
import { INDUSTRIES } from "../js/industries.js";
import { SPEECHES, TECHNIQUES } from "../js/studio.js";
import { splitForSpeech, exampleDefault } from "../js/speechkey.js";
import { EXAMPLE_FILLS, localExample } from "../js/examples.js";
import { TR_ALL, TR_TEXTS, TR_LINES, TR_HELLO } from "../js/traveler.js";

const raw = new Set();
const add = (t) => { if (t && typeof t === "string") raw.add(t); };
const slashes = (t) => t.replace(/\s*\/\/?\s*/g, (m) => (m.includes("//") ? " // " : " / "));

// reading texts: defaults + every industry pack
const defaults = { BASELINE: BASELINE_PASSAGE, BOSS: BOSS_PASSAGE, DAY2: DAY2_READ, DAY3: DAY3_READ, ...TEXTS };
for (const v of Object.values(defaults)) add(slashes(v));
for (const pk of Object.values(INDUSTRIES)) {
  for (const v of Object.values(pk.texts || {})) add(slashes(v));
  for (const deck of Object.values(pk.decks || {})) deck.forEach(add);
  for (const l of pk.meeting || []) { add(l.text); add(`${l.who}: ${l.text}`); }
}
for (const deck of Object.values(DECKS)) deck.forEach(add);

// warm-ups, sounds, stress
MOUTH_GYMS.flatMap((x) => x.moves).forEach((g) => { add(g.say); add(g.say.replace(/\[p\]|\[P\]/g, " ")); });
TONGUE_TWISTERS.forEach(add);
TWISTER_SETS.forEach((g) => g.items.forEach((t) => add(t.text)));
for (const p of Object.values(SOUND_PATTERNS)) {
  add(p.sentence); (p.more || []).forEach(add); p.words.forEach(add);
  add(`${p.name.replace(/\(.*\)/, "")}. ${p.tip}`);
  add(`Key words: ${p.words.join(", ")}.`);
}
COGNATES.forEach((c) => add(c.word));
Object.values(LEADER_LINES).forEach(add);
Object.values(LINES2).forEach(add);

// every lesson step
for (const D of [...WEEK1, ...WEEKS234]) {
  const P = D.prompt || {};
  add(P.text);
  (P.examples || []).forEach((e) => add(exampleDefault(e))); // as spoken until the learner edits it
  for (const ind of Object.keys(EXAMPLE_FILLS)) (P.examples || []).forEach((e, i) => add(exampleDefault(localExample(e, ind, D.day, i)))); // industry versions
  (P.suggestions || []).forEach(add);
  for (const st of D.steps) {
    if (Array.isArray(st.cards)) st.cards.forEach(add);
    (st.repeat || []).forEach((r) => add(typeof r === "string" ? r : r.text));
    for (const it of st.items || []) {
      if (typeof it === "string") { add(it); continue; }
      add(it.text); add(slashes(it.text || "").replace(/\s*\/\/?\s*/g, ", "));
      if (it.cue) { const c = it.cue.replace(/^[A-Z][a-z]+: /, "").replace(/[“”]/g, ""); add(c); add(`Instead of: ${c}`); add(c.replace(/\s*\([^)]*\)\s*$/, "")); } // the last: "Hear the situation"
    }
    (st.interrupt?.lines || []).forEach(add);
    (st.lines || []).forEach((l) => { add(l.text); add(`${l.who}: ${l.text}`); });
  }
}
const beforeTraveler = new Set(raw); // to tell Traveler-only texts apart (leaderSentences)
// Speak Like a Traveler (studio voice): texts, lines, prompts, every pack's examples, cards, ladders, role-play answers
Object.values(TR_TEXTS).forEach((v) => add(slashes(v)));
Object.values(TR_LINES).forEach(add); add(TR_HELLO); add("A traveler would say:");
const each = (x, f) => (typeof x === "string" ? f(x) : x && Object.values(x).forEach(f));
for (const D of TR_ALL) {
  const P = D.prompt || {};
  add(P.text); (P.suggestions || []).forEach(add);
  for (const list of Object.values(P.byPack || {})) list.forEach(add);
  for (const st of D.steps) {
    (st.cards || []).forEach(add);
    (st.repeat || []).forEach((r) => add(typeof r === "string" ? r : r.text));
    for (const it of st.items || []) { add(it.text); if (it.cue) { add(it.cue); add(`Instead of: ${it.cue}`); } }
    for (const t of st.turns || []) each(t.answer, add);
  }
}
const travelerOnly = new Set([...raw].filter((t) => !beforeTraveler.has(t)));
// the other person in Traveler's role-plays: recorded in the role-play voice only (el_sarah)
export function roleSentences() {
  const out = new Set();
  for (const D of TR_ALL) for (const st of D.steps) for (const t of st.turns || []) for (const it of splitForSpeech(t.ask)) if (it.text) out.add(it.text);
  return [...out].sort();
}
// Leader Studio: the passages (with their pause marks) and the technique examples
for (const sp of SPEECHES) add(sp.passage); // "//" and "/" become pauses in splitForSpeech
for (const t of TECHNIQUES) { add(t.flat); add(t.styled); }
// Listen-mode narration that doesn't depend on the learner
["Now repeat after me, in your head.", "A leader would say:", "Your Leader Line.", "Once more: warm, clear, ending down.",
 "Listen to the text. After each sentence, repeat it in your head, at the same speed.",
 "Silent Mouth Gym. Move your lips, jaw and tongue with big movements, but no voice.",
 "Tongue twisters. Mouth each one silently: slow and huge, then natural.",
 "Build your answer in your head: point, reason, example, point again.",
 "Now close it in your head: let's wrap up, the decisions, owners and dates.",
 "That's today's episode. Your speaking parts are saved in Speak Later. Next time you can speak out loud, start with them.",
 "That's the preview. The Boss Challenge is waiting for you in Speak mode.",
 "Thanks for waiting, everyone. [p] Here's where we are.", "Thanks for waiting, everyone.", "Here's where we are."].forEach(add);

// Listen-mode narration built from the lessons (generated by tools/episode-sentences.mjs)
try { JSON.parse(fs.readFileSync(new URL("./episode-sentences.json", import.meta.url), "utf8")).forEach(add); } catch {}

export function allSentences() {
  const out = new Set();
  for (const t of raw) if (!t.includes("{{")) for (const it of splitForSpeech(t)) if (it.text) out.add(it.text);
  return [...out].sort();
}

// Speak Like a Leader only (no Traveler texts): what Leader's own extra voices record (el_matilda), since
// Traveler is recorded last, once its content is final.
export function leaderSentences() {
  const out = new Set();
  for (const t of raw) if (!t.includes("{{") && !travelerOnly.has(t)) for (const it of splitForSpeech(t)) if (it.text) out.add(it.text);
  return [...out].sort();
}

// Lines said with an intention (an item's `tone`: Week 2 Boss, Round 3): the same words, one recording per tone, in every
// industry version. Only the ElevenLabs voices can act them. → [{ text, tone }]
export function tonedSentences() {
  const out = new Map();
  for (const D of [...WEEK1, ...WEEKS234]) for (const st of D.steps) for (const it of st.items || []) {
    if (!it.tone) continue;
    const key = /^\{\{(\w+)\}\}$/.exec(it.text)?.[1];
    const texts = key ? [defaults[key], ...Object.values(INDUSTRIES).map((pk) => pk.texts?.[key])].filter(Boolean) : [it.text];
    for (const t of texts) for (const x of splitForSpeech(t)) if (x.text) out.set(`${it.tone}|${x.text}`, { text: x.text, tone: it.tone });
  }
  return [...out.values()];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const s = allSentences();
  const words = s.reduce((a, x) => a + x.split(/\s+/).length, 0);
  console.log(`${s.length} unique sentences, ${words} words ≈ ${Math.round(words / 150)} minutes of audio per voice`);
}
