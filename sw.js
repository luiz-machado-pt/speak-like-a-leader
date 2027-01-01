// Offline support. The app's own files are stored as ONE matching set per version:
// a new version is downloaded completely in the background, and only then replaces the old one.
// (Before, files were fetched one by one, so a phone could get a new app.js with an older tts.js
// right after an update, and show a blank screen.)
// The speech model is cached by Transformers.js itself.
const CACHE = "sll-v341";
const SHELL = ["./", "index.html", "css/styles.css", "js/app.js", "js/content.js", "js/store.js", "js/tts.js", "js/audio.js", "js/asr.js", "js/asr-worker.js", "js/score.js", "js/coach.js", "js/content2.js", "js/industries.js", "js/examples.js", "js/zip.js", "js/kokoro-worker.js", "js/speechkey.js", "js/studio.js", "js/access.js", "js/i18n.js", "js/sync.js", "js/count.js", "js/course.js", "js/traveler.js", "js/traveler2.js", "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-192.png", "icon-512.png"];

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
const REDONE = ["/audio/el_adam/3d474e89.mp3","/audio/el_matilda/acf899c8.mp3","/audio/el_matilda/3b59d207.mp3","/audio/el_adam/95d7ee4d.mp3","/audio/el_adam/b6922825.mp3","/audio/el_adam/36499038.mp3","/audio/el_adam/92e10c79.mp3","/audio/el_matilda/71facbc4.mp3","/audio/el_matilda/14d513c8.mp3","/audio/el_matilda/801898c3.mp3","/audio/el_matilda/c15fc66a.mp3","/audio/el_adam/fe0c3bd8.mp3","/audio/el_adam/ad963a58.mp3","/audio/el_adam/f4cb1538.mp3","/audio/el_adam/15e637b8.mp3","/audio/el_adam/9d8f9dd9.mp3","/audio/el_adam/52d61f31.mp3","/audio/el_adam/0a429570.mp3","/audio/el_matilda/7dd69ea1.mp3","/audio/el_matilda/42cdaa61.mp3","/audio/el_matilda/c7522041.mp3","/audio/el_matilda/54a10d01.mp3","/audio/el_matilda/30a5e598.mp3","/audio/el_matilda/9d2b2536.mp3","/audio/el_matilda/4f07f85b.mp3","/audio/el_adam/06e04f41.mp3","/audio/el_adam/0a532014.mp3","/audio/el_adam/0ba2e123.mp3","/audio/el_adam/0ceef639.mp3","/audio/el_adam/1547ad02.mp3","/audio/el_adam/15caf5fd.mp3","/audio/el_adam/19061466.mp3","/audio/el_adam/1a018c0b.mp3","/audio/el_adam/23dc18a3.mp3","/audio/el_adam/2a5dbd71.mp3","/audio/el_adam/2aca69d9.mp3","/audio/el_adam/2b8649f2.mp3","/audio/el_adam/2c446c17.mp3","/audio/el_adam/2d6f8299.mp3","/audio/el_adam/2eec725b.mp3","/audio/el_adam/31919694.mp3","/audio/el_adam/353a2d03.mp3","/audio/el_adam/38464d59.mp3","/audio/el_adam/3a0205a0.mp3","/audio/el_adam/3bf69a1c.mp3","/audio/el_adam/4226fb46.mp3","/audio/el_adam/46c6995e.mp3","/audio/el_adam/47126aef.mp3","/audio/el_adam/48011986.mp3","/audio/el_adam/4ea1048f.mp3","/audio/el_adam/50ad7d31.mp3","/audio/el_adam/5170cdf8.mp3","/audio/el_adam/5ad32952.mp3","/audio/el_adam/5b1d220c.mp3","/audio/el_adam/5b6c5dc8.mp3","/audio/el_adam/5dd4da70.mp3","/audio/el_adam/62e60255.mp3","/audio/el_adam/67127aba.mp3","/audio/el_adam/6b65d1a4.mp3","/audio/el_adam/6b9c2b21.mp3","/audio/el_adam/79c8133e.mp3","/audio/el_adam/7c7ddeee.mp3","/audio/el_adam/7e2cd8dd.mp3","/audio/el_adam/7fd21ec4.mp3","/audio/el_adam/818925ca.mp3","/audio/el_adam/850ca4ca.mp3","/audio/el_adam/87444bfb.mp3","/audio/el_adam/895afca4.mp3","/audio/el_adam/89dd8e3a.mp3","/audio/el_adam/8a098189.mp3","/audio/el_adam/8bb2f925.mp3","/audio/el_adam/8d6c2a1e.mp3","/audio/el_adam/8ff84449.mp3","/audio/el_adam/9289408d.mp3","/audio/el_adam/9614fe5f.mp3","/audio/el_adam/981f9a22.mp3","/audio/el_adam/a0f31ddc.mp3","/audio/el_adam/a2aed891.mp3","/audio/el_adam/a810fe32.mp3","/audio/el_adam/aae2b27c.mp3","/audio/el_adam/ae60d04b.mp3","/audio/el_adam/aefebe2e.mp3","/audio/el_adam/af81e8df.mp3","/audio/el_adam/b2d6496f.mp3","/audio/el_adam/b8cbd70f.mp3","/audio/el_adam/b9b180ce.mp3","/audio/el_adam/bdd71a0f.mp3","/audio/el_adam/c11ea0cb.mp3","/audio/el_adam/c499b74d.mp3","/audio/el_adam/c6e24c9a.mp3","/audio/el_adam/d140823a.mp3","/audio/el_adam/d40c383f.mp3","/audio/el_adam/d6818f56.mp3","/audio/el_adam/da66b65c.mp3","/audio/el_adam/dc456832.mp3","/audio/el_adam/dea79ced.mp3","/audio/el_adam/e280d0fc.mp3","/audio/el_adam/ee7f3b14.mp3","/audio/el_adam/eeb238bd.mp3","/audio/el_adam/f266ed89.mp3","/audio/el_adam/f2f5ff2d.mp3","/audio/el_adam/f3c8a18f.mp3","/audio/el_adam/f542b73f.mp3","/audio/el_adam/f5918d44.mp3","/audio/el_adam/f6dd9144.mp3","/audio/el_matilda/ce38b360.mp3"];
const dropRedone = () => caches.open("sll-audio3").then((c) => c.keys().then((rs) => Promise.all(rs.filter((r) => REDONE.some((p) => new URL(r.url).pathname.endsWith(p))).map((r) => c.delete(r)))));
// Only our own old caches go (old app versions, old audio caches): the speech model ("transformers-cache", 75 MB) stays across updates.
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("sll-") && k !== CACHE && k !== "sll-audio3").map((k) => caches.delete(k)))).then(dropRedone).then(() => self.clients.claim())); });

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const sameOrigin = url.origin === location.origin;
  const isLib = /cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.host);
  if (!sameOrigin && !isLib) return;
  if (url.searchParams.has("check")) return; // "Check for updates": straight to the server
  // Bundled libraries (js/vendor/: the recording cleaner, 3 MB): kept in their own cache across app updates
  if (sameOrigin && url.pathname.includes("/js/vendor/")) {
    e.respondWith(caches.open("vendor-1").then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((res) => { if (res.ok) c.put(e.request, res.clone()); return res; }))));
    return;
  }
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

// Daily practice reminder (sent by the code service, see server/worker.js sendReminders)
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Speak Like a Leader", { body: d.body || "", icon: "icon-192.png", badge: "icon-192.png", tag: d.tag || "daily", data: { url: d.url || "./#/" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "./#/", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const w = list.find((c) => c.url.startsWith(self.registration.scope));
    if (w) { w.focus(); return w.navigate ? w.navigate(url).catch(() => {}) : null; }
    return self.clients.openWindow(url);
  }));
});
// Settings → "Check notifications on this phone" asks which version handles notifications
self.addEventListener("message", (e) => { if (e.data?.sll === "version" && e.ports?.[0]) e.ports[0].postMessage({ cache: CACHE, push: true }); });
