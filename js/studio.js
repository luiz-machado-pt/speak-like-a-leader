// Leader Studio: learn delivery from great speeches, then use the same techniques in your own words.
// The app never imitates a speaker's voice: you watch the official recording on the archive's own
// site, and the app's own voice demonstrates the technique.
// Passages are one short line from each speech, linked to an official source.
// `embed` is the YouTube video the official archive itself embeds on its page (played in the app,
// without leaving it). Speeches without a verified official video keep a link to the official source.
// In a passage, "/" marks a short pause and "//" a long one.
export const SPEECHES = [
  {
    id: "obama-farewell", kind: "video", embed: "QDyjUIsD-wQ", speaker: "Barack Obama", country: "United States", title: "Farewell Address", where: "Chicago", date: "10 January 2017",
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
    id: "mandela-inauguration", kind: "text", speaker: "Nelson Mandela", country: "South Africa", title: "Inauguration as President", where: "Pretoria", date: "10 May 1994",
    url: "https://www.gov.za/news/speeches/president-nelson-mandela-1994-presidential-inauguration-10-may-1994", linkLabel: "Read the official transcript", source: "the South African Government website",
    technique: "landing", focus: "Repeat the frame, land the ending",
    notice: [
      "The same opening words start each sentence. The listener knows the frame, so only the new word matters.",
      "Each sentence is short and complete, and ends on the same two words.",
      "Say each one as a full statement: voice down at the end, then silence."
    ],
    passage: "Let there be justice / for all. // Let there be peace / for all."
  },
  {
    id: "malala-un", kind: "video", speaker: "Malala Yousafzai", country: "Pakistan", title: "Address to the UN Youth Assembly", where: "United Nations, New York", date: "12 July 2013",
    url: "https://media.un.org/unifeed/en/asset/u130/u130712b", linkLabel: "Watch the official UN video", source: "the United Nations media library",
    technique: "three", focus: "The list that builds",
    notice: [
      "A list of small, simple things, each starting with the same word: “one”.",
      "Every item is two words. Short items are easy to say and easy to remember.",
      "The list builds to a big ending. Slow down for the last four words."
    ],
    passage: "One child, / one teacher, / one book / and one pen // can change the world."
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
  }
];
