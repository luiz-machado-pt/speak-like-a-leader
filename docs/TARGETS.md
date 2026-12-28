# Targets we measure

Three numbers learners or developers notice. Measured, never estimated. A change that makes one slip says so in its pull request,
and the owner decides whether it is worth it.

| What | Dec 28, 2026 (v27.0) | Target | How to measure |
|---|---|---|---|
| A new learner sees the welcome form (4x slower processor, 1.6 Mbit/s) | 2.6 s | 3.0 s or less | `node tests/speed.mjs` |
| A returning learner sees Today, with nothing saved for offline yet (same phone) | 2.5 s | 3.0 s or less | `node tests/speed.mjs` |
| All tests | 67 s in a cloud session | under 5 min on GitHub, from push to result | the "Tests" check on the pull request |

`tests/speed.mjs` also watches the download before the welcome form: 276 KB, 320 KB or less. It simulates the phone on a computer and
leaves out Google Fonts, so use it to compare versions, not as the time on a learner's iPhone. Run it alone, with nothing else running.

The product number (what success looks like) is in `docs/PRODUCT.md`.
To change a target, edit it here and in `tests/speed.mjs` in the same pull request.
