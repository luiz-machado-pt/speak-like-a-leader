# Backlog

Ideas and release tasks that are agreed but not built yet. Newest first.

## Stressed words in the lesson cards (needs the owner's yes: ElevenLabs credits)
Four card lines may have the same problem as the drill lines fixed in v27.11 (the voice mostly ignores capitals). Day 10:
"I didn't say we cut the BUDGET means we cut something else.", "I didn't say WE cut the budget means another team cut it." and
"Contrast: The problem isn't the PRICE." Day 3: "An extra syllable ONLY after t or d: started, needed, decided."
About 220 characters per voice. Add them to `tools/eleven-stress.json`, then record.

## Listen to one Adam clip
"I'm Alex Morgan, Finance Manager at Brightline." is the only older clip of Adam's that the stricter noise check flags (v27.11). It may just be a
bright "I": the owner decides by ear before `--check --fix` removes it.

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
- Record "We need more TIME, not more PEOPLE." with both words in capitals clearly strongest: after 8 takes in each voice, Adam stresses
  PEOPLE most and Matilda TIME (v27.11).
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

## Future courses (one address, one account)
All courses live in this one app at speak.sharp-answers.com, so one email/backup covers them all and a learner can
buy the next course in one tap. Naming: a "Speak Like a…" series (Leader = business; Traveler = travel; later Pro =
interviews, Host = hospitality); optional umbrella brand "Speak Sharp" (check INPI/Portugal trademark first).
When the second course comes: a course chooser, and progress kept per course under the same account.
Addresses: one landing page per course folder: speak.sharp-answers.com/leader (live) and /traveler (reserved,
American spelling). Each new folder goes into `LANDINGS` in sw.js. Also needed then: access codes tied to a course,
one Hotmart product per course in the code service (today one `PRODUCT_ID`), and a landing button that opens the app
on that course (e.g. `/?course=traveler#/start`). The main address can then show a small page listing the courses.
