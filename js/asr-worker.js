// Whisper speech-to-text inside the browser (Transformers.js). Audio never leaves the device.
// The model downloads once and is cached by the browser for offline use.
import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";

env.allowLocalModels = false;

const MODELS = { tiny: "Xenova/whisper-tiny.en", base: "Xenova/whisper-base.en" };
let current = null, transcriber = null;

async function getTranscriber(size) {
  if (transcriber && current === size) return transcriber;
  current = size;
  transcriber = await pipeline("automatic-speech-recognition", MODELS[size] || MODELS.tiny, {
    progress_callback: (p) => {
      if (p.status === "progress" && p.total) self.postMessage({ type: "progress", file: p.file, loaded: p.loaded, total: p.total });
    }
  });
  return transcriber;
}

self.onmessage = async (e) => {
  const { id, audio, size, warm, words } = e.data;
  try {
    const t = await getTranscriber(size);
    if (warm) { self.postMessage({ type: "ready", id }); return; }
    if (words) {
      // Word timings (used by the emphasis detector). If the model can't give them, fall back to plain text.
      try {
        const out = await t(audio, { return_timestamps: "word" });
        const chunks = (out.chunks || []).map((c) => ({ text: c.text.trim(), start: c.timestamp?.[0] ?? null, end: c.timestamp?.[1] ?? null }));
        self.postMessage({ type: "result", id, text: (out.text || "").trim(), chunks });
        return;
      } catch (_) { /* fall through */ }
    }
    const out = await t(audio, { chunk_length_s: 30, stride_length_s: 5 });
    self.postMessage({ type: "result", id, text: (out.text || "").trim() });
  } catch (err) {
    self.postMessage({ type: "error", id, message: String(err && err.message || err) });
  }
};
