// Rule-based coach: one strength + one fix, chosen from the scores and today's focus.
export function coach(focus, m, prev) {
  const s = [], f = [];
  const better = (k, lowerIsBetter = false) => prev && prev[k] != null && m[k] != null && (lowerIsBetter ? m[k] < prev[k] : m[k] > prev[k]);

  if (m.match != null) {
    if (better("match")) s.push(`The machine understood more than before: ${prev.match}% → ${m.match}%.`);
    else if (m.match >= 92) s.push(`The machine understood ${m.match}% of your words. Very clear.`);
    if (m.missed?.length) f.push(`Listen again to “${m.missed.slice(0, 2).join("”, “")}”. Say ${m.missed.length > 1 ? "them" : "it"} slowly, with a bigger mouth, three times.`);
  }
  if (focus === "endings" && m.pastVerbs) {
    if (m.pastVerbs.length >= 5) s.push(`${m.pastVerbs.length} past verbs were heard as past. Your listener hears “done”, not “plan”.`);
    else f.push(`Only ${m.pastVerbs.length} past verb${m.pastVerbs.length === 1 ? " was" : "s were"} heard. Finish the -ed: asked, launched, finished.`);
  }
  if (m.wpm) {
    if (m.wpm > 170) f.push(`You spoke fast (${m.wpm} words per minute). Aim for 130–150: shorter sentences help.`);
    else if (m.wpm >= 115 && m.wpm <= 160) s.push(`Calm pace: ${m.wpm} words per minute.`);
    else if (m.wpm < 100 && m.words > 15) f.push(`Your pace was slow (${m.wpm} wpm), often a sign of searching for words. Use the 3-step frame to keep going.`);
  }
  if (m.fillersPerMin > 4) f.push(`About ${m.fillersPerMin} fillers per minute. When you need time, pause silently instead.`);
  if (better("fillersPerMin", true)) s.push(`Fewer fillers than your Cold Take.`);
  if (focus === "articulation" && !f.length) f.push(`Keep the bigger mouth movements in your next real meeting, even for one sentence.`);
  if (focus === "stress" && !f.length) f.push(`Pick two long words from your job and find their star syllable today.`);

  return {
    strength: s[0] || "You spoke out loud and recorded it. That's the habit that builds clarity.",
    fix: f[0] || "Next time, try the same prompt a little slower, with clear endings.",
  };
}

export function xpFor(result) {
  let xp = 10;
  if (result.metrics?.seconds > 20) xp += 10;
  if (result.metrics?.match >= 90) xp += 15;
  return xp;
}
