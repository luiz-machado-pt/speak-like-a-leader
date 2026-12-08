// Leader Studio: learn delivery from great speeches, then use the same techniques in your own words.
// The app never imitates a speaker's voice: you watch the official recording on the archive's own
// site, and the app's own voice demonstrates the technique.
// Passages are one short line from each speech, linked to an official source.
// `embed` is the YouTube video the official archive itself embeds on its page (played in the app,
// without leaving it). `clip: [start, end]` (seconds) plays only the part with the passage. Speeches without a verified official video keep a link to the official source.
// In a passage, "/" marks a short pause and "//" a long one.
export const SPEECHES = [
  {
    id: "obama-farewell", kind: "video", embed: "QDyjUIsD-wQ", clip: [3014, 3062], speaker: "Barack Obama", country: "United States", title: "Farewell Address", where: "Chicago", date: "10 January 2017",
    url: "https://obamawhitehouse.archives.gov/photos-and-video/video/2017/01/10/farewell-address-american-people", linkLabel: "Watch the official video", source: "the Obama White House archives",
    technique: "pause", focus: "The pause before the point",
    notice: [
      "Two very short sentences instead of one long one. The full stop does the work.",
      "The point moves from “my” to “yours”: the last word is the message.",
      "Listen for how long he waits before the final words."
    ],
    passage: "I'm asking you to believe. // Not in my ability to bring about change // but in yours."
  },
  {
    id: "mandela-inauguration", kind: "video", embed: "h6BNT25klgY", clip: [58, 83], speaker: "Nelson Mandela", country: "South Africa", title: "Inauguration as President", where: "Pretoria", date: "10 May 1994",
    url: "https://www.gov.za/news/speeches/president-nelson-mandela-1994-presidential-inauguration-10-may-1994", linkLabel: "Read the official transcript", source: "the inauguration recording · official text on the South African Government website",
    technique: "landing", focus: "Repeat the frame, land the ending",
    notice: [
      "The same opening words start each sentence. The listener knows the frame, so only the new word matters.",
      "Each sentence is short and complete, and ends on the same two words.",
      "Say each one as a full statement: voice down at the end, then silence."
    ],
    passage: "Let there be justice / for all. // Let there be peace / for all."
  },
  {
    id: "malala-un", kind: "video", embed: "3rNhZu3ttIU", clip: [975, 1010], speaker: "Malala Yousafzai", country: "Pakistan", title: "Address to the UN Youth Assembly", where: "United Nations, New York", date: "12 July 2013",
    url: "https://media.un.org/unifeed/en/asset/u130/u130712b", linkLabel: "Watch the official UN video", source: "the United Nations",
    technique: "three", focus: "The list that builds",
    notice: [
      "A list of small, simple things, each starting with the same word: “one”.",
      "Every item is two words. Short items are easy to say and easy to remember.",
      "The list builds to a big ending. Slow down for the last four words."
    ],
    passage: "One child, / one teacher, / one book / and one pen // can change the world."
  },
  {
    id: "jobs-stanford", kind: "video", embed: "UF8uR6Z6KLc", clip: [20, 55], speaker: "Steve Jobs", country: "United States · Apple", title: "Stanford Commencement Address", where: "Stanford University, California", date: "12 June 2005",
    url: "https://news.stanford.edu/stories/2005/06/youve-got-find-love-jobs-says", linkLabel: "Read Stanford's official text", source: "Stanford University",
    technique: "signpost", focus: "Tell them the plan, then keep it",
    notice: [
      "In his first minute he says exactly what is coming: three stories. The audience relaxes because they know the plan.",
      "Then three tiny sentences: “That's it. No big deal. Just three stories.” Short sentences sound calm and sure.",
      "He repeats the number at the end, so the plan sticks. Then he really tells three stories, and nothing else."
    ],
    passage: "Today I want to tell you three stories from my life. // That's it. / No big deal. // Just three stories."
  },
  {
    id: "gates-harvard", kind: "video", embed: "zPx5N6Lh3sw", clip: [205, 229], speaker: "Bill Gates", country: "United States · Microsoft", title: "Harvard Commencement Address", where: "Harvard University, Massachusetts", date: "7 June 2007",
    url: "https://news.harvard.edu/gazette/story/2007/06/remarks-of-bill-gates-harvard-commencement-2007/", linkLabel: "Read Harvard's official text", source: "Harvard University",
    technique: "pause", focus: "The pause before the punchline",
    notice: [
      "He left Harvard to start Microsoft and never finished his degree. That day Harvard gave him an honorary one, so he opens with a joke about himself.",
      "Listen to the stop after “to say this”. He waits, and the room waits with him. The laugh comes because of the wait.",
      "He is not a showman, and it doesn't matter: a clear setup, one pause, a short line to finish."
    ],
    passage: "I've been waiting more than thirty years to say this: // Dad, / I always told you / I'd come back and get my degree."
  }
];

// Technique drills: the app's voice shows the line without and with the technique, then the learner
// says a sentence from their own work. `check` looks at what was heard.
export const TECHNIQUES = [
  {
    id: "pause", name: "The Pause", line: "Stop for two seconds before your key point.",
    how: "Say the set-up. Stop. Count “one, two” in your head. Then say the point. Silence makes people listen.",
    flat: "We need one thing from this meeting, a decision.", styled: "We need one thing from this meeting. [P] [P] A decision.",
    frame: "We need one thing from ___. (pause) ___.", example: "We need one thing from this project. (pause) A clear owner.",
    check: "pause"
  },
  {
    id: "three", name: "The Rule of Three", line: "Give three short items. The third one lands.",
    how: "Three is easy to remember and sounds complete. Keep each item short, pause between them, and make the third the strongest.",
    flat: "Our plan includes faster releases and also fewer incidents and customers who are happier.", styled: "Our plan is simple. [p] Faster releases, [p] fewer incidents, [p] happier customers.",
    frame: "Our plan is simple: ___, ___, and ___.", example: "Our plan is simple: one team, one backlog, and one release date.",
    check: "three"
  },
  {
    id: "contrast", name: "The Contrast", line: "Say what it is not, then what it is.",
    how: "Put two ideas against each other. The listener hears the difference at once: not this, but that.",
    flat: "I think this spending could be seen as a kind of investment.", styled: "This is not a cost. [P] It's an investment.",
    frame: "This is not ___. It's ___.", example: "This is not a delay. It's a quality check.",
    check: "contrast"
  },
  {
    id: "landing", name: "The Landing", line: "End the sentence low and strong. Then stop.",
    how: "A voice that goes up at the end sounds like a question. Let your voice fall on the last word, keep the volume, and stay silent for a moment.",
    flat: "We will deliver in March?", styled: "We will deliver in March. [P]",
    frame: "We will ___ by ___.", example: "We will finish the migration by Friday.",
    check: "landing"
  },
  {
    id: "signpost", name: "The Signpost", line: "Say how many points you have. Then give them.",
    how: "Start by telling people the plan: “I have three points.” They relax and follow you. Then say “First…”, “Second…”, “Third…”, and stop when you're done.",
    flat: "So there are some things about the project, like the budget, and also the dates, and the team as well.", styled: "I have three points today. [P] The budget, [p] the dates, [p] and the team.",
    frame: "I have ___ points today. First, ___. Second, ___. Third, ___.", example: "I have three points today. First, the budget. Second, the dates. Third, the team.",
    check: "signpost"
  },
  {
    id: "short", name: "Short and Sure", line: "Short sentences, said slowly. Your accent is fine.",
    how: "Long sentences make you rush and lose the listener. Say one idea per sentence, about ten words or fewer, and let each one end down. Clear and calm beats a perfect accent.",
    flat: "I think that maybe what we should probably try to do is to look again at the plan because the dates are not really working for everybody.", styled: "The dates don't work. [P] Let's change the plan. [P] I'll send a new one today.",
    frame: "___ doesn't work. Let's ___. I'll ___ by ___.", example: "The current process doesn't work. Let's simplify it. I'll share a proposal by Monday.",
    check: "short"
  }
];
