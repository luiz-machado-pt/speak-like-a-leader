// Model voice using the browser's built-in speech synthesis (free, works offline on most devices).
let voices = [];
function refresh() { voices = (window.speechSynthesis?.getVoices() || []).filter(v => /^en[-_]/i.test(v.lang)); }
if (window.speechSynthesis) { refresh(); speechSynthesis.onvoiceschanged = refresh; }

export function englishVoices() { refresh(); return voices; }

function pickVoice(name) {
  refresh();
  if (name) { const v = voices.find(v => v.name === name); if (v) return v; }
  const prefer = ["Samantha", "Google US English", "Microsoft Aria", "Microsoft Jenny", "Karen", "Daniel", "Google UK English Female"];
  for (const p of prefer) { const v = voices.find(v => v.name.includes(p)); if (v) return v; }
  return voices.find(v => /en[-_]US/i.test(v.lang)) || voices[0] || null;
}

let token = 0;
export function stop() { token++; try { speechSynthesis.cancel(); } catch {} }

// speak("Hello [p] world [P] again", {slow:true})
export async function speak(text, { slow = false, voiceName = "" } = {}) {
  if (!window.speechSynthesis) return;
  stop();
  const my = ++token;
  const parts = text.split(/(\[p\]|\[P\])/);
  const voice = pickVoice(voiceName);
  for (const part of parts) {
    if (my !== token) return;
    if (part === "[p]") { await wait(400); continue; }
    if (part === "[P]") { await wait(900); continue; }
    const t = part.trim();
    if (!t) continue;
    await new Promise(res => {
      const u = new SpeechSynthesisUtterance(t);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = "en-US";
      u.rate = slow ? 0.78 : 0.97;
      u.onend = res; u.onerror = res;
      speechSynthesis.speak(u);
      setTimeout(res, 20000); // safety
    });
  }
}
const wait = ms => new Promise(r => setTimeout(r, ms));
