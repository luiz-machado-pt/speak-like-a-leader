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

// ---------- Voice Meter: pitch, melody, sentence endings, volume (all on the device) ----------
// Pitch with a simplified YIN on 8 kHz audio, 20 ms hop. Fast enough for a 3-minute recording on a phone.
export function voiceMeter(samples16k) {
  const sr = 8000, x = new Float32Array(Math.floor(samples16k.length / 2));
  for (let i = 0; i < x.length; i++) x[i] = (samples16k[2 * i] + samples16k[2 * i + 1]) / 2;
  const W = 256, hop = 160, minLag = Math.floor(sr / 400), maxLag = Math.ceil(sr / 70);
  const frames = [];
  const d = new Float32Array(maxLag + 1);
  for (let start = 0; start + W + maxLag < x.length; start += hop) {
    let e = 0; for (let j = 0; j < W; j++) e += x[start + j] * x[start + j];
    const rms = Math.sqrt(e / W);
    let f0 = 0;
    if (rms > 0.005) {
      for (let tau = 1; tau <= maxLag; tau++) { let s = 0; for (let j = 0; j < W; j++) { const q = x[start + j] - x[start + j + tau]; s += q * q; } d[tau] = s; }
      let run = 0, best = -1;
      for (let tau = 1; tau <= maxLag; tau++) {
        run += d[tau];
        const cm = run > 0 ? (d[tau] * tau) / run : 1;
        if (tau >= minLag && cm < 0.15) { best = tau; while (best + 1 <= maxLag && d[best + 1] < d[best]) best++; break; }
      }
      if (best > 0) f0 = sr / best;
    }
    frames.push({ t: start / sr, rms, f0 });
  }
  if (!frames.length) return null;
  // speech / silence threshold from the loudness distribution
  const sorted = frames.map((f) => f.rms).sort((a, b) => a - b);
  const noise = sorted[Math.floor(sorted.length * 0.1)], peak = sorted[Math.floor(sorted.length * 0.95)];
  const thr = noise + (peak - noise) * 0.15;
  const voicedF0 = frames.filter((f) => f.f0 && f.rms > thr).map((f) => f.f0).sort((a, b) => a - b);
  if (voicedF0.length < 10) return null;
  const med = voicedF0[Math.floor(voicedF0.length / 2)];
  const st = (f) => 12 * Math.log2(f / med);
  const pct = (arr, p) => arr[Math.min(arr.length - 1, Math.floor(arr.length * p))];
  const range = +(st(pct(voicedF0, 0.9)) - st(pct(voicedF0, 0.1))).toFixed(1);
  // phrases: speech runs separated by >= 0.3 s of silence
  const phrases = []; let cur = null, silent = 0;
  for (const f of frames) {
    if (f.rms > thr) { if (!cur) cur = { s: f.t, e: f.t, fr: [] }; cur.e = f.t; cur.fr.push(f); silent = 0; }
    else if (cur) { silent += hop / sr; if (silent >= 0.3) { phrases.push(cur); cur = null; silent = 0; } }
  }
  if (cur) phrases.push(cur);
  const endings = phrases.filter((p) => p.e - p.s >= 0.6).map((p) => {
    const tail = p.fr.filter((f) => f.t >= p.e - 0.6);
    const last = tail.filter((f) => f.t >= p.e - 0.25 && f.f0).map((f) => st(f.f0));
    const before = tail.filter((f) => f.t < p.e - 0.25 && f.f0).map((f) => st(f.f0));
    const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
    let dir = "flat";
    if (last.length >= 2 && before.length >= 2) { const delta = mean(last) - mean(before); dir = delta < -0.8 ? "down" : delta > 0.8 ? "up" : "flat"; }
    const phraseRms = mean(p.fr.map((f) => f.rms)), endRms = mean(p.fr.filter((f) => f.t >= p.e - 0.3).map((f) => f.rms));
    const endDb = +(20 * Math.log10(endRms / phraseRms)).toFixed(1);
    return { dir, endDb, strong: endDb > -6 };
  });
  const n = endings.length || 1;
  const loud = sorted.filter((v) => v > thr);
  return {
    melody: range,                                                     // semitones between low and high notes
    endings,                                                           // per phrase
    falling: Math.round((endings.filter((e) => e.dir === "down").length / n) * 100),
    strongEnds: Math.round((endings.filter((e) => e.strong).length / n) * 100),
    lastDir: endings.length ? endings[endings.length - 1].dir : "flat",
    lastStrong: endings.length ? endings[endings.length - 1].strong : true,
    volumeDb: loud.length ? +(20 * Math.log10(loud[Math.floor(loud.length / 2)])).toFixed(1) : null
  };
}
