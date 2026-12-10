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

