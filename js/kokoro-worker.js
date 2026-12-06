// Natural voice: Kokoro-82M (Apache 2.0) running inside the browser with Transformers.js.
// The model downloads once from Hugging Face and is cached by the browser, so it works offline afterwards.
import { KokoroTTS } from "https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js";

const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
let ttsPromise = null;

function load() {
  if (!ttsPromise) {
    ttsPromise = KokoroTTS.from_pretrained(MODEL, {
      dtype: "q8",      // smallest good-quality version, works on every device
      device: "wasm",
      progress_callback: (p) => {
        if (p.status === "progress" && p.total) self.postMessage({ type: "progress", file: p.file, loaded: p.loaded, total: p.total });
      }
    }).catch((e) => { ttsPromise = null; throw e; });
  }
  return ttsPromise;
}

self.onmessage = async (e) => {
  const { id, text, voice, speed, warm } = e.data;
  try {
    const tts = await load();
    if (warm) return self.postMessage({ type: "ready", id });
    const audio = await tts.generate(text, { voice: voice || "af_heart", speed: speed || 1 });
    const blob = audio.toBlob();
    self.postMessage({ type: "audio", id, blob });
  } catch (err) {
    self.postMessage({ type: "error", id, message: String((err && err.message) || err) });
  }
};
