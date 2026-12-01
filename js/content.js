// Week 1 content — "Clear Mouth". Text only; audio is spoken by the browser voice (tts.js).
// Markers in TTS text: [p] short pause, [P] power pause.

export const BASELINE_PASSAGE =
  "Thank you for waiting. This quarter, our team launched three strategic projects. We asked our clients what they valued most, and the results were clear: they want faster service and better support. Every sheet of data showed the same thing. Our colleagues are comfortable with the plan, and their feedback will determine the next steps. Next month, we will develop a new schedule, reduce costs by six percent, and visit our biggest vendors in Spain and Brazil. This is a very important change for the company. Thank you. I'm happy to share more details.";

export const BOSS_PASSAGE =
  "Thanks for waiting, everyone. Here's where we are. Last month, we launched the new platform in three markets. We asked our biggest clients for feedback, and the results were strong: they valued the faster service and the clearer reports. Costs dropped by six percent, and sales improved in Spain and Brazil. However, the industry is changing, and our colleagues think the schedule is too tight. So I want to be clear: the next steps are to review the strategy, increase our support staff, and present a detailed proposal to the executive team on Thursday. Here's what matters: we started well, and we will finish well. Thank you.";

export const MOUTH_GYM = [
  { say: "Let's wake up your mouth. [p] Sit or stand tall.", action: "Get ready", secs: 0 },
  { say: "Lip trills. Relax your lips and blow: brrrr. [p] Five seconds. Go.", action: "Lip trills ×3", secs: 15 },
  { say: "Open your jaw slowly, and close it. Ten times.", action: "Jaw open / close ×10", secs: 12 },
  { say: "Tongue circles inside your cheeks. Five each way.", action: "Tongue circles", secs: 12 },
  { say: "Big and slow. Repeat after me. [p] Ma. [p] Me. [p] Mi. [p] Mo. [p] Mu.", action: "Say: ma · me · mi · mo · mu (big)", secs: 6 },
  { say: "Now normal size. Ma, me, mi, mo, mu.", action: "Say it again, normal size", secs: 4 }
];

export const TONGUE_TWISTERS = [
  "Red lorry, yellow lorry.",
  "Unique New York, you know you need unique New York.",
  "She sells seashells by the seashore.",
  "Think through these three things.",
  "Strong strategies start with clear structure."
];

// Brazilian Portuguese pattern menu (Day 4). Each learner keeps 2.
export const SOUND_PATTERNS = {
  TH: { name: "TH (think, this)", tip: "Tongue tip lightly between your teeth. Blow air.", words: ["think","thanks","three","growth","month","this","other","together"], sentence: "Thanks for thinking through these three things.", slip: "“tink”, “fink”, “tree” for three", watch: ["think","thanks","three","growth","month","this","the","other","together","these","things","thursday","thing"] },
  IY: { name: "Short i vs long ee (ship / sheep)", tip: "Short: relaxed. Long: smile and hold it.", words: ["live","leave","fill","feel","it","eat","sheet","piece"], sentence: "Please send me the sheet with these numbers.", slip: "“ship” and “sheep” sound the same", watch: ["sheet","these","leave","feel","piece","team","need","week","clear"] },
  R: { name: "R at the start (real)", tip: "Curl the tongue back. Don't touch. No throat noise.", words: ["real","results","review","revenue","risk","rate"], sentence: "The real results are ready for review.", slip: "“heal” for real", watch: ["real","results","review","revenue","risk","reduce","ready","rate","report","reports"] },
  H: { name: "H at the start (help)", tip: "Soft air only, like fogging a mirror.", words: ["help","how","hire","handle","hope"], sentence: "How can I help you handle this?", slip: "“'elp” — the H disappears", watch: ["help","how","hire","handle","hope","happy","here's","here"] },
  L: { name: "Final L (global)", tip: "Touch the tongue tip behind your top teeth at the end.", words: ["global","goal","deal","email","model"], sentence: "Our global goal is a better deal.", slip: "“globaw”, “goaw”", watch: ["global","goal","deal","email","model","will","well","all","schedule"] },
  TD: { name: "Clean T / D (different)", tip: "The tongue taps. It doesn't slide into “ch / dj”.", words: ["different","difficult","digital","team","deadline"], sentence: "The digital team has a different deadline.", slip: "“djifferent”, “tcheam”", watch: ["different","difficult","digital","team","deadline","details","detailed","determine"] },
  MN: { name: "Final M / N (team, plan)", tip: "Close your lips on M. Tongue up on N. Finish the sound.", words: ["team","plan","on time","design"], sentence: "The team will plan the design on time.", slip: "“tea~” — the M fades", watch: ["team","plan","time","design","platform","them","then","clean"] },
  EV: { name: "No extra vowel at the end (big, meet)", tip: "Stop the air on the last sound.", words: ["meet","big","project","check","job"], sentence: "Let's meet to check the big project.", slip: "“big-ee”, “meet-chee”", watch: ["meet","big","project","check","job","asked","launched","next","biggest","work"] },
  ES: { name: "No “e” before S + consonant (strategy)", tip: "Start with a hiss: sss-trategy.", words: ["strategy","staff","stakeholder","speak","schedule"], sentence: "Our staff will speak to the stakeholders about the strategy.", slip: "“e-strategy”, “e-speak”", watch: ["strategy","strategic","staff","stakeholder","speak","schedule","spain","strong","support","started","sales"] },
  AE: { name: "Open A (bad, plan)", tip: "Drop your jaw. Wide mouth.", words: ["bad","man","sat","plan","black"], sentence: "The plan has a bad gap.", slip: "“bed” for bad", watch: ["plan","bad","fact","thanks","happy","that","have","platform","asked"] }
};

export const COGNATES = [
  { word: "comfortable", stress: "COM-fort-a-ble", note: "3 syllables: KUMF-tuh-bl" },
  { word: "interesting", stress: "IN-ter-est-ing", note: "IN-trest-ing" },
  { word: "industry", stress: "IN-dus-try", note: "not in-DUS-try" },
  { word: "category", stress: "CAT-e-go-ry", note: "not ca-te-GO-ry" },
  { word: "colleague", stress: "COL-league", note: "not co-LEAGUE" },
  { word: "determine", stress: "de-TER-mine", note: "ends “-min”, not “-mine”" },
  { word: "executive", stress: "ex-EC-u-tive", note: "not ex-e-cu-TIVE" },
  { word: "business", stress: "BUS-i-ness", note: "2 syllables: BIZ-nis" }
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
    summary: "Record your starting point. In 4 weeks you will hear the difference.",
    prompt: {
      text: "Who are you, what does your team do, and what is one thing you are proud of this year?",
      starter: "Hi, I'm ___. I work as ___ at ___.",
      frame: ["Who I am", "What my team does", "One thing I'm proud of"],
      suggestions: ["Introduce yourself at a client meeting", "Introduce yourself to a new team", "Introduce yourself at a networking event"],
      examples: [
        "Good morning, everyone. Thanks for having me. I'm {name}, {role} at {company}. My team makes sure [what your team does], every day. This year, I'm proud that we [your best result]. Today, my goal is simple: to make this project a success for you.",
        "Hi everyone, I'm {name}. I'm joining as {role}. Before this, I worked on [area] for [number] years. One thing I'm proud of this year: we [your best result]. I'm looking forward to learning how you work. My door is always open.",
        "Hi, I'm {name}. I work as {role} at {company}. In simple words, we help [who] to [do what]. This year, I'm proud that we [your best result]. And you? What are you working on at the moment?"
      ]
    },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 120, title: "Before anything else, let's hear you", baseline: "free" },
      { type: "learn", title: "Record. Review. Repeat.", cards: [
        "Great communicators are not born. They practise, and they listen to themselves.",
        "Your accent is part of who you are. You don't need to lose it. But your listener should never have to work hard to understand you.",
        "You'll review every recording in three ways: with your ears (just listen), with your eyes (later, on video), and with the text (what the machine understood)."
      ], repeat: ["Record. Review. Repeat."] },
      { type: "record", role: "read", mode: "read", script: "BASELINE", seconds: 75, title: "Read this text aloud, your way", baseline: "read" },
      { type: "rate", title: "Rate yourself (only you see this)" },
      { type: "line" }
    ]
  },
  {
    day: 2, title: "Wake Up Your Mouth", focus: "articulation", minutes: 16,
    summary: "Unclear speech is often a small mouth, not a wrong sound.",
    prompt: {
      text: "Tell me about your job in one minute: what you do, who you help, and why it matters.",
      starter: "In simple words, my job is to ___.",
      frame: ["What I do", "Who I help", "Why it matters"],
      suggestions: ["Explain your job to a new colleague", "Explain it to a client", "Explain it to someone outside your industry"],
      examples: [
        "In simple words, my job is to keep [system or service] running. I help [who] by [how]. It matters because when we do it well, nobody notices. When we don't, the business stops.",
        "My job is to make sure your [service] works every day. My team works with [who] to fix problems before you see them. That matters because your teams can focus on their customers, not on technology.",
        "Imagine a company is a big machine. My job is to keep one important part of that machine working: [your part]. I help [who]. It matters because [why]."
      ]
    },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 60, title: "Cold Take" },
      { type: "gym", twisters: true },
      { type: "learn", title: "Big in practice, clear in meetings", cards: [
        "Many people who are hard to understand don't make wrong sounds. They make small sounds.",
        "A small mouth makes words fall together. English needs active lips, an open jaw and a moving tongue.",
        "Today you exaggerate. Optional: hold a clean pen lightly between your front teeth while you read, then read again without it. Skip the pen if your jaw hurts."
      ], repeat: ["Quarterly.", "Results.", "Expected."] },
      { type: "repeat", title: "Read each sentence after the model", items: [
        "Our quarterly results are better than expected.",
        "Let's review the first three slides together.",
        "We need a clear decision by Thursday.",
        "The client asked for a detailed proposal."
      ] },
      { type: "record", role: "hot", mode: "free", seconds: 60, title: "Hot Take — move your mouth a little more" },
      { type: "line" }
    ]
  },
  {
    day: 3, title: "Finish Your Words", focus: "endings", minutes: 17,
    summary: "The ending carries the meaning: launched, asked, next steps.",
    prompt: {
      text: "Give a quick update on last week. Use at least five past verbs.",
      starter: "Last week, my team ___.",
      frame: ["What we finished", "What changed", "Next steps"],
      suggestions: ["Weekly update to your manager", "A project milestone", "A problem you fixed"],
      examples: [
        "Here's where we are. Last week, we finished [task] and delivered [result]. We also asked [who] for feedback and changed [what]. One risk: [risk]. The next steps are [step one] and [step two].",
        "Last week, we reached an important milestone. We launched [what] for [number] users. We tested [what] and fixed [number] issues. Next, we will [next step] by [date].",
        "Last week, we had a problem with [system]. We analysed the cause, contacted [who], and fixed it in [number] hours. We also changed [process], so it won't happen again."
      ],
      wordBank: ["finished","launched","asked","started","decided","improved","delivered","fixed","reduced","signed"]
    },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 60, title: "Cold Take" },
      { type: "gym" },
      { type: "learn", title: "This is not a grammar lesson", cards: [
        "Listen: “We launch it.” / “We launched it.” One is a plan. One is done. If the ending disappears, your manager hears the wrong news.",
        "-ed has three sounds. A short /t/: asked, worked, launched. A soft /d/: planned, delivered, improved. An extra syllable ONLY after t or d: started, needed, decided.",
        "Don't add a vowel at the end: not “stop-ee”, but stop. Not “big-ee”, but big. Stop the air on the last sound."
      ], repeat: ["Asked. Worked. Launched.", "Planned. Delivered. Improved.", "Started. Needed. Decided."] },
      { type: "repeat", title: "The Status Update Ladder", items: [
        "We asked the client and changed the plan.",
        "The team finished the report and sent it.",
        "Costs dropped and sales improved.",
        "We started last week and decided on the vendor.",
        "These are the next steps."
      ] },
      { type: "record", role: "hot", mode: "free", seconds: 60, title: "Hot Take — finish every word" },
      { type: "line" }
    ]
  },
  {
    day: 4, title: "Your Signature Sounds", focus: "sounds", minutes: 18,
    summary: "The two sounds that make listeners work hardest — for you.",
    prompt: { text: "Read your Signature Paragraph aloud.", frame: [], suggestions: [] },
    steps: [
      { type: "pick", title: "Choose your 2 Signature Sounds" },
      { type: "record", role: "cold", mode: "read", script: "SIGNATURE", seconds: 60, title: "Cold Take — read your paragraph" },
      { type: "learn", title: "Only the sounds that change the word", cards: [
        "Every speaker has a few sounds that make listeners work harder. Usually two or three.",
        "This is not about losing your accent. It's about the few sounds that change the word."
      ], repeat: [] },
      { type: "sounds", title: "Practise your two sounds" },
      { type: "duel", title: "Machine Duel" },
      { type: "record", role: "hot", mode: "read", script: "SIGNATURE", seconds: 60, title: "Hot Take — slow on your two sounds" },
      { type: "line" }
    ]
  },
  {
    day: 5, title: "The Beat of English", focus: "stress", minutes: 17,
    summary: "One syllable is the star. The others get small.",
    prompt: { text: "Read the Day 1 text again.", frame: [], suggestions: [] },
    steps: [
      { type: "record", role: "cold", mode: "read", script: "BASELINE", seconds: 75, title: "Cold Take — the Day 1 text" },
      { type: "gym" },
      { type: "learn", title: "Find the star syllable", cards: [
        "In English, every word has a star syllable: longer, louder, higher. The others become small and quick.",
        "Portuguese gives the small syllables more weight than English does. And if the star is in the wrong place, people may not recognise the word.",
        "Tap your knee on the star while you say each word."
      ], repeat: [] },
      { type: "stress", title: "Cognate traps" },
      { type: "repeat", title: "Noun or verb? The star moves", items: [
        "We'll record a new record.",
        "The increase will increase our costs.",
        "I need to talk to the team for a minute."
      ] },
      { type: "record", role: "hot", mode: "read", script: "BASELINE", seconds: 75, title: "Hot Take — give every long word its star", compareBaseline: true },
      { type: "line" }
    ]
  },
  {
    day: 6, title: "Boss: The Clean Read", focus: "boss", minutes: 20, boss: true,
    summary: "Three rounds. Your best attempt counts. Every improvement over Day 1 is a win.",
    prompt: {
      text: "Tell your manager about a recent success. Use at least five past verbs.",
      starter: "I want to share a quick win.",
      frame: ["Situation", "What we did", "Result (with a number)"],
      suggestions: ["A deal you closed", "A problem you solved", "A process you improved"],
      examples: [
        "I want to share a quick win. Last month, we closed a deal with [client]. We listened to their needs, adapted our proposal and delivered it in [number] days. The result: [value] in new business.",
        "I want to share a quick win. Our [system] was failing every week. We investigated, found the real cause and fixed it. The result: zero incidents in [number] weeks.",
        "I want to share a quick win. We redesigned our [process] process. We removed [number] steps and automated [task]. The result: we now save [number] hours every month."
      ]
    },
    steps: [
      { type: "gym", twisters: true, title: "Round 1 · Speed warm-up" },
      { type: "record", role: "boss-read", mode: "read", script: "BOSS", seconds: 90, title: "Round 2 · The Clean Read" },
      { type: "record", role: "boss-free", mode: "free", seconds: 60, title: "Round 3 · A recent success" },
      { type: "boss" }
    ]
  }
];

export function buildSignatureParagraph(keys) {
  const p = keys.map(k => SOUND_PATTERNS[k]).filter(Boolean);
  if (!p.length) return "Thanks for thinking through these three things. Please send me the sheet with these numbers.";
  return p.map(x => x.sentence).join(" ") + " " + p.map(x => `I'll say ${x.words.slice(0, 3).join(", ")}.`).join(" ");
}
