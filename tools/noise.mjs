// Does a recording start with the loud electronic buzz the voice service sometimes adds before the first word?
// samples: mono, NOISE_RATE. The burst is loud, buzzing (many zero crossings per 20 ms) and tonal (low spectral flatness).
// Breaths and consonants like "t", "s", "f" are loud too, but flat (0.2 to 0.8): they pass.
export const NOISE_RATE = 16000;
export const startsNoisy = (a) => [0, 80, 160, 240].some((from) => noisyFrom(a, from));
function noisyFrom(a, from) {
  const w = 320, win = [];
  for (let i = from; i + w < Math.min(a.length, 0.8 * NOISE_RATE); i += w) {
    let e = 0, z = 0;
    for (let j = 0; j < w; j++) { e += a[i + j] * a[i + j]; if (j && (a[i + j - 1] < 0) !== (a[i + j] < 0)) z++; }
    win.push([20 * Math.log10(Math.max(1, Math.sqrt(e / w) * 32768)), z, i]);
  }
  const on = win.findIndex(([db]) => db > 30);
  if (on < 0) return false;
  const buzz = (loud, low) => win.slice(on, on + 4).filter(([db, z, i]) => db >= loud && z >= low && z <= 100 && flatness(a, i, w) < 0.15).length;
  // The second rule (v27.11: "The budget is approved." passed the first): a slightly softer buzz that is there at once and lasts.
  // One window must buzz clearly (48+), which a clean "I" doesn't.
  // It is measured from 4 starting points 5 ms apart, so it doesn't depend on where a window happens to fall; the first rule
  // isn't, because it then flags Adam's clean "I".
  return (from === 0 && buzz(68, 35) >= 2) || (win[on][0] >= 66 && buzz(66, 30) >= 3 && buzz(66, 48) >= 1);
}
// Spectral flatness of one window (geometric / arithmetic mean of the magnitude spectrum): ~0 tonal, ~1 noise-like.
function flatness(a, i0, w) {
  const x = Array.from({ length: w }, (_, n) => a[i0 + n] * (0.5 - 0.5 * Math.cos((2 * Math.PI * n) / (w - 1))));
  let lg = 0, ar = 0; const K = w / 2;
  for (let k = 1; k <= K; k++) {
    let re = 0, im = 0;
    for (let n = 0; n < w; n++) { const t = (2 * Math.PI * k * n) / w; re += x[n] * Math.cos(t); im -= x[n] * Math.sin(t); }
    const m = Math.sqrt(re * re + im * im) + 1e-9; lg += Math.log(m); ar += m;
  }
  return Math.exp(lg / K) / (ar / K);
}
