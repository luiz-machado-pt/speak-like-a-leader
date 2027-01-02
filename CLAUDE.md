# Speak Like a Leader: notes for future work

For people who use English at work and want to speak like a leader: 24 short days of speaking aloud on the phone, hearing their own
progress.

## Working rules (the 12-step framework)

**Commands.** Install: nothing in a Claude cloud session; on your own computer, see `README.md`. Start: `python3 -m http.server 8080`.
Check: `node tools/release-check.mjs`. Test: `node tests/run.mjs`. Speed: `node tests/speed.mjs`.

**Always ask the owner first, every time:**
- merging or pushing to `main` (it is live within minutes) and changing the live server (Cloudflare) or its settings
- deleting anything of a learner's, or changing what data leaves the phone or who can read it
- spending money: recording voices (ElevenLabs credits), paid services, prices and offers
- any message to learners or buyers (email, notification, post)

**Pull requests.** `main` changes only through a pull request that the owner approves by merging it, or by a clear yes to that pull
request. Claude never pushes to `main`. Fill in every part of the template, keep it green, and answer its comments. Reviews follow `REVIEW.md`.

**Tasks** say the outcome, the evidence, the limits and the proof, not the steps. Ask for the whole feature, not a fragment. What Claude
couldn't do goes in "Try again with the next model" in `BACKLOG.md`.

**Done means** the verify skill ran and the pull request says what it showed, including what was not checked.

**Where the facts are**

| Facts | Where | Can Claude read it? |
|---|---|---|
| Code, checks, releases | GitHub | Yes |
| Errors on learners' phones, usage numbers, learners, codes | Worker: `/admin/errors`, `/admin/stats`, `/leads/` | No: needs `ADMIN_KEY`. The owner pastes the result, without names or emails |
| What happened on one phone | Settings → Help → Diagnostics for support | When the learner or owner sends it |
| Sales, refunds, offers | Hotmart | No: ask the owner |
| Server settings and secrets | Cloudflare | No: ask the owner |
| Voice credits | ElevenLabs, only in the "speak-like-a-leader" cloud environment | Only to record, after a yes |

After a wrong call, add the missing fact to this file.

**Upkeep.** A weekly scheduled task on the owner's account keeps these docs true, runs the tests and the speed targets
(`docs/TARGETS.md`), and opens a pull request when something needs fixing. It also opens the pull request for new audio left on the
`audio-update` branch (delete that branch once merged).

## The app

Static PWA (vanilla ES modules, no build step), hosted on GitHub Pages from `main` at https://speak.sharp-answers.com
(custom domain via the `CNAME` file; DNS is a CNAME `speak` → `luiz-machado-pt.github.io` in AWS Route 53).
Every release: bump `APP_VERSION` in `js/app.js` and `CACHE` in `sw.js`.
Settings → Check (`checkForUpdate`) compares versions with the one RUNNING on screen (`APP_VERSION`), never with the caches on the
phone (the automatic updater in index.html may already have saved the new one: "Update ready"). It reads the top of `js/app.js?check=…`
past every cache (`servedApp`); if that isn't newer, it asks GitHub's API for `js/app.js` on `main` (`pushedVersion`): a newer one means GitHub Pages is still publishing (1–10 min), so
it keeps checking (every 15 s, up to 10 min, `updWait`, also after the learner leaves Settings, which shows it still waiting) and
installs as soon as the site serves it; a version installed while the learner is elsewhere opens on their next visit to Today or
Settings (`updMaybeOpen`), never mid-lesson. The wait survives closing the app: `sll.updWait` {t0, target} is resumed at start (`resumeUpdWait`, if under 15 min old). If index.html's "Update ready" bar appears within 15 min of tapping Check (`sll.updWanted`), the app opens the new version itself (`updBarSeen`) instead of waiting for a tap; without a Check too, a version downloaded in the background opens at once in the first minute after the app opens (on Today, Course, Progress or Settings, no sheet or voice playing), else at the next visit to Today or Settings, never mid-lesson. Safety net (`updExpect` / `updVerify`, `sll.updExpect`): if the app starts again still on an older version than the one it opened, it unregisters the service worker and deletes the `sll-vN` app caches once (never progress, recordings, audio or the speech model) and reloads from the site. Update requests time out after 12 s (`fetchT`). `installVersion` counts it as installed when its cache exists and nothing is still
installing, or when index.html's own updater already shows "Update ready" (that race left the button stuck on "Installing…").
Release steps, in this order: 1) build on a branch from `origin/main`; 2) bump both versions; 3) `node tools/release-check.mjs`;
4) `node tests/run.mjs`; 5) `/code-review medium` on the changes since `origin/main`, and fix or report what it finds; 6) open a pull request
into `main` with screenshots, and ask the owner "Should I deploy vX?"; 7) only after a clear yes to that version, merge it: that publishes it.
To undo a release, revert the pull request, bump both versions again (phones only move forward) and merge that the same way;
8) bring the same commits into `next` (Traveler, never deployed) and run the tests there too.
`tools/release-check.mjs` syntax-checks every js/*.js file as a module (`node --check` on a `.js` file is too lenient here)
and fails on code hidden after a `//` comment on the same line (v26.5: a comment swallowed `tries = …; drawTries();`, so tries were scored but never shown).

## Principles (read before changing the app)

- `docs/PRODUCT.md`: who the learners are, what the product promises, and how the owner works and approves.
- `docs/DESIGN.md`: the owner's design rules (text boxes, one player, highlight while playing, American English,
  comparison colors, no long dashes, 390 px phone). Follow them on every screen.
- `docs/SECURITY.md`: what must be protected, who might attack, what is accepted on purpose, and what never to do.
- `docs/TARGETS.md`: the speed numbers we hold.

A change that breaks one of these principles updates the file in the same pull request.

## Tests

`node tests/run.mjs` (all, about 2 min) or `node tests/run.mjs tries sync` (names containing a word). Real app, 390 px phone,
fake microphone, a stand-in for the speech model, and the real worker code with an in-memory database; the test browser
can't reach the internet. How to use them and what they can't check: `.claude/skills/verify/SKILL.md`.
A fixed bug gets a test that fails on the old code.

## Learner recordings (keep every detail)

The learner's own recordings must sound clean but unchanged, so they can hear the small details of their pronunciation (owner).
`js/audio.js`: `Recorder` records the plain microphone (no browser noise suppression or auto gain; echo cancellation only
when the app speaks during the take, `start({ echo: true })`) at 128 kbps, and the original is what's stored. `polishSamples`
makes the copy the learner hears and the app analyses, in one pass after recording: 80 Hz high-pass, RNNoise on every recording
(90% cleaned + 10% original while speaking, lined up; pauses 12 dB lower, `speechMask`; a quiet room turned up to course level used to be the hissiest), plain gain to the course voices' loudness
(-15.5 dBFS of speech, measured like Adam/Sarah/Matilda; `COURSE_LEVEL`) with a 5 ms look-ahead limiter for rare bursts, 8 ms fades.
Same volume for course audio and learner takes is an owner rule. iPhone: `audioSession.type` goes back to "playback" when a
recording stops (else the first replay plays in muffled call mode). Never process live: the v21.0 live
denoiser (ScriptProcessor + 480-sample frames) cut tiny silent gaps into the voice. Players use `polishedURL(blob, id)`;
`warmClips` prepares it as soon as a player is on screen, because phones block sound that starts after a delay,
and shows the recording's real length (`clipSeconds`; empty until known or when the audio isn't on this phone, never 0:00: owner).

## Read-aloud check and takes

`js/score.js` `words()` spells digits out (the speech model writes "91%", "40,000", "$15", "3:30", "2nd", years) so numbers
said right are never "missed"; `align()` also returns `missedAt` (positions), and the details sheet marks only those places
(re-checked from the transcript when it opens, so older results benefit too). Tapping a marked word plays it from its
sentence's recording (`sayWord`, word timings in words.json) through an `<audio>` element with the file as a blob, never
Web Audio: on iPhone the silent switch mutes Web Audio, and files from the offline cache can't seek. Positions on screen count pause marks,
the voice doesn't: `spokenAt` turns one into the other (v27.14). Pause marks ([p], [P],
[w:ms]) are never words to say: `words()` drops them, and lines show them as a pause sign (`pauseHTML`).
Progress → Overview → "Your recordings" (owner's rule, whole course): every day with saved recordings (`takesDays`, `drawTakes`),
under a week stepper ("‹ Week N · its name ›", only weeks with recordings) and a progress track of that week's days (done ✓
in green, the chosen day large in the menu color, days without recordings grayed); then (owner's design C) one box, "First Take vs. Hot Take" (`.tpair`), with everything about that comparison: a summary
("Better on X of N", a bar with one piece per measure, up to 3 gains, one "To work on" line; clean and white, no colored fill: owner), the two slim recording rows (play · name · time · Details ›; a row
opens into the full player when it plays, so there is still one player) and the full comparison table (`cmpTable`/`takeRows`).
The day's other recordings (Leader Line tries etc.) come after the box under "Other recordings from this day", never between the
two takes and their table (owner).
The Day 1 tab is the starting line (`S.baseline.free` / `.read`: speaking freely, reading aloud); there is no separate card.
Charts never color meaning with the menu color (`--accent`), which the learner can set to green: the Pace chart uses fixed
green (in the zone) and amber (outside). Calendar: the tapped day is ringed (`calSel`, today by default) and its practice shown below, grouped (Course with Spoke/Listened tags, Leader Studio speeches and styles, Tongue twisters count; `practiceDays`).
A day with a First Take and a Hot Take shows them side by side with what changed; otherwise its recordings are just listed to
play, never a comparison or "no Hot Take yet".
Speak Drill tries are temporary practice clips and are not listed.
Drills with a line to say as written (pace, pause, ending, emphasis) are green only when the sound AND the words are right
(owner, v27.6; `lineCheck` in `js/score.js`). A right sound on a wrong word shows in gray with a ✓, plus an amber "“B” sounded like
“beer”". Fair to correct speech: same-sounding words are right ("B" = "be"), and starting again, a missed small word (a, the, and)
or a name with accents ("São Paulo") never counts against the learner. An added "not" or "maybe", or "in" for "on", does.

A First Take or Hot Take read from an example is compared with that example too (owner, v27.18: "Thanks for rating" for "waiting" passed
unnoticed; `slips` in `js/score.js`, `slipsOf` in app.js, against the example of that day it follows best): the result and the details name each wrong word, and a tap plays the right one.
Nothing extra is saved and no score changes. A take that follows the text closely (80% or more) shows every different or missing word, 60–80% only words
that sound alike, less than that counts as the learner's own words. Names never count. Drills with an example but "in your own words" (Sorry Swap, `swapWords`) pass any real rewording and flag only
words that sound like the example's ("king" for "key"). Takes with a card or a question have no text to compare with.

While a recording is checked, the recording box shows an overlay ("Listening to what you said…", `processBlob` wraps
`processInner`), the same look as "Converting to audio…" on text boxes (`.gover`).
"What the machine heard" marks every point to work on in the text (`annotatedTranscript`, owner): how each sentence ended
(↘ fell, → flat, ↗ up, "faded"; `voiceMeter` endings carry their time `t`, placed on the nearest sentence end at the same
share of the speaking time; older recordings have no times), fillers in red, weak words wavy orange, with a "To work on" list.
For read-aloud recordings it is one box on the text itself ("Your text: what to work on"): missed words (tap to hear,
`missedPositions`) and the ending marks together. The two ending cards are "Pitch at the end" (% of sentences that went down)
and "Volume at the end" (% that kept it up): different measures, so never both called "endings".

## Finished days are read only

A day that is done opens in review (`reviewMode`, owner): a "Day N is complete: review only" note, recorders and
"Say it" buttons hidden (every button that records gets `data-mic` from `inlineRecord`, also in the tongue twister sheet; a test opens every step), choices and sliders locked, listening (players, Slow voice) still works, and the step bar
(`stepBar`: ‹ and one big Next, v27.19) instead of Continue (the last step's Next is Done → Course). Days in progress get the same bar on steps with cards
(`[data-pages]`, `paginate`): Next turns the cards, then opens the next step; ‹ from a first card opens the step before on its last card;
a tap on either while recording only stops and keeps the take. Sheets with cards use `sheetPager`. The Boss result's "Redo" links
and the Speak Later card on Today (a Leader Line still to say) open a step with `/redo` (`#/day/N/i/redo`), the only ways to record again in a finished day; a Leader Line still owed also gets a "Say it now" button in review.

## Leader Studio: one speech a week

The end of every day shows "Leader Studio · speech of Week N" (`weekSpeechCard`): Week N suggests `SPEECHES[N-1]`; once it's
done, the next speech not done yet as a bonus; nothing when all are done or the speech is locked (free trial).

"Your delivery" shows which words were not understood right under Clarity (owner, `notUnderstood`, `unheard` in `js/score.js`): the line
with them marked (tap to hear) and what was heard instead. It uses the same matching as the percentage, so any score under 100% shows at least one word.

## Speaking time and the free take

Progress → Time: each day has its own goal (`dayGoal`, owner, v27.26; before, 7 minutes a day, which no lesson could reach): what its lesson offers when
every step is done as asked, rounded down to half a minute, worked out from the content, so it follows lesson changes by itself. Optional extras are not in it.
The chart shows a day's green goal line only once that day is finished, with the goals as numbers in one row under the days and the word "Goal" once on the left (owner, v27.27).
Everything recorded counts (`addTalk`: first to last word, pauses included; not Mouth Gym, Listen mode or the welcome sentence). Outside a lesson (tongue
twisters, Leader Studio) it counts on the day the learner spoke in today (`S.talkDay`), or only in the total. Never add time when a lost take is
recovered: it was counted when it was recorded.
After a Hot Take that reads an example (13 days), the optional "In your own words" (`freeOption`, `openFreeTake`): the same situation from keywords, no text. Kept in
`S.days[n].free` with the clip `d<day>free`, never in `steps`, and listed in Your recordings. Closing its sheet while recording keeps the take.
Don't say the 15–20 minutes are "almost all speaking": the learner's own voice is about 1 to 6 minutes of a day.

## Practice points limit

Leader Studio and tongue twisters can be repeated any time, but extra tries earn points only 3 times a day per item
(`earnTry`, `REWARDED_PER_DAY`, `S.tryDay`); later tries show "practice" and a toast, so the weekly ranking stays fair.
The first completion of a Studio item still gives 15.

## Mouth Gym

Every day has it (owner, v27.25): a step on Days 2, 3, 5 and the Week 1 Boss, an optional line (`gymOption`, opens a sheet) on the others. Three routines
take turns by day (`MOUTH_GYMS`, `gymFor` in content.js). The option is never a step, because saved takes are found by their step number, and it comes
after every take said without preparation (`gymOptionAt`: First Takes, the Day 1 starting line, the Final Boss rounds compared with it), so comparisons stay fair. It saves nothing and gives no points. Listen mode keeps the
original routine on the days with the step: humming and sirens make no sense in silence.

## Tongue twisters

`TWISTER_SETS` (js/content.js): 10 general ones (the default tab) + 5 per native language (pt, es, fr, zh, ar), shown
as tabs on the Tongue twisters page; the free trial opens the first 3 general ones.
The card on Today says "X of 35 done" from the first one on (owner, v27.29; of 3 in the free trial), like Leader Studio (`twistersDone`): different
twisters with a saved try, all language sets together. Deleting every try of a twister takes it out of the count. Only 3 tries are kept, so a try
where nothing was heard carries `said` when an earlier one was heard: a done twister stays done.

## Voice

The course voice is **Adam** (ElevenLabs library voice `odA8FD1qaXhU4I3RXnQF`, model Eleven v4, paid Creator plan; a verified community Voice Library voice with a 2-year notice period:
audio already generated stays usable if it's removed; commercial use is covered by the paid plan),
pre-recorded as `audio/el_adam/<hash>.mp3` with word timings in `audio/el_adam/words.json`.
After changing lesson text, record the new sentences: `NODE_USE_ENV_PROXY=1 node tools/prerender-eleven.mjs el_adam`
(only new sentences are recorded and paid), then `node tools/prerender.mjs --manifest`.
The voice sometimes starts a sentence with a loud burst of noise (it depends on the seed): the tool checks every take
and retries with other seeds (kept in `tools/eleven-seeds.json`). It can also put a short 660 Hz beep before a word that follows a
pause (v27.5: "recommendations: [beep] down"); `tools/beep.mjs` finds it. In the 5 clips that had it (4 Adam, 1 Matilda), the beep was silenced in the file
itself, free and with the same word timings. `--check` lists noisy starts and beeps, `--check --fix` removes
them for re-recording. A clip put in by hand skips that check: test it with `startsNoisy` (`tools/noise.mjs`) and `findBeep`
first (v27.11: the owner heard a robotic sound in one). Re-recorded files keep their name, so add them to `REDONE` in `sw.js` (phones drop the cached copy).
The voice mostly ignores words in capitals: a sentence whose capitals must sound stressed goes in `tools/eleven-stress.json`, which adds an
[emphasized] tag (never spoken) and corrects that word's start time (the API gives it up to 0.5 s late). A test runs the app's own emphasis
check on those clips; if another word is stronger, try other seeds. "Contrast: The problem isn't the PRICE." (v27.13) is joined by hand from
"Contrast:" and the recording of "The problem isn't the PRICE.", because 4 seeds in each voice stressed "problem": recording it again would lose that.
A line said with an intention (Week 2 Boss, Round 3: Celebrate, Warn, Reassure) has a `tone` in content2.js: the same words, one recording per
tone (`hashKey(voice, text, tone)`), acted with the tags in `tools/eleven-tones.json` (v27.16; before, all three cards played one file). Tones that
worked by measurement: [enthusiastic] (about 6 semitones higher), [serious] [slowly] (lower, slower), [reassuring]. [excited] came close to shouting and
[softly] became a whisper. `--only "words"` records only some sentences and `--max N` stops before N characters, retakes included.
Listen mode builds its narration from titles, summaries and questions: before recording, serve the app on :8765 and run
`node tools/episode-sentences.mjs` (writes tools/episode-sentences.json, read by tools/sentences.mjs). The Kokoro voices are still
recorded by the GitHub workflow, which leaves them on the `audio-update` branch for a pull request. Examples are fixed (learners can't edit them; `{name}` etc. use `PROFILE_EX`), so
everything that plays is pre-recorded in Adam: one voice, no voice engine on the phone (`live: false` in applyEngine).

## Listen mode

`listenEpisode` (js/app.js) has one set of controls: ‹ · play/pause · › and −10s / +10s / speed. The episode speaks through `say()`, so the
tapped button never gets the voice bar (`showPauseBar`) or the playing mark. Nothing moves on by itself (owner, v27.10): a part ends on
"Part N of M done" and waits for play (‹ repeats it), and an ear game waits for "Next ear game" after the answer. Lines inside a part
still follow one another. Pause holds the voice in place. Every ear game has a sentence to hear (`play`), recorded in
both course voices (a test checks it through `__epGames`).

## Industry examples

The 44 First Take / Hot Take examples follow the learner's industry: `launch/industries/examples/<industry>.json` holds,
per day and example, either the fill-in values (in blank order) or a whole rewritten example (a string), plus the example
person's `role`. Build with `node tools/build-examples.mjs` (writes `js/examples.js`; `--none` turns them off), review with
`node tools/examples-review.mjs` (writes `review.md`), then record as usual. The app reads them through a getter on `prompt.examples`.

## Backlog

Agreed but not-yet-built work is in `BACKLOG.md`. Add new items there when the course owner asks.

## Paid course (access codes)

Days 1–3 are free; Day 4 onward needs an access code (`js/access.js`: `FREE_DAYS`, `CHECKOUT_URL`,
`PRICE`). Prices: R$ 397 / R$ 497 for the Portuguese interface, €119 / €149 (VAT included, `PRICE_EUR`,
`CHECKOUT_URL_EUR`, `CHECKOUT_URL_PROMO_EUR`) for the English one; the 50 launch places are shared. Codes are checked on the phone (checksum, no server). Make codes with
`node tools/codes.mjs 20`. A link `#/unlock/SLL-XXXX-XXXX` unlocks in one tap (for the purchase email).
Customer mode is on (`CUSTOMER_RELEASE`, v27.20): no tester tools and no "Unlock all days" for anyone, also after restoring an old backup
file (`customerMode`). The owner uses a code too (leads page → Codes, type "Mine"). A day already started, listened to or finished opens even if the one
before it isn't done (`unlocked`: testers did days in any order). Tests run as a buyer (`BUYER` in `tests/lib.mjs`; `license: null` = not bought).
Each Hotmart buyer gets their own code by email from the code service in `server/` (Cloudflare Worker,
setup in `server/README.md`); refunded codes are blocked via `CODES_URL/revoked`.

## Where buyers come from

Links we share end in `?from=<label>` (`launch/LINKS.md`; fixed list in `js/count.js`, anything else counts as "other"). The label stays on the phone
(`sll.from`, first link wins, never in `S`, the backup or the account: owner's rule is anonymous) and main steps are also counted as `<step>_from_<label>` at `/ev`.
The leads page shows the last 30 days. Lost when someone changes browser, or opens the app from the iPhone Home Screen (separate storage).

## Interface language

The course is for anyone who uses English at work (not only Brazilians). Interface: Portuguese or English
(Settings → Idioma, and a PT | EN switch on the welcome page; switching reloads). Default: the learner's choice;
else Portuguese on phones set to Portuguese and English for everyone else; `?lang=en|pt` (from the course pages) sets it
for a new learner; learners who started before keep Portuguese. Use `L("English", "Português")` / `T(obj, "title")` from
`js/i18n.js` for every new on-screen string. Never translate anything that is spoken (speak/speakHL/playLines
texts, content passages, examples, lines): show a Portuguese gloss next to it instead (`_pt` fields, `.gloss`).
The whole interface is translated; brand terms (Leader Line, Leader Studio, Boss, Mouth Gym)
and rank names stay English.
(Owner's naming: the first recording of a day is "First Take" / "Primeira tentativa (sem ensaio)"; the second is "Hot Take" / "Improviso".)

## Course progress on Today

The slim line under the greeting (`courseLine`, owner chose it from three options, v27.24): percentage, a bar with one piece per week, days to go; a tap opens
the Course tab. It counts finished days out of all 24, Boss days included, so 100% means the Final Boss is done too. `courseDone` is the
one count behind this line and the Course tab, so they always match.

## You vs. your Day 1 (Today)

The card at the bottom of Today (`vsStart` / `vsStartCard`, owner chose "Scorecard" from three options, v27.28): "Better on X of N", one bar piece per
skill, then Clarity, Melody, Pitch and Volume at the end, Fillers and Pace, Day 1 → now, and one thing to work on. "Now" is the latest scored recording of
the same kind as the Day 1 one (reading or free speech), from Day 2 on. Further right is always better, also for Pace (closest to 140) and Fillers. A skill missing
from either side (older recordings) is left out.

## Weekly goal (hidden)

The "Meta da semana" card on Today, its +50 bonus and its line in the points sheet are off (`GOAL_ON = false` in app.js,
owner: Today was getting busy). Set it to true to bring them back; the code and learners' chosen goals are kept.
Bonuses earned before it was hidden are taken back (`dropGoalBonus`, marker `goalBonusRemoved`): `mergeProgress` counts a
backup without them, and the worker's `rankTouch` lets this week's ranking points drop by that much.

## Daily reminder

Settings → Daily reminder: a time (06:00–22:30), "On this phone" (Web Push; on iPhone only from the Home Screen app,
iOS 16.4+) and "By email", both can be on (owner: both are sent). Email is on by default for every learner with an
online account (`remEnsureDefault`, owner's choice, new and current learners), with a one-time note on Today
(`remNote`: "Also on this phone" asks for permission in one tap). `S.reminder = {on, time, push, email, endpoint}`, sent
to the worker as channel "push" | "email" | "both" (`PUT /acct/reminder`); the worker's 15-minute cron (`*/15 * * * *`, `sendReminders`) sends it in the learner's time
zone only if `progress.lastDay` isn't today, at most once a day. Web Push is done with Web Crypto in the worker (`webPush`,
VAPID keys made once and kept in D1); `sw.js` shows the notification and opens the app on tap. Settings shows the phone's time zone under Time (`tzLabel`). A web app can't open the phone's Settings, so when notifications are blocked the message has a "How to allow them" link (`notifHelp`: the exact taps for iPhone, Android or a computer, then "try again"). Emails have a one-click
"turn off" link (`/reminder/off`: stops the emails, keeps a phone notification). The Privacy page describes both.

## Online backup (accounts)

**Never replace S's objects when applying a backup** (v26.0 fix): `apply()` in `js/sync.js` updates S in place (`into`), because
open screens hold references to `S.days[n]` and its `steps`. Until v25.9 it replaced them, and the sync that runs whenever the
app comes back to the screen (`visibilitychange`) detached any open lesson: takes recorded after a screenshot or an app switch
were lost. `recoverLostTakes` (at start) rebuilds a missing result from its saved clip (`d<day>s<step>`) and rescores it.
Recording steps save into `dayState(day)` at save time, never into the object captured when the screen opened.
Scoring takes later (`rescorePending`, v26.1): one at a time with a 2-minute limit; a take whose audio is gone or can't be scored
after 3 tries becomes `unscored` (card with its player and "Try scoring again") and never blocks the takes behind it; the pending
card has "Score it now". Leader Line tries are kept like tongue twister tries (`S.twTries["x0:<line>"]`, no daily points limit),
shown in review and in Progress → Your recordings (every kept try, "Leader Line · try N" with its score, owner); `recoverLostTakes` also rebuilds them from their clips (`try:x0:<line>:<k>`).
**Diagnostics log** (`diag()`, `localStorage["sll.diag"]`, last 150 lines): saved takes, sync merges, recovery, scoring and JS
errors. Settings → Help → Diagnostics for support (every learner, copy) and the test report include it: check it first when a learner reports lost data.
**Day numbers**: internal `d.day` skips nothing, but labels skip Boss days (internal 8 is "Day 7"). Anything the learner sees
uses `dayLabel(d)` / `dayWithTitle(d)`, never the internal number (Progress chips, sheet titles, saved file names).

Every learner gives an email on the welcome page; progress (and the two Day 1 recordings) is backed up to the same
Cloudflare Worker (`server/worker.js`, D1 binding `DB`) and restored by magic link, purchase link or access code.
Client: `js/sync.js` (no-op while `CODES_URL` is empty). Merge rules: `mergeProgress` (union of days, max of points).
Test locally with `node server/dev-server.mjs` and `localStorage["sll.devserver"]="http://localhost:8787"`.

## Landing pages (one per course)

The site is the home of the "Speak Like a…" series: one app at the root, one landing page per course in its own folder.
- `leader/index.html` (Portuguese) and `leader/en/index.html` (English): this course, at /leader/ and /leader/en/,
  with a PT | EN switch. First-time visitors go to the one matching their phone language. `curso/` forwards to /leader/.
  English screenshots: `leader/img/en-*.jpg`.
- `traveler/index.html` (Portuguese) and `traveler/en/index.html` (English): the Speak Like a Traveler sales page (American spelling,
  owner's choice). Built, not hand-edited: change the copy in `tools/traveler_landing_text.py` and run
  `python3 tools/build-traveler-landing.py` (layout and animations come from `leader/index.html`, with a teal theme).
  Its buttons open `/?course=traveler&start&lang=…#/start`. Screenshots: `traveler/img/` (real app screens, 780×1520).
  The earlier "em breve" page collected a waiting list (POST `CODES_URL/waitlist {email, course}`).
- `leads/index.html` (noindex, in English): the owner's leads page: learners (Alunos, `/admin/learners`), waiting list, weekly-tips opt-ins and
  access codes (Codes, `/admin/codes`): every Hotmart sale is listed automatically (`listCode` on approval, `indexSales` adds older ones once;
  refunds show as Refunded), plus hand-made codes: Student (a learner who paid outside Hotmart: counts as bought and takes a launch place),
  Partner, Gift, Test, Mine (stored as `gift` sales in KV; all but Student are never counted as purchases). The password is the
  `ADMIN_KEY` secret, checked by the worker (never written in this public repo), remembered on the owner's device.
First-time visitors of the app address are sent to /leader/ first: an inline script at the top of `index.html`
redirects anyone with nothing saved and no `#/…` link. Its buttons go to `/?start#/start`, which opens the welcome form
and sets `localStorage["sll.landed"]` (no more automatic redirect; the page stays reachable at /leader/, from
"Veja como o curso funciona" on the welcome form and Ajustes → Sobre o curso). `sw.js` serves the folders in
`LANDINGS` from the network, not as the app: add a new course's folder there. Plan for a second course: the same app
with a course picker (one account, one install), course-specific access codes and one Hotmart product per course.
Screenshots in `leader/img/` are real app screens (no speaker video frames); the one exception is
`studio-video.jpg`, a heavily blurred frame of Obama's farewell address (White House video, public domain) for the player mock.
Schools one-pager: source `launch/schools/one-pager.html`, printed to `launch/schools/speak-like-a-leader-for-schools.pdf` (A4, Playwright `page.pdf`);
a copy at `leader/speak-like-a-leader-for-schools.pdf` is linked from the "For language schools" block on both course pages (copy it again after changes).
Sample audio: `leader/audio/` (record with `NODE_USE_ENV_PROXY=1 node tools/landing-audio.mjs`).

## Second course: Speak Like a Traveler (preview, all 4 weeks)

Same app, chosen per phone (`js/course.js`: `localStorage["sll.course"]`, `?course=traveler`, Settings → Course; switching reloads).
- Progress per course (`store.js` `activate`): the course on screen keeps its progress at the top level of S (so the app
  reads S.days, S.xp… as before); the other course waits in `S.parked[course]` (keys in `SCOPED`, including `license`).
  The online backup is always stored Leader-at-top (`sync.js` `forUpload`), so older phones and the weekly ranking
  (worker `rankTouch`, Leader points) are unchanged; `mergeProgress` lines the backup up with the phone's course first.
- Content: `js/traveler.js` (Week 1 = Days 1–5 + Day 6 Checkpoint) and `js/traveler2.js` (Weeks 2–4, Checkpoints on Days 12 and 18,
  Day 24 Final Checkpoint: Mirror, Clean Read, the Travel Day role-play, then Leader's `final` result without Power). `TR_ALL` is the whole course. Trip packs (vacation, business, family, study) are
  Leader's industry packs: kept in `profile.trip` (Leader's `profile.industry` stays), examples in `prompt.byPack`.
- Wording is American (owner), in vocabulary and punctuation too: "reservation" (never "booking" as a noun; "book a table" is fine), "pay with a card",
  "student ID", "dorm", "subway", "to go"; in English text, commas and periods go inside the closing quotation mark (“fifty-four dollars.”).
  The Portuguese text keeps Portuguese punctuation. Dates go day first ("29 Dec 2026") and measurements are metric ("twenty-five kilos", not pounds): owner.
  Written times use the 24-hour clock ("21:00", not "9:00 PM"): owner. It doesn't cover recorded audio or times spelled out to be said ("at four forty").
  Dates people see are never year first: "29 Dec 2026", not "2026-12-29" (owner). Dates in code, data and file names stay year first.
  Exceptions to the language, date, time and unit rules are allowed when justified (owner); note the reason here. So far one:
  the Day 3 card "Numbers that change your gate" keeps "four forty is 4:40", because it teaches how to say a time.
- New step types: `roleplay` (the other person speaks in the second voice `el_sarah`, ElevenLabs default voice "Sarah";
  the learner answers once per question, scored against the example answer; a turn may name its own `who` and be a `surprise`)
  and `checkpoint` (Leader's Boss result; Round 2 is the read on Day 6 and a role-play on Days 12 and 18; `ear` sets the day's ear-review line).
- Interface words: Traveler reuses Leader's screens; `tv()` in app.js swaps Boss → Checkpoint, Leader Line → Traveler Line,
  industry → trip in visible text only. Leader Studio is hidden in Traveler.
- Recordings of Traveler are saved as `traveler-d1s0` etc. (Leader's are `d1s0`); a restart deletes only that course's.
- Access codes: `SLT-XXXX-XXXX` (own checksum salt), `node tools/codes.mjs 20 --traveler`. Prices R$ 197 / 247,
  €59 / €79; checkout links empty until the Hotmart product exists (the Buy button is then hidden).
- Audio: `node tools/prerender-eleven.mjs el_sarah` records only role-play questions (`roleSentences`); Adam records the rest.
- Recording Traveler is the last step (owner): finish and review all content first, then record once. Sarah is planned as Leader's female voice option too.
