// Model voice using the browser's built-in speech synthesis (free, works offline on most devices).
let voices = [];
// Apple's novelty / robotic voices and effect voices are hidden: only human-like voices are offered.
const NOVELTY = /\b(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Junior|Kathy|Organ|Pipe Organ|Princess|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/i;
const QUALITY = (v) => (/(premium|enhanced|neural|natural|siri)/i.test(v.name) ? 0 : /(google|microsoft)/i.test(v.name) ? 1 : 2);
function refresh() {
  const english = (window.speechSynthesis?.getVoices() || []).filter(v => /^en[-_]/i.test(v.lang) && !NOVELTY.test(v.name));
  // Hide online voices (e.g. Chrome's "Google …" voices): they cut off sentences and
  // don't work offline. Keep them only if a device has no on-device English voice at all.
  const local = english.filter(v => v.localService !== false);
  const all = local.length ? local : english;
  const seen = new Set();
  voices = all.filter(v => !seen.has(v.name) && seen.add(v.name)).sort((a, b) => QUALITY(a) - QUALITY(b) || a.name.localeCompare(b.name));
}
if (window.speechSynthesis) { refresh(); speechSynthesis.onvoiceschanged = refresh; }

export function englishVoices() { refresh(); return voices; }

function pickVoice(name) {
  refresh();
  if (name) { const v = voices.find(v => v.name === name); if (v) return v; }
  const prefer = ["Premium", "Enhanced", "Ava", "Zoe", "Evan", "Samantha", "Daniel", "Karen", "Microsoft Aria", "Microsoft Jenny"];
  for (const p of prefer) { const v = voices.find(v => v.name.includes(p)); if (v) return v; }
  return voices.find(v => /en[-_]US/i.test(v.lang)) || voices[0] || null;
}

let token = 0, current = null;
// Only cancel when something is actually playing: in Chrome (especially with online
// "Google" voices) a late cancel can cut off the next sentence.
export function stop() {
  token++;
  try { if (speechSynthesis.speaking || speechSynthesis.pending) { speechSynthesis.cancel(); return true; } } catch {}
  return false;
}

// speak("Hello [p] world [P] again", {slow:true})
export async function speak(text, { slow = false, voiceName = "" } = {}) {
  if (!window.speechSynthesis) return;
  const cancelled = stop();
  const my = ++token;
  // Chrome drops or cuts an utterance queued right after cancel(): give it a moment.
  if (cancelled) await wait(300);
  if (my !== token) return;
  const parts = text.split(/(\[p\]|\[P\])/);
  const voice = pickVoice(voiceName);
  for (const part of parts) {
    if (my !== token) return;
    if (part === "[p]") { await wait(400); continue; }
    if (part === "[P]") { await wait(900); continue; }
    const t = part.trim();
    if (!t) continue;
    await sayOne(t, voice, slow, my);
  }
}

// Speak one chunk and resolve when it has really finished.
// Online voices (e.g. "Google UK English Male") don't always fire onend, and Chrome
// pauses long utterances after ~15 s, so we also watch speechSynthesis.speaking.
function sayOne(t, voice, slow, my) {
  return new Promise((res) => {
    let finished = false, started = false;
    const done = () => { if (finished) return; finished = true; clearInterval(poll); clearInterval(keep); clearTimeout(safety); res(); };
    const u = new SpeechSynthesisUtterance(t);
    current = u; // keep a reference: Chrome can garbage-collect a playing utterance and cut it off
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = "en-US";
    u.rate = slow ? 0.78 : 0.97;
    u.onstart = () => (started = true);
    u.onend = done;
    u.onerror = done;
    speechSynthesis.speak(u);
    const t0 = Date.now();
    const poll = setInterval(() => {
      if (my !== token) return done();
      if (speechSynthesis.speaking) started = true;
      else if (started || Date.now() - t0 > 4000) done();
    }, 150);
    const keep = setInterval(() => { if (speechSynthesis.speaking) { speechSynthesis.pause(); speechSynthesis.resume(); } }, 10000);
    const safety = setTimeout(done, 30000);
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
