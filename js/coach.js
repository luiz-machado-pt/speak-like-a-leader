// Rule-based coach: one strength + one fix, chosen from the scores and today's focus.
// Messages follow the interface language (L); English words the learner says stay in English.
import { L } from "./i18n.js";
import { checkLabel, catLabel } from "./score.js";

export function coach(focus, m, prev) {
  const s = [], f = [];
  const better = (k, lowerIsBetter = false) => prev && prev[k] != null && m[k] != null && (lowerIsBetter ? m[k] < prev[k] : m[k] > prev[k]);

  if (m.match != null) {
    if (better("match")) s.push(L(`The machine understood more than before: ${prev.match}% → ${m.match}%.`, `A máquina entendeu mais do que antes: ${prev.match}% → ${m.match}%.`));
    else if (m.match >= 92) s.push(L(`The machine understood ${m.match}% of your words. Very clear.`, `A máquina entendeu ${m.match}% das suas palavras. Muito claro.`));
    if (m.missed?.length) f.push(L(`Listen again to “${m.missed.slice(0, 2).join(",” “")}.” Say ${m.missed.length > 1 ? "them" : "it"} slowly, with a bigger mouth, three times.`, `Ouça de novo “${m.missed.slice(0, 2).join("”, “")}”. Diga ${m.missed.length > 1 ? "essas palavras" : "essa palavra"} devagar, abrindo mais a boca, três vezes.`));
  }
  if (focus === "endings" && m.pastVerbs) {
    if (m.pastVerbs.length >= 5) s.push(L(`${m.pastVerbs.length} past verbs were heard as past. Your listener hears “done,” not “plan.”`, `${m.pastVerbs.length} verbos foram ouvidos no passado. Quem ouve entende “feito”, não “plano”.`));
    else f.push(L(`Only ${m.pastVerbs.length} past verb${m.pastVerbs.length === 1 ? " was" : "s were"} heard. Finish the -ed: asked, launched, finished.`, `Só ${m.pastVerbs.length} ${m.pastVerbs.length === 1 ? "verbo no passado foi ouvido" : "verbos no passado foram ouvidos"}. Termine o -ed: asked, launched, finished.`));
  }
  if (m.wpm) {
    if (m.wpm > 170) f.push(L(`You spoke fast (${m.wpm} words per minute). Aim for 130–150: shorter sentences help.`, `Você falou rápido (${m.wpm} palavras por minuto). Busque 130–150: frases mais curtas ajudam.`));
    else if (m.wpm >= 115 && m.wpm <= 160) s.push(L(`Calm pace: ${m.wpm} words per minute.`, `Ritmo calmo: ${m.wpm} palavras por minuto.`));
    else if (m.wpm < 100 && m.words > 15) f.push(L(`Your pace was slow (${m.wpm} wpm), often a sign of searching for words. Use the 3-step frame to keep going.`, `Seu ritmo foi lento (${m.wpm} palavras por minuto), muitas vezes sinal de que você está procurando palavras. Use o roteiro de 3 passos para seguir em frente.`));
  }
  if (m.fillersPerMin > 4) f.push(L(`About ${m.fillersPerMin} fillers per minute. When you need time, pause silently instead.`, `Cerca de ${String(m.fillersPerMin).replace(".", ",")} vícios de linguagem por minuto (um, uh, tipo…). Quando precisar de tempo, faça uma pausa em silêncio.`));
  if (better("fillersPerMin", true)) s.push(L(`Fewer fillers than your First Take.`, `Menos vícios de linguagem do que na sua primeira tentativa.`));
  // Weeks 2-4: voice meter, power language, structure
  const vm = m.vm;
  if (vm && ["pitch", "boss2", "body", "final"].includes(focus)) {
    if (vm.falling >= 70) s.unshift(L(`${vm.falling}% of your sentences ended down. You sound sure.`, `${vm.falling}% das suas frases terminaram para baixo. Você soa seguro.`));
    else f.unshift(L(`Only ${vm.falling}% of your sentences ended down. End statements and recommendations lower, then pause.`, `Só ${vm.falling}% das suas frases terminaram para baixo. Termine afirmações e recomendações num tom mais baixo e faça uma pausa.`));
  }
  if (vm && focus === "volume") {
    if (vm.strongEnds >= 75) s.unshift(L(`Strong endings: ${vm.strongEnds}% of your sentences kept their energy to the last word.`, `Finais fortes: ${vm.strongEnds}% das suas frases mantiveram a energia até a última palavra.`));
    else f.unshift(L(`Some endings faded (${vm.strongEnds}% strong). Breathe before each sentence and push air into the last word.`, `Alguns finais enfraqueceram (${vm.strongEnds}% fortes). Respire antes de cada frase e coloque ar na última palavra.`));
  }
  if (vm && ["emphasis", "boss2", "body"].includes(focus)) {
    if (better("melody") || (prev?.vm && vm.melody > prev.vm.melody)) s.unshift(L(`More melody than before: ${prev?.vm?.melody ?? "–"} → ${vm.melody} semitones.`, `Mais melodia do que antes: ${prev?.vm?.melody ?? "–"} → ${vm.melody} semitons.`));
    else if (vm.melody < 4) f.push(L(`Your voice sounded quite flat (${vm.melody} semitones). Lift your pitch on the key word.`, `Sua voz soou bem plana (${vm.melody} semitons). Suba o tom na palavra principal.`));
  }
  if (focus === "pause" && m.fillers != null) {
    if (m.fillers === 0) s.unshift(L("No fillers heard. Silence worked for you.", "Nenhum vício de linguagem ouvido. O silêncio funcionou para você."));
    else f.unshift(L(`${m.fillers} filler${m.fillers === 1 ? "" : "s"} heard. When you need time, pause or use a Thinking Chunk: “Good question. Here's how I see it.”`, `${m.fillers} ${m.fillers === 1 ? "vício de linguagem ouvido" : "vícios de linguagem ouvidos"}. Quando precisar de tempo, faça uma pausa ou use um Thinking Chunk: “Good question. Here's how I see it.”`));
  }
  if (m.power != null && ["sorry", "hedge", "commit", "structure", "disagree", "boss3", "final"].includes(focus)) {
    if (m.power >= 90) s.unshift(L(`Power Language ${m.power}/100: warm and clear.`, `Power Language ${m.power}/100: acolhedor e claro.`));
    else if (m.powerFlags?.length) f.unshift(L(`Cut “${m.powerFlags[0].phrase}” (${catLabel(m.powerFlags[0].cat).toLowerCase()}). Power Language: ${m.power}/100.`, `Corte “${m.powerFlags[0].phrase}” (${catLabel(m.powerFlags[0].cat)}). Power Language: ${m.power}/100.`));
  }
  if (m.checks?.length) {
    const miss = m.checks.filter((c) => !c.ok);
    if (!miss.length) s.unshift(L(`Structure complete: ${m.checks.map((c) => c.label).join(", ")}.`, `Estrutura completa: ${m.checks.map((c) => checkLabel(c.label)).join(", ")}.`));
    else f.unshift(L(`Missing: ${miss.map((c) => c.label).join(", ")}. Use the frame on screen.`, `Faltou: ${miss.map((c) => checkLabel(c.label)).join(", ")}. Use o roteiro na tela.`));
  }
  if (focus === "articulation" && !f.length) f.push(L(`Keep the bigger mouth movements in your next real meeting, even for one sentence.`, `Leve os movimentos maiores da boca para a sua próxima reunião de verdade, nem que seja numa frase.`));
  if (focus === "stress" && !f.length) f.push(L(`Pick two long words from your job and find their star syllable today.`, `Escolha hoje duas palavras longas do seu trabalho e encontre a sílaba tônica delas.`));

  return {
    strength: s[0] || L("You spoke out loud and recorded it. That's the habit that builds clarity.", "Você falou em voz alta e gravou. É esse hábito que constrói a clareza."),
    fix: f[0] || L("Next time, try the same prompt a little slower, with clear endings.", "Da próxima vez, tente o mesmo tema um pouco mais devagar, com finais claros."),
  };
}

export function xpFor(result) {
  let xp = 10;
  if (result.metrics?.seconds > 20) xp += 10;
  if (result.metrics?.match >= 90) xp += 15;
  return xp;
}
