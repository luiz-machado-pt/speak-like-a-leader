// Recording + on-device sound analysis (no server).
// iPhone (Safari 17+): while the microphone is open the phone is in "call" mode (sound muffled and quieter) and it can stay
// there after the recording ends, so the first replay sounded bad. Say when we record, and switch back to playback at once.
function audioMode(type) { try { if (navigator.audioSession && navigator.audioSession.type !== type) navigator.audioSession.type = type; } catch {} }
export class Recorder {
  constructor() { this.chunks = []; this.stream = null; this.rec = null; this.analyser = null; this.ctx = null; }
  // echo: true only when the app plays sound while the learner speaks (Leader's interruption on Day 24)
  async start({ echo = false } = {}) {
    // The plain microphone: the browser's noise suppression and auto gain smear consonants and make the voice "pump",
    // so they are off; the whole recording is polished after it stops (polish() below), and the original is kept.
    audioMode("play-and-record");
    const raw = { echoCancellation: echo, noiseSuppression: false, autoGainControl: false, channelCount: 1 };
    try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: raw }); }
    catch (e) { if (e?.name === "NotAllowedError" || e?.name === "SecurityError") throw e; this.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    const types = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg"];
    const mimeType = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || "";
    const opts = { audioBitsPerSecond: 128000 }; if (mimeType) opts.mimeType = mimeType;
    try { this.rec = new MediaRecorder(this.stream, opts); } catch { this.rec = new MediaRecorder(this.stream, mimeType ? { mimeType } : undefined); }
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
    audioMode("playback");
    const blob = new Blob(this.chunks, { type: this.rec.mimeType || "audio/webm" });
    this.rec = null;
    return blob;
  }
  cancel() { try { this.rec && this.rec.stop(); } catch {} this.stream?.getTracks().forEach(t => t.stop()); try { this.ctx?.close(); } catch {} this.rec = null; audioMode("playback"); }
}

// ---------- polished recordings ----------
// The stored recording is the original. What the learner hears, and what the app analyses, is a polished copy made in
// one pass over the whole recording (no live processing, so nothing is cut or delayed):
//   1. rumble below the voice removed (high-pass at 80 Hz) and the level centred;
//   2. background noise reduced with RNNoise (js/vendor/rnnoise.js, open source, on the phone) in every recording, with
//      10% of the original kept while the learner speaks, so consonant details (t, s, th, endings) stay crisp; in the
//      pauses what is left of the room (hiss, echo tails) is lowered by 12 dB, never within a word (speechMask);
//   3. the voice brought to the course voices' loudness with plain gain (no compression); only rare bursts (a hard "p")
//      are turned down for a few milliseconds, so they never distort;
//   4. 8 ms fades at the edges (no click).
// Pitch, timing and tone are never changed.
let rnn = null, rnnP = null;
const COURSE_LEVEL = 0.168; // -15.5 dBFS, see polishSamples
// Only the rare loud bursts (a "p", a laugh) are turned down, for a few milliseconds, so they never distort; everything
// else keeps its natural shape. 5 ms look-ahead, 80 ms release, ceiling -1 dBFS.
function limitPeaks(y, ceil = 0.89) {
  const look = 240, rel = Math.exp(-1 / (0.08 * SR)), n = y.length, need = new Float32Array(n);
  let any = false;
  for (let i = 0; i < n; i++) { const a = Math.abs(y[i]); need[i] = a > ceil ? ceil / a : 1; if (a > ceil) any = true; }
  if (!any) return;
  // the gain at i is the lowest needed within the next 5 ms (so it is already down when the peak arrives), then recovers slowly
  const ahead = new Float32Array(n), dq = new Int32Array(n); let h = 0, t = 0; // sliding minimum over the next 5 ms
  for (let i = n - 1; i >= 0; i--) {
    while (t > h && need[dq[t - 1]] >= need[i]) t--; dq[t++] = i;
    while (dq[h] > i + look) h++;
    ahead[i] = need[dq[h]];
  }
  const att = Math.exp(-4 / look); let g = 1;
  for (let i = 0; i < n; i++) { const t = ahead[i]; g = t + (g - t) * (t < g ? att : rel); y[i] *= g; }
  for (let i = 0; i < n; i++) if (Math.abs(y[i]) > ceil) y[i] = Math.sign(y[i]) * ceil; // safety
}
export function loadDenoiser() {
  return (rnnP ||= import("./vendor/rnnoise.js").then((m) => m.Rnnoise.load()).then((r) => (rnn = r)).catch(() => { rnnP = null; return null; }));
}
const SR = 48000;
async function decode48k(blob) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  let buf;
  try { buf = await ctx.decodeAudioData(await blob.arrayBuffer()); } finally { ctx.close().catch(() => {}); } // also after a failure: phones allow only a few
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * SR)), SR);
  const src = off.createBufferSource(); src.buffer = buf;
  const hp = off.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 80; hp.Q.value = 0.7;
  src.connect(hp); hp.connect(off.destination); src.start();
  return (await off.startRendering()).getChannelData(0).slice();
}
function frameRms(x, n = 960) { const out = []; for (let i = 0; i + n <= x.length; i += n) { let s = 0; for (let k = i; k < i + n; k++) s += x[k] * x[k]; out.push(Math.sqrt(s / n)); } return out; }
const pct = (a, p) => { if (!a.length) return 0; const b = [...a].sort((u, v) => u - v); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };
function denoise(x) {
  const N = rnn.frameSize, st = rnn.createDenoiseState(), frame = new Float32Array(N), wet = new Float32Array(x.length);
  try {
    for (let i = 0; i < x.length; i += N) {
      frame.fill(0); for (let k = 0; k < N && i + k < x.length; k++) frame[k] = x[i + k] * 32768; // 16-bit sample values
      st.processFrame(frame);
      for (let k = 0; k < N && i + k < x.length; k++) wet[i + k] = frame[k] / 32768;
    }
  } finally { try { st.destroy(); } catch {} }
  // RNNoise answers a little late: find the delay on the loudest second, then line the cleaned copy up with the original
  let best = 0, bestC = -Infinity; const r = frameRms(x), loud = r.indexOf(Math.max(...r)) * 960;
  const a = Math.max(0, loud - 12000), b = Math.min(x.length - 1000, loud + 12000);
  for (let lag = 0; lag <= 960; lag += 8) { let c = 0; for (let i = a; i < b; i += 2) c += x[i] * (wet[i + lag] || 0); if (c > bestC) { bestC = c; best = lag; } }
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = wet[i + best] || 0;
  return out;
}
// Where the voice is: 10 ms steps, 1 while speaking (with 150 ms before each word and 300 ms after, so no onset or
// ending is ever touched), easing to 0 in the pauses. Used to keep 10% of the original only while speaking, and to
// lower what is left of the room (hiss, echo tails) in the pauses by 12 dB.
function speechMask(y) {
  const n = 480, r = frameRms(y, n), v = pct(r, 0.9) || 1e-6, f = pct(r, 0.1) || 1e-7;
  const thr = Math.max(v * 0.06, f * 3); // about -24 dB under the voice, and clearly over the room
  const on = r.map((e) => e > thr), pre = 15, post = 30, m = new Float32Array(r.length);
  for (let i = 0; i < r.length; i++) if (on[i]) for (let k = Math.max(0, i - pre); k <= Math.min(r.length - 1, i + post); k++) m[k] = 1;
  // ease in and out over about 60 ms (6 steps): no audible switching
  const out = new Float32Array(y.length);
  let g = m[0];
  for (let i = 0; i < r.length; i++) {
    const t = m[i], next = g + (t - g) * (t > g ? 0.5 : 0.17);
    for (let k = 0; k < n; k++) out[i * n + k] = g + (next - g) * (k / n);
    g = next;
  }
  for (let i = r.length * n; i < y.length; i++) out[i] = g;
  return out;
}
export async function polishSamples(blob) {
  const x = await decode48k(blob);
  let mean = 0; for (let i = 0; i < x.length; i++) mean += x[i]; mean /= x.length || 1;
  for (let i = 0; i < x.length; i++) x[i] -= mean;
  const r = frameRms(x), floor = pct(r, 0.1) || 1e-6, voice = pct(r, 0.9) || 1e-6;
  if (!rnn) await Promise.race([loadDenoiser(), new Promise((res) => setTimeout(res, 1500))]);
  let y = x;
  // every recording is cleaned, quiet room or not (a quiet room turned up to the course level was hissier than a noisy one)
  if (rnn) {
    try {
      const wet = denoise(x), m = speechMask(wet), floorK = 0.25; // pauses: -12 dB of what is left
      y = new Float32Array(x.length);
      for (let i = 0; i < x.length; i++) { const a = m[i]; y[i] = (0.9 * wet[i] + 0.1 * x[i] * a) * (floorK + (1 - floorK) * a); }
    } catch { y = x; }
  }
  // the course level: speaking parts at the same loudness as the course voices (Adam, Sarah, Matilda: about -15.5 dBFS
  // measured the same way), so a learner's take never sounds quieter or louder than the voice they copy
  const ry = frameRms(y), vy = pct(ry, 0.9) || 1e-6;
  const active = ry.filter((v) => v > vy * 0.25), level = active.length ? Math.sqrt(active.reduce((s, v) => s + v * v, 0) / active.length) : vy;
  let g = Math.min(16, Math.max(0.3, COURSE_LEVEL / (level || 1e-6)));
  if (20 * Math.log10(voice / floor) < 10) g = Math.min(g, 1); // no clear voice (only the room): don't turn the noise up
  const f = Math.min(384, y.length >> 1);
  for (let i = 0; i < y.length; i++) { let v = y[i] * g; if (i < f) v *= i / f; else if (i >= y.length - f) v *= (y.length - 1 - i) / f; y[i] = v; }
  limitPeaks(y);
  return y;
}
// One polished copy per recording while the app is open (playback and analysis share it).
const cache = new Map();
function polished(blob, key) {
  const k = key || blob;
  if (!cache.has(k)) { cache.set(k, polishSamples(blob).catch((e) => { cache.delete(k); throw e; })); if (cache.size > 12) cache.delete(cache.keys().next().value); }
  return cache.get(k);
}
function wav(samples, sr = SR) {
  const b = new ArrayBuffer(44 + samples.length * 2), v = new DataView(b), w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
  return new Blob([b], { type: "audio/wav" });
}
// A playable address for the polished copy (falls back to the original if polishing fails).
const urls = new Map();
export async function polishedURL(blob, key) {
  const k = key ? key + ":" + blob.size : null;
  if (k && urls.has(k)) return urls.get(k);
  let url;
  try { url = URL.createObjectURL(wav(await polished(blob, k))); } catch { url = URL.createObjectURL(blob); }
  if (k) { urls.set(k, url); if (urls.size > 12) { const [ok, ou] = urls.entries().next().value; URL.revokeObjectURL(ou); urls.delete(ok); } }
  return url;
}

// How long a recording is, in seconds. Recorded files don't carry their length, so it comes from the decoded sound.
const secs = new Map();
export function clipSeconds(blob, key) { // null when the file can't be read; each file is decoded once
  const k = key + ":" + blob.size;
  if (!secs.has(k)) secs.set(k, (cache.get(k) || decode48k(blob)).then((y) => y.length / SR, () => null));
  return secs.get(k);
}

// Decode any recorded blob to 16 kHz mono Float32Array (what Whisper expects).
export async function decodeTo16k(blob) {
  let buf;
  try { const y = await polished(blob); buf = new AudioBuffer({ length: y.length || 1, numberOfChannels: 1, sampleRate: SR }); buf.copyToChannel(y, 0); } // the polished copy
  catch { const AC = window.AudioContext || window.webkitAudioContext; const ctx = new AC(); buf = await ctx.decodeAudioData(await blob.arrayBuffer()); try { await ctx.close(); } catch {} }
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
    return { dir, endDb, strong: endDb > -6, t: +p.e.toFixed(2) }; // t: when the phrase ended (s), to place it in the transcript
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
    volumeDb: loud.length ? +(20 * Math.log10(loud[Math.floor(loud.length / 2)])).toFixed(1) : null,
    start: phrases.length ? +phrases[0].s.toFixed(2) : 0, end: phrases.length ? +phrases[phrases.length - 1].e.toFixed(2) : 0, // speech from … to … (s)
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
