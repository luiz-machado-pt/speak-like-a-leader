# Review instructions

Read `docs/PRODUCT.md`, `docs/DESIGN.md` and `docs/SECURITY.md` first: they say what matters here and what is accepted on purpose.

## What Important means here
- A learner can lose or stop seeing a recording, score, point or finished day. This is the worst bug the product can have.
- Saved data is replaced instead of updated in place (`S`, `S.days`, `apply()` in `js/sync.js`), or a recording step saves into an
  object captured when the screen opened instead of `dayState(day)`.
- A paying learner can be locked out.
- A learner's name, email, access code or recording reaches a log, a public file, a test or another service.
- Text from learners or the server goes into a page without `esc()`.
- An update can open in the middle of a lesson, or a phone can stay on an old version.
- A server change breaks phones that still run an older version of the app.

Everything else is a Nit at most. Report at most five Nits.

## Always check
- A release bumps both `APP_VERSION` (`js/app.js`) and `CACHE` (`sw.js`); a new `js/` file is in `SHELL` (`sw.js`).
- New on-screen text exists in English and Portuguese (`L()` / `T()`), in American English, with no long dashes.
- Text that is spoken is not translated, and changed spoken text is listed for recording.
- Day numbers shown to learners use `dayLabel()` / `dayWithTitle()`.
- A fixed bug has a test that fails on the old code.
- A change that breaks a rule in `docs/` updates that file in the same pull request.

## Do not report
- `audio/`, `js/vendor/`, `js/examples.js` (built by `tools/build-examples.mjs`), images.
- What `docs/SECURITY.md` lists under "Accept, on purpose", such as access codes being checked on the phone.
- Long lines and dense formatting: it is the style of this code.
- What `tools/release-check.mjs` already checks.
