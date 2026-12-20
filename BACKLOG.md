# Backlog

Ideas and release tasks that are agreed but not built yet. Newest first.

## Before the customer release

### Done (v9.4)
- Tester tools: one switch, `CUSTOMER_RELEASE` in `js/access.js`. Set it to `true` for the launch.
- "Delete all my data" in Settings → Your data (device storage, recordings, caches, models, offline files),
  plus Privacy and AI voices (`#/privacy`) and Terms of sale (`#/terms`) pages.

### Still open
- Fill in `SELLER` (name, contact email) in `js/access.js` for the Terms and Privacy pages.
- The online backup copy must also be deleted once online backup exists (see below).

## After we publish on the final domain and infrastructure

### Automatic online backup
Today progress lives only on the device, with a manual "Save backup" / restore file in Settings.
Once the app runs on its final domain with a backend:
- back up progress automatically (e.g. after each finished day), with sign-in so it can be restored
  on a new phone
- decide whether recordings are included (size, consent)
- the GDPR delete above must also delete the online copy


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

## Future courses (one address, one account)
All courses live in this one app at speak.sharp-answers.com, so one email/backup covers them all and a learner can
buy the next course in one tap. Naming: a "Speak Like a…" series (Leader = business; Traveler = travel; later Pro =
interviews, Host = hospitality); optional umbrella brand "Speak Sharp" (check INPI/Portugal trademark first).
When the second course comes: a course chooser, and progress kept per course under the same account.
Addresses: one landing page per course folder: speak.sharp-answers.com/leader (live) and /traveler (reserved,
American spelling). Each new folder goes into `LANDINGS` in sw.js. Also needed then: access codes tied to a course,
one Hotmart product per course in the code service (today one `PRODUCT_ID`), and a landing button that opens the app
on that course (e.g. `/?course=traveler#/start`). The main address can then show a small page listing the courses.

## Matilda (Leader's female voice): finish recording next month
- 1,520 of Leader's 2,634 sentences are recorded (December 2026 credits used up). When the ElevenLabs credits renew:
  `NODE_USE_ENV_PROXY=1 node tools/prerender-eleven.mjs el_matilda`, then `node tools/prerender.mjs --manifest`, commit.
  About 1,114 sentences / 63,000 characters left. At most 2 seeds per sentence; anything still flagged is listed in
  `tools/noisy-review.json` for the owner to listen to.
- Until then the app plays Adam for any sentence Matilda hasn't recorded (Settings → Voice shows how much is ready).
