// Scoring from transcript + sound analysis. All on the device.
const NUM = { "0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six", "7": "seven", "8": "eight", "9": "nine", "10": "ten" };

export function words(text) {
  return (text || "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/%/g, " percent")
    .replace(/[^a-z0-9' ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map(w => NUM[w] || w);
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
  return { match: n ? Math.round((dp[0][0] / n) * 100) : 0, missed, scriptWords: a, heard };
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
  return { ...f, match: al.match, missed: al.missed.slice(0, 8) };
}

// Did the machine hear the target word (Machine Duel)?
export function heardWord(target, text) {
  const t = words(target).join(" ");
  return (" " + words(text).join(" ") + " ").includes(" " + t + " ");
}
