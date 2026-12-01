# Speak Like a Leader — Week 1 test version

A free, installable web app (no server) for practising English speaking: record, listen, compare.
Week 1 "Clear Mouth" (Days 1–5 + Saturday Boss). Everything runs in the browser; recordings stay on the device.

- Speech-to-text: Whisper in the browser via Transformers.js (downloads once, then works offline)
- Model voice: the browser's built-in voices
- Hosting: any static host (GitHub Pages)

Run locally: `python3 -m http.server 8080` and open http://localhost:8080 (microphone needs localhost or HTTPS).
