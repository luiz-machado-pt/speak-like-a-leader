// Week 1 content: "Clear Pronunciation". Text only; audio is spoken by the browser voice (tts.js).
// Markers in TTS text: [p] short pause, [P] power pause.

export const BASELINE_PASSAGE =
  "Thank you for waiting. This quarter, our team launched three strategic projects. We asked our clients what they valued most, and the results were clear: they want faster service and better support. Every sheet of data showed the same thing. Our colleagues are comfortable with the plan, and their feedback will determine the next steps. Next month, we will develop a new schedule, reduce costs by six percent, and visit our biggest vendors in Spain and Brazil. This is a very important change for the company. Thank you. I'm happy to share more details.";

export const BOSS_PASSAGE =
  "Thanks for waiting, everyone. Here's where we are. Last month, we launched the new platform in three markets. We asked our biggest clients for feedback, and the results were strong: they valued the faster service and the clearer reports. Costs dropped by six percent, and sales improved in Spain and Brazil. However, the industry is changing, and our colleagues think the schedule is too tight. So I want to be clear: the next steps are to review the strategy, increase our support staff, and present a detailed proposal to the executive team on Thursday. Here's what matters: we started well, and we will finish well. Thank you.";

export const DAY2_READ =
  "Good afternoon, everyone, and thank you for your patience while we prepared these numbers. Thank you for joining this quarterly review. I'd like to walk you through three topics: our results, our challenges, and our priorities for the next quarter. First, the results. Our customer satisfaction score reached eighty-seven percent, the highest in two years. We delivered twelve projects, and ten of them finished on time. Second, the challenges. Our support team is still too small for the number of requests we receive, and our reporting tools are slow. These problems affect our clients every day. Third, our priorities. We will hire two new support specialists, we will replace the reporting tool before March, and we will review every delayed project with the client. Let me be clear: these priorities are realistic, they are funded, and each one has an owner. Thank you. What questions do you have?";

export const DAY3_READ =
  "Thanks for waiting for this update. Here's where we are. Last week, our team finished the first phase of the migration. We tested forty interfaces, fixed eleven defects, and delivered the final report on Friday. On Monday, we asked the business users for feedback. They liked the new screens, but they reported two problems with the invoices. We analyzed both problems, changed the configuration, and solved them in less than a day. One correction: I sent the wrong test file last week. That's on me, and the correct one is in your inbox. On Wednesday, the steering committee approved the budget for phase two. We also signed the contract with the new vendor, and we started the training plan. Overall, the project moved faster than expected. Costs dropped by four percent, and the risks decreased. These are the next steps: we will prepare the test plan, we will book the go-live weekend, and we will update the stakeholders every Thursday. Thanks for your time.";

// Mouth Gym: the voice says `say` (shown on screen word for word), then the learner does it during a visible countdown:
// `reps` rounds of `secs` seconds (a chime between rounds). Repeat-after-me lines have their gaps inside `say` ([w:ms]).
export const MOUTH_GYM = [
  { say: "Let's wake up your mouth. Sit or stand tall.", action: "Get ready", action_pt: "Prepare-se", reps: 0, secs: 0 },
  { say: "Lip trills. Relax your lips and blow: brrrr. Three times, five seconds each.", action: "Lip trills", action_pt: "Vibrar os lábios", reps: 3, secs: 5 },
  { say: "Open your jaw slowly, then close it. Ten times.", action: "Jaw open and close", action_pt: "Abrir e fechar a mandíbula", reps: 1, secs: 15 },
  { say: "Tongue circles inside your cheeks. Five each way.", action: "Tongue circles", action_pt: "Círculos com a língua", reps: 1, secs: 15 },
  // spelled the way an English voice reads them ("Mo." was read as Missouri, "Me." and "Mi." both as "me")
  { say: "Big and slow. Repeat after me. [w:600] Mah. [w:1400] Meh. [w:1400] Mee. [w:1400] Moh. [w:1400] Moo. [w:1400]", action: "Mah, meh, mee, moh, moo: big", action_pt: "Mah, meh, mee, moh, moo: grande", reps: 0, secs: 0 },
  { say: "Now normal size, all together. Mah, meh, mee, moh, moo.", action: "Same again: normal size", action_pt: "De novo: tamanho normal", reps: 1, secs: 5 }
];

// Two more routines, so the warm-up isn't the same every day (owner). Real words in the repeat lines: the voice reads them right.
const GYM_VOICE = [
  { say: "Let's warm up your breath and your voice. Stand tall and drop your shoulders.", action: "Get ready", action_pt: "Prepare-se", reps: 0, secs: 0 },
  { say: "Breathe in through your nose, then breathe out slowly on a long S. Three times, eight seconds each.", action: "Long S", action_pt: "S longo", reps: 3, secs: 8 },
  { say: "Hum with your lips closed, and feel the buzz on your lips. Three times, five seconds each.", action: "Hum", action_pt: "Som de “mmm”", reps: 3, secs: 5 },
  { say: "Now a soft siren. Slide your voice up, then down. Three times, five seconds each.", action: "Siren", action_pt: "Sirene", reps: 3, secs: 5 },
  { say: "Round lips, then open. Repeat after me. [w:600] Way. [w:1400] We. [w:1400] Why. [w:1400] Woe. [w:1400] Woo. [w:1400]", action: "Way, we, why, woe, woo: big", action_pt: "Way, we, why, woe, woo: grande", reps: 0, secs: 0 },
  { say: "Now normal size, all together. Way, we, why, woe, woo.", action: "Same again: normal size", action_pt: "De novo: tamanho normal", reps: 1, secs: 5 }
];
const GYM_FACE = [
  { say: "Let's loosen your face, your lips and your tongue. Relax your jaw.", action: "Get ready", action_pt: "Prepare-se", reps: 0, secs: 0 },
  { say: "Chew a big piece of gum that isn't there. Lips closed, slow and wide.", action: "Big chew", action_pt: "Mastigar grande", reps: 1, secs: 15 },
  { say: "Smile wide, then push your lips forward, like a kiss. Ten times.", action: "Smile and kiss", action_pt: "Sorriso e beijo", reps: 1, secs: 15 },
  { say: "Stretch your tongue out: up to your nose, then down to your chin. Five times each.", action: "Tongue stretch", action_pt: "Alongar a língua", reps: 1, secs: 15 },
  { say: "Quick and crisp. Repeat after me. [w:600] Paper. [w:1400] Better. [w:1400] Ticket. [w:1400] Coffee. [w:1400] Buttercup. [w:1600]", action: "Crisp words", action_pt: "Palavras bem marcadas", reps: 0, secs: 0 },
  { say: "Now a little faster, again and again. Buttercup, buttercup, buttercup.", action: "Buttercup, faster", action_pt: "Buttercup, mais rápido", reps: 1, secs: 5 }
];
export const MOUTH_GYMS = [
  { id: "mouth", name: "Wake up your mouth", name_pt: "Acorde a boca", moves: MOUTH_GYM },
  { id: "voice", name: "Breath and voice", name_pt: "Respiração e voz", moves: GYM_VOICE },
  { id: "face", name: "Face and lips", name_pt: "Rosto e lábios", moves: GYM_FACE }
];
// The routines take turns, one per day (internal day number): Day 2, the first day with Mouth Gym as a step, has the original.
export const gymFor = (day) => MOUTH_GYMS[(day + 1) % MOUTH_GYMS.length];
// Days without a Mouth Gym step offer it as an option (never a step: saved takes are found by their step number). It comes after
// every take said without preparation (First Takes, the Day 1 starting line and the Final Boss rounds compared with it), so the
// comparisons stay fair. → step number, or -1
const unprepared = (s) => !!s.baseline || /cold$|^final-(free|read)$/.test(s.role || "");
export const gymOptionAt = (D) => (D.steps.some((s) => s.type === "gym") ? -1 : D.steps.map(unprepared).lastIndexOf(true) + 1);

export const TONGUE_TWISTERS = [
  "Red lorry, yellow lorry.",
  "Unique New York, you know you need unique New York.",
  "She sells seashells by the seashore.",
  "Think through these three things.",
  "Strong strategies start with clear structure."
];

// Tongue twisters, any time from Today (Home → Tongue twisters). One general set (the default) and one set per
// native language, aimed at the English sounds that speakers of that language find hardest.
// Each item: the sentence (spoken, never translated), the sound it trains and a short tip.
const tw = (text, sound, tip, tip_pt, sound_pt) => ({ text, sound, tip, tip_pt, ...(sound_pt ? { sound_pt } : {}) });
const TIP = {
  th: ["Tongue tip lightly between your teeth. Blow air.", "Ponta da língua leve entre os dentes. Solte o ar."],
  s: ["Start with a hiss: no “e” before the S.", "Comece com um chiado: sem “e” antes do S."],
  ed: ["Finish every ending: /t/, /d/, or an extra syllable after t or d.", "Termine cada final: /t/, /d/, ou uma sílaba a mais depois de t ou d."],
  vw: ["V: top teeth on the lower lip. W: round lips, no teeth.", "V: dentes de cima no lábio de baixo. W: lábios arredondados, sem dentes."],
  r: ["Curl the tongue back. Don't touch. No throat noise.", "Curve a língua para trás, sem encostar. Nada de som na garganta."],
  h: ["Soft air only, like fogging a mirror.", "Só um ar suave, como quem embaça um espelho."],
  l: ["Touch the tongue tip behind your top teeth at the end.", "No final, encoste a ponta da língua atrás dos dentes de cima."],
  warm: ["Slow and huge, then natural speed.", "Devagar e exagerado, depois na velocidade normal."],
  ii: ["Short i: relaxed and quick. Long ee: smile and hold it.", "i curto: relaxado e rápido. ee longo: sorria e segure o som."],
  bv: ["B: both lips together. V: top teeth on the lower lip.", "B: os dois lábios juntos. V: dentes de cima no lábio de baixo."],
  yj: ["Y: tongue relaxed, no buzz. J: tongue taps, like in “judge.”", "Y: língua relaxada, sem vibrar. J: a língua toca, como em “judge”."],
  chsh: ["CH: a short stop, like a sneeze. SH: a long, soft rush of air.", "CH: um som curto, como um espirro. SH: um ar longo e suave."],
  stress: ["The strong syllable moves. Say it louder and longer.", "A sílaba forte muda de lugar. Diga mais alto e mais longo."],
  lr: ["L: tongue tip touches behind the teeth. R: curl back, don't touch.", "L: a ponta da língua toca atrás dos dentes. R: curve para trás, sem tocar."],
  fin: ["Say the last sound of every word. Don't drop it.", "Diga o último som de cada palavra. Não deixe cair."],
  pb: ["P: a puff of air, no voice. B: voice on, no puff.", "P: um sopro de ar, sem voz. B: com voz, sem sopro."],
  fv: ["F: just air. V: the same position, with your voice on.", "F: só ar. V: a mesma posição, com a voz ligada."],
  vowel: ["Five short vowels: keep each one clear and different.", "Cinco vogais curtas: cada uma clara e diferente."],
};
export const TWISTER_SETS = [
  { id: "general", name: "General", name_pt: "Geral", items: [
    tw("Think through these three things.", "TH", ...TIP.th),
    tw("Strong strategies start with clear structure.", "S + consonant", ...TIP.s, "S + consoante"),
    tw("We asked, worked and launched. Then we planned, delivered and improved.", "-ed", ...TIP.ed),
    tw("Very well, we will review the vendor's view.", "V / W", ...TIP.vw),
    tw("Red lorry, yellow lorry.", "R / L", ...TIP.lr),
    tw("She sells seashells by the seashore.", "S / SH", ...TIP.chsh),
    tw("Unique New York, you know you need unique New York.", "Warm-up", ...TIP.warm, "Para aquecer"),
    tw("Peter Piper picked a peck of pickled peppers.", "P", ...TIP.pb),
    tw("Fred fed Ted bread, and Ted fed Fred bread.", "Warm-up", ...TIP.warm, "Para aquecer"),
    tw("How can a clam cram in a clean cream can?", "Warm-up", ...TIP.warm, "Para aquecer"),
  ] },
  { id: "pt", name: "Português", lang_en: "Portuguese", lang_pt: "português", items: [
    tw("Three thoughtful leaders think through the threats together.", "TH", ...TIP.th),
    tw("How high will the hiring numbers be this half?", "H", ...TIP.h),
    tw("Rory's report reached the right regional manager.", "R", ...TIP.r),
    tw("Stakeholders still expect specific schedules.", "S + consonant", ...TIP.s, "S + consoante"),
    tw("Paul will fill the twelve tall shelves.", "Final L", ...TIP.l, "L no final"),
  ] },
  { id: "es", name: "Español", lang_en: "Spanish", lang_pt: "espanhol", items: [
    tw("Very busy vendors value their best buyers.", "B / V", ...TIP.bv),
    tw("Six slippery snails slid slowly seaward.", "S + consonant", ...TIP.s, "S + consoante"),
    tw("Sheep should sleep in a shed, not a ship.", "ee / i", ...TIP.ii),
    tw("Yes, the young manager just joined in June.", "Y / J", ...TIP.yj),
    tw("Charlie shares cheap chips and fresh fish.", "CH / SH", ...TIP.chsh),
  ] },
  { id: "fr", name: "Français", lang_en: "French", lang_pt: "francês", items: [
    tw("This month, the other three thanked their team together.", "TH", ...TIP.th),
    tw("Henry helps his team handle hard questions.", "H", ...TIP.h),
    tw("Really rapid results require regular reviews.", "R", ...TIP.r),
    tw("Photograph, photography, photographic: the stress moves.", "Word stress", ...TIP.stress, "Sílaba forte"),
    tw("Bill will feel ill until he fills the field.", "ee / i", ...TIP.ii),
  ] },
  { id: "zh", name: "中文", lang_en: "Mandarin Chinese", lang_pt: "mandarim", items: [
    tw("Light rain on the right lane makes a long road.", "L / R", ...TIP.lr),
    tw("Thirty-three thirsty thinkers thought of Thursday.", "TH", ...TIP.th),
    tw("Victor's van went west very quickly.", "V / W", ...TIP.vw),
    tw("Pack six maps, two books and big bags.", "Final sounds", ...TIP.fin, "Sons finais"),
    tw("She started, needed and decided in one day.", "-ed", ...TIP.ed),
  ] },
  { id: "ar", name: "العربية", lang_en: "Arabic", lang_pt: "árabe", items: [
    tw("Paul's pink pen is in Bob's black bag.", "P / B", ...TIP.pb),
    tw("Five very valuable files for every visitor.", "F / V", ...TIP.fv),
    tw("Spring sprints bring strong results.", "Clusters", ...TIP.s, "Encontros consonantais"),
    tw("Ten men sat in a big black van.", "Short vowels", ...TIP.vowel, "Vogais curtas"),
    tw("She chose a cheap chair and a short chat.", "CH / SH", ...TIP.chsh),
  ] },
];

// Pronunciation pattern menu (Day 4): sounds that are hard for many native languages. Each learner keeps 2.
export const SOUND_PATTERNS = {
  TH: { name: "TH (think, this)", tip: "Tongue tip lightly between your teeth. Blow air.", name_pt: "TH (think, this)", tip_pt: "A ponta da língua de leve entre os dentes. Solte o ar.", slip_pt: "“tink”, “fink”, “tree” no lugar de three", words: ["think","thanks","three","growth","month","this","other","together"], sentence: "Thanks for thinking through these three things.", more: ["Three things matter this month: growth, health and teamwork.", "Thank you for thinking about the other options together."], slip: "“tink,” “fink,” “tree” for three", watch: ["think","thanks","three","growth","month","this","the","other","together","these","things","thursday","thing"] },
  IY: { name: "Short i vs long ee (ship / sheep)", tip: "Short: relaxed. Long: smile and hold it.", name_pt: "i curto vs. i longo (ship / sheep)", tip_pt: "Curto: relaxado. Longo: sorria e segure o som.", slip_pt: "“ship” e “sheep” soam iguais", words: ["live","leave","fill","feel","it","eat","sheet","piece"], sentence: "Please send me the sheet with these numbers.", more: ["We need these sheets by the end of the week.", "Please leave the team a clear piece of feedback."], slip: "“ship” and “sheep” sound the same", watch: ["sheet","these","leave","feel","piece","team","need","week","clear"] },
  R: { name: "R at the start (real)", tip: "Curl the tongue back. Don't touch. No throat noise.", name_pt: "R no começo (real)", tip_pt: "Curve a língua para trás, sem encostar. Sem som de garganta.", slip_pt: "R vibrado, ou “heal” no lugar de real", words: ["real","results","review","revenue","risk","rate"], sentence: "The real results are ready for review.", more: ["Our revenue report shows real risk in the region.", "Let's review the results and reduce the rate of errors."], slip: "a rolled R, or “heal” for real", watch: ["real","results","review","revenue","risk","reduce","ready","rate","report","reports"] },
  H: { name: "H at the start (help)", tip: "Soft air only, like fogging a mirror.", name_pt: "H no começo (help)", tip_pt: "Só um ar suave, como quem embaça um espelho.", slip_pt: "“'elp”: o H desaparece", words: ["help","how","hire","handle","hope"], sentence: "How can I help you handle this?", more: ["Here's how we handle the higher volume.", "I hope HR can help us hire faster."], slip: "“'elp”: the H disappears", watch: ["help","how","hire","handle","hope","happy","here's","here"] },
  L: { name: "Final L (global)", tip: "Touch the tongue tip behind your top teeth at the end.", name_pt: "L no final (global)", tip_pt: "No final, encoste a ponta da língua atrás dos dentes de cima.", slip_pt: "“globaw”, ou L e R trocados", words: ["global","goal","deal","email","model"], sentence: "Our global goal is a better deal.", more: ["Our global model will deal with all the details.", "I'll email the final schedule as well."], slip: "“globaw,” or L and R mixed up", watch: ["global","goal","deal","email","model","will","well","all","schedule"] },
  TD: { name: "Clean T / D (different)", tip: "The tongue taps. It doesn't slide into “ch / dj.”", name_pt: "T / D limpos (different)", tip_pt: "A língua toca e sai. Não escorrega para “tch / dj”.", slip_pt: "“djifferent”, “tcheam”, ou um T tão suave que some", words: ["different","difficult","digital","team","deadline"], sentence: "The digital team has a different deadline.", more: ["The digital team found a difficult detail in the data.", "Different deadlines need different decisions."], slip: "“djifferent,” “tcheam,” or a T so soft it disappears", watch: ["different","difficult","digital","team","deadline","details","detailed","determine"] },
  MN: { name: "Final M / N (team, plan)", tip: "Close your lips on M. Tongue up on N. Finish the sound.", name_pt: "M / N no final (team, plan)", tip_pt: "Feche os lábios no M. Língua para cima no N. Termine o som.", slip_pt: "“tea~”: o M some", words: ["team","plan","on time","design"], sentence: "The team will plan the design on time.", more: ["The team can plan the design in time.", "Then we can clean the platform on Monday."], slip: "“tea~”: the M fades", watch: ["team","plan","time","design","platform","them","then","clean"] },
  EV: { name: "No extra vowel at the end (big, meet)", tip: "Stop the air on the last sound.", name_pt: "Sem vogal extra no final (big, meet)", tip_pt: "Corte o ar no último som.", slip_pt: "“big-i”, “meet-i”", words: ["meet","big","project","check","job"], sentence: "Let's meet to check the big project.", more: ["We asked the big client to check the project.", "Next week, the job is to meet the deadline."], slip: "“big-ee,” “meet-chee”", watch: ["meet","big","project","check","job","asked","launched","next","biggest","work"] },
  ES: { name: "No “e” before S + consonant (strategy)", tip: "Start with a hiss: sss-trategy.", name_pt: "Sem “e” antes de S + consoante (strategy)", tip_pt: "Comece com um chiado: sss-trategy.", slip_pt: "“e-strategy”, “e-speak”", words: ["strategy","staff","stakeholder","speak","schedule"], sentence: "Our staff will speak to the stakeholders about the strategy.", more: ["Our strategy starts with strong support staff.", "Sales started to speak about the schedule in Spain."], slip: "“e-strategy,” “e-speak”", watch: ["strategy","strategic","staff","stakeholder","speak","schedule","spain","strong","support","started","sales"] },
  AE: { name: "Open A (bad, plan)", tip: "Drop your jaw. Wide mouth.", name_pt: "A aberto (bad, plan)", tip_pt: "Abaixe a mandíbula. Boca bem aberta.", slip_pt: "“bed” no lugar de bad", words: ["bad","man","sat","plan","black"], sentence: "The plan has a bad gap.", more: ["That plan has a fact we can't ignore.", "Thanks, I'm happy to ask that man about the platform."], slip: "“bed” for bad", watch: ["plan","bad","fact","thanks","happy","that","have","platform","asked"] },
  BV: { name: "B vs V (best, very)", tip: "B: both lips together. V: top teeth on the lower lip.", name_pt: "B vs. V (best, very)", tip_pt: "B: os dois lábios juntos. V: dentes de cima no lábio de baixo.", slip_pt: "“berry” no lugar de very", slip: "“berry” for very", words: ["very","value","vote","best","budget","review","above"], sentence: "Our best vendors bring very good value.", more: ["We will vote on the budget review above all."], watch: ["very","value","vote","best","budget","review","above","vendors","bring","good"] },
  PB: { name: "P vs B (plan, budget)", tip: "P: a puff of air, no voice. B: voice on, no puff.", name_pt: "P vs. B (plan, budget)", tip_pt: "P: um sopro de ar, sem voz. B: com voz, sem sopro.", slip_pt: "“blan” no lugar de plan", slip: "“blan” for plan", words: ["plan","price","people","project","budget","business","back"], sentence: "People plan the project budget before the business review.", more: ["The price is back to the plan."], watch: ["plan","price","people","project","budget","business","back","before","plans"] },
  LR: { name: "L vs R (light, right)", tip: "L: tongue tip touches behind the teeth. R: curl back, don't touch.", name_pt: "L vs. R (light, right)", tip_pt: "L: a ponta da língua toca atrás dos dentes. R: curve para trás, sem tocar.", slip_pt: "“light” e “right” soam iguais", slip: "“light” and “right” sound the same", words: ["light","right","lead","read","long","wrong","collect","correct"], sentence: "Lead the right review and collect the correct results.", more: ["A long list is not always the wrong list."], watch: ["light","right","lead","read","long","wrong","collect","correct","review","results","list"] },
};

export const COGNATES = [
  { word: "comfortable", stress: "COM-fort-a-ble", note: "3 syllables: KUMF-tuh-bl", note_pt: "3 sílabas: KUMF-tuh-bl" },
  { word: "interesting", stress: "IN-ter-est-ing", note: "IN-trest-ing", note_pt: "IN-trest-ing" },
  { word: "industry", stress: "IN-dus-try", note: "not in-DUS-try", note_pt: "não in-DUS-try" },
  { word: "category", stress: "CAT-e-go-ry", note: "not ca-te-GO-ry", note_pt: "não ca-te-GO-ry" },
  { word: "colleague", stress: "COL-league", note: "not co-LEAGUE", note_pt: "não co-LEAGUE" },
  { word: "determine", stress: "de-TER-mine", note: "ends “-min,” not “-mine”", note_pt: "termina em “-min”, não em “-mine”" },
  { word: "executive", stress: "ex-EC-u-tive", note: "not ex-e-cu-TIVE", note_pt: "não ex-e-cu-TIVE" },
  { word: "business", stress: "BUS-i-ness", note: "2 syllables: BIZ-nis", note_pt: "2 sílabas: BIZ-nis" }
];

export const LEADER_LINES = {
  1: "Thanks for waiting.",
  2: "Let me be clear.",
  3: "Here's where we are.",
  4: "Thank you for your patience.",
  5: "Here's what matters."
};

// A session is a list of steps. Step types:
// record: {mode:"free"|"read", role:"cold"|"hot"|"baseline"|..., prompt, script?, seconds}
// gym, learn, repeat (listen → say, scored), duel, pick, rate, line, boss-summary
export const WEEK1 = [
  {
    day: 1, title: "Your Starting Line", focus: "baseline", minutes: 15,
    title_pt: "Seu ponto de partida",
    summary: "Record your starting point. In 4 weeks you will hear the difference.",
    summary_pt: "Grave seu ponto de partida. Em 4 semanas, você vai ouvir a diferença.",
    prompt: {
      text: "Who are you, what does your team do, and what is one thing you are proud of this year?",
      text_pt: "Quem é você, o que sua equipe faz e do que você se orgulha este ano?",
      starter: "Hi, I'm ___. I work as ___ at ___.",
      frame: ["Who I am", "What my team does", "One thing I'm proud of"],
      frame_pt: ["Quem eu sou", "O que minha equipe faz", "Uma coisa de que me orgulho"],
      suggestions: ["Introduce yourself at a client meeting", "Introduce yourself to a new team", "Introduce yourself at a networking event"],
      suggestions_pt: ["Apresente-se numa reunião com um cliente", "Apresente-se a uma nova equipe", "Apresente-se num evento de networking"],
      examples: [
        "Good morning, everyone, and thanks for having me. I'm {name}, {role} at {company}. Let me tell you briefly who we are. My team makes sure that [what your team does|our customers can pay online safely], every single day, for [number|two million] users in [number|twelve] countries. When we do our job well, nobody notices us, and that's exactly the goal. This year, I'm especially proud of one result: we [your best result|moved all our payments to a new platform]. We delivered it on time and on budget, and the business saw [the benefit|fifteen percent fewer complaints]. Today, my goal is simple. I want to understand your priorities, share what we have learned, and agree on the next steps together. Let's make this project a success for both of us.",
        "Hi everyone, I'm {name}, and I'm joining the team as {role}. Let me tell you a little about myself. Before this, I worked on [area|customer service] for [number|eight] years, mostly with [type of clients or teams|retail clients]. My strength is [your strength|making complex things simple], and I enjoy solving problems with people, not alone. One thing I'm proud of this year is that we [your best result|cut our response time in half]. It wasn't easy: we had [a challenge|a small budget], but we changed [what you changed|the way we plan our week] and the results were clear. Here, I want to start by listening. In the next weeks, I'll meet each of you to learn how you work and what you need. My door is always open.",
        "Hi, nice to meet you. I'm {name}, and I work as {role} at {company}. In simple words, we help [who|small businesses] to [do what|manage their money], so they can [benefit|grow without stress]. My part of the job is [your part|product design], and I lead a team of [number|six] people. This year has been busy, but I'm proud of one thing in particular: we [your best result|launched our new mobile app]. It changed the way [who|our customers] work every day. Next year, we want to focus on [your next goal|making the app faster]. And you? What are you working on at the moment, and what is your biggest challenge this year?"
      ]
    },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 150, target: 90, title: "Before anything else, let's hear you", title_pt: "Antes de tudo, vamos ouvir você", baseline: "free" },
      { type: "learn", title: "Record. Review. Repeat.", title_pt: "Grave. Revise. Repita.", cards: [
        "Great communicators are not born. They practice, and they listen to themselves.",
        "Your accent is part of who you are. You don't need to lose it. But your listener should never have to work hard to understand you.",
        "You'll review every recording in three ways: with your ears (just listen), with your eyes (later, on video), and with the text (what the machine understood)."
      ], cards_pt: [
        "Grandes comunicadores não nascem prontos. Eles praticam e ouvem a si mesmos.",
        "Seu sotaque faz parte de quem você é. Você não precisa perdê-lo. Mas quem ouve você nunca deveria ter que se esforçar para entender.",
        "Você vai revisar cada gravação de três jeitos: com os ouvidos (só ouvir), com os olhos (mais tarde, em vídeo) e com o texto (o que a máquina entendeu)."
      ], repeat: [{ cue: "Sorry I'm late.", text: "Thanks for waiting." }, { cue: "Sorry for my English.", text: "Let me say that clearly." }] },
      { type: "record", role: "read", mode: "read", script: "BASELINE", seconds: 90, title: "Read this text aloud, your way", title_pt: "Leia este texto em voz alta, do seu jeito", baseline: "read" },
      { type: "rate", title: "Rate yourself (only you see this)", title_pt: "Avalie-se (só você vê isto)" },
      { type: "line" }
    ]
  },
  {
    day: 2, title: "Warm-Up", focus: "articulation", minutes: 18,
    title_pt: "Aquecimento",
    summary: "Unclear speech is often a small mouth, not a wrong sound.",
    summary_pt: "Uma fala pouco clara muitas vezes vem de uma boca pequena, não de um som errado.",
    prompt: {
      text: "Tell me about your job: what you do, who you help, and why it matters. Aim for about 90 seconds.",
      text_pt: "Fale do seu trabalho: o que você faz, quem você ajuda e por que isso importa. Tente falar cerca de 90 segundos.",
      starter: "In simple words, my job is to ___.",
      frame: ["What I do", "Who I help", "Why it matters"],
      frame_pt: ["O que eu faço", "Quem eu ajudo", "Por que isso importa"],
      suggestions: ["Explain your job to a new colleague", "Explain it to a client", "Explain it to someone outside your industry"],
      suggestions_pt: ["Explique seu trabalho a um novo colega", "Explique a um cliente", "Explique a alguém de fora da sua área"],
      examples: [
        "In simple words, my job is to keep [system or service|our online store] running, every day, without surprises. I help [who|the sales team] by [how|fixing problems before customers see them]. A normal day starts with [first task|a quick check of the night reports], then I spend most of my time on [main task|planning updates]. The hardest part is [challenge|timing], because [reason|every change can affect thousands of orders]. It matters because when we do it well, nobody notices. When we don't, the business stops: people can't [important activity|buy online], and customers wait. That's why I like my job. It's invisible when it works, and it's essential every single day.",
        "Let me explain what I do for you. My job is to make sure your [service|email system] works every day. My team works with [who|our suppliers] to find and fix problems before you see them. For example, last month we [example of a problem you prevented|stopped a security attack before it reached your inbox]. We also plan improvements: right now we are working on [current improvement|faster laptops for every team]. That matters because your teams can focus on their customers, not on technology. If something goes wrong, you call me, and I take ownership until it's solved.",
        "Imagine a company is a big machine with many parts. My job is to keep one important part of that machine working: [your part|the payment system]. Every day, I [main task|check that every payment goes through], and I work with [who|the finance team]. It's a bit like being [a simple comparison|a goalkeeper], because [why|people only notice me when something goes wrong]. It matters because if my part stops, [what happens|the company can't get paid]. The best moment in my job is when [what you enjoy|a big launch goes live without problems]. The most difficult moment is when [challenge|two urgent problems arrive at the same time]. But that's what makes it interesting."
      ]
    },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 150, target: 90, title: "First Take", title_pt: "Primeira tentativa (sem ensaio)" },
      { type: "gym", twisters: true },
      { type: "learn", title: "Big in practice, clear in meetings", title_pt: "Grande no treino, claro nas reuniões", cards: [
        "Many people who are hard to understand don't make wrong sounds. They make small sounds.",
        "A small mouth makes words fall together. English needs active lips, an open jaw and a moving tongue.",
        "Today you exaggerate. Optional: hold a clean pen lightly between your front teeth while you read, then read again without it. Skip the pen if your jaw hurts."
      ], cards_pt: [
        "Muitas pessoas difíceis de entender não fazem sons errados. Elas fazem sons pequenos.",
        "Uma boca pequena faz as palavras se misturarem. O inglês precisa de lábios ativos, mandíbula aberta e uma língua que se mexe.",
        "Hoje você exagera. Opcional: segure uma caneta limpa de leve entre os dentes da frente enquanto lê, depois leia de novo sem ela. Pule a caneta se a mandíbula doer."
      ], repeat: [{ cue: "Sorry, the results are a little late.", text: "Thanks for waiting. The quarterly results are ready." }] },
      { type: "repeat", title: "Weak → leader, with a big mouth", title_pt: "Fraco → líder, com a boca grande", items: [
        { cue: "Sorry, I think the quarterly results are maybe a bit better?", text: "Our quarterly results are better than expected." },
        { cue: "Sorry to bother you, can we look at the slides?", text: "Let's review the first three slides together." },
        { cue: "Sorry, but maybe we need a decision soon?", text: "We need a clear decision by Thursday." },
        { cue: "Sorry for the delay with the proposal.", text: "Thank you for your patience. The detailed proposal is ready." }
      ] },
      { type: "record", role: "read", mode: "read", script: "DAY2", seconds: 120, title: "Daily Read: big, clear mouth", title_pt: "Leitura do dia: boca grande e clara" },
      { type: "record", role: "hot", mode: "free", seconds: 150, target: 90, title: "Hot Take: move your mouth a little more", title_pt: "Improviso: mexa a boca um pouco mais" },
      { type: "line" }
    ]
  },
  {
    day: 3, title: "Finish Your Words", focus: "endings", minutes: 19,
    title_pt: "Termine suas palavras",
    summary: "The ending carries the meaning: launched, asked, next steps.",
    summary_pt: "O final carrega o sentido: launched, asked, next steps.",
    prompt: {
      text: "Give an update on last week. Use at least five past verbs. Aim for about 90 seconds.",
      text_pt: "Conte como foi a semana passada. Use pelo menos cinco verbos no passado. Tente falar cerca de 90 segundos.",
      starter: "Last week, my team ___.",
      frame: ["What we finished", "What changed", "Next steps"],
      frame_pt: ["O que terminamos", "O que mudou", "Próximos passos"],
      suggestions: ["Weekly update to your manager", "A project milestone", "A problem you fixed"],
      suggestions_pt: ["Atualização semanal para seu gestor", "Uma etapa importante de um projeto", "Um problema que você resolveu"],
      examples: [
        "Here's where we are. Last week, we finished [task|the user tests] and delivered [result|the first version] to [who|the sales team]. We also asked [who|our pilot users] for feedback, and they suggested [suggestion|a simpler menu], so we changed [what|the home screen]. On Wednesday, we tested [what|the payment flow] and fixed [number|five] issues. One risk remains: [risk|the supplier may deliver late]. To reduce it, we decided to [action|order the parts this week]. Overall, we moved [faster or slower|faster] than planned, because [reason|the team worked very well together]. The next steps are clear: first, [step one|finish the training]; second, [step two|update the user guide]; and finally, [step three|launch to all users] by [date|the end of the month]. Let me know if you need more details.",
        "Last week, we reached an important milestone. We launched [what|the new mobile app] for [number|ten thousand] users in [where|Mexico]. Before the launch, we tested [what|every screen], trained [number|forty] people, and fixed [number|twelve] issues. The launch itself started at [time|eight in the morning] and finished [on time or early|on time]. Since then, users reported [feedback|only small problems], and we improved [what|the login page]. The numbers look good: [a key number|ninety percent of users logged in on day one]. Next, we will [next step|add two new features] by [date|March], and we will share a full report with the steering committee.",
        "Last week, we had a problem with [system|the payment system]. On Monday morning, users reported [symptom|slow payments]. We analyzed the cause, contacted [who|our supplier], and found that [cause|a server was full]. We fixed it in [number|three] hours and informed all the affected teams. After that, we reviewed the process and changed [process|the way we monitor our servers], so it won't happen again. We also added [new check or alert|an alert for full servers]. In total, the problem affected [number|two thousand] users for [time|half a day]. I want to thank [who|the support team] for their support. The next step is to [next step|test the new alert next week]."
      ],
      wordBank: ["finished","launched","asked","started","decided","improved","delivered","fixed","reduced","signed"]
    },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 150, target: 90, title: "First Take", title_pt: "Primeira tentativa (sem ensaio)" },
      { type: "gym" },
      { type: "learn", title: "This is not a grammar lesson", title_pt: "Isto não é uma aula de gramática", cards: [
        "Listen: “We launch it.” / “We launched it.” One is a plan. One is done. If the ending disappears, your manager hears the wrong news.",
        "-ed has three sounds. A short /t/: asked, worked, launched. A soft /d/: planned, delivered, improved. An extra syllable ONLY after t or d: started, needed, decided.",
        "Don't add a vowel at the end: not “stop-ee,” but stop. Not “big-ee,” but big. Stop the air on the last sound."
      ], cards_pt: [
        "Ouça: “We launch it.” / “We launched it.” Um é um plano. O outro já foi feito. Se o final some, seu gestor ouve a notícia errada.",
        "O -ed tem três sons. Um /t/ curto: asked, worked, launched. Um /d/ suave: planned, delivered, improved. Uma sílaba a mais SÓ depois de t ou d: started, needed, decided.",
        "Não acrescente uma vogal no final: não “stop-i”, mas stop. Não “big-i”, mas big. Corte o ar no último som."
      ], repeat: ["Asked. Worked. Launched.", "Planned. Delivered. Improved.", "Started. Needed. Decided."] },
      { type: "repeat", title: "The Status Update Ladder: weak → leader", title_pt: "A escada da atualização: fraco → líder", items: [
        { cue: "Sorry for the delay with the report.", text: "Thanks for your patience. We finished the report and sent it." },
        { cue: "Sorry, I had to change the plan…", text: "We asked the client and changed the plan." },
        { cue: "Sorry to bother you with the numbers…", text: "Quick update: costs dropped and sales improved." },
        { cue: "Sorry we're late with the vendor decision.", text: "Thanks for waiting. We started last week and decided on the vendor." },
        { cue: "Sorry, does that make sense?", text: "These are the next steps. What questions do you have?" }
      ] },
      { type: "record", role: "read", mode: "read", script: "DAY3", seconds: 120, title: "Daily Read: finish every ending", title_pt: "Leitura do dia: termine cada final" },
      { type: "record", role: "hot", mode: "free", seconds: 150, target: 90, title: "Hot Take: finish every word", title_pt: "Improviso: termine cada palavra" },
      { type: "line" }
    ]
  },
  {
    day: 4, title: "Your Signature Sounds", focus: "sounds", minutes: 18,
    title_pt: "Seus sons-chave",
    summary: "The two sounds that make listeners work hardest, for you.",
    summary_pt: "Os dois sons que mais fazem quem ouve se esforçar, no seu caso.",
    prompt: { text: "Read your Signature Paragraph aloud.", text_pt: "Leia em voz alta o seu parágrafo de sons-chave.", frame: [], suggestions: [] },
    steps: [
      { type: "pick", title: "Choose your 2 Signature Sounds", title_pt: "Escolha seus 2 sons-chave" },
      { type: "record", role: "cold", mode: "read", script: "SIGNATURE", seconds: 90, title: "First Take: read your paragraph", title_pt: "Primeira tentativa (sem ensaio): leia seu parágrafo" },
      { type: "learn", title: "Only the sounds that change the word", title_pt: "Só os sons que mudam a palavra", cards: [
        "Every speaker has a few sounds that make listeners work harder. Usually two or three.",
        "This is not about losing your accent. It's about the few sounds that change the word."
      ], cards_pt: [
        "Todo falante tem alguns sons que fazem quem ouve se esforçar mais. Normalmente, dois ou três.",
        "Não se trata de perder o sotaque. Trata-se dos poucos sons que mudam a palavra."
      ], repeat: [] },
      { type: "sounds", title: "Practice your two sounds", title_pt: "Pratique seus dois sons" },
      { type: "duel", title: "Machine Duel", title_pt: "Duelo com a máquina" },
      { type: "record", role: "hot", mode: "read", script: "SIGNATURE", seconds: 90, title: "Hot Take: slow on your two sounds", title_pt: "Improviso: devagar nos seus dois sons" },
      { type: "line" }
    ]
  },
  {
    day: 5, title: "The Beat of English", focus: "stress", minutes: 17,
    title_pt: "O ritmo do inglês",
    summary: "One syllable is the star. The others get small.",
    summary_pt: "Uma sílaba é a estrela. As outras ficam pequenas.",
    prompt: { text: "Read the Day 1 text again.", text_pt: "Leia de novo o texto do Dia 1.", frame: [], suggestions: [] },
    steps: [
      { type: "record", role: "cold", mode: "read", script: "BASELINE", seconds: 90, title: "First Take: the Day 1 text", title_pt: "Primeira tentativa (sem ensaio): o texto do Dia 1" },
      { type: "gym" },
      { type: "learn", title: "Find the star syllable", title_pt: "Encontre a sílaba-estrela", cards: [
        "In English, every word has a star syllable: longer, louder, higher. The others become small and quick.",
        "Many languages give the small syllables more weight than English does. And if the star is in the wrong place, people may not recognize the word.",
        "Tap your knee on the star while you say each word."
      ], cards_pt: [
        "Em inglês, toda palavra tem uma sílaba-estrela: mais longa, mais alta, mais aguda. As outras ficam pequenas e rápidas.",
        "Muitas línguas dão mais peso às sílabas pequenas do que o inglês. E, se a estrela estiver no lugar errado, as pessoas podem não reconhecer a palavra.",
        "Bata no joelho na sílaba-estrela enquanto diz cada palavra."
      ], repeat: [] },
      { type: "stress", title: "Look-alike words", title_pt: "Palavras parecidas" },
      { type: "repeat", title: "Weak → leader: the star moves", title_pt: "Fraco → líder: a estrela muda de lugar", items: [
        { cue: "Sorry, the record isn't ready yet.", text: "Thanks for your patience. We'll record a new record." },
        { cue: "Sorry, I think costs could maybe go up…", text: "Let me be clear: the increase will increase our costs." },
        { cue: "Sorry to bother you, can I talk to the team?", text: "I need to talk to the team for a minute." }
      ] },
      { type: "record", role: "hot", mode: "read", script: "BASELINE", seconds: 90, title: "Hot Take: give every long word its star", title_pt: "Improviso: dê a cada palavra longa a sua estrela", compareBaseline: true },
      { type: "line" }
    ]
  },
  {
    day: 6, title: "Boss: The Clean Read", focus: "boss", minutes: 20, boss: true,
    title_pt: "Boss: A leitura limpa",
    summary: "Three rounds. Your best attempt counts. Every improvement over Day 1 is a win.",
    summary_pt: "Três rodadas. Vale a sua melhor tentativa. Cada melhora em relação ao Dia 1 é uma vitória.",
    prompt: {
      text: "Tell your manager about a recent success. Use at least five past verbs.",
      text_pt: "Conte ao seu gestor um sucesso recente. Use pelo menos cinco verbos no passado.",
      starter: "I want to share a quick win.",
      frame: ["Situation", "What we did", "Result (with a number)"],
      frame_pt: ["Situação", "O que fizemos", "Resultado (com um número)"],
      suggestions: ["A deal you closed", "A problem you solved", "A process you improved"],
      suggestions_pt: ["Um negócio que você fechou", "Um problema que você resolveu", "Um processo que você melhorou"],
      examples: [
        "I want to share a quick win. Last month, we closed a deal with [client|Nova Foods], one of the biggest companies in [industry|retail]. It started when they asked for [need|faster deliveries]. We listened carefully, visited their team, and adapted our proposal to [what you adapted|their busy season]. We delivered the final offer in [number|five] days, faster than our competitors. The result: [value|two million euros] in new business, and a three-year contract. This shows that when we listen first, we win.",
        "I want to share a quick win. For months, our [system|booking] was failing every week, and users were frustrated. We decided to stop fixing the symptoms. We investigated, collected data for [number|six] weeks, and found the real cause: [cause|an old database]. We fixed it, tested it, and explained the change to every team. The result: zero incidents in [number|ten] weeks, and the support tickets dropped by [number|forty] percent.",
        "I want to share a quick win. We redesigned our [process|hiring] process. It had [number|twelve] steps, and it took [time|three weeks] to finish. We mapped every step, removed [number|five] steps, and automated [task|the interview scheduling]. We also trained [number|thirty] colleagues. The result: we now save [number|forty] hours every month, and errors dropped by [number|sixty] percent."
      ]
    },
    steps: [
      { type: "gym", twisters: true, title: "Round 1 · Speed warm-up", title_pt: "Rodada 1 · Aquecimento de velocidade" },
      { type: "record", role: "boss-read", mode: "read", script: "BOSS", seconds: 90, title: "Round 2 · The Clean Read", title_pt: "Rodada 2 · A leitura limpa" },
      { type: "record", role: "boss-free", mode: "free", seconds: 150, target: 90, title: "Round 3 · A recent success", title_pt: "Rodada 3 · Um sucesso recente" },
      { type: "boss" }
    ]
  }
];

export function buildSignatureParagraph(keys) {
  const p = keys.map(k => SOUND_PATTERNS[k]).filter(Boolean);
  if (!p.length) return "Thanks for thinking through these three things. Please send me the sheet with these numbers.";
  return p.map(x => [x.sentence, ...(x.more || [])].join(" ")).join(" ") + " " + p.map(x => `Key words: ${x.words.join(", ")}.`).join(" ");
}
