// The ElevenLabs voice sometimes puts a short electronic beep (about 70 ms, a 660 Hz tone with its overtones) inside a
// recording, just before a word that follows a pause ("Statements and recommendations: [beep] down", heard by the owner).
// findBeep(samples): mono samples at 16 kHz → the second where a beep starts, or null.
export const BEEP_RATE = 16000;
const W = 480, HOP = 80, TONE = 663, OVERTONES = 7;
const HANN = Float64Array.from({ length: W }, (_, n) => 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / W));
// Energy of one 30 ms window at each overtone (three neighbouring frequencies 33 Hz apart: the tone drifts a little).
function overtones(x) {
  const out = [];
  for (let k = 1; k <= OVERTONES; k++) {
    let sum = 0;
    for (const off of [-1, 0, 1]) {
      const c = 2 * Math.cos((2 * Math.PI * (TONE * k + (off * BEEP_RATE) / W)) / BEEP_RATE);
      let a = 0, b = 0;
      for (let n = 0; n < W; n++) { const s = x[n] + c * a - b; b = a; a = s; }
      sum += a * a + b * b - c * a * b;
    }
    out.push(sum);
  }
  return out;
}
export function findBeep(samples, { share: low = 0.55, windows = 4, peak: high = 0.7 } = {}) {
  const x = new Float64Array(W), loud = [];
  let run = 0, peak = 0, start = 0;
  for (let i = 0, w = 0; i + W <= samples.length; i += HOP, w++) {
    let e = 0;
    for (let n = 0; n < W; n++) { x[n] = samples[i + n] * HANN[n]; e += x[n] * x[n]; }
    loud.push(e / W);
    let share = 0;
    if (e / W > 1e-4) { // louder than a pause
      const total = (e * W) / 2, o = overtones(x).map((v) => v / total);
      // a real voice has its energy between these overtones too, or only on the first one
      if (o.filter((v) => v > 0.01).length >= 3 && o.slice(1).some((v) => v > 0.05)) share = o.reduce((p, v) => p + v, 0);
    }
    // The beep starts suddenly, straight out of a pause; a high voice can pass these pitches, but only while already speaking.
    if (share > low && (run || Math.min(...loud.slice(-9)) < 1e-5)) {
      if (!run) { start = i / BEEP_RATE; peak = 0; }
      run++; peak = Math.max(peak, share);
      if (run >= windows && peak > high) return start;
    } else run = 0;
  }
  return null;
}
