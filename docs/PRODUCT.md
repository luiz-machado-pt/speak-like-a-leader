# Product principles

## What it is
A phone-first course that gets people who use English at work to speak like a leader: 24 days in 4 weeks, spoken aloud,
with recordings the learner compares with their own earlier ones. It is for any non-native speaker, not only Brazilians.
The interface is Portuguese or English; everything spoken stays in English. Days 1–3 are free, the rest is paid once.

## What success looks like
The share of learners who start Day 1 and finish Day 3, the last free day. It comes before every sale and shows whether the course
itself works. Measured from `day1_start` and `day3_done` in `/admin/stats` (anonymous daily totals; testers not counted),
also per link that brought people (`js/count.js`).
No target yet: set one after the first month with customers.

## What matters most, in order
1. **Never lose a learner's work.** A recording, score, point or finished day that disappears is the worst bug this product can
   have, and it blocks a launch. Save at once, never replace saved progress, and make a lost result recoverable from its audio.
2. **Show what happened.** If a take was saved and scored, the learner must see it right away. Work that is saved but not
   shown looks lost.
3. **Speaking aloud is the course.** Every screen leads to the learner talking and hearing themselves, with natural sound.
4. **Honest feedback.** Scores and comparisons show what got better and what got worse. Never invent progress, numbers or reviews.
5. **Calm.** Short screens, one clear next step, encouraging words. When a feature makes a screen busy, simplify or remove it.
6. **Works offline and with no fuss.** Lessons work on a plane, updates install by themselves, never in the middle of a lesson.

## What we don't build
- Prizes or anything else of value that depends on points: learners can change them on their own phone.
- Anything that sends learners' everyday recordings off the phone, without the owner's yes and a new Privacy text.
- Checks that stop a sharer but could lock out a paying learner.
- A second player, a second way to do the same thing, or a feature that makes Today busier.

## How we work
- The owner decides what learners see. Show it first (screenshots), ask "Should I deploy vX?", and deploy only after a clear yes.
  One yes covers that version only.
- When something is reported broken: check the evidence first (video, screenshots, Settings → Help → Diagnostics for support),
  reproduce it, then fix it. Don't guess. Say plainly when a bug was ours, what was lost and what wasn't.
- The owner tests on an iPhone. Anything about sound, the microphone, notifications or the Home Screen app is only proven there.
- `main` is live. `next` holds Speak Like a Traveler and is not deployed until the owner says so.
- Paid recordings (ElevenLabs) come last, after the text is final.
