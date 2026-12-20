// Recording + on-device sound analysis (no server).
export class Recorder {
  constructor() { this.chunks = []; this.stream = null; this.rec = null; this.analyser = null; this.ctx = null; }
  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    const types = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg"];
    const mimeType = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || "";
    // what is stored: the voice with background noise and rumble removed (if the denoiser is ready), else the plain microphone
    let recStream = this.stream;
    try { const c = cleanStream(this.stream); if (c) { recStream = c.stream; this.cctx = c.ctx; } } catch {}
    this.rec = new MediaRecorder(recStream, mimeType ? { mimeType } : undefined);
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
    try { this.rec.requestData?.(); } catch {}
    try { this.rec.stop(); } catch {}
    // some phones (iPhone) don't always fire "stop": don't wait forever, use what was recorded
    await Promise.race([done, new Promise(res => setTimeout(res, 2500))]);
    this.stream.getTracks().forEach(t => t.stop());
    try { await this.ctx.close(); } catch {}
    try { await this.cctx?.close(); } catch {} this.cctx = null;
    const blob = new Blob(this.chunks, { type: this.rec.mimeType || "audio/webm" });
    this.rec = null;
    return blob;
  }
  cancel() { try { this.rec && this.rec.stop(); } catch {} this.stream?.getTracks().forEach(t => t.stop()); try { this.ctx?.close(); } catch {} try { this.cctx?.close(); } catch {} this.cctx = null; this.rec = null; }
}

// ---------- cleaner recordings ----------
// RNNoise (js/vendor/rnnoise.js, open source, runs on the phone) removes background noise (fans, traffic, keyboard,
// hum) and leaves the voice as it is: no pitch, EQ or compression changes. A gentle high-pass first takes out rumble
// below the voice. The denoiser (3 MB, cached after the first time) loads in the background; until it's ready,
// recordings use the plain microphone (with the browser's own noise suppression and echo cancellation).
let rnn = null, rnnP = null;
export function loadDenoiser() {
  return (rnnP ||= import("./vendor/rnnoise.js").then((m) => m.Rnnoise.load()).then((r) => (rnn = r)).catch(() => { rnnP = null; return null; }));
}
function cleanStream(stream) {
  if (!rnn) { loadDenoiser(); return null; }
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx; try { ctx = new AC({ sampleRate: 48000 }); } catch { ctx = new AC(); } // RNNoise works on 48 kHz frames
  if (ctx.sampleRate !== 48000) { try { ctx.close(); } catch {} return null; }
  const src = ctx.createMediaStreamSource(stream);
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 70; hp.Q.value = 0.7;
  const sp = ctx.createScriptProcessor(1024, 1, 1), dest = ctx.createMediaStreamDestination();
  const N = rnn.frameSize, st = rnn.createDenoiseState(), frame = new Float32Array(N);
  let inQ = new Float32Array(0), outQ = new Float32Array(0);
  const cat = (a, b) => { const c = new Float32Array(a.length + b.length); c.set(a); c.set(b, a.length); return c; };
  sp.onaudioprocess = (e) => {
    const x = e.inputBuffer.getChannelData(0), y = e.outputBuffer.getChannelData(0);
    inQ = cat(inQ, x);
    let done = new Float32Array(0);
    while (inQ.length >= N) {
      for (let i = 0; i < N; i++) frame[i] = inQ[i] * 32768; // RNNoise expects 16-bit sample values
      st.processFrame(frame);
      const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = frame[i] / 32768;
      done = cat(done, o); inQ = inQ.subarray(N);
    }
    outQ = cat(outQ, done);
    const k = Math.min(y.length, outQ.length), lead = y.length - k; // a few ms of delay at the very start
    y.fill(0, 0, lead); y.set(outQ.subarray(0, k), lead); outQ = outQ.subarray(k);
  };
  src.connect(hp); hp.connect(sp); sp.connect(dest);
  ctx.resume?.();
  const close0 = ctx.close.bind(ctx);
  ctx.close = () => { try { st.destroy(); } catch {} sp.onaudioprocess = null; return close0(); };
  return { stream: dest.stream, ctx };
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

// ---------- Emphasis: which word was the "hero"? ----------
// Score each word by pitch, loudness and length (the three things English stress uses).
// Word times come from the speech model when available, otherwise they are estimated
// by spreading the speaking time over the words in proportion to their syllables.
const FUNCTION_WORDS = new Set(["a", "an", "the", "to", "of", "and", "or", "in", "on", "at", "we", "i", "it", "is", "are", "be", "for", "not", "but", "its", "it's", "our", "my", "your"]);
const syllables = (w) => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, "").replace(/e$/, "").match(/[aeiouy]+/g) || []).length);
// relative length used to estimate word timings: function words are said quickly
const weight = (w) => (FUNCTION_WORDS.has(w.toLowerCase().replace(/[^a-z']/g, "")) ? 0.6 : syllables(w));
export function emphasis(samples16k, wordsList, chunks = null) {
  const sr = 8000, x = new Float32Array(Math.floor(samples16k.length / 2));
  for (let i = 0; i < x.length; i++) x[i] = (samples16k[2 * i] + samples16k[2 * i + 1]) / 2;
  const W = 256, hop = 80, minLag = 20, maxLag = 115, d = new Float32Array(maxLag + 1), fr = [];
  for (let s = 0; s + W + maxLag < x.length; s += hop) {
    let e = 0; for (let j = 0; j < W; j++) e += x[s + j] * x[s + j];
    const rms = Math.sqrt(e / W); let f0 = 0;
    if (rms > 0.005) {
      for (let t = 1; t <= maxLag; t++) { let q = 0; for (let j = 0; j < W; j++) { const v = x[s + j] - x[s + j + t]; q += v * v; } d[t] = q; }
      let run = 0; for (let t = 1; t <= maxLag; t++) { run += d[t]; if (t >= minLag && (d[t] * t) / run < 0.15) { let b = t; while (b + 1 <= maxLag && d[b + 1] < d[b]) b++; f0 = sr / b; break; } }
    }
    fr.push({ t: s / sr, rms, f0 });
  }
  if (!fr.length || !wordsList.length) return null;
  const sorted = fr.map((f) => f.rms).sort((a, b) => a - b);
  const thr = sorted[Math.floor(sorted.length * 0.1)] + (sorted[Math.floor(sorted.length * 0.95)] - sorted[Math.floor(sorted.length * 0.1)]) * 0.15;
  const voiced = fr.filter((f) => f.rms > thr);
  if (voiced.length < 5) return null;
  // word spans
  let spans = null;
  if (chunks && chunks.length === wordsList.length && chunks.every((c) => c.start != null && c.end != null)) spans = chunks.map((c) => [c.start, c.end]);
  else {
    const t0 = voiced[0].t, t1 = voiced[voiced.length - 1].t + W / sr;
    const syl = wordsList.map(weight), tot = syl.reduce((a, b) => a + b, 0);
    let acc = t0; spans = syl.map((n) => { const a = acc; acc += ((t1 - t0) * n) / tot; return [a, acc]; });
  }
  const f0s = voiced.filter((f) => f.f0).map((f) => f.f0).sort((a, b) => a - b), med = f0s[Math.floor(f0s.length / 2)] || 150;
  const raw = spans.map(([a, b], i) => {
    const inW = fr.filter((f) => f.t >= a && f.t < b && f.rms > thr);
    const p = inW.filter((f) => f.f0).map((f) => 12 * Math.log2(f.f0 / med));
    const top = (arr) => { if (!arr.length) return 0; const s2 = [...arr].sort((u, v) => v - u); return s2.slice(0, Math.max(1, Math.ceil(s2.length / 3))).reduce((u, v) => u + v, 0) / Math.max(1, Math.ceil(s2.length / 3)); };
    return { pitch: top(p), loud: top(inW.map((f) => 20 * Math.log10(f.rms + 1e-6))), dur: (b - a) / syllables(wordsList[i]) };
  });
  const z = (k) => { const v = raw.map((r) => r[k]), m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1; return v.map((x2) => (x2 - m) / sd); };
  const zp = z("pitch"), zl = z("loud"), zd = z("dur");
  const scores = raw.map((_, i) => +(zp[i] * 1.0 + zl[i] * 0.8 + zd[i] * 0.6).toFixed(2));
  const order = scores.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).map((x2) => x2[1]);
  return { scores, top: order[0], top2: order.slice(0, 2), timed: !!(chunks && spans === chunks) || !!(chunks && chunks.length === wordsList.length) };
}
