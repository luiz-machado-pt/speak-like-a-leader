// Local-only storage. Progress JSON in localStorage, audio blobs in IndexedDB.
const KEY = "sll.progress.v1";

const DEFAULT = {
  profile: { name: "", role: "", voice: "", model: "tiny", unlockAll: true },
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
export async function getClip(id) {
  try {
    const d = await db();
    return await new Promise((res, rej) => { const r = d.transaction("clips").objectStore("clips").get(id); r.onsuccess = () => res(r.result || null); r.onerror = () => rej(r.error); });
  } catch { return null; }
}

export function exportReport(state) {
  const lines = [];
  lines.push(`# Speak Like a Leader — test report`, ``, `Exported: ${new Date().toISOString()}`, `XP: ${state.xp} · Talk time: ${Math.round(state.talkSeconds / 60)} min`, ``);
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
