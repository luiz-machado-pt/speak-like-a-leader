# Backlog

Ideas and release tasks that are agreed but not built yet. Newest first.

## Ear games in the course voice (needs the owner's yes: ElevenLabs credits)
Found in v27.10: 54 short sentences and words of the ear games were never recorded, so they play in the phone's own voice (Days 3, 4,
6 and 9), and one Day 7 game ("We need to… uh… improve the… process.") has no sound yet. About 750 characters per voice, Adam and Matilda.
Cause: `__epTexts` in js/app.js collects the texts to record but never looks inside a quiz's `questions`, and a quiz shows a random 8.
Fix both before recording, then add `play` to the Day 7 game.

## Before the customer release
- Turn on customer mode: `CUSTOMER_RELEASE = true` in `js/access.js`. It hides the tester tools for everyone. The full list of
  launch steps is `launch/CHECKLIST.md`.
- Limit wrong access codes on the server: `POST /acct/code` takes unlimited tries, and a code that belongs to a buyer opens their
  account. A guess is right about once in a billion per code sold, so it is unlikely today, but the limit should exist before sales grow.
  Same idea as the 6-digit code (5 wrong tries an hour), but per address, and never blocking a learner who types a right code.
- Done: seller details, online backup with restore, "Delete all my data" (phone and online copy), Privacy and Terms pages.

## Try again with the next model
What Claude couldn't do. Retry each one when a new model comes out, and remove it when it works.
- Test on a real iPhone: sound with the silent switch on, sound right after recording, Bluetooth, notifications, the Home Screen app.
- Judge how natural a recorded voice sounds: the owner still listens to anything `tools/noisy-review.json` flags.

## Portuguese wording review (course owner)
Review the Portuguese interface on the phone and approve or change these word choices:
- ~~Fillers → "muletas"~~ done: "vícios de linguagem"
- ~~Collect card / Your prompt / Speak Later~~ done: "Ganhar cartão" (kept), "Sua pergunta", "Falar depois" (kept)
- ~~Keywords / the Director~~ done: "Tópicos", "O Diretor" (kept)
- Day 4 "Signature Sounds" → "Escolha seus 2 sons-chave"
- Day 13 → "Agradeça, não peça desculpas" · Week 2 Boss → "Boss: O resgate do monótono" · Final Boss → "Boss Final"
- Leader Studio styles → "A pausa", "A regra de três", "O contraste", "O pouso", "O roteiro anunciado", "Curto e seguro"
- Drill feedback, e.g. "Sua palavra mais forte pareceu ser “didn't”. Alvo: “budget”."
- Brand terms kept in English: Leader Line, Leader Studio, Boss, Mouth Gym, rank names
- Any other wording that sounds unnatural (send a screenshot)

## Speak Like a Traveler: still to do
- Owner review of Weeks 2–4 (written in v20.6, `js/traveler2.js`): wording, the Portuguese glosses, and the four trip packs' examples.
- Listen mode narration for Traveler (`tools/episode-sentences.mjs` with `?course=traveler`), then record it.
- Worker (owner deploys): a Hotmart product per course, SLT codes for Traveler buyers, Traveler baseline clips in the backup (`CLIPS`).
- Hotmart offers for Traveler (R$ 197 / 247, €59 / €79, a Leader + Traveler bundle), then fill the checkout links in `js/access.js`.
- /traveler sales page (built in v20.8, PT + EN): once the Hotmart offers exist, add the "Buy now" link and the live places counter
  (as on /leader/), and email the waiting list from the old "em breve" page on launch day.
- Owner's choice of the four trip photos (free Unsplash).
- **Voice recording comes last** (owner, Dec 2026): write and review all Traveler content first (Weeks 2–4, Final Checkpoint,
  Listen mode), then record everything in one go. Sarah is reserved as Leader's female voice option; the Traveler role-play
  voice is chosen at that last step (Sarah again, or another female voice). Week 1's role-play lines are already recorded in
  Sarah as a placeholder. Still to record (counted 29 Dec 2026, `--dry`): 1,306 Adam sentences (44,712 characters) and
  164 Sarah role-play lines (3,785 characters), 48,497 characters in all, about 51,000 with ~5% for noisy-start re-takes
  (2.4% of Leader's sentences needed one). **Parked by the owner until the ElevenLabs Creator plan renews on 9 Jan 2027**
  (fresh monthly credits); check the balance on the ElevenLabs Subscription page first (this environment's API key cannot
  read it: no "User: Read" permission). Recount with `--dry` after any content change. Until then the
  phone's own voice reads them. Before Sarah records Leader, `sentencesFor()` (prerender-eleven.mjs) and the `--manifest` list
  (prerender.mjs) must cover Leader's sentences as well as the role-play lines, or `--manifest` deletes files.

## Future courses (one address, one account)
All courses live in this one app at speak.sharp-answers.com, so one email/backup covers them all and a learner can
buy the next course in one tap. Naming: a "Speak Like a…" series (Leader = business; Traveler = travel; later Pro =
interviews, Host = hospitality); optional umbrella brand "Speak Sharp" (check INPI/Portugal trademark first).
When the second course comes: a course chooser, and progress kept per course under the same account.
Addresses: one landing page per course folder: speak.sharp-answers.com/leader (live) and /traveler (reserved,
American spelling). Each new folder goes into `LANDINGS` in sw.js. Also needed then: access codes tied to a course,
one Hotmart product per course in the code service (today one `PRODUCT_ID`), and a landing button that opens the app
on that course (e.g. `/?course=traveler#/start`). The main address can then show a small page listing the courses.
