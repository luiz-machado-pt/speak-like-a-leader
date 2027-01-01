# Design principles

The course owner's rules for how the app looks, reads and behaves. They win over general design habits.
Show visual changes as phone screenshots (390 px wide) before building or deploying anything big; for a new look,
offer three options with a recommendation.

**Should feel:** calm, clear, encouraging.
**Works on:** iPhone first (Safari and the Home Screen app), then Android (Chrome); designed at 390 px wide, never wider than the
phone. Computers work but are not designed for.
**Languages:** interface in English and Portuguese; everything spoken in English.
**Accessibility:** no formal level is promised yet. Keep what is there: labels on icon buttons, and motion that
stops when the phone asks for less motion.

- **Text boxes**: any text the learner reads or hears sits in a box with a soft background
  and a soft shadow (`.textcard`, `.card.accent`, `[data-readbox]`, `.guidecard`).
- **Highlight while playing**: whenever the voice reads a text that is on screen, use
  `speakHL(element, text, opts)` (never plain `speak()`), so the words light up (karaoke band
  in the menu color) and the surrounding box glows. Same effect everywhere.
- **One player**: audio uses the standard player (`voicePlayerHTML` / `wireVoicePlayer`, or the
  bar from `showPauseBar`) with play/pause, progress, −10s / +10s, speed and Stop. Don't add a
  second player for the same text: reuse the one on screen (e.g. `vp-claim` for one sentence).
- **Listen mode waits for the learner** (owner): one set of controls, and nothing moves on by itself. Each part, and each ear game,
  waits for a tap before the next one.
- **Loading feedback**: anything that starts audio shows a loading state at once.
- **Recording requirements must be explicit**: if a button stays locked until the learner
  records, say so right above it (`.howto` note: what to do and how many times), show the count,
  and always offer a way forward when they can't speak (offline, on a plane).
- **No hidden content** behind expand/collapse for examples: show them directly.
- **Screens stay short and calm**: spacing over density; long help text goes in a sheet or a
  "more" link; labels must fit their box on a 390 px wide phone.
- **One Next, hard to miss** (owner, v27.19): a screen never has two Next buttons. One bar at the bottom (`stepBar`): ‹ and a single big Next, always in
  the same place. It turns the cards ("Card 2 of 7" and dots on the card), then opens the next step, whose name is on the button.
- **One blue button at a time**: blue is what to do now. While a card's Say it is still to do, it is blue and Next is white; then Next turns blue. In a finished day
  only Next is blue.
- **Nothing covers a button or a line of text**: Continue stays in view at the bottom of long screens, except where the screen has buttons of its
  own (cards, Redo): there it comes after them. A dark banner sits below the step line, never over it.
- Menu color (Settings → Appearance) themes the app via `--hl` / `--menu-bg`.
- **American English** everywhere (owner): practice (never "practise"), analyze, color, center, canceled, license,
  in the app, emails, notifications and course pages. Also commas and periods
  inside closing quotation marks, and American words: period (not "full stop"), agree on a plan (not "agree the plan"), kickoff,
  resume (not "CV"), vacation (not "holiday" for time off), schedule (not "rota"). Text in other languages, exact quotes, tongue twisters
  and official names stay as they are.
- **Dates day first, 24-hour times, metric units** (owner): "29 December 2026", "29 Dec 2026", "Tuesday 29 December", never "December 29"; 3/4/2026 means
  3 April, so write the month as a word. Written times: "19:00", never "7:00 PM"; spoken lines keep natural words ("by noon"). Kilos, not pounds; kilometers, meters, Celsius. Only dates, times and units are European: the English is American.
  Also no year-first dates on screen ("2026-12-29"); code, data and file names keep them.
- **Exceptions to the language, date, time and unit rules** (owner): allowed when there is a reason, for example a lesson that teaches how
  "four forty" is written, 4:40, or the diagnostics log, which keeps "12-29 20:10:05" because it is a technical log. If the release check stops the text, add it to `tools/language-exceptions.json` as `{ "text", "reason" }`.
  `node tools/release-check.mjs` stops British spelling. Changing a spoken sentence means recording it again (Adam and Matilda),
  except when only the spelling changes and it sounds the same ("licences" → "licenses"): copy the recording to the new name.
- **Comparisons are color-coded** (owner): better in green, worse in red, the same in yellow (`trend(gain)` + `trendMark`,
  classes `up` / `down` / `same`), in every before/after table.
- **No long dashes (—)** anywhere in the app, its texts, emails or launch material (owner's rule). Use a colon,
  a comma or a period instead. (En dashes in ranges like "15–20 min" are fine.)
