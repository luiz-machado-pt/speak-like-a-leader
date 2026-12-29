---
name: verify
description: Check a change to the Speak Like a Leader app by running it on a phone-sized screen with a fake microphone. Use before showing or releasing any change to js/, css/, index.html, sw.js or server/worker.js; not for text-only changes to docs or launch material.
---

# Verify a change

Run from the repo root.

1. `node tools/release-check.mjs`: must say OK.
2. `node tests/run.mjs`: all tests, about 2 min. Faster, about 70 s: run its parts at the same time, as separate commands:
   `recordings`, `screens`, `sync`, `update` and `voice` (for example `node tests/run.mjs sync`). While working, run a part: `node tests/run.mjs tries sync`.
   A failure is a bug until proven otherwise. Find the cause before changing the test.
3. Try the change itself, not only the suite. Write a short test that uses it the way a learner would, then try to break it:
   - Portuguese and English
   - a finished day (review only), a Boss day, and a day after a Boss (internal day 8 is "Day 7")
   - record, leave the app and come back, record again
   - no recordings yet, one recording, many
   - offline; a green menu color
4. These must still work after any change: record a take and see its score, close the app and find it again, back up and restore
   progress, install an update.
5. Look at it: take a screenshot at 390 px wide and read it. Check for cut or overlapping text and for what the learner would not understand.
6. Fixed a bug? Add a test to `tests/*.test.mjs` and run it on the old code to see it fail.
7. Report what ran and what it showed, including failures and anything not checked.

## Writing a test
Export it in `tests` from a `tests/<topic>.test.mjs` file. `newPhone({ heard: [...] })` gives a fresh phone; `heard` is what the
speech model "hears", one per recording. `p.start(progress)` sets saved progress, `p.open("#/day/2/6")` opens a screen (the number
after the day is the step, from 0). JavaScript errors on the page fail the test by themselves. On the `next` branch, open Traveler
with `p.start(progress, { "sll.course": "traveler" })`.

## Speed
If the change could slow the app down (more code at start, new files to download), run `node tests/speed.mjs` alone and compare with
`docs/TARGETS.md`.

## What this can't check
It is Chromium, not iPhone Safari, and the speech model is a stand-in. Ask the owner to try these on the iPhone: sound with the silent
switch on, sound right after recording, Bluetooth, notifications, the Home Screen app, and how well real speech is recognized.
