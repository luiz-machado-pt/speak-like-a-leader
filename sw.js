// Offline support: cache the app shell. The speech model is cached by Transformers.js itself.
const CACHE = "sll-v48";
const SHELL = ["./", "index.html", "css/styles.css", "js/app.js", "js/content.js", "js/store.js", "js/tts.js", "js/audio.js", "js/asr.js", "js/asr-worker.js", "js/score.js", "js/coach.js", "js/content2.js", "js/industries.js", "js/kokoro-worker.js", "js/speechkey.js", "js/studio.js", "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

// Network first for app files (so updates arrive), cache fallback when offline.
// Cache first for third-party libraries and fonts.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const sameOrigin = url.origin === location.origin;
  const isLib = /cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.host);
  if (!sameOrigin && !isLib) return;
  if (isLib) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })));
    return;
  }
  // cache: "no-cache" makes the browser check GitHub for a newer file every time (GitHub Pages otherwise allows 10-minute stale copies).
  e.respondWith(fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" }).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
