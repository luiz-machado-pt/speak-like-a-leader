// Scoring from transcript + sound analysis. All on the device.
import { L } from "./i18n.js";
// The speech model writes what it hears in digits ("91%", "40,000", "$15", "3:30", "2nd"), while the course texts use
// words: both sides are spelled out the same way, so a number said right is never marked as missed.
const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
function say(n) { // whole number → words
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
  if (n < 1000) return ONES[Math.floor(n / 100)] + " hundred" + (n % 100 ? " " + say(n % 100) : "");
  for (const [v, w] of [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"]]) if (n >= v) return say(Math.floor(n / v)) + " " + w + (n % v ? " " + say(n % v) : "");
  return String(n);
}
const ORD = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth" };
const ordinal = (w) => { const p = w.split(" "), l = p.pop(); return [...p, ORD[l] || (l.endsWith("y") ? l.slice(0, -1) + "ieth" : l + "th")].join(" "); };
const year = (n) => (n % 100 === 0 ? say(n / 100) + " hundred" : say(Math.floor(n / 100)) + " " + (n % 100 < 10 ? "oh " + ONES[n % 100] : say(n % 100)));
const MONEY = { $: "dollars", "€": "euros", "£": "pounds" };
function spellNumbers(text) {
  return String(text || "")
    .replace(/(\d)(K|M|bn|B)\b/g, (_, d, x) => `${d} ${{ K: "thousand", M: "million" }[x] || "billion"}`) // "€2M"
    .replace(/(\d+):(\d\d)\b/g, (_, h, m) => " " + say(+h) + (+m === 0 ? "" : " " + (+m < 10 ? "oh " + ONES[+m] : say(+m))) + " ")
    .replace(/(R\$|[$€£])?\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(st|nd|rd|th)?(\s*(?:thousand|million|billion)\b)?/gi, (all, cur, int, dec, ord, big) => {
      const plain = int.replace(/,/g, ""), n = +plain;
      if (!Number.isFinite(n) || plain.length > 12) return all;
      let w = !int.includes(",") && !dec && !ord && !cur && plain.length === 4 && ((n >= 1100 && n < 2000) || (n >= 2010 && n < 2100)) ? year(n) : say(n);
      if (dec) w += " point " + [...dec].map((d) => ONES[+d]).join(" ");
      if (ord) w = ordinal(w);
      if (big) w += " " + big.trim().toLowerCase();
      if (cur) w += " " + (MONEY[cur.slice(-1)] || "reais");
      return " " + w + " ";
    });
}
const SAME = { ok: "okay", percentage: "percent", "'cause": "because", programme: "program", programmes: "programs", centre: "center", centres: "centers", colour: "color", favour: "favor", behaviour: "behavior", labour: "labor", cancelled: "canceled", travelled: "traveled" };
// the speech model sometimes writes British spelling: the same word, said right
const american = (w) => w.replace(/^((?:re)?organ|anal|real|recogn|priorit|summar|final|optim|util|minim|maxim|apolog|emphas|special|standard)([iy])s(e|ed|es|ing|ation|ations)$/, "$1$2z$3");

export function words(text) {
  // pause marks ([p] short, [P] long, [w:1400]) are silences, not words to say
  return spellNumbers(String(text || "").replace(/\[(?:p|P|w:\d+)\]/g, " "))
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/%/g, " percent")
    .replace(/&/g, " and ")
    .replace(/\bwanna\b/g, "want to").replace(/\bgonna\b/g, "going to").replace(/\bgotta\b/g, "got to")
    .replace(/\bkick[- ]off\b/g, "kickoff") // the model may write either
    .replace(/[^a-z0-9' ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map(w => SAME[w] || american(w));
}

// Longest common subsequence alignment → which script words were heard.
export function align(scriptText, heardText) {
  const a = words(scriptText), b = words(heardText);
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const heard = new Array(n).fill(false);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { heard[i] = true; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  const missed = [...new Set(a.filter((w, k) => !heard[k] && w.length > 2))];
  const missedAt = a.map((w, k) => (!heard[k] && w.length > 2 ? k : -1)).filter((k) => k >= 0); // where, not only which
  return { match: n ? Math.round((dp[0][0] / n) * 100) : 0, missed, missedAt, scriptWords: a, heard };
}

// Which words on screen were not heard, and what was heard in their place (Leader Studio). Same matching as the
// percentage, so whenever it is under 100% there is a word to show, small words included.
// { miss: Set of positions in the script, got: Set of positions in what was heard } (positions = words split at spaces)
export function unheard(scriptText, heardText) {
  const owners = (text) => String(text || "").split(/\s+/).filter(Boolean).flatMap((t, at) => words(t).map((w) => ({ w, at })));
  const a = owners(scriptText), b = owners(heardText), miss = new Set(), got = new Set();
  const { heard } = align(scriptText, heardText);
  let j = 0, from = 0, gap = false; // heard words since the last match, and whether a word on screen is missing there
  const close = (to) => { if (gap) for (let k = from; k < to; k++) if (!FILLERS.includes(b[k].w)) got.add(b[k].at); gap = false; };
  a.forEach((x, i) => {
    if (!heard[i]) { miss.add(x.at); gap = true; return; }
    while (j < b.length && b[j].w !== x.w) j++;
    close(j); from = ++j;
  });
  close(b.length);
  return { miss, got };
}

// Were the words of a short drill line the right ones? (Melody, pace, pause, ending and emphasis drills: a right sound on a
// wrong word is not a success, owner.) Fair to correct speech: the model writes what it hears, so a letter or word with the
// same sound counts ("B" = "be"), and small unstressed words it often drops never count against the learner.
const SOUNDS_SAME = [["b", "be", "bee"], ["our", "hour", "are"], ["one", "won"], ["two", "to", "too"], ["buy", "by", "bye"], ["meet", "meat"], ["them", "em"], ["cant", "cannot"]];
const CANON = Object.fromEntries(SOUNDS_SAME.flatMap((g) => g.map((w) => [w, g[0]])));
const SMALL = new Set(["a", "an", "the", "of", "to", "in", "on", "at", "by", "and", "it"]);
const PLACE = new Set(["of", "to", "in", "on", "at", "by"]); // small, but one said for another ("in Friday") is a mistake
// added words that change the message. Others don't count: a stressed "say we" is often written "say why we"
const TURNS = new Set(["not", "no", "never", "dont", "doesnt", "didnt", "wont", "cant", "cannot", "sorry", "maybe", "just", "probably"]);
const SHORT_FORMS = { weare: "were", whatis: "whats", letus: "lets", itis: "its", didnot: "didnt", isnot: "isnt", iam: "im", iwill: "ill", wewill: "well", youare: "youre", theyare: "theyre", thatis: "thats", hereis: "heres", ihave: "ive", wehave: "weve", donot: "dont", doesnot: "doesnt", willnot: "wont", cannot: "cant", thereis: "theres",
  wasnot: "wasnt", werenot: "werent", arenot: "arent", hasnot: "hasnt", havenot: "havent", couldnot: "couldnt", wouldnot: "wouldnt", shouldnot: "shouldnt", youwill: "youll", theywill: "theyll",
  youhave: "youve", theyhave: "theyve", heis: "hes", sheis: "shes", itwill: "itll", hewill: "hell", shewill: "shell", thatwill: "thatll", ihad: "id", wehad: "wed", youwould: "youd", theywould: "theyd", whois: "whos", iwould: "id", wewould: "wed" }; // apostrophes are dropped below
function lineWords(text) { // [{ w: how it compares, t: as written, small, at: which word of the text, split at spaces }]
  let name = false; // inside a name the English model can't spell ("São Paulo"): never held against the learner
  const toks = String(text || "").split(/\s+/).filter(Boolean);
  for (let k = 1; k < toks.length; k++) if (/^(thousand|million|billion)\b/i.test(toks[k]) && /^(R\$|[$€£])\d[\d.,]*$/.test(toks[k - 1])) { toks[k - 1] += " " + toks[k]; toks[k] = ""; } // "€2 million" is "two million euros"
  return toks.flatMap((x, at) => x.replace(/[–—…]|\.{2,}/g, " ").split(/ (?!(?:thousand|million|billion)\b)/i).map((t) => ({ t, at }))).flatMap(({ t, at }) => {
    const shown = t.replace(/^[^\p{L}\p{N}$€£]+|[^\p{L}\p{N}%]+$/gu, "");
    if (/[^a-z\P{L}]/iu.test(shown)) return (name = true), [{ w: shown.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase(), t: shown, small: true, at }];
    name = name && /^[A-Z]/.test(shown);
    return words(t).map((w) => ({ w: w.replace(/'/g, ""), t: shown, small: name || SMALL.has(w), at, short: w.includes("'") }));
  });
}
function joinSplit(list, other) { // "time line" = "timeline", "we are" = "we're"
  const has = new Set(other.map((x) => x.w)), out = [];
  // the short form must be written as one on the other side ("well" is not "we'll", "we were" is not "we're"); any word can take 's ("the team's ready")
  const short = (x, y) => { const f = SHORT_FORMS[x.w + y.w] || (y.w === "is" || y.w === "has" ? x.w + "s" : ""); return f && other.some((z, k) => z.w === f && z.short && other[k - 1]?.w !== x.w) ? f : null; };
  for (let i = 0; i < list.length; i++) {
    const a = list[i], b = list[i + 1], both = b && a.w + b.w, w = both && (has.has(both) ? both : short(a, b));
    if (w) { out.push({ w, t: `${a.t} ${b.t}`, small: false, at: a.at, short: true }); i++; } else out.push(a);
  }
  return out;
}
export function lineCheck(target, heardText) {
  const t0 = lineWords(target), h0 = lineWords(heardText), a = joinSplit(t0, h0), b = joinSplit(h0, t0);
  const eq = (x, y) => (CANON[x.w] || x.w) === (CANON[y.w] || y.w), n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = eq(a[i], b[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const diffs = []; // [{ want: the word on screen ("" = an added word), got: what was heard in its place ("" = nothing), wants, gots: the same as lineWords }]
  const text = (list) => list.map((x) => x.t).filter((t, k, all) => t !== all[k - 1]).join(" "); // "18%" is two words, written once
  const long = (list) => { const w = list.map((x) => x.w).join(""); return SHORT_FORMS[w] || w; };
  const alike = (x, y) => x.length !== y.length && [[x, y], [y, x]].some(([one, two]) => one.length === 1 && one[0].short && long(two) === one[0].w);
  const gap = (want, got, next, pos) => {
    const near = [b[next - got.length - 1], b[next]].filter(Boolean); // the words heard around it
    got = got.filter((x) => !FILLERS.includes(x.w));
    if (alike(want, got)) return; // "it is" and "it's", when only one side also has the short form elsewhere
    if (!want.length) { const extra = got.filter((x) => TURNS.has(x.w) && !a.slice(Math.max(0, pos - 4), pos + 4).some((y) => eq(x, y))); // near it: saying a "not" twice is only starting again
      return extra.length ? diffs.push({ want: "", got: text(extra), wants: [], gots: extra, near }) : 0;
    }
    if (want.length === got.length) return want.forEach((x, k) => { if (!x.small || (PLACE.has(x.w) && PLACE.has(got[k].w) && !eq(x, got[k]))) { const last = diffs[diffs.length - 1]; if (!(k && last?.wants[0]?.at === x.at && last.gots[0]?.at === got[k].at)) diffs.push({ want: x.t, got: got[k].t, wants: [x], gots: [got[k]], near }); } }); // "eighty-seven" for "78%" is one mistake
    if (want.some((x) => !x.small)) diffs.push({ want: text(want), got: text(got), wants: want, gots: got, near });
  };
  let i = 0, j = 0, i0 = 0, j0 = 0;
  while (i < n && j < m) {
    if (eq(a[i], b[j])) { gap(a.slice(i0, i), b.slice(j0, j), j, i); i0 = ++i; j0 = ++j; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  gap(a.slice(i0), b.slice(j0), m, n);
  return { ok: !diffs.length, diffs, share: n ? dp[0][0] / n : 0 };
}

// Wrong words in a longer take that follows an example on screen (First Take, Hot Take): "Thanks for rating" for "Thanks for
// waiting" (owner). The learner may also speak from keywords, in their own words, so it depends on how closely the take follows the text:
// nearly all of it = every different or missing word; most of it = only words that sound alike; less = own words, nothing to correct.
// Names are never held against the learner: the speech model often spells them its own way.
const CALENDAR = /^(mon|tues|wednes|thurs|fri|satur|sun)day|^(january|february|march|april|may|june|july|august|september|october|november|december)\b/i;
const TITLES = /^(head|manager|director|lead|leader|specialist|coordinator|analyst|engineer|operations|finance|marketing|sales|product|project|people|customer|success|logistics|restaurant|clinic|hospital|account|brand|team|english|portuguese)$/; // capitals, but ordinary words
const FIRST_NAMES = /^(maria|david|ana|paul|bill|linda|kenji)$/; // the ones that start a sentence in the course texts
function soundsClose(a, b) { // few letters apart
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length] <= Math.max(a.length, b.length) * 0.4;
}
// [{ want ("" = an added word), got ("" = not heard), at: word of the example a tap plays up to, gotAt: words of what was heard, near: words
// heard around it }], positions split at spaces. examples: every example of the day; the take is compared with the one it follows.
// "waiting" / "rating", "key" / "king": one word said for another, not a word the learner chose (another day, number or form of the word)
const NUMBER = new RegExp(`^(${[...ONES, ...TENS.filter(Boolean), "hundred", "thousand", "million"].join("|")})$`);
const GLUE = /^(this|that|these|those|they|there|then|than|what|who|how|when|have|had|has|do|did|does|make|made|can|could|will|would|we|he|she|you|our|your|his|her|my|me|is|are|was|were|be)$/; // swapped freely in a rewording
const sameRoot = (a, b) => { const [x, y] = a.length <= b.length ? [a, b] : [b, a], base = x.replace(/e$/, ""); return x.length > 2 && y.startsWith(base) && /^(e|e?s|e?d|e?r|ing)?$/.test(y.slice(base.length)); };
function misheard(d) { // the same mistake with only the two words in it, or null
  const main = d.wants.filter((x) => !x.small); if (main.length !== 1 || !d.gots.length) return null;
  const x = main[0], a = x.w; if (GLUE.test(a) || FIRST_NAMES.test(a)) return null;
  const near = (b) => !GLUE.test(b) && !(NUMBER.test(a) && NUMBER.test(b)) && !(CALENDAR.test(a) && CALENDAR.test(b)) && !sameRoot(a, b) && (soundsClose(a, b) || (a[0] === b[0] && !/[aeiou]/.test(a[0]) && Math.max(a.length, b.length) <= 4));
  const g = d.gots.some((y) => sameRoot(a, y.w)) ? null : d.gots.find((y) => !y.small && near(y.w));
  return g ? { ...d, want: x.t, got: g.t, wants: [x], gots: [g] } : null;
}
// Short drills with an example but "in your own words" (Sorry Swap): a real rewording is right, a word that only sounds like the example's is not (owner)
export function swapWords(example, heardText) {
  const { diffs, share } = lineCheck(example, heardText), list = share < 0.5 ? [] : diffs.map(misheard).filter(Boolean);
  return { ok: !list.length, diffs: list };
}
export function slips(examples, heardText) {
  let text = "", best = { diffs: [], share: 0 };
  for (const t of examples) { const c = lineCheck(t, heardText); if (c.share > best.share) { best = c; text = t; } }
  const { diffs, share } = best, toks = text.split(/\s+/).filter(Boolean);
  if (share < 0.6) return { text: "", list: [] };
  const before = (at) => { do at--; while (/^\[/.test(toks[at] || "")); return toks[at]; }; // pause marks are not words
  const isName = (x) => FIRST_NAMES.test(x.w) || (/^[^\p{L}]*\p{Lu}/u.test(toks[x.at]) && !/^I\b/.test(x.t) && !/[.!?:]["”']?$/.test(before(x.at) ?? ".") && !CALENDAR.test(x.t) && !TITLES.test(x.w));
  const onlyNames = (d) => d.wants.some(isName) && d.wants.every((x) => x.small || isName(x));
  const at = (list) => [...new Set(list.map((x) => x.at))];
  return { text, list: diffs.filter((d) => !onlyNames(d)).map((d) => (share >= 0.8 ? d : misheard(d))).filter(Boolean)
    .map((d) => ({ want: d.want, got: d.got, at: d.wants[Math.min(d.wants.length, 4) - 1]?.at, gotAt: at(d.gots), near: at(d.near) })) };
}

const FILLERS = ["um", "uh", "erm", "er", "ah", "hmm", "ne", "né", "tipo", "entao", "então", "assim"];
const FILLER_PHRASES = ["you know", "i mean", "kind of", "sort of"];
const HEDGES = ["sorry", "just", "maybe", "i think", "kind of", "sort of", "i guess", "probably", "right?"];
const IRREGULAR_PAST = ["sent", "made", "had", "did", "went", "took", "gave", "got", "found", "met", "built", "began", "wrote", "spoke", "told", "brought", "bought", "led", "ran", "saw", "won", "chose", "grew", "kept", "left", "paid", "said", "sold", "spent", "thought", "understood", "was", "were"];

export function freeMetrics(text, sound) {
  const w = words(text);
  const joined = " " + w.join(" ") + " ";
  let fillers = w.filter(x => FILLERS.includes(x)).length;
  for (const p of FILLER_PHRASES) fillers += joined.split(" " + p + " ").length - 1;
  const minutes = Math.max(sound.speakSeconds, 1) / 60;
  const past = [...new Set(w.filter(x => (x.length > 4 && x.endsWith("ed")) || IRREGULAR_PAST.includes(x)))];
  let hedges = 0;
  const low = " " + (text || "").toLowerCase() + " ";
  for (const h of HEDGES) hedges += low.split(h).length - 1;
  return {
    words: w.length,
    wpm: Math.round(w.length / minutes),
    fillers, fillersPerMin: +(fillers / minutes).toFixed(1),
    pastVerbs: past, hedges,
    seconds: sound.seconds, speakSeconds: sound.speakSeconds, pauses: sound.pauses
  };
}

export function readMetrics(script, text, sound) {
  const al = align(script, text);
  const f = freeMetrics(text, sound);
  return { ...f, match: al.match, missed: al.missed.slice(0, 8), missedAt: al.missedAt.slice(0, 40) };
}

// Did the machine hear the target word (Machine Duel)?
export function heardWord(target, text) {
  const t = words(target).join(" ");
  return (" " + words(text).join(" ") + " ").includes(" " + t + " ");
}

// ---------- Week 3: Power Language Score ----------
const POWER_RULES = [
  { re: /\bsorry (to bother|to interrupt|for asking|for my english|i'?m late|for the delay|for the long)\b|\bsorry,? (but|i)\b/g, cat: "Shrinking sorry", pts: 5 },
  { re: /\b(maybe|kind of|sort of|a little bit|i guess|probably|perhaps)\b/g, cat: "Hedge", pts: 3 },
  { re: /\bjust\b/g, cat: "Minimizer", pts: 2 },
  { re: /,? (right|okay|ok|né)\?/g, cat: "Tag question", pts: 3 },
  { re: /\b(i'?ll try|i will try|do my best|hopefully)\b/g, cat: "Weak commitment", pts: 5 },
  { re: /\b(does (that|it) make sense|is (that|it) okay)\b/g, cat: "Weak check", pts: 3 }
];
export function powerLanguage(text) {
  const t = " " + (text || "").toLowerCase().replace(/[’]/g, "'") + " ";
  const flags = [];
  for (const r of POWER_RULES) for (const m of t.matchAll(r.re)) flags.push({ cat: r.cat, phrase: m[0].trim(), pts: r.pts });
  const thinks = (t.match(/\bi think\b/g) || []).length;
  if (thinks > 1) flags.push({ cat: "Hedge", phrase: `“I think” ×${thinks}`, pts: 3 * (thinks - 1) });
  const empathy = /\bsorry to hear\b/.test(t);
  return { score: Math.max(0, 100 - flags.reduce((a, f) => a + f.pts, 0)), flags, empathy };
}

// ---------- Structure checks for free speaking (Weeks 3-4) ----------
const has = (t, re) => re.test(t);
const sentences = (text) => (text || "").split(/(?<=[.!?])\s+/).filter((s) => s.trim());
const TIME = /\b(today|tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week|this week|end of (the )?(day|week|month)|by \d|at \d|\d+ ?(am|pm)|o'clock|january|february|march|april|may|june|july|august|september|october|november|december|\d+(st|nd|rd|th))\b/i;
export const CHECKS = {
  opener: (t) => [
    ["Thanks", has(t, /\bthank/i)],
    ["Goal", has(t, /\b(goal|purpose|objective|decide|agree|today we|aim)\b/i)],
    ["Agenda + time", has(t, /\b(minutes?|topics?|agenda|first|three things|two things)\b/i)],
    ["Let's begin", has(t, /\blet'?s (begin|start|get started|go|kick off)\b/i)]
  ],
  prep: (t) => {
    const ss = sentences(t);
    const first = (ss[0] || "").toLowerCase(), lastS = (ss[ss.length - 1] || "").toLowerCase();
    return [
      ["Point first", /\b(my view|i recommend|i believe|we should|the short answer|yes|no|my recommendation|i suggest)\b/.test(first)],
      ["Reason", has(t, /\b(because|the reason|since)\b/i)],
      ["Example", has(t, /\b(for example|for instance|last (week|month|year|quarter)|recently|when we)\b/i)],
      ["Point again", /\b(so|that's why|therefore|in short)\b/.test(lastS) && ss.length > 2]
    ];
  },
  close: (t) => [
    ["Wrap-up signal", has(t, /\b(wrap up|to wrap|to summari[sz]e|to confirm|let'?s close)\b/i)],
    ["Decisions", has(t, /\b(decided|agreed|decision)\b/i)],
    ["Owners", has(t, /\b(will|owns?|is going to|takes?)\b/i) && has(t, /\b(i|we|[A-Z][a-z]+)\b/)],
    ["Dates", TIME.test(t)],
    ["Thanks", has(t, /\bthank/i)]
  ],
  sayNo: (t) => [
    ["Clear no", has(t, /\b(can'?t|cannot|won'?t be able|not able|doesn'?t work|no\b)/i)],
    ["Reason", has(t, /\b(because|i'?m (leading|working|focused)|my (team|priority)|already)\b/i)],
    ["Alternative", has(t, /\b(i can|what i can|instead|another option|alternatively|if we|could|next week|on monday)\b/i)]
  ],
  commit: (t) => [
    ["Who", has(t, /\b(i'?ll|i will|we'?ll|we will|[A-Z][a-z]+ will)\b/i)],
    ["What", (t || "").split(/\s+/).length >= 5],
    ["When", TIME.test(t)]
  ],
  hold: (t) => [["Held the floor", has(t, /\b(let me finish|one second|one moment|i'?m almost (done|finished)|let me complete|hold on)\b/i)]],
  hook: (t) => {
    const first = (sentences(t)[0] || "").toLowerCase();
    return [
      ["No “Today I'm going to talk about…”", !/today i('m| am) going to (talk|present|speak)|my name is/.test(first)],
      ["Hook (number, question or story)", /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|million|percent)\b|\?|\b(last|yesterday|one day|imagine|when i)\b/.test(first)],
      ["Call to action", has(t, /\b(what i need|i need|i ask|please|decision|approve|let'?s|remember)\b/i)]
    ];
  },
  noSorry: (t) => [["No shrinking sorry", !/\bsorry\b(?! to hear)/i.test(t)], ["Gratitude", has(t, /\bthank/i)]],
  noHedge: (t) => [["No hedges", powerLanguage(t).flags.filter((f) => f.cat !== "Shrinking sorry").length === 0], ["Clear view", has(t, /\b(i recommend|my view|i'?m confident|based on|the data|i don'?t know yet)\b/i)]]
};
export function runChecks(names, text) {
  const out = [];
  for (const n of names || []) if (CHECKS[n]) out.push(...CHECKS[n](text));
  return out.map(([label, ok]) => ({ label, ok }));
}
// Swap / keyword items: pass if no banned words and at least one accepted set fully present.
export function swapCheck(text, { must = [], ban = [] }) {
  const t = " " + words(text).join(" ") + " ";
  const banned = ban.filter((b) => t.includes(" " + b + " ") || t.includes(" " + b));
  const ok = !banned.length && (!must.length || must.some((set) => set.every((w) => t.includes(" " + w))));
  return { ok, banned };
}

// Labels on screen. Check labels and categories stay English inside the scores (they are also keys,
// e.g. "Point first" in the Week 3 Boss); these give the Portuguese interface its own words.
const CHECK_PT = {
  "Thanks": "Agradecimento", "Goal": "Objetivo", "Agenda + time": "Pauta + tempo", "Let's begin": "Vamos começar",
  "Point first": "Ponto principal primeiro", "Reason": "Motivo", "Example": "Exemplo", "Point again": "Ponto de novo",
  "Wrap-up signal": "Sinal de encerramento", "Decisions": "Decisões", "Owners": "Responsáveis", "Dates": "Datas",
  "Clear no": "Um não claro", "Alternative": "Alternativa", "Who": "Quem", "What": "O quê", "When": "Quando",
  "Held the floor": "Manteve a palavra", "No “Today I'm going to talk about…”": "Sem “Today I'm going to talk about…”",
  "Hook (number, question or story)": "Gancho (número, pergunta ou história)", "Call to action": "Chamada para ação",
  "No shrinking sorry": "Sem “sorry” que diminui", "Gratitude": "Gratidão", "No hedges": "Sem rodeios", "Clear view": "Opinião clara"
};
const CAT_PT = { "Shrinking sorry": "“sorry” que diminui", "Hedge": "rodeio", "Minimizer": "minimizador", "Tag question": "pergunta de confirmação", "Weak commitment": "compromisso fraco", "Weak check": "checagem fraca" };
export const checkLabel = (label) => L(label, CHECK_PT[label]);
// results saved before v27.7 say "Minimiser"
export const catLabel = (cat) => { const c = cat === "Minimiser" ? "Minimizer" : cat; return L(c, CAT_PT[c]); };
