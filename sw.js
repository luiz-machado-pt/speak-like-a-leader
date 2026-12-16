// Offline support. The app's own files are stored as ONE matching set per version:
// a new version is downloaded completely in the background, and only then replaces the old one.
// (Before, files were fetched one by one, so a phone could get a new app.js with an older tts.js
// right after an update, and show a blank screen.)
// The speech model is cached by Transformers.js itself.
const CACHE = "sll-v152";
const SHELL = ["./", "index.html", "css/styles.css", "js/app.js", "js/content.js", "js/store.js", "js/tts.js", "js/audio.js", "js/asr.js", "js/asr-worker.js", "js/score.js", "js/coach.js", "js/content2.js", "js/industries.js", "js/kokoro-worker.js", "js/speechkey.js", "js/studio.js", "js/access.js", "js/i18n.js", "js/sync.js", "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-192.png", "icon-512.png"];

const LANDINGS = new Set(["leader", "traveler", "curso", "leads"]); // one folder per course landing page
const abs = (u) => new URL(u, self.registration.scope).href;
const SHELL_SET = new Set(SHELL.map(abs));

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // "?v=" gives every file a fresh address, so no server or browser cache can hand back an old copy
    await Promise.all(SHELL.map(async (u) => {
      const res = await fetch(abs(u) + "?v=" + CACHE, { cache: "no-store", credentials: "same-origin" });
      if (!res.ok) throw new Error("update: " + u + " " + res.status);
      await c.put(abs(u), res);
    }));
    await self.skipWaiting();
  })());
});
// Recordings replaced after release: phones that already cached the old file drop it and fetch the new one.
const REDONE = ["/audio/el_adam/97e1bec4.mp3"];
const dropRedone = () => caches.open("sll-audio3").then((c) => c.keys().then((rs) => Promise.all(rs.filter((r) => REDONE.some((p) => new URL(r.url).pathname.endsWith(p))).map((r) => c.delete(r)))));
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== "sll-audio3").map((k) => caches.delete(k)))).then(dropRedone).then(() => self.clients.claim())); });

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const sameOrigin = url.origin === location.origin;
  const isLib = /cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.host);
  if (!sameOrigin && !isLib) return;
  if (url.searchParams.has("check")) return; // "Check for updates": straight to the server
  if (isLib) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })));
    return;
  }
  // Course landing pages (/leader/, /traveler/, the old /curso/ address): their own pages, network first.
  const top = url.pathname.slice(new URL(abs("./")).pathname.length).split("/")[0];
  if (LANDINGS.has(top)) {
    e.respondWith(fetch(e.request, { cache: "no-cache" }).catch(() => caches.match(e.request, { ignoreSearch: true }))); // always the newest page (checks with the server)
    return;
  }
  // App files: always from this version's stored set (the page itself counts as "./").
  const key = e.request.mode === "navigate" ? abs("./") : url.origin + url.pathname;
  if (SHELL_SET.has(key)) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(key)).then((hit) => hit || fetch(e.request)));
    return;
  }
  // Recorded lesson audio never changes (the file name is a hash of voice + sentence): stored copy first.
  if (/\/audio\/[a-z_]+\/[0-9a-f]{8}\.mp3$/.test(url.pathname)) {
    e.respondWith(caches.open("sll-audio3").then((c) => c.match(url.pathname + url.search).then((hit) => hit || fetch(e.request, { cache: "no-store" }).then((res) => { if (res.ok) c.put(url.pathname + url.search, res.clone()); return res; }))));
    return;
  }
  // Everything else on this site (the audio list…): network first, stored copy when offline.
  e.respondWith(fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" }).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
