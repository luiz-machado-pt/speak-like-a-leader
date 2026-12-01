// Recording + on-device sound analysis (no server).
export class Recorder {
  constructor() { this.chunks = []; this.stream = null; this.rec = null; this.analyser = null; this.ctx = null; }
  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const types = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg"];
    const mimeType = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || "";
    this.rec = new MediaRecorder(this.stream, mimeType ? { mimeType } : undefined);
    this.chunks = [];
    this.rec.ondataavailable = e => e.data.size && this.chunks.push(e.data);
    this.rec.start(250);
    this.t0 = performance.now();
    // live level meter
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    src.connect(this.analyser);
    this.buf = new Float32Array(this.analyser.fftSize);
  }
  level() {
    if (!this.analyser) return 0;
    this.analyser.getFloatTimeDomainData(this.buf);
    let s = 0; for (const v of this.buf) s += v * v;
    return Math.min(1, Math.sqrt(s / this.buf.length) * 6);
  }
  elapsed() { return this.t0 ? (performance.now() - this.t0) / 1000 : 0; }
  async stop() {
    if (!this.rec) return null;
    const done = new Promise(res => (this.rec.onstop = res));
    this.rec.stop();
    await done;
    this.stream.getTracks().forEach(t => t.stop());
    try { await this.ctx.close(); } catch {}
    const blob = new Blob(this.chunks, { type: this.rec.mimeType || "audio/webm" });
    this.rec = null;
    return blob;
  }
  cancel() { try { this.rec && this.rec.stop(); } catch {} this.stream?.getTracks().forEach(t => t.stop()); try { this.ctx?.close(); } catch {} this.rec = null; }
}

// Decode any recorded blob to 16 kHz mono Float32Array (what Whisper expects).
export async function decodeTo16k(blob) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
  try { await ctx.close(); } catch {}
  const length = Math.ceil(buf.duration * 16000);
  const off = new OfflineAudioContext(1, length, 16000);
  const src = off.createBufferSource();
  src.buffer = buf; src.connect(off.destination); src.start();
  const out = await off.startRendering();
  return out.getChannelData(0);
}

// Speech/silence analysis on 16k samples: duration, speaking time, pauses, waveform peaks.
export function analyse(samples, sr = 16000) {
  const win = Math.round(sr * 0.03); // 30 ms frames
  const rms = [];
  for (let i = 0; i + win <= samples.length; i += win) {
    let s = 0; for (let j = i; j < i + win; j++) s += samples[j] * samples[j];
    rms.push(Math.sqrt(s / win));
  }
  const sorted = [...rms].sort((a, b) => a - b);
  const noise = sorted[Math.floor(sorted.length * 0.1)] || 0;
  const peak = sorted[Math.floor(sorted.length * 0.95)] || 0;
  const thr = noise + (peak - noise) * 0.18;
  const voiced = rms.map(v => v > thr);
  const first = voiced.indexOf(true), last = voiced.lastIndexOf(true);
  const frameSec = win / sr;
  const speakSpan = first >= 0 ? (last - first + 1) * frameSec : 0;
  // pauses ≥ 0.5 s inside the speaking span
  let pauses = 0, run = 0;
  for (let i = first; i <= last && first >= 0; i++) {
    if (!voiced[i]) run++; else { if (run * frameSec >= 0.5) pauses++; run = 0; }
  }
  // 60 waveform peaks for display
  const N = 60, step = Math.max(1, Math.floor(rms.length / N)), maxR = Math.max(...rms, 1e-6);
  const peaks = [];
  for (let i = 0; i < N; i++) {
    const seg = rms.slice(i * step, (i + 1) * step);
    peaks.push(seg.length ? Math.max(...seg) / maxR : 0);
  }
  return { seconds: +(samples.length / sr).toFixed(1), speakSeconds: +speakSpan.toFixed(1), pauses, peaks };
}
