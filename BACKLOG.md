# Backlog

Ideas and release tasks that are agreed but not built yet. Newest first.

## Before the customer release

### Remove test mode from the customer release
Today, learners who used the test version keep the tester tools, and anyone can turn them on by
tapping the version line five times (`js/app.js`, `S.profile.tester`). The tools are:
- the "Note an improvement" button on every screen (`data-fb`)
- the "How was today?" feedback card at the end of a day
- "Tester mode: unlock all days" in Settings → Testing and your data (`S.profile.unlockAll`)

For the customer build: remove these (or keep them behind a build flag that is off), remove the
five-tap switch, and make sure nobody's saved `tester` / `unlockAll` settings carry over.

### GDPR: remove all personal data, including backup files
Give the learner one clear "Delete all my data" action that removes everything the app keeps:
- progress and profile in `localStorage` (name, settings, scores, streak)
- voice recordings and notes in IndexedDB
- cached voice audio (natural voice cache, offline lesson audio)
- the online backup copy, once online backup exists (see below)

Tell the learner that backup files they saved themselves ("Save backup",
`speak-leader-backup.json`) are on their device and they should delete those too. Write a short
privacy note: what is stored, where, for how long, and how to delete it.

## After we publish on the final domain and infrastructure

### Automatic online backup
Today progress lives only on the device, with a manual "Save backup" / restore file in Settings.
Once the app runs on its final domain with a backend:
- back up progress automatically (e.g. after each finished day), with sign-in so it can be restored
  on a new phone
- decide whether recordings are included (size, consent)
- the GDPR delete above must also delete the online copy
