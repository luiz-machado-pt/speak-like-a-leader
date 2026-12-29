// Storage on the phone. Progress JSON in localStorage, audio blobs in IndexedDB. (Online backup: sync.js.)
const KEY = "sll.progress.v1";

const DEFAULT = {
  profile: { name: "", role: "", voice: "", model: "base", unlockAll: true },
  xp: 0, streak: 0, lastDay: null, talkSeconds: 0,
  days: {},          // day -> { done, xp, steps: {stepIndex: result}, completedAt }
  baseline: {},      // { free: result, read: result }
  rating: {},        // day1 self-rating
  sounds: [],        // Day 4 signature sounds
  cards: [],         // collected leader lines
  feedback: []       // tester notes: {at, day, step, text}
};

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT);
    return { ...structuredClone(DEFAULT), ...JSON.parse(raw) };
  } catch { return structuredClone(DEFAULT); }
}
export function save(state) {
  if (window.__wiping) return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn("save failed", e); }
}
export function reset() { try { localStorage.removeItem(KEY); } catch {} }

// --- IndexedDB for audio ---
let dbp;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open("sll-audio", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("clips");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
export async function putClip(id, blob) {
  try {
    const d = await db();
    await new Promise((res, rej) => { const t = d.transaction("clips", "readwrite"); t.objectStore("clips").put(blob, id); t.oncomplete = res; t.onerror = () => rej(t.error); });
  } catch (e) { console.warn("clip save failed", e); }
}
export async function delClip(id) {
  try { const d = await db(); d.transaction("clips", "readwrite").objectStore("clips").delete(id); } catch {}
}
export async function listClips() {
  try { const d = await db(); return await new Promise((res) => { const r = d.transaction("clips").objectStore("clips").getAllKeys(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); }); } catch { return []; }
}
export async function getClip(id) {
  try {
    const d = await db();
    return await new Promise((res, rej) => { const r = d.transaction("clips").objectStore("clips").get(id); r.onsuccess = () => res(r.result || null); r.onerror = () => rej(r.error); });
  } catch { return null; }
}

export function exportReport(state) {
  const lines = [];
  lines.push(`# Speak Like a Leader: test report`, ``, `Exported: ${new Date().toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC`, `XP: ${state.xp} · Talk time: ${Math.round(state.talkSeconds / 60)} min`, ``);
  lines.push(`## Results by day`);
  for (const [day, d] of Object.entries(state.days)) {
    lines.push(``, `### Day ${day}${d.done ? " (done)" : ""}`);
    for (const [i, r] of Object.entries(d.steps || {})) {
      if (!r || !r.metrics) continue;
      const m = r.metrics;
      lines.push(`- Step ${i} (${r.role}): match ${m.match ?? "–"}%, ${m.wpm ?? "–"} wpm, fillers/min ${m.fillersPerMin ?? "–"}, seconds ${m.seconds}${r.coachVote ? `, coach ${r.coachVote}` : ""}`);
      if (r.transcript) lines.push(`  - Heard: “${r.transcript}”`);
    }
  }
  lines.push(``, `## Tester notes`);
  for (const f of state.feedback) lines.push(`- [Day ${f.day ?? "–"} · ${f.where}] ${f.text}`);
  lines.push(``, `## Raw data`, "```json", JSON.stringify(state, null, 1), "```");
  return lines.join("\n");
}

// "Delete all my data": everything this app keeps on the device (progress, profile, access code,
// recordings, voice and lesson audio, downloaded models, offline files). The online backup is deleted
// separately, first (sync.js deleteAccount), by Settings.
export async function deleteEverything() {
  // The learner's data: progress, settings, access code, recordings, audio made from their own words.
  // The app files and the course audio stay (they hold nothing personal), so the app still opens offline.
  let dev = null; try { dev = localStorage.getItem("sll.devserver"); } catch {} // testing override only, not personal
  try { localStorage.clear(); } catch {}
  try { sessionStorage.clear(); } catch {}
  const names = new Set(["sll-audio", "sll-tts"]);
  try { (await indexedDB.databases?.() || []).forEach((d) => d.name && names.add(d.name)); } catch {}
  const del = (n) => new Promise((res) => { try { const r = indexedDB.deleteDatabase(n); r.onsuccess = r.onerror = r.onblocked = () => res(); } catch { res(); } });
  await Promise.race([Promise.all([...names].map(del)), new Promise((r) => setTimeout(r, 3000))]); // never hang
  try { await Promise.all((await caches.keys()).filter((k) => !/^sll-(v\d+|audio\d*)$/.test(k)).map((k) => caches.delete(k))); } catch {}
  try { localStorage.clear(); if (dev) localStorage.setItem("sll.devserver", dev); } catch {}
}
