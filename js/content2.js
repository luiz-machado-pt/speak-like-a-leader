// Weeks 2–4. Sessions are numbered 7–24 internally; `label` is what the learner sees.
// Step types used here (see app.js): record, gym, learn, drill, listen, summary, final, line.
// Drill item checks: match | pace {lo,hi} | pause {min} | fall | rise | strong | swap {must,ban} | checks {names} | free

export const TEXTS = {
  SPEEDMAP: "Thanks for your patience with these numbers. We looked at the numbers from all regions. Most of them were stable, and the costs were in line with the plan. But São Paulo grew by eighteen percent. That's our best result in three years. The team there changed the sales process in March, and the clients noticed it quickly. So my recommendation is simple: we invest more in São Paulo.",
  BORING: "Thanks for waiting, everyone. This is the Q3 update. Sales were 4.2 million, which is 12 percent above target. The northeast region grew the most. Customer complaints went down from 300 to 180. However, delivery times are still a problem. On average, orders take nine days. Our competitors deliver in five. If we don't fix this, we will lose clients next year. My recommendation is to invest in a second warehouse in Recife. The cost is 800 thousand, and we can recover it in eighteen months. I need a decision from this team by the end of October. Thank you.",
  THOUGHT: "Last quarter / we lost two big clients. // The reason / was delivery time. // So this quarter / we're changing the process. // Starting in January, / every order / will ship in three days. // That's the commitment / I'm making today.",
  DOJO: "Thanks for joining. Here's the update on the new platform. We finished the testing phase last week, and the results were good. Users completed ninety percent of the tasks without help. The next step is the training plan, and then the launch in March. The budget is on track, and the main risk is the data migration. To reduce it, we will run two extra test cycles in February.",
  BORING_END: "My recommendation is to invest in a second warehouse in Recife. I need a decision by the end of October.",
  HOOK_TOPIC: "why we need a new CRM system",
  TALK_PROMPT: "Give a 3-minute leader talk on a real topic: open the room, make a recommendation with a reason and an example, keep the floor if someone interrupts, and close with a clear call to action."
};

export const DECKS = {
  BUZZER: ["Your team's biggest challenge", "A tool you use every day", "Your last project", "The best manager you've had", "A mistake you learned from", "How to improve meetings", "Your city for a visitor", "A trend in your industry", "Your goal this year"],
  PREP: ["Should we work from home on Fridays?", "Should we raise our prices?", "What's the best tool your team uses?", "What's the most important skill for your job?", "Should meetings have no laptops?", "What should your company stop doing?", "Should we hire or outsource?", "Is AI good or bad for your team?"],
  OPENER: ["Weekly team meeting: decide holiday coverage, 20 minutes", "Client kick-off: agree the project scope, 45 minutes", "Monthly review: approve the budget, 30 minutes", "Project retro: choose two improvements, 25 minutes"],
  HOTSEAT: ["Why is your project two weeks late?", "Why should we approve your budget request?", "I'm not convinced by your numbers.", "What's the biggest risk in your plan?", "A client complained about your team. What happened?", "What would you do differently next time?", "Give me one reason not to cancel this project.", "Can you give me an exact date?", "Your team seems tired. Is everything okay?"],
  SAYNO: ["Can you take on the new client project too? We need it by Friday.", "Can you join every steering meeting from now on?", "Can your team deliver the report two weeks earlier?"],
  QA: ["How much will this cost?", "What happens if we do nothing?", "Who will own this?", "Why now, and not next year?"],
  FINALQ: ["What's the biggest risk in what you just proposed?", "If you had half the budget, what would you do?", "Why should we trust this plan?", "What do you need from me this week?"]
};

export const LINES2 = {
  7: "Let me walk you through this.", 8: "Good question. [p] Here's how I see it.", 9: "Let's begin.", 10: "My recommendation is simple.", 11: "The key point is this.",
  13: "Do you have two minutes?", 14: "I recommend we move forward.", 15: "What questions do you have?", 16: "The short answer is yes.", 17: "Let me finish this point, and then I'd love your view.",
  19: "The goal today is to agree on the next steps.", 20: "Let's park that and come back to it.", 21: "To confirm: you own this by Friday.", 22: "Before your questions, one thing to remember.", 23: "Here's what I need from you."
};

const ex = (...a) => a;

export const WEEKS234 = [
  // ======================= WEEK 2 · THE MUSIC =======================
  { day: 7, week: 2, label: "Day 6", title: "Pace: Speed Is a Steering Wheel", focus: "pace", minutes: 18,
    summary: "Slow down for what matters. Normal speed for background.",
    prompt: { text: "Explain one number from your job that matters, and why. Slow down on the number. Aim for about 60–90 seconds.", starter: "There's one number I want you to remember: ___.",
      frame: ["Context", "The number (slow)", "What it means for us"],
      suggestions: ["A sales or revenue number", "A customer number (complaints, satisfaction)", "A time number (deadline, days saved)"],
      examples: ex(
        "Let me walk you through one number. Every month, our team handles around [number|five hundred] requests from [who|our customers]. Most of them are routine. But there's one number I want you to remember: [your key number|ninety-two percent]. [What it measures|It's the share of requests we solve on the first contact]. That's [higher or lower|higher] than last year, because [reason|we trained the whole team]. For us, it means [impact|fewer calls and happier customers]. So my message is simple: if we keep this number where it is, [benefit|our customers stay with us].",
        "Our clients tell us many things, but one number tells the real story. Our satisfaction score is [number|eighty-seven] percent. Last year it was [number|seventy-five] percent. The difference came from [what you changed|a weekly call with each client]. Behind that number there are [number|two hundred] clients who now [benefit|recommend us to others]. So my recommendation is to keep investing in [area|customer success].",
        "Here's a number that matters for our deadline: [number|ten] days. That's how long it takes today to [process|approve a new supplier]. Our goal is [number|three] days by [date|June]. Every day we save means [benefit|we start projects sooner]. So the next step is [action|to remove two approval steps].") },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 150, target: 75, title: "Cold Take" },
      { type: "learn", title: "Three speeds", cards: [
        "When people are nervous, they speak fast. When people are leaders, they choose their speed.",
        "Fast says: this is background. Slow says: listen, this matters. When you change your speed, you change where people put their attention.",
        "Three speeds: slow (100–120 words per minute) for key numbers and decisions; normal (130–150) for explanation; a bit faster (about 160) for quick lists. The easiest way to slow down: shorter sentences."
      ], repeat: ["This is background.", "But this. [P] Is what matters."] },
      { type: "drill", title: "Speed control", intro: "Say each line at the speed shown. The app measures your words per minute.", reps: 2, items: [
        { cue: "Sorry, so, um, we looked at all the numbers and, I think, most were stable?", text: "We looked at the numbers from all regions, and most of them were stable.", tag: "Normal: 130–150", check: { type: "pace", lo: 125, hi: 165 } },
        { cue: "Sorry, I just wanted to say São Paulo grew a little bit.", text: "But São Paulo grew by eighteen percent.", tag: "Slow: 100–120", check: { type: "pace", lo: 80, hi: 125 } },
        { cue: "Sorry for the long story, but the team changed the process…", text: "The team changed the sales process in March, and the clients noticed it quickly.", tag: "Normal: 130–150", check: { type: "pace", lo: 125, hi: 165 } },
        { cue: "So maybe we could kind of invest more there, if that's okay?", text: "So my recommendation is simple: we invest more in São Paulo.", tag: "Slow: 100–120", check: { type: "pace", lo: 80, hi: 125 } }
      ] },
      { type: "record", role: "read", mode: "read", script: "SPEEDMAP", seconds: 90, title: "Daily Read — the Speed Map", note: "Read the first part at normal speed. Slow down from “But São Paulo…” and on the last sentence." },
      { type: "record", role: "hot", mode: "free", seconds: 150, target: 75, title: "Hot Take — slow down on the number" },
      { type: "line" }
    ] },
  { day: 8, week: 2, label: "Day 7", title: "The Power Pause", focus: "pause", minutes: 18,
    summary: "Replace fillers with silence. Pause before and after what matters.",
    prompt: { text: "Pick a topic card and speak for 60 seconds. No fillers: when you need time, pause silently.", starter: "Good question. Here's how I see it.",
      frame: ["Point", "Example", "Point again"], suggestions: [], cards: "BUZZER" },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 90, target: 60, title: "Filler Buzzer · Round 1", cards: "BUZZER", buzzer: true },
      { type: "learn", title: "Two kinds of pause", cards: [
        "A hesitation pause happens in the middle of a phrase, while you search for a word: “We need to… uh… improve the…”. It sounds unsure.",
        "A power pause happens on purpose, before or after something important: “We need one thing. [pause] Speed.” It sounds confident, and your listener uses it to think.",
        "Many Brazilian professionals carry “né”, “tipo” and “então” into English. Fillers feel like they hide the silence. They don't: they show it. Silence is your microphone.",
        "When you need time, use a Thinking Chunk instead of a filler: “Good question. Here's how I see it.” · “Let me think about that for a second.” · “There are two parts to this.”"
      ], repeat: ["Good question. [p] Here's how I see it.", "Let me think about that for a second.", "There are two parts to this."] },
      { type: "drill", title: "Power pauses", intro: "Pause where you see “/”. The app counts your pauses.", reps: 2, items: [
        { cue: "Sorry, revenue grew, um, I think twelve percent?", text: "Revenue grew by / twelve percent.", check: { type: "pause", min: 1 } },
        { cue: "Sorry, we maybe need more speed?", text: "We need one thing. / Speed.", check: { type: "pause", min: 1 } },
        { cue: "Sorry, we're launching in March, if that's okay?", text: "We're launching in March. / And we're ready.", check: { type: "pause", min: 1 } },
        { cue: "Sorry, it's your decision, but maybe option B?", text: "The decision / is yours. / I recommend option B.", check: { type: "pause", min: 2 } }
      ] },
      { type: "record", role: "hot", mode: "free", seconds: 90, target: 60, title: "Filler Buzzer · Round 2 (same card)", cards: "BUZZER", buzzer: true, sameCardAs: "cold" },
      { type: "line" }
    ] },
  { day: 9, week: 2, label: "Day 8", title: "Volume: Own the Space", focus: "volume", minutes: 17,
    summary: "Loud enough to be followed. Strong to the last word.",
    prompt: { text: "Open a meeting: welcome people, say the purpose, list the topics, and start. Aim for about 60 seconds.", starter: "Good morning, everyone. Let's begin.",
      frame: ["Welcome", "Purpose", "Topics and time"],
      suggestions: ["Weekly team meeting", "Client kick-off meeting", "Project review"],
      examples: ex(
        "Good morning, everyone, and thanks for being here. The purpose of today's meeting is to [purpose|choose our new supplier]. We have [number|three] topics and [number|thirty] minutes. First, [topic one|the costs]. Second, [topic two|the risks]. And finally, [topic three|the timeline]. At the end, I want us to leave with [decision or outcome|one clear decision]. Let's begin.",
        "Good afternoon, and welcome. Thank you for joining this kick-off. Today, we want to agree on [scope|the project scope], meet the team, and plan the next [number|six] weeks. We have one hour. I'll start with the goals, then [name|Maria] will present the timeline, and we'll finish with questions. Let's begin.",
        "Hi everyone, thanks for joining. This is our [monthly|monthly] review of [project|the website project]. Three topics today: results, risks and next steps. We have thirty minutes, so I'll keep my part short. The key decision today is [decision|the launch date]. Let's begin.") },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 120, target: 60, title: "Cold Take" },
      { type: "learn", title: "Projection is not shouting", cards: [
        "If people cannot hear you, nothing else matters. Many second-language speakers get quieter when unsure. The listener hears: “I'm not sure either.”",
        "Projection: breathe from the belly and send your voice to the person furthest away. Video call: speak as if across a table. Meeting room: talk to the back wall.",
        "Watch your endings. In English the important word is often the last one. If your voice fades, the message disappears."
      ], repeat: ["Our priority this quarter is customer retention."] },
      { type: "drill", title: "Strong endings", intro: "Push a little air into the last word. The app checks that your ending stays strong.", reps: 2, items: [
        { cue: "Sorry, could we maybe decide today?", text: "We need a decision today.", check: { type: "strong" } },
        { cue: "Sorry, the deadline is, um, Friday?", text: "The deadline is Friday.", check: { type: "strong" } },
        { cue: "Sorry, I think this is kind of a priority?", text: "This is our priority.", check: { type: "strong" } },
        { cue: "Sorry, costs went down a little?", text: "Costs went down.", check: { type: "strong" } },
        { cue: "Sorry, should we maybe start?", text: "Let's begin.", check: { type: "strong" } }
      ] },
      { type: "record", role: "hot", mode: "free", seconds: 120, target: 60, title: "Hot Take — strong to the last word" },
      { type: "line" }
    ] },
  { day: 10, week: 2, label: "Day 9", title: "Pitch: End Down, Sound Sure", focus: "pitch", minutes: 18,
    summary: "Statements and recommendations go down at the end. Yes/no questions go up.",
    prompt: { text: "Give a recommendation to your manager: what should your team do next quarter, and why? End every statement down. Aim for 60–90 seconds.", starter: "My recommendation is ___.",
      frame: ["Recommendation ↘", "Two reasons", "Next step ↘"],
      suggestions: ["Hire a new person", "Buy a new tool", "Change a process"],
      examples: ex(
        "My recommendation is to hire one more [role|data analyst] next quarter. There are two reasons. First, our team is handling [number|thirty] percent more requests than last year. Second, [project|the new reporting tool] depends on skills we don't have today. If we hire in [month|March], the person will be ready before [event|the busy season]. The next step is to approve the budget this month.",
        "My recommendation is to buy [tool|a scheduling tool]. Today, we spend about [number|ten] hours a week on [manual task|booking meetings]. With [tool|this tool], we can automate most of it. The cost is [amount|five thousand euros] per year, and we save that in [number|six] months. I suggest a pilot with [team|the sales team] in [month|April].",
        "My recommendation is to change how we [process|approve expenses]. Today it takes [number|seven] steps and [number|ten] days. Two problems: errors and delays. I propose [change|one online form with one approval]. We can start with one team, measure for a month, and then decide.") },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 150, target: 75, title: "Cold Take" },
      { type: "learn", title: "Which way does it go?", cards: [
        "Listen: “We should launch in March?” (up) / “We should launch in March.” (down). Same words. The first asks for permission. The second gives direction.",
        "Statements and recommendations: down. Wh-questions (what, when, why): down. Yes/no questions: up. Lists: up, up, and down on the last item.",
        "Brazilian Portuguese often marks questions with melody alone. In English business, a statement that rises sounds unsure. Leaders end recommendations down: not angry, just finished."
      ], repeat: ["We should launch in March.", "Can we meet on Friday?"] },
      { type: "drill", title: "Down or up?", intro: "The arrow shows the target. The app detects your final melody.", reps: 2, items: [
        { cue: "Sorry, maybe option B?", text: "I recommend option B.", tag: "↘ down", check: { type: "fall" } },
        { cue: "Sorry to ask, but when is the timeline?", text: "What's the timeline?", tag: "↘ down", check: { type: "fall" } },
        { cue: "Sorry to bother you, any chance we could meet Friday?", text: "Can we meet on Friday?", tag: "↗ up", check: { type: "rise" } },
        { cue: "Sorry, there are a few priorities, I guess…", text: "We have three priorities: speed, quality, and cost.", tag: "↘ down at the end", check: { type: "fall" } },
        { cue: "Sorry, this could maybe be an opportunity?", text: "This is our biggest opportunity.", tag: "↘ down", check: { type: "fall" } }
      ] },
      { type: "record", role: "hot", mode: "free", seconds: 150, target: 75, title: "Hot Take — end every statement down" },
      { type: "line" }
    ] },
  { day: 11, week: 2, label: "Day 10", title: "Emphasis: Make One Word the Hero", focus: "emphasis", minutes: 18,
    summary: "One key word per idea: longer, louder, higher. Then a small pause.",
    prompt: { text: "Explain a problem and its real cause. Use one contrast sentence: “The problem isn't X. It's Y.” Aim for 60–90 seconds.", starter: "The problem isn't ___. It's ___.",
      frame: ["Problem", "Real cause (hero word)", "Fix"],
      suggestions: ["A project delay", "An unhappy client", "Low team motivation"],
      examples: ex(
        "Our project is three weeks late. Many people think the problem is the vendor. The problem isn't the vendor. It's our approval process. Every change needs [number|five] signatures, and each one takes [number|three] days. So the fix is simple: one owner, one approval, one day.",
        "One of our biggest clients is unhappy. The problem isn't the price. It's communication. They told us they only hear from us when something goes wrong. So from next week, [name|David] will send a short update every Friday.",
        "Our team feels tired. The problem isn't the workload. It's the interruptions. We counted [number|forty] urgent requests last week. So we'll create one daily slot for urgent topics and protect the rest of the day.") },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 150, target: 75, title: "Cold Take" },
      { type: "learn", title: "Move the star", cards: [
        "Every sentence has a star word. Move the star and you change the meaning. Put the star nowhere, and nothing sounds important.",
        "“I didn't say we cut the BUDGET” means we cut something else. “I didn't say WE cut the budget” means another team cut it.",
        "The app measures your hero word from three signals: higher pitch, more volume and a longer word. Exaggerate in practice.",
        "Contrast: “The problem isn't the PRICE. It's the DELIVERY.” The two contrasted words carry the meaning."
      ], repeat: [] },
      { type: "drill", title: "One sentence, six meanings", intro: "Stress the word in CAPITALS: longer, louder, higher. The app shows which word sounded strongest.", reps: 1, items: [
        { text: "I didn't say we cut the BUDGET.", tag: "We cut something else", check: { type: "emphasis" } },
        { text: "I didn't say WE cut the budget.", tag: "Another team cut it", check: { type: "emphasis" } },
        { text: "I DIDN'T say we cut the budget.", tag: "I deny it", check: { type: "emphasis" } },
        { text: "I didn't SAY we cut the budget.", tag: "Maybe I suggested it", check: { type: "emphasis" } },
        { text: "We need more TIME, not more PEOPLE.", tag: "Contrast", check: { type: "emphasis" } },
        { text: "The problem isn't the PRICE. It's the DELIVERY.", tag: "Contrast", check: { type: "emphasis" } }
      ] },
      { type: "record", role: "read", mode: "read", script: "THOUGHT", seconds: 75, title: "Daily Read — thought groups", note: "Small pause at “/”, longer pause at “//”. Stress the last important word in each group." },
      { type: "record", role: "hot", mode: "free", seconds: 150, target: 75, title: "Hot Take — make the cause the hero" },
      { type: "line" }
    ] },
  { day: 12, week: 2, label: "Boss", boss: true, title: "Boss: The Monotone Rescue", focus: "boss2", minutes: 20,
    summary: "A colleague wrote the most boring update in company history. Make people listen.",
    prompt: { text: "Say the last two sentences with the intention shown.", frame: [], suggestions: [] },
    steps: [
      { type: "record", role: "boss-cold", mode: "read", script: "BORING", seconds: 120, title: "Round 1 · Cold Read (no preparation)" },
      { type: "listen", title: "Coach listen", note: "Listen once. Notice the slow zones, the pauses, and the falling endings.", script: "BORING", slow: true },
      { type: "record", role: "boss-hot", mode: "read", script: "BORING", seconds: 120, title: "Round 2 · Hot Delivery — use all five tools" },
      { type: "drill", title: "Round 3 · Three intentions", intro: "Same words, three intentions. Listen back: do they sound different?", reps: 1, items: [
        { text: "{{BORING_END}}", tag: "Celebrate: like great news", check: { type: "free" } },
        { text: "{{BORING_END}}", tag: "Warn: serious, slower, lower", check: { type: "free" } },
        { text: "{{BORING_END}}", tag: "Reassure: calm, warm, steady", check: { type: "free" } }
      ] },
      { type: "summary", title: "Your stars", rank: "Voice", rules: [
        { label: "Pace 120–150 words per minute", role: "boss-hot", test: (m) => m.wpm >= 120 && m.wpm <= 150, show: (m) => `${m.wpm} wpm` },
        { label: "Fillers: 2 or fewer per minute", role: "boss-hot", test: (m) => m.fillersPerMin <= 2, show: (m) => `${m.fillersPerMin}/min` },
        { label: "Strong endings: 70% or more", role: "boss-hot", test: (m) => (m.vm?.strongEnds ?? 0) >= 70, show: (m) => `${m.vm?.strongEnds ?? "–"}%` },
        { label: "Falling endings: 80% or more", role: "boss-hot", test: (m) => (m.vm?.falling ?? 0) >= 80, show: (m) => `${m.vm?.falling ?? "–"}%` },
        { label: "Melody: wider than your Cold Read", role: "boss-hot", vs: "boss-cold", test: (m, c) => (m.vm?.melody ?? 0) > (c?.vm?.melody ?? 99), show: (m, c) => `${c?.vm?.melody ?? "–"} → ${m.vm?.melody ?? "–"} semitones` }
      ] }
    ] },

  // ======================= WEEK 3 · LEADER LANGUAGE =======================
  { day: 13, week: 3, label: "Day 11", title: "Thanks, Not Sorry", focus: "sorry", minutes: 17,
    summary: "Replace shrinking apologies with gratitude. Apologise properly when it's real.",
    prompt: { text: "You arrive 5 minutes late to a client meeting. Open the meeting without a shrinking “sorry”. Aim for about 45–60 seconds.", starter: "Thanks for waiting, everyone.",
      frame: ["Thanks", "Purpose", "First topic"],
      suggestions: ["Traffic, 5 minutes late", "Your previous meeting ran over", "Tech problem on a video call"],
      examples: ex(
        "Thanks for waiting, everyone, and thank you for your patience. Let's make the most of our time. The purpose of today is to [purpose|agree on the launch plan]. I suggest we start with [topic one|the budget], then [topic two|the timeline]. [Name|Maria], can you give us a quick update on [topic|the testing]?",
        "Thank you for waiting. My previous meeting ran over, so I'll keep this focused. We have [number|twenty] minutes, and one goal: [goal|a decision on the budget]. Let's start with the most important point: [point|the cost of the delay].",
        "Thanks for your patience while we fixed the connection. Can everyone hear me well? Great. Today we want to [goal|review the first results]. I'll share my screen in a moment. First, a quick summary of where we are: [summary|we are on time and on budget].") },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 120, target: 50, title: "Cold Take", checks: ["noSorry"] },
      { type: "learn", title: "The four sorries", cards: [
        "Existence sorry (sorry to bother you, sorry for my English): remove it. Say “Do you have two minutes?” or simply speak.",
        "Small-delay sorry (sorry I'm late, sorry for the slow reply): switch to thanks. “Thanks for waiting.” “Thank you for your patience.”",
        "Real-mistake apology: own it and fix it, short and calm. “I sent the wrong file. That's on me. The correct one is in your inbox now.”",
        "Empathy sorry: keep it. “I'm sorry to hear that. How can I help?” It builds trust."
      ], repeat: ["Thanks for waiting.", "Do you have two minutes?", "I made a mistake. Here's the fix."] },
      { type: "drill", title: "Sorry Swap", intro: "Read the weak version. Say the leader version out loud, in your own words.", reps: 1, swap: true, items: [
        { cue: "Sorry I'm late.", text: "Thanks for waiting.", check: { type: "swap", must: [["thank", "wait"], ["thank", "patience"]], ban: ["sorry"] } },
        { cue: "Sorry for the delay.", text: "Thank you for your patience.", check: { type: "swap", must: [["thank", "patience"], ["thank", "wait"]], ban: ["sorry"] } },
        { cue: "Sorry to bother you…", text: "Do you have two minutes?", check: { type: "swap", must: [["do", "you", "have"], ["minute"]], ban: ["sorry", "bother"] } },
        { cue: "Sorry, can I ask something?", text: "Quick question: …", check: { type: "swap", must: [["question"]], ban: ["sorry"] } },
        { cue: "Sorry to interrupt…", text: "Can I add something here?", check: { type: "swap", must: [["add"], ["build", "on"], ["one", "point"]], ban: ["sorry"] } },
        { cue: "Sorry for the long message.", text: "Thanks for reading. Key point first: …", check: { type: "swap", must: [["thank"], ["key", "point"]], ban: ["sorry"] } },
        { cue: "Sorry, I made a mistake… I'm so sorry…", text: "I made a mistake. Here's the fix.", check: { type: "swap", must: [["mistake", "fix"], ["on", "me"]], ban: ["so sorry"] } },
        { cue: "A client says their week was terrible.", text: "I'm sorry to hear that. How can I help?", check: { type: "swap", must: [["sorry", "hear"]], ban: [] } }
      ] },
      { type: "record", role: "hot", mode: "free", seconds: 120, target: 50, title: "Hot Take — gratitude, not apology", checks: ["noSorry"] },
      { type: "line" }
    ] },
  { day: 14, week: 3, label: "Day 12", title: "Kill the Hedge, Keep the Honesty", focus: "hedge", minutes: 17,
    summary: "Remove unnecessary hedges. Say your level of certainty clearly, once.",
    prompt: { text: "Give your opinion on a work decision. Use the certainty scale: high, medium or low. Aim for 60–90 seconds.", starter: "My view is ___.",
      frame: ["View (certainty)", "Reason", "Next step"],
      suggestions: ["Should your team use a new tool?", "Should meetings be shorter?", "Should you hire or outsource?"],
      examples: ex(
        "My view is that we should move to [tool|a shared project board]. I'm confident about this, because [reason|everyone can see the status in real time]. Based on our pilot, the team saved [number|five] hours a week. There is one risk: [risk|some people may not use it]. To reduce it, I recommend [action|a short training for each team]. The next step is a decision by [date|Friday].",
        "I recommend we cut our weekly meeting from 60 to 30 minutes. The data shows that most decisions happen in the first half hour. My best estimate is that we save [number|forty] hours a month across the team. Let's try it for four weeks and review.",
        "On hiring versus outsourcing, my honest answer is: I don't know yet. I'll compare both options and reply by [day|Friday]. What I can say today is that [fact|outsourcing is faster to start], and that's an important factor.") },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 150, target: 75, title: "Cold Take", checks: ["noHedge"] },
      { type: "learn", title: "The certainty scale", cards: [
        "Hedges feel polite. But too many sound like “I don't believe my own idea.” Leaders are not always certain. They are clear about how certain they are.",
        "High: “I recommend… I'm confident that… The data shows…” · Medium: “My view is… Based on what we know… My best estimate is…” · Low: “I don't know yet. I'll find out and reply by Thursday.”",
        "The small-word bin: just, a little, kind of, sort of, I guess, maybe. “I just wanted to check” → “I'm checking on…”. “It's a little bit late” → “It's two days late.”"
      ], repeat: ["I recommend we move forward.", "My best estimate is two weeks.", "I don't know yet. I'll find out by Thursday."] },
      { type: "drill", title: "Hedge Hunter", intro: "Listen to the weak version, then say it clean, in your own words. Target: zero hedges.", reps: 1, swap: true, items: [
        { cue: "Hi team, I just wanted to maybe share a little idea. I think we could kind of move the launch, if that's okay?", text: "Hi team, I have an idea. I recommend we move the launch two weeks.", check: { type: "checks", names: ["noHedge"] } },
        { cue: "I guess it's probably better for the client, right?", text: "It's better for the client, because they need more training time.", check: { type: "checks", names: ["noHedge"] } },
        { cue: "I'm not sure, but I think it could sort of help with the costs.", text: "Based on the data, it will reduce costs by about five percent.", check: { type: "checks", names: ["noHedge"] } },
        { cue: "Maybe we could kind of hire someone, if possible?", text: "My view is that we need one more person on the team.", check: { type: "checks", names: ["noHedge"] } }
      ] },
      { type: "record", role: "hot", mode: "free", seconds: 150, target: 75, title: "Hot Take — zero hedges", checks: ["noHedge"] },
      { type: "line" }
    ] },
  { day: 15, week: 3, label: "Day 13", title: "Commit and Invite", focus: "commit", minutes: 17,
    summary: "Who + What + When. Then: “What questions do you have?”",
    prompt: { text: "Your manager asks you for a report. Reply with a clear commitment, then invite questions. Aim for 45–60 seconds.", starter: "Yes, I'll ___ by ___.",
      frame: ["Commitment", "What you need", "Invite questions"],
      suggestions: ["Your manager asks for a report", "A client asks for a proposal", "A colleague asks for help with data"],
      examples: ex(
        "Yes, I'll send you the report by Thursday at three. It will include [content|the costs and the main risks]. To finish it, I need [input|the sales numbers] from [who|the finance team] by Wednesday. If anything changes, I'll tell you on Wednesday morning. What questions do you have?",
        "Thank you for the request. We'll send you the proposal on [date|Monday]. [Name|David] will prepare the pricing, and I'll review the scope with you on [day|Wednesday]. What questions do you have before we start?",
        "Happy to help. I'll pull the sales data for the last six months and share it with you tomorrow by noon. Which format works best for you?") },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 120, target: 50, title: "Cold Take", checks: ["commit"] },
      { type: "learn", title: "The commitment formula", cards: [
        "“I'll try” is not a plan. “I'll send it by Friday at noon” is a plan. Who + What + When.",
        "Don't ask “Does that make sense?” (it sounds like: I'm not sure I explained well). Ask “What questions do you have?” (it sounds like: I'm ready).",
        "“No problem” is fine with friends. “Happy to help” sounds more senior. Replace “…, right?” and “…, né?” with a statement and a confident pause."
      ], repeat: ["I'll send the revised budget by Thursday at three.", "What questions do you have?", "Happy to help."] },
      { type: "drill", title: "Commitment Builder", intro: "Turn each vague promise into a real commitment: who, what, when.", reps: 1, swap: true, items: [
        { cue: "I'll look into it.", text: "I'll check the numbers and reply by Friday.", check: { type: "checks", names: ["commit"] } },
        { cue: "I'll try to finish soon.", text: "I'll finish the draft by Wednesday at noon.", check: { type: "checks", names: ["commit"] } },
        { cue: "Hopefully we'll have it next week.", text: "We'll deliver it on Tuesday.", check: { type: "checks", names: ["commit"] } },
        { cue: "Someone will call the client.", text: "Ana will call the client tomorrow morning.", check: { type: "checks", names: ["commit"] } },
        { cue: "Does that make sense?", text: "What questions do you have?", check: { type: "swap", must: [["what", "questions"]], ban: ["make sense"] } },
        { cue: "No problem!", text: "Happy to help.", check: { type: "swap", must: [["happy"], ["pleasure"]], ban: ["no problem"] } }
      ] },
      { type: "record", role: "hot", mode: "free", seconds: 120, target: 50, title: "Hot Take — who, what, when", checks: ["commit"] },
      { type: "line" }
    ] },
  { day: 16, week: 3, label: "Day 14", title: "Structure = Confidence", focus: "structure", minutes: 18,
    summary: "Point first. Point, Reason, Example, Point.",
    prompt: { text: "Answer the question on your card with PREP: Point, Reason, Example, Point. 15 seconds to think, then about 60 seconds.", starter: "My view is ___, because ___.",
      frame: ["Point", "Reason · Example", "Point again"], suggestions: [], cards: "PREP" },
    steps: [
      { type: "learn", title: "Three frames to memorise", cards: [
        "Why do people get lost? Usually not your English: the order. In business English, the point comes first.",
        "BLUF (Bottom Line Up Front): conclusion, then detail. “The short answer is… Here's the detail.”",
        "PREP: Point, Reason, Example, Point. “My view is… because… For example… So…”",
        "Rule of three: “Three things. First… Second… Finally…” When you know your structure, you hesitate less. The frame thinks for you."
      ], repeat: ["The short answer is yes.", "Three things. First, speed. Second, quality. Finally, cost."] },
      { type: "record", role: "cold", mode: "free", seconds: 90, target: 60, title: "PREP Roulette · Round 1", cards: "PREP", prep: 15, checks: ["prep"] },
      { type: "record", role: "hot", mode: "free", seconds: 90, target: 60, title: "PREP Roulette · Round 2 (same card, better structure)", cards: "PREP", sameCardAs: "cold", prep: 15, checks: ["prep"] },
      { type: "record", role: "read", mode: "free", seconds: 90, target: 60, title: "PREP Roulette · Bonus card", cards: "PREP", prep: 15, checks: ["prep"] },
      { type: "line" }
    ] },
  { day: 17, week: 3, label: "Day 15", title: "Disagree, Say No, Hold the Floor", focus: "disagree", minutes: 19,
    summary: "Disagree with respect. Say no with an alternative. Keep the floor, calmly.",
    prompt: { text: "A colleague asks you to take on an extra project this week. Say no, with a reason and an alternative. Aim for 45–60 seconds.", starter: "I can't take that on this week.",
      frame: ["No", "Reason", "Alternative"],
      suggestions: ["An extra project this week", "An impossible deadline", "A meeting you don't need to attend"],
      examples: ex(
        "Thanks for thinking of me. I can't take that on this week, because I'm leading the client launch on Thursday. What I can do is start on Monday. Another option: [name|Maria] has capacity now, and I can brief her today. Which works better for you?",
        "I understand why the deadline matters. Friday doesn't work for us: the testing alone takes four days. We can deliver the first part by Friday and the rest next Wednesday. If that works, I'll confirm the plan today.",
        "Thanks for the invitation. I won't join this meeting, because the topic is covered by [name|David]. I'll read the notes and send my input by tomorrow. If you need a decision from me, put it in the agenda and I'll join for that part.") },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 120, target: 50, title: "Cold Take", checks: ["sayNo"] },
      { type: "learn", title: "Three tough moments", cards: [
        "Disagree: acknowledge, your view, why. “I see your point about cost. I see it differently, though. Here's why…” Avoid “With all due respect” and “Yes, but…”.",
        "Say no: no + reason + alternative. “I can't take that on this week. I'm leading the launch. I can start Monday, or Pedro may have time now.”",
        "Hold the floor: “Let me finish this point, and then I'd love your view.” Keep your volume, don't speed up, end down. Then really give the floor back.",
        "In many cultures, Brazil included, people avoid a direct no to protect the relationship. In international business, a clear no with an alternative is professional, and your voice can stay warm."
      ], repeat: ["I see it differently. Here's why.", "Let me finish this point, and then I'd love your view.", "Can I add something here?"] },
      { type: "record", role: "dojo", mode: "read", script: "DOJO", seconds: 90, title: "Interruption Dojo", note: "Read the update aloud. Someone will interrupt you. Hold the floor, finish your point, then answer.",
        interrupt: { at: 12, lines: ["But wait, isn't that too expensive?", "Sorry, can I just say something?", "Hold on, are you sure about March?"] }, checks: ["hold"] },
      { type: "record", role: "hot", mode: "free", seconds: 120, target: 50, title: "Hot Take — no, reason, alternative", checks: ["sayNo"] },
      { type: "line" }
    ] },
  { day: 18, week: 3, label: "Boss", boss: true, title: "Boss: The Hot Seat", focus: "boss3", minutes: 20,
    summary: "Quarterly review. The leadership team has questions, and they are not easy.",
    prompt: { text: "Answer the Director's question with PREP. 15 seconds to think, up to 60 seconds to answer.", frame: ["Point", "Reason · Example", "Point again"], suggestions: [] },
    steps: [
      { type: "record", role: "hs1", mode: "free", seconds: 75, target: 45, title: "Question 1", ask: "HOTSEAT", askIndex: 0, prep: 15, checks: ["prep"] },
      { type: "record", role: "hs2", mode: "free", seconds: 75, target: 45, title: "Question 2", ask: "HOTSEAT", askIndex: 1, prep: 15, checks: ["prep"] },
      { type: "record", role: "hs3", mode: "free", seconds: 75, target: 45, title: "Question 3", ask: "HOTSEAT", askIndex: 2, prep: 15, checks: ["prep"] },
      { type: "record", role: "hs4", mode: "free", seconds: 75, target: 45, title: "Question 4", ask: "HOTSEAT", askIndex: 3, prep: 15, checks: ["prep"] },
      { type: "record", role: "hs5", mode: "free", seconds: 75, target: 45, title: "Question 5 · Say no", ask: "SAYNO", askIndex: 0, prep: 15, checks: ["sayNo"] },
      { type: "summary", title: "Your stars", rank: "Presence", rules: [
        { label: "Power Language: 90 or more (average)", roles: ["hs1", "hs2", "hs3", "hs4", "hs5"], agg: (ms) => Math.round(ms.reduce((a, m) => a + (m.power ?? 0), 0) / (ms.length || 1)), test: (v) => v >= 90, show: (v) => `${v}` },
        { label: "Point first in 4 of 5 answers", roles: ["hs1", "hs2", "hs3", "hs4", "hs5"], agg: (ms) => ms.filter((m) => m.checks?.find((c) => c.label === "Point first")?.ok).length, test: (v) => v >= 4, show: (v) => `${v}/5` },
        { label: "Said no with a reason and an alternative", role: "hs5", test: (m) => (m.checks || []).every((c) => c.ok), show: (m) => `${(m.checks || []).filter((c) => c.ok).length}/3` },
        { label: "Fillers: 2 or fewer per minute", roles: ["hs1", "hs2", "hs3", "hs4", "hs5"], agg: (ms) => +(ms.reduce((a, m) => a + (m.fillersPerMin ?? 0), 0) / (ms.length || 1)).toFixed(1), test: (v) => v <= 2, show: (v) => `${v}/min` },
        { label: "Falling endings: 80% or more", roles: ["hs1", "hs2", "hs3", "hs4", "hs5"], agg: (ms) => Math.round(ms.reduce((a, m) => a + (m.vm?.falling ?? 0), 0) / (ms.length || 1)), test: (v) => v >= 80, show: (v) => `${v}%` }
      ] }
    ] },

  // ======================= WEEK 4 · COMMAND THE ROOM =======================
  { day: 19, week: 4, label: "Day 16", title: "Open the Meeting", focus: "opener", minutes: 17,
    summary: "Thanks, goal, agenda and time, “Let's begin.” In 30 seconds.",
    prompt: { text: "Open the meeting on your card in about 30–45 seconds: thanks, goal, agenda and time, then “Let's begin.”", starter: "Thanks for being here, everyone.",
      frame: ["Thanks", "Goal", "Agenda + time → Let's begin"], suggestions: [], cards: "OPENER" },
    steps: [
      { type: "learn", title: "The first 30 seconds", cards: [
        "People decide in the first 30 seconds whether this meeting, and this person, is worth their attention.",
        "Weak: “So… um… is everybody here? Sorry, my internet is bad… I think we can maybe start?” Strong: “Thanks for being here. The goal today is to choose our new supplier. Three topics, thirty minutes. Let's begin.”",
        "The 4-Part Opener: Thanks → Goal → Agenda + time → “Let's begin” (falling ending, then pause). On video: look at the camera when you say the goal.",
        "Brazilian meetings often start with longer small talk. Keep one line of warmth, then the goal: international colleagues expect the purpose in the first minute."
      ], repeat: ["Thanks for being here, everyone.", "The goal today is to decide on the budget.", "We have three topics and thirty minutes. Let's begin."] },
      { type: "record", role: "cold", mode: "free", seconds: 75, target: 30, title: "30-Second Opener · Round 1", cards: "OPENER", checks: ["opener"] },
      { type: "record", role: "hot", mode: "free", seconds: 75, target: 30, title: "30-Second Opener · Round 2 (same card)", cards: "OPENER", sameCardAs: "cold", checks: ["opener"] },
      { type: "record", role: "read", mode: "free", seconds: 75, target: 30, title: "Bonus: a new card", cards: "OPENER", checks: ["opener"] },
      { type: "line" }
    ] },
  { day: 20, week: 4, label: "Day 17", title: "Steer the Meeting", focus: "steer", minutes: 18,
    summary: "Redirect, keep time, invite quiet voices, manage the talker, summarise.",
    prompt: { text: "Your meeting is going off-topic and you have 10 minutes left. Bring it back and get a decision. Aim for about 45 seconds.", starter: "Great point. Let's park that.",
      frame: ["Acknowledge", "Redirect + time", "Invite the next voice"],
      suggestions: ["Colleagues are discussing lunch plans", "Two people are debating a detail", "One person has talked for 5 minutes"],
      examples: ex(
        "Great point, Rafael. Let's park that and come back to it at the end. We have ten minutes left, so let's focus on the decision: option A or option B. Kenji, you know the client best. What's your view?",
        "These are both good points, and we won't solve the detail today. Let's take it offline: Linda and Pedro, can you meet tomorrow and bring a proposal? Now, back to the main question: do we approve the timeline?",
        "Thanks, Linda. I want to make sure we hear from everyone. So far, we agree on the budget and the scope. The open question is the date. Ana, what do you think?") },
    steps: [
      { type: "learn", title: "The steering wheel: five moves", cards: [
        "A leader in a meeting is not the person who talks the most. It's the person who guides the conversation. You need five short phrases, said calmly, with a falling ending.",
        "Off-topic: “Great point. Let's park that and come back to it at the end.” · Time: “We have ten minutes left. Let's focus on the decision.”",
        "Quiet expert: “Kenji, you know the client best. What's your view?” · Talks too much: “Thanks, Linda. Let's hear from others too.” · Summary: “So far, we agree on A and B. The open question is C.”"
      ], repeat: ["Let's park that and come back to it.", "We have ten minutes left. Let's focus on the decision.", "So far, we agree on A and B."] },
      { type: "drill", title: "Meeting Simulator", intro: "A colleague creates a problem. Respond out loud with a steering move.", reps: 1, swap: true, voiceCue: true, items: [
        { cue: "Rafael: “By the way, did you see the football last night? What a game!”", text: "Great point, Rafael. Let's park that and come back to the agenda.", check: { type: "swap", must: [["park"], ["come", "back"], ["agenda"], ["focus"]], ban: ["sorry"] } },
        { cue: "Linda: “…and another thing, and this is really important, because last year we also…” (40 seconds later)", text: "Thanks, Linda. Let's hear from others too. Kenji?", check: { type: "swap", must: [["hear", "from"], ["others"], ["view"]], ban: ["sorry"] } },
        { cue: "Ten minutes left. Nobody has decided anything.", text: "We have ten minutes left. Let's focus on the decision.", check: { type: "swap", must: [["minutes"], ["decision"], ["decide"]], ban: ["sorry"] } },
        { cue: "Kenji hasn't said a word, but he knows the client best.", text: "Kenji, you know the client best. What's your view?", check: { type: "swap", must: [["view"], ["think"], ["what", "you"]], ban: [] } },
        { cue: "Thirty minutes in. People are confused about what was agreed.", text: "So far, we agree on the budget and the scope. The open question is the date.", check: { type: "swap", must: [["so", "far"], ["agree"], ["summar"]], ban: [] } }
      ] },
      { type: "record", role: "cold", mode: "free", seconds: 90, target: 45, title: "Cold Take" },
      { type: "record", role: "hot", mode: "free", seconds: 90, target: 45, title: "Hot Take — calm, slow, falling endings" },
      { type: "line" }
    ] },
  { day: 21, week: 4, label: "Day 18", title: "Close with Commitments", focus: "close", minutes: 18,
    summary: "Decisions, owners, dates. “To confirm: …”",
    prompt: { text: "Close the meeting you just heard: signal, decisions, owners and dates, thanks.", starter: "Let's wrap up.", frame: ["Signal", "Decisions", "Owners + dates"], suggestions: [] },
    steps: [
      { type: "learn", title: "The 4-Part Close", cards: [
        "Many meetings end like this: “Okay… I think that's it… anything else? No? Okay, bye!” One week later, nobody remembers what was decided.",
        "Leaders close the meeting: 1. Signal: “Let's wrap up.” 2. Decisions: “We decided to…” 3. Owners and dates: “To confirm: Ana will … by …” 4. Thanks and next meeting.",
        "This also trains listening: you need to catch who said what."
      ], repeat: ["Let's wrap up.", "To confirm: Ana will send the budget by Thursday.", "Thanks, everyone. We'll meet again next Tuesday."] },
      { type: "listen", title: "The meeting", meeting: true, note: "Listen carefully: who will do what, and by when?", lines: [
        { who: "Ana", text: "So the budget for the new warehouse is approved, as long as we stay under eight hundred thousand." },
        { who: "Pedro", text: "Good. I can send the supplier list by Thursday." },
        { who: "Linda", text: "And I'll book the site visit for next Tuesday." },
        { who: "Ana", text: "Perfect. And we decided to start the hiring in January, right?" },
        { who: "Pedro", text: "Yes. Kenji will prepare the job descriptions by the end of the month." }
      ] },
      { type: "record", role: "cold", mode: "free", seconds: 90, target: 40, title: "Close it · Round 1", checks: ["close"], replayListen: true },
      { type: "record", role: "hot", mode: "free", seconds: 90, target: 40, title: "Close it · Round 2 — all owners and dates", checks: ["close"], replayListen: true },
      { type: "line" }
    ] },
  { day: 22, week: 4, label: "Day 19", title: "Presentations: Strong Start, Strong End", focus: "present", minutes: 19,
    summary: "Open with a hook. Close with a call to action. Handle questions calmly.",
    prompt: { text: "Open and close a short presentation: a hook, a roadmap, then three things to remember and what you need. Aim for 60–90 seconds.", starter: "Nine days. That's how long our clients wait.",
      frame: ["Hook + roadmap", "Three things", "What I need from you"],
      suggestions: ["{{HOOK_TOPIC}}", "Results of your last project", "A proposal to change a process"],
      examples: ex(
        "Nine days. That's how long our clients wait for a delivery today. In the next ten minutes, I'll show you the problem, the solution, and what I need from you. [Middle of the talk.] So, three things to remember: the wait is too long, a second warehouse solves it, and we recover the cost in eighteen months. What I need from you is a decision by Friday.",
        "What would your team do with ten extra hours every week? That's what [tool|the new planning tool] can give us. I'll cover how it works, what it costs, and how we start. [Middle.] Before your questions, one thing to remember: ten hours a week, for every person. I'm asking you to approve a pilot in [month|May].",
        "Last Tuesday, a client called me. She was angry, and she was right. Today I want to show you what went wrong and how we fix it. [Middle.] Three things: we listened too late, we fixed the process, and we'll measure it every month. What I need from you is support for the new process.") },
    steps: [
      { type: "learn", title: "Hooks and strong ends", cards: [
        "Most presentations start with “Hello, my name is… Today I'm going to talk about…”. By the third sentence, half the room is reading email.",
        "Three hooks: a number (“Nine days. That's how long our clients wait.”), a question (“What would your team do with ten extra hours a week?”), a mini-story (“Last Tuesday, a client called me. She was angry. And she was right.”).",
        "Strong end: “Three things to remember… What I need from you is… Before your questions, one thing to remember: …”. After Q&A, finish again with your key message.",
        "Q&A in 4 steps: pause; bridge (“Good question.” / “Let me make sure I understand…”); answer point first; check (“Does that answer your question?” is fine here). Don't know? “I don't know yet. I'll confirm by Thursday.”"
      ], repeat: ["Nine days. [P] That's how long our clients wait.", "Before your questions, one thing to remember."] },
      { type: "drill", title: "Hook Lab", intro: "Topic: {{HOOK_TOPIC}}. Record three different openings, then listen back and pick your best.", reps: 1, items: [
        { text: "A number: start with a surprising number.", tag: "Number hook", check: { type: "checks", names: ["hook"] }, open: true },
        { text: "A question: ask the room something they want to answer.", tag: "Question hook", check: { type: "checks", names: ["hook"] }, open: true },
        { text: "A mini-story: three sentences, a real moment.", tag: "Story hook", check: { type: "checks", names: ["hook"] }, open: true }
      ] },
      { type: "record", role: "qa1", mode: "free", seconds: 60, target: 30, title: "Q&A Quick-Fire · 1", ask: "QA", askIndex: 0, prep: 5 },
      { type: "record", role: "qa2", mode: "free", seconds: 60, target: 30, title: "Q&A Quick-Fire · 2", ask: "QA", askIndex: 1, prep: 5 },
      { type: "record", role: "cold", mode: "free", seconds: 150, target: 75, title: "Cold Take — hook and strong end", checks: ["hook"] },
      { type: "record", role: "hot", mode: "free", seconds: 150, target: 75, title: "Hot Take — sharper hook, clearer ask", checks: ["hook"] },
      { type: "line" }
    ] },
  { day: 23, week: 4, label: "Day 20", title: "Body + Voice: Full Presence", focus: "body", minutes: 18,
    summary: "Free your body so your voice can do what you trained it to do.",
    prompt: { text: "Stand up. Give a recommendation to your leadership team, with free hands and a falling ending. Aim for 60–90 seconds.", starter: "My recommendation is ___.",
      frame: ["Recommendation ↘", "Reason · Example", "What I need from you"],
      suggestions: ["Hire a new person", "Invest in training", "Change a supplier"],
      examples: ex(
        "My recommendation is to invest in training for the support team. Here's why: forty percent of our tickets are about the same three topics. Last quarter, the team in Lisbon trained for two days, and their tickets dropped by a third. So my recommendation is clear: two days of training for every team. Here's what I need from you: approval of the budget this week.",
        "My recommendation is to change our cloud supplier. Today we pay [amount|two hundred thousand euros] a year and we had [number|four] outages this quarter. We tested [new supplier|CloudOne] for a month with zero outages. So: let's move in [month|June]. What I need from you is a decision by [date|Friday]."
      ) },
    steps: [
      { type: "learn", title: "Four body basics", cards: [
        "Your body and your voice are connected. When your hands are locked, your voice often becomes flat. When your hands move naturally, your melody comes back.",
        "Stance: feet hip-width, weight on both feet. Sitting: away from the chair back, both feet on the floor. Hands: open, in the “gesture box” between waist and shoulders.",
        "Eyes: one thought, one person. On video, look at the camera for key points. Face: match your message. Stillness: during a power pause, stop moving too."
      ], repeat: ["Here's what I need from you."] },
      { type: "record", role: "gl1", mode: "read", script: "BORING", seconds: 90, title: "Gesture Unlock · 1: hands locked", note: "Lock your hands together (or sit on them) and read." },
      { type: "record", role: "gl2", mode: "read", script: "BORING", seconds: 90, title: "Gesture Unlock · 2: hands free", note: "Now free your hands in the gesture box and read again." },
      { type: "summary", title: "Gesture Unlock: your data", noRank: true, rules: [
        { label: "Melody range grew with free hands", role: "gl2", vs: "gl1", test: (m, c) => (m.vm?.melody ?? 0) > (c?.vm?.melody ?? 99), show: (m, c) => `${c?.vm?.melody ?? "–"} → ${m.vm?.melody ?? "–"} semitones` },
        { label: "More strong endings with free hands", role: "gl2", vs: "gl1", test: (m, c) => (m.vm?.strongEnds ?? 0) >= (c?.vm?.strongEnds ?? 101), show: (m, c) => `${c?.vm?.strongEnds ?? "–"}% → ${m.vm?.strongEnds ?? "–"}%` }
      ] },
      { type: "record", role: "cold", mode: "free", seconds: 150, target: 75, title: "Cold Take (standing up)" },
      { type: "record", role: "hot", mode: "free", seconds: 150, target: 75, title: "Hot Take — free hands, falling endings" },
      { type: "line" }
    ] },
  { day: 24, week: 4, label: "Final", boss: true, final: true, title: "Final Boss: The Leader Talk", focus: "final", minutes: 25,
    summary: "Four weeks ago you recorded your starting line. Today, show how far you've come.",
    prompt: { text: "Who are you, what does your team do, and what is one thing you are proud of this year?", starter: "Hi, I'm ___. I work as ___ at ___.",
      frame: ["Who I am", "What my team does", "One thing I'm proud of"], suggestions: [] },
    steps: [
      { type: "record", role: "final-free", mode: "free", seconds: 150, target: 90, title: "Round 1 · The Mirror (your Day 1 prompt)", compareBaseline: "free" },
      { type: "record", role: "final-read", mode: "read", script: "BASELINE", seconds: 90, title: "Round 2 · The Clean Read (your Day 1 text)", compareBaseline: "read" },
      { type: "record", role: "final-talk", mode: "free", seconds: 240, target: 180, title: "Round 3 · The Leader Talk (3 minutes, standing)", promptText: "TALK_PROMPT", checks: ["opener", "prep", "hold"], interrupt: { at: 75, lines: ["Sorry, but isn't this too expensive?"] } },
      { type: "record", role: "final-q1", mode: "free", seconds: 75, target: 45, title: "Round 4 · Surprise question 1", ask: "FINALQ", askIndex: 0, prep: 10 },
      { type: "record", role: "final-q2", mode: "free", seconds: 75, target: 45, title: "Round 4 · Surprise question 2", ask: "FINALQ", askIndex: 1, prep: 10 },
      { type: "final" }
    ] }
];
