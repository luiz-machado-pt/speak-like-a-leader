// Main-thread wrapper for the Whisper worker.
let worker = null, seq = 0;
const pending = new Map();
let progressHandler = () => {};

function ensure() {
  if (worker) return worker;
  worker = new Worker(new URL("./asr-worker.js", import.meta.url), { type: "module" });
  worker.onmessage = (e) => {
    const m = e.data;
    if (m.type === "progress") return progressHandler(m);
    const p = pending.get(m.id);
    if (!p) return;
    pending.delete(m.id);
    if (m.type === "error") p.reject(new Error(m.message)); else p.resolve(m.text ?? "");
  };
  worker.onerror = (e) => { for (const p of pending.values()) p.reject(new Error(e.message || "Speech model failed to load")); pending.clear(); };
  return worker;
}

export function onProgress(fn) { progressHandler = fn; }

function call(payload) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ensure().postMessage({ id, ...payload });
  });
}

export const warmUp = (size = "tiny") => call({ warm: true, size });
export const transcribe = (audio, size = "tiny") => call({ audio, size });
