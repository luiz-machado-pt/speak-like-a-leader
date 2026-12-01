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
  // Weeks 2-4: voice meter, power language, structure
  const vm = m.vm;
  if (vm && ["pitch", "boss2", "body", "final"].includes(focus)) {
    if (vm.falling >= 70) s.unshift(`${vm.falling}% of your sentences ended down. You sound sure.`);
    else f.unshift(`Only ${vm.falling}% of your sentences ended down. End statements and recommendations lower, then pause.`);
  }
  if (vm && focus === "volume") {
    if (vm.strongEnds >= 75) s.unshift(`Strong endings: ${vm.strongEnds}% of your sentences kept their energy to the last word.`);
    else f.unshift(`Some endings faded (${vm.strongEnds}% strong). Breathe before each sentence and push air into the last word.`);
  }
  if (vm && ["emphasis", "boss2", "body"].includes(focus)) {
    if (better("melody") || (prev?.vm && vm.melody > prev.vm.melody)) s.unshift(`More melody than before: ${prev?.vm?.melody ?? "–"} → ${vm.melody} semitones.`);
    else if (vm.melody < 4) f.push(`Your voice sounded quite flat (${vm.melody} semitones). Lift your pitch on the key word.`);
  }
  if (focus === "pause" && m.fillers != null) {
    if (m.fillers === 0) s.unshift("No fillers heard. Silence worked for you.");
    else f.unshift(`${m.fillers} filler${m.fillers === 1 ? "" : "s"} heard. When you need time, pause or use a Thinking Chunk: “Good question. Here's how I see it.”`);
  }
  if (m.power != null && ["sorry", "hedge", "commit", "structure", "disagree", "boss3", "final"].includes(focus)) {
    if (m.power >= 90) s.unshift(`Power Language ${m.power}/100: warm and clear.`);
    else if (m.powerFlags?.length) f.unshift(`Cut “${m.powerFlags[0].phrase}” (${m.powerFlags[0].cat.toLowerCase()}). Power Language: ${m.power}/100.`);
  }
  if (m.checks?.length) {
    const miss = m.checks.filter((c) => !c.ok);
    if (!miss.length) s.unshift(`Structure complete: ${m.checks.map((c) => c.label).join(", ")}.`);
    else f.unshift(`Missing: ${miss.map((c) => c.label).join(", ")}. Use the frame on screen.`);
  }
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
