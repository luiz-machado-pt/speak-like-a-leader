import { WEEK1, BASELINE_PASSAGE, BOSS_PASSAGE, DAY2_READ, DAY3_READ, MOUTH_GYM, gymFor, gymOptionAt, TONGUE_TWISTERS, TWISTER_SETS, SOUND_PATTERNS, COGNATES, LEADER_LINES, buildSignatureParagraph } from "./content.js";
import { load, save, reset, putClip, getClip, delClip, listClips, exportReport, deleteEverything } from "./store.js";
import { speak, sayWord, spokenAt, seek as seekSpeech, prepare as prepareSpeech, stop as stopSpeech, onSpeechState, pause as pauseSpeech, resume as resumeSpeech, isPaused, isSpeaking, onSpeechProgress, setSpeed, spokenWords, englishVoices, setEngine, NATURAL_VOICES, PRERECORDED_VOICES, warmNatural, onNaturalProgress, prerecordedInfo, saveLessonAudioOffline } from "./tts.js";
import { Recorder, decodeTo16k, analyse, voiceMeter, emphasis, loadDenoiser, polishedURL, clipSeconds } from "./audio.js";
// the recording cleaner (RNNoise, ~3 MB, cached): fetched in the background a few seconds after start
setTimeout(() => { if (navigator.onLine !== false) loadDenoiser(); }, 4000);
import { transcribe, transcribeWords, warmUp, onProgress } from "./asr.js";
import { readMetrics, freeMetrics, heardWord, align, unheard, lineCheck, slips, swapWords, words, powerLanguage, runChecks, swapCheck, checkLabel, catLabel } from "./score.js";
import { WEEKS234, TEXTS, DECKS, LINES2 } from "./content2.js";
import { localExample } from "./examples.js";
import { makeZip } from "./zip.js";
import { INDUSTRIES as LEADER_INDUSTRIES, INDUSTRY_ORDER as LEADER_ORDER } from "./industries.js";
import { COURSE, isTraveler as TRV, COURSES, COURSE_NAMES, switchCourse } from "./course.js";
import { TR_ALL, TR_TEXTS, TR_LINES, TR_PACKS, TR_PACK_ORDER, TR_WEEK_NAMES, TR_WEEK_NAMES_PT, TR_RANKS, TR_HELLO, ROLE_VOICE } from "./traveler.js";
import { coach, xpFor } from "./coach.js";
import { SPEECHES, TECHNIQUES } from "./studio.js";
import { FREE_DAYS, CHECKOUT_URL, CHECKOUT_URL_PROMO, CHECKOUT_URL_EUR, CHECKOUT_URL_PROMO_EUR, PRICE_EUR, PRICE, isValidCode, formatCode, promoOn, SELLER, GUARANTEE_DAYS, CUSTOMER_RELEASE, CODES_URL } from "./access.js";
import { L, T, setLang, isPT } from "./i18n.js";
import { track, keepSource, reportErrors, claimCode } from "./sync.js";
import { initSync, changed as syncChanged, syncOn, serverURL, syncNow, setAccount, ensureAccount, requestLink, forgotCode, claim, sendCode as codeToAccount, setMarketing, deleteAccount, hasOnlineCopy, queueClip, syncStatus, validEmail, rankSet, rankGet, rankCached, validRankName, defaultRankName, pushKey, reminderSave, reminderLast } from "./sync.js";
import { PROFILE_EX, blankOf, isMarker, isPauseMark, DEFAULT_VOICE, COURSE_VOICES } from "./speechkey.js";

export const APP_VERSION = "27.29";
const S = load();
// With customer mode off: people who used the test version keep the tester tools, new learners don't see them,
// and five taps on the version line turn them on or off.
if (S.profile.tester == null) { S.profile.tester = !!S.profile.onboarded; if (!S.profile.onboarded) S.profile.unlockAll = false; }
// Customer release (access.js): no tester tools, no "unlock all", no five-tap switch, for anyone.
function customerMode() { if (CUSTOMER_RELEASE) { S.profile.tester = false; S.profile.unlockAll = false; } }
customerMode();
// The more accurate speech model ("Preciso") is the default for everyone who hasn't picked one
// (fewer mis-heard words). Learners who had the small one get the accurate one downloaded next time.
if (!S.profile.modelChosen && S.profile.model !== "base") { S.profile.model = "base"; S.profile.modelReady = false; save(S); }
// Natural voice is used once it has been downloaded; otherwise the device voice.
// Natural voice is the default: pre-recorded lesson audio needs no download. The Kokoro engine
// (downloaded once) adds the natural voice for the learner's own edited words.
// Bottom menu colour, chosen in Settings → Appearance.
const MENU_COLORS = [
  { id: "white", label: "White", sw: "#FFFFFF" }, { id: "blue", label: "Blue", sw: "#2F5BFF" }, { id: "green", label: "Green", sw: "#0B7A4B" },
  { id: "red", label: "Red", sw: "#C8211B" }, { id: "black", label: "Black", sw: "#0F1222" }, { id: "pink", label: "Pink", sw: "#C2185B" }
];
function applyMenuColor() { document.documentElement.dataset.menu = S.profile.menu || "white"; }
applyMenuColor();
// Interface language: the learner's choice; else Portuguese on phones set to Portuguese and English for everyone else.
// The English course page opens the app with ?lang=en. Learners who started before this keep Portuguese.
{
  const asked = new URLSearchParams(location.search).get("lang");
  if (!S.profile.lang && S.profile.onboarded) S.profile.lang = "pt";
  if (!S.profile.lang && (asked === "en" || asked === "pt")) S.profile.lang = asked;
}
setLang(S.profile.lang || (/^pt\b/i.test(navigator.language || "") ? "pt" : "en"));
try { if (S.profile.tester && !CUSTOMER_RELEASE) localStorage.setItem("sll.notrack", "1"); } catch {} // testers are not counted
keepSource(); // ?from=linkedin on a link straight to the app
track("first_open", true);
window.__sllTrack = (e) => track(e);
reportErrors(APP_VERSION); // anonymous error reports to the code service (none while it isn't set up) 
function applyEngine() { setEngine({ engine: S.profile.engine === "device" ? "device" : "natural", kvoice: S.profile.kvoice || DEFAULT_VOICE, live: false }); } // everything is pre-recorded in Adam: no second voice on the phone
if (!COURSE_VOICES.includes(S.profile.kvoice)) S.profile.kvoice = DEFAULT_VOICE; S.profile.engine = "natural"; // the course voice: Adam or Matilda (ElevenLabs studio recordings)
applyEngine();
// Listening speed (speed button next to Pause), remembered on this device.
const TTS_SPEEDS = [1, 0.75, 1.25];
setSpeed(TTS_SPEEDS.includes(S.profile.ttsSpeed) ? S.profile.ttsSpeed : 1);
const speedLabel = () => L(`${S.profile.ttsSpeed || 1}× speed`, `velocidade ${S.profile.ttsSpeed || 1}×`);
// Loading / playing indicator on whatever was tapped to start the voice (used everywhere),
// plus a Pause / Stop bar next to it for medium and long audio.
let lastTap = null, spkOwner = null, spkEl = null, spkIcon = null, pauseBar = null, idleTimer = null;
document.addEventListener("click", (e) => { if (e.target.closest?.(".pausebar")) return; lastTap = { el: e.target.closest?.("button, a, [role=button], .item, .card"), t: Date.now() }; }, true);
function clearSpk() { spkEl?.remove(); if (spkIcon) spkIcon.style.display = ""; spkOwner?.classList.remove("spk-on"); spkEl = spkIcon = null; }
function removePauseBar() { pauseBar?.remove(); pauseBar = null; }
const PAUSE_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
const STOP_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>';
// The standard player, used everywhere audio plays: round play / pause button, what's happening
// with a progress line, the speed chip and Stop. `PLAYER_INNER` is shared by the bar that appears
// under a tapped Listen button and by the players that are always on screen.
const PLAY_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
const playerInner = (title) => `<button class="gplay" type="button" data-pz aria-label="${esc(title)}">${PLAY_SVG}</button>
  <div class="gmeta"><b data-pzstate>${esc(title)}</b><div class="gprog"><i data-pzprog></i></div>${SKIP_CHIPS}</div>
  <button class="gstop" type="button" data-pzstop aria-label="${L("Stop", "Parar")}" hidden>${STOP_SVG}</button>`;
// −10 s / +10 s and speed: the same chips on every player in the app
const SKIP_CHIPS = `<div class="gchips"><button class="gchip" type="button" data-pzjump="-10" aria-label="${L("Back 10 seconds", "Voltar 10 segundos")}">−10s</button><button class="gchip" type="button" data-pzjump="10" aria-label="${L("Forward 10 seconds", "Avançar 10 segundos")}">+10s</button><button class="gchip" type="button" data-pzspeed aria-label="${L("Listening speed", "Velocidade da voz")}">${S.profile.ttsSpeed || 1}×</button></div>`;
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-pzjump]"); if (b) { e.stopPropagation(); seekSpeech(+b.dataset.pzjump); } }, true);
function nextSpeed(btn) {
  const cur = TTS_SPEEDS.indexOf(S.profile.ttsSpeed || 1);
  S.profile.ttsSpeed = TTS_SPEEDS[(cur + 1) % TTS_SPEEDS.length]; persist();
  setSpeed(S.profile.ttsSpeed);
  document.querySelectorAll("[data-pzspeed], [data-gspeed]").forEach((x) => (x.textContent = S.profile.ttsSpeed + "×"));
}
// draw a player's state: st = "idle" | "loading" | "playing" | "paused"
function paintPlayer(el, st, idleTitle) {
  const play = el.querySelector("[data-pz]"), label = el.querySelector("[data-pzstate]"), stop = el.querySelector("[data-pzstop]");
  if (!play) return;
  el.dataset.state = st;
  play.innerHTML = st === "loading" ? '<span class="spinner"></span>' : st === "playing" ? PAUSE_SVG : PLAY_SVG;
  play.setAttribute("aria-label", st === "playing" ? L("Pause", "Pausar") : st === "paused" ? L("Continue", "Continuar") : idleTitle || L("Play", "Tocar"));
  label.textContent = st === "loading" ? L("Getting the voice ready…", "Preparando a voz…") : st === "playing" ? L("Playing", "Tocando") : st === "paused" ? L("Paused", "Pausado") : idleTitle || L("Listen", "Ouvir");
  stop.hidden = st === "idle";
  if (st === "idle") el.querySelector("[data-pzprog]").style.width = "0%";
}
// several lines played one after another (a dialogue) share one progress line
let seqProg = null;
onSpeechProgress((f) => {
  const v = (seqProg ? (seqProg.i + f) / seqProg.n : f) * 100 + "%";
  document.querySelectorAll('.gplayer[data-state="playing"] [data-pzprog], .gplayer[data-state="paused"] [data-pzprog]').forEach((x) => (x.style.width = v));
});
// iPhone: while the keyboard is open (and just after it closes) Safari places fixed bars at the wrong height,
// so the bottom menu floated in the middle of the screen. Hide it while typing; after the keyboard closes,
// nudge the page so Safari lays the fixed menu out again at the bottom.
// (a <select> opens a picker, not the keyboard: it doesn't count, so the menu never stays hidden after choosing)
const isTyping = (el) => el && (el.isContentEditable || el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|range|color|file)$/i.test(el.type)));
document.addEventListener("focusin", (e) => { if (isTyping(e.target)) document.documentElement.classList.add("kb"); });
document.addEventListener("focusout", () => setTimeout(() => {
  if (isTyping(document.activeElement)) return;
  document.documentElement.classList.remove("kb");
  window.scrollTo(window.scrollX, window.scrollY + 1); window.scrollTo(window.scrollX, window.scrollY - 1);
}, 120));
const relayout = () => { if (isTyping(document.activeElement)) return; document.documentElement.classList.remove("kb"); window.scrollTo(window.scrollX, window.scrollY + 1); window.scrollTo(window.scrollX, window.scrollY - 1); };
// after the keyboard or an iPhone picker closes, the visible area changes size: lay the fixed menu out again then
window.visualViewport?.addEventListener("resize", () => { setTimeout(relayout, 60); setTimeout(relayout, 400); });
// a dropdown's picker doesn't move focus like the keyboard does: lay the menu out again once the picker has closed
document.addEventListener("change", (e) => { if (e.target?.tagName === "SELECT") { setTimeout(relayout, 300); setTimeout(relayout, 800); } }, true);
function showPauseBar() {
  if (pauseBar || !spkOwner?.isConnected || spkOwner.closest("[data-nopause], [data-selfui]")) return;
  pauseBar = document.createElement("div");
  pauseBar.className = "pausebar gplayer";
  pauseBar.innerHTML = playerInner(L("Listen", "Ouvir"));
  paintPlayer(pauseBar, "loading");
  pauseBar.querySelector("[data-pz]").onclick = () => (isPaused() ? resumeSpeech() : pauseSpeech());
  pauseBar.querySelector("[data-pzspeed]").onclick = (e) => nextSpeed(e.currentTarget);
  pauseBar.querySelector("[data-pzstop]").onclick = () => { linesToken++; stopSpeech(); };
  // the bar takes its own line under the row (or the control) that was tapped
  const host = spkOwner.closest("[data-pausebelow], .btnrow, .row, .ab") || spkOwner;
  host.after(pauseBar);
}
// A player that is always on screen (listening steps, model texts, speech rhythm).
// `start()` begins the audio (speak / playLines); the button then pauses and continues it.
const voicePlayerHTML = (title, extra = "") => `<div class="gplayer" data-selfui data-vp data-title="${esc(title)}">${playerInner(title)}</div>${extra}`;
function wireVoicePlayer(el, start) {
  if (!el) return;
  let mine = false, idleT = 0;
  const title = el.dataset.title;
  const onState = (st) => {
    if (!el.isConnected) return speechListeners.delete(onState);
    if (!mine) return;
    clearTimeout(idleT);
    if (st === "idle") { idleT = setTimeout(() => { if (!isSpeaking()) { mine = false; paintPlayer(el, "idle", title); } }, 900); return; }
    paintPlayer(el, st, title);
  };
  speechListeners.add(onState);
  el.querySelector("[data-pz]").onclick = () => {
    if (mine && isSpeaking()) return isPaused() ? resumeSpeech() : pauseSpeech();
    // another player may be running: it goes back to idle
    document.querySelectorAll("[data-vp]").forEach((x) => x !== el && x.dispatchEvent(new Event("vp-release")));
    mine = true; paintPlayer(el, "loading", title); start();
  };
  el.addEventListener("vp-release", () => { mine = false; clearTimeout(idleT); paintPlayer(el, "idle", title); });
  // something else on the screen (e.g. one tapped sentence) plays through this player
  el.addEventListener("vp-claim", () => { document.querySelectorAll("[data-vp]").forEach((x) => x !== el && x.dispatchEvent(new Event("vp-release"))); mine = true; paintPlayer(el, "loading", title); });
  el.querySelector("[data-pzspeed]").onclick = (e) => nextSpeed(e.currentTarget);
  el.querySelector("[data-pzstop]").onclick = () => { linesToken++; stopSpeech(); };
}
// extra listeners (e.g. the guide player); [data-selfui] elements draw their own state
const speechListeners = new Set();
onSpeechState((st, meta) => {
  speechListeners.forEach((f) => { try { f(st); } catch {} });
  clearTimeout(idleTimer);
  if (st === "loading" && !meta?.cont) {
    if (lastTap && Date.now() - lastTap.t < 1500) { if (spkOwner !== lastTap.el) removePauseBar(); spkOwner = lastTap.el; }
    else if (lastTap) { removePauseBar(); spkOwner = null; }
    lastTap = null;
    if (meta?.long) showPauseBar();
  }
  // buttons that draw their own state (the guide player): no extra spinner / bars on them
  if (st !== "idle" && spkOwner?.closest?.("[data-selfui]")) { clearSpk(); removePauseBar(); return; }
  if (st === "idle") {
    // wait a moment: a sequence of lines (a dialogue) continues with the next one
    idleTimer = setTimeout(() => { clearSpk(); removePauseBar(); }, 900);
    return;
  }
  clearSpk();
  if (pauseBar) paintPlayer(pauseBar, st);
  if (!spkOwner?.isConnected) return;
  spkEl = document.createElement("span");
  spkEl.className = st === "loading" ? "spk spinner" : "spk bars" + (st === "paused" ? " still" : "");
  spkEl.setAttribute("role", "status"); spkEl.setAttribute("aria-label", st === "loading" ? L("Loading voice", "Carregando a voz") : st === "paused" ? L("Paused", "Pausado") : L("Playing", "Tocando"));
  if (st !== "loading") spkEl.innerHTML = "<i></i><i></i><i></i>";
  const icon = spkOwner.matches("button, a") ? spkOwner.querySelector(":scope > svg") : null;
  if (icon) { spkIcon = icon; icon.style.display = "none"; icon.after(spkEl); } else spkOwner.prepend(spkEl);
  spkOwner.classList.add("spk-on");
});
const nprogFiles = {};
onNaturalProgress((m) => {
  nprogFiles[m.file] = m;
  const t = Object.values(nprogFiles).reduce((a, f) => a + f.total, 0), l = Object.values(nprogFiles).reduce((a, f) => a + f.loaded, 0);
  document.querySelectorAll("[data-nprog]").forEach((el) => (el.textContent = L(`Downloading the natural voice (one time): ${Math.round(l / 1048576)} of ${Math.round(t / 1048576)} MB`, `Baixando a voz natural (só uma vez): ${Math.round(l / 1048576)} de ${Math.round(t / 1048576)} MB`)));
});
async function downloadNatural(box) {
  box.innerHTML = `<span class="spinner"></span> <span data-nprog>${L("Starting download…", "Iniciando o download…")}</span>`;
  try {
    await warmNatural();
    S.profile.naturalReady = true; if (S.profile.engine === "device") S.profile.engine = "natural"; persist(); applyEngine();
    box.textContent = L("Voice engine ready. Your own words now use the natural voice too, also offline.", "Voz pronta. Suas próprias palavras agora também usam a voz natural, até offline.");
    speak("Thanks for waiting, everyone. [p] Here's where we are.");
    return true;
  } catch (e) {
    box.textContent = L("Download failed: " + e.message + ". Check your Wi-Fi and tap Try again. Until then, your own words use the phone's voice (lessons keep Adam's voice).", "O download falhou: " + e.message + ". Confira o Wi-Fi e toque em Tentar de novo. Até lá, suas próprias palavras usam a voz do celular (as lições continuam com a voz do Adam).");
    return false;
  }
}
const app = document.getElementById("app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const persist = () => { syncChanged(); save(S); }; // saved on the phone at once; the online backup follows a few seconds later (sync.js)
WEEK1.forEach((d) => { d.week = 1; d.label = d.boss ? "Boss" : "Day " + d.day; });
const ALL = TRV ? TR_ALL : [...WEEK1, ...WEEKS234];
if (TRV) TR_ALL.forEach((d) => { d.week ||= Math.ceil(d.day / 6); d.label = "Day " + d.day; }); // the title says "Checkpoint: …"
// Speak Like a Traveler: trip packs in place of industries, kept in profile.trip (the Leader industry stays as it was)
const INDUSTRIES = TRV ? Object.fromEntries(Object.entries(TR_PACKS).map(([k, v]) => [k, { texts: {}, decks: {}, ...v }])) : LEADER_INDUSTRIES;
const INDUSTRY_ORDER = TRV ? TR_PACK_ORDER : LEADER_ORDER;
const IND = TRV ? "trip" : "industry", IND_DEFAULT = TRV ? "vacation" : "general";
// recordings of the second course are kept under their own names (d1s0 is Leader's Day 1)
const CP = TRV ? "traveler-" : "";
// Recording examples follow the learner's industry: the same sentences with that industry's words
// (js/examples.js). Read through a getter, so screens, the voice, keywords and Listen mode all agree.
for (const D of ALL) {
  const P = D.prompt; if (!P?.examples) continue;
  const base = P.examples, cache = {};
  Object.defineProperty(P, "examples", { configurable: true, get() { const ind = S?.profile?.industry || "general"; return (cache[ind] ||= base.map((t, i) => localExample(t, ind, D.day, i))); } });
}
for (const D of TRV ? ALL : []) { const P = D.prompt; if (P?.byPack) Object.defineProperty(P, "examples", { configurable: true, get() { return P.byPack[S?.profile?.trip] || P.byPack.vacation; } }); }
const WEEK_NAMES = TRV ? TR_WEEK_NAMES : { 1: "Clear Pronunciation", 2: "The Music", 3: "Leader Language", 4: "Command the Room" };
const WEEK_NAMES_PT = TRV ? TR_WEEK_NAMES_PT : { 1: "Pronúncia clara", 2: "A música", 3: "Linguagem de líder", 4: "Domine a sala" };
const weekName = (w) => L(WEEK_NAMES[w], WEEK_NAMES_PT[w]);
// What the learner sees ("Day 1" / "Dia 1"). `d.label` itself stays English: Listen mode speaks it.
const num = (x) => (x == null ? "–" : isPT() ? String(x).replace(".", ",") : String(x)); // 4.2 → 4,2 in Portuguese
// "Day 3 · Finish Your Words", but just "Boss: The Clean Read" when the title already starts with the label's word
// (a Boss or Checkpoint day): never "Boss · Boss: …"
// the title without a leading "Boss: " / "Checkpoint: " when the label next to it already says so
function titleAfterLabel(d) {
  const w = String(dayLabel(d)).split(/\s+/)[0], t = T(d, "title");
  return w && new RegExp(`^${w}\\s*\\d*\\s*[:·]\\s*`, "i").test(t) ? t.replace(new RegExp(`^${w}\\s*\\d*\\s*[:·]\\s*`, "i"), "") : t;
}
function dayWithTitle(d) {
  const l = dayLabel(d), t = T(d, "title"), w = String(l).split(/\s+/)[0].toLowerCase();
  return w && String(t).toLowerCase().startsWith(w) ? t : `${l} · ${t}`;
}
const dayLabel = (d) => (!d ? "" : isPT() ? String(d.label).replace(/^Day /, "Dia ") : d.label);
// Industry names in the interface (industries.js keeps the English names)
const INDUSTRY_PT = { general: "Negócios em geral", tech: "Tecnologia / TI", sales: "Vendas e sucesso do cliente", finance: "Finanças", hr: "RH / Pessoas", marketing: "Marketing", ops: "Operações e logística", health: "Saúde", food: "Alimentação e hospitalidade" };
const indName = (k) => L(INDUSTRIES[k]?.name, TRV ? INDUSTRIES[k]?.name_pt : INDUSTRY_PT[k]);
const RANKS = TRV ? TR_RANKS : ["Contributor", "Voice", "Presence", "Leader"];
const dayDef = (n) => ALL.find((d) => d.day === n);
const lineFor = (n) => (TRV ? TR_LINES[n] || "Sorry, could you say that again?" : LEADER_LINES[n] || LINES2[n] || "Here's what matters.");
const rankNow = () => { const n = [6, 12, 18, 24].filter((b) => S.days[b]?.done).length;
  return (TRV ? RANKS[Math.max(0, n - 1)] : RANKS[n]) || RANKS[RANKS.length - 1]; }; // Traveler (course plan): Tourist until Checkpoint 2, Traveler only after the Final Checkpoint

const I = {
  lock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  pen: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  mouth: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 11.5C5 8.5 7 7 9 7c1.2 0 2 .8 3 .8S13.800 7 15 7c2 0 4 1.500 6.500 4.500C19 16 15.800 18 12 18s-7-2-9.500-6.500z"/><path d="M6 11.800c2 .7 4 1 6 1s4-.3 6-1"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  flame: '<svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path d="M7 1c1 3 5 4.5 5 9a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 .8 1.2 1.6 1.6 2.3 1.6C6 4.5 6.3 2.7 7 1Z" fill="#F2994A"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
  star: (on) => `<svg class="star" viewBox="0 0 24 24" fill="${on ? "#FFC83D" : "none"}" stroke="${on ? "#E0A400" : "#9AA1B2"}" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z"/></svg>`,
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/></svg>',
  info: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  headphones: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><rect x="3" y="15" width="4" height="6" rx="1"/><rect x="17" y="15" width="4" height="6" rx="1"/></svg>',
  note: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>'
};

// ---------- helpers ----------
function toast(msg, ms = 2400) { msg = tv(msg); const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
// Diagnostics log (Settings → Testing → Diagnostics, and in the test report): what happened to recordings, scoring and sync,
// so problems on a learner's phone can be traced instead of guessed. The last 150 lines, on the phone only.
const DIAG = "sll.diag";
function diag(msg) { try { const a = JSON.parse(localStorage.getItem(DIAG) || "[]"); a.push(`${new Date().toISOString().slice(5, 19).replace("T", " ")} v${APP_VERSION} ${msg}`); localStorage.setItem(DIAG, JSON.stringify(a.slice(-150))); } catch {} }
window.addEventListener("error", (e) => diag(`error: ${e.message} @ ${String(e.filename || "").split("/").pop()}:${e.lineno}`));
window.addEventListener("unhandledrejection", (e) => diag(`rejection: ${String(e.reason?.message || e.reason).slice(0, 160)}`));
function dayState(n) { const d = (S.days[n] ||= { done: false, steps: {} }); d.steps ||= {}; return d; }
// Industry pack chosen by the learner (texts, meetings, Director questions).
const pack = () => INDUSTRIES[S.profile[IND]] || INDUSTRIES[IND_DEFAULT];
// Once the learner has anything to lose (points, time, lessons, Leader Studio, practice), changing the industry asks
// first and restarts the course from zero:
// before and after recordings (First Take / Hot Take, Day 1 / Boss) must use the same texts to be compared.
const hasLessonProgress = () => (S.xp || 0) > 0 || (S.talkSeconds || 0) > 0 || Object.keys(S.studio || {}).length > 0 || Object.keys(S.twTries || {}).length > 0
  || Object.keys(S.baseline || {}).length > 0 || Object.values(S.days || {}).some((d) => d?.done || Object.values(d?.steps || {}).some((r) => r?.metrics));
const deck = (name) => pack().decks?.[name] || DECKS[name] || [];
const linesOf = (st) => (st.meeting && pack().meeting ? pack().meeting : st.lines);
function scriptFor(key) {
  if (key === "SIGNATURE") return buildSignatureParagraph(S.sounds);
  const defaults = { BASELINE: BASELINE_PASSAGE, BOSS: BOSS_PASSAGE, DAY2: DAY2_READ, DAY3: DAY3_READ, ...TEXTS, ...TR_TEXTS };
  // The Day 1 text is locked once recorded, so Day 5 and the Final Boss compare like with like.
  const raw = /BASELINE$/.test(key) && S.baseline.read ? S.baseline.read.script || defaults[key] : pack().texts[key] || defaults[key] || "";
  return raw.replace(/\s*\/\/?\s*/g, (m) => (m.includes("//") ? " // " : " / "));
}
const tok = (str) => (str || "").replace(/\{\{(\w+)\}\}/g, (_, k) => scriptFor(k));
function currentDay() { for (const d of ALL) if (!S.days[d.day]?.done) return d.day; return ALL[ALL.length - 1].day; }
// A day opens after the one before it. A day already started, listened to or finished stays open: testers could do days in any order.
function unlocked(n) { const d = S.days[n]; return S.profile.unlockAll || n === 1 || S.days[n - 1]?.done || d?.done || d?.listened || d?.at > 0 || Object.keys(d?.steps || {}).length > 0; }
// Paid course: Days 1–3 are free; Day 4 onward needs an access code (js/access.js).
// Codes cancelled after a refund (list from the code service, kept on the phone for offline use).
const revokedList = () => { try { return JSON.parse(localStorage.getItem("sll.revoked") || "[]"); } catch { return []; } };
const isRevoked = (c) => revokedList().includes(formatCode(c));
const codeOk = (c) => !!c && isValidCode(c) && !isRevoked(c);
async function refreshRevoked() {
  if (!serverURL() || !navigator.onLine) return;
  try {
    const r = await fetch(`${serverURL()}/revoked`, { cache: "no-store" });
    if (!r.ok) return;
    const { codes } = await r.json();
    if (!Array.isArray(codes)) return;
    const had = hasAccess();
    try { localStorage.setItem("sll.revoked", JSON.stringify(codes)); } catch {}
    if (had && !hasAccess()) route(); // this phone's code was refunded: lock the paid days again
  } catch {}
}
const hasAccess = () => !!S.profile.unlockAll || codeOk(S.license?.code);
const needsCode = (n) => n > FREE_DAYS && !hasAccess();
function fmtTime(s) { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
// kind: where the points came from (Progress → points sheet): lessons, days, drills, repeat, studio, listen, game, bonus
// Extra tries in the practice areas (Leader Studio, tongue twisters) earn points only 3 times a day per item, so the
// weekly ranking stays fair; more tries are always allowed, they just don't add points. → true if this try earns points
const REWARDED_PER_DAY = 3;
function earnTry(key) {
  const today = new Date().toDateString();
  if (S.tryDay?.day !== today) S.tryDay = { day: today, n: {} };
  const n = S.tryDay.n[key] || 0;
  if (n >= REWARDED_PER_DAY) return false;
  S.tryDay.n[key] = n + 1; persist();
  return true;
}
const noPointsNote = () => toast(L(`Today's points for this one are in (${REWARDED_PER_DAY} tries a day). Keep practicing: more points tomorrow.`, `Os pontos de hoje para este já foram (${REWARDED_PER_DAY} tentativas por dia). Continue treinando: mais pontos amanhã.`));
function addXP(n, kind = "lessons") { xpBy(); S.xpBy[kind] = (S.xpBy[kind] || 0) + n; S.xp += n; persist(); goalCheck(); }
// Points by source. Learners from before this was kept get it rebuilt once from what is saved; what can't be traced
// (extra tries, drills) is "earlier practice", so the parts always add up to the total.
function xpBy() {
  if (S.xpBy) return S.xpBy;
  const b = {};
  for (const r of allResults()) b.lessons = (b.lessons || 0) + (xpFor(r) || 0);
  for (const d of Object.values(S.days || {})) { if (d?.done) b.days = (b.days || 0) + 50; if (d?.listened) b.listen = (b.listen || 0) + 25; }
  for (const t of Object.values(S.twTries || {})) for (const x of t || []) b.repeat = (b.repeat || 0) + (x.pts || 0);
  for (const x of Object.values(S.studio || {})) if (x?.done) b.studio = (b.studio || 0) + 15;
  let sum = Object.values(b).reduce((a, v) => a + v, 0);
  if (sum > (S.xp || 0)) { const k = (S.xp || 0) / sum; for (const key in b) b[key] = Math.floor(b[key] * k); sum = Object.values(b).reduce((a, v) => a + v, 0); }
  if ((S.xp || 0) > sum) b.other = (S.xp || 0) - sum;
  return (S.xpBy = b);
}
// ---------- weekly personal goal: points this week (since Monday) against a goal the learner picks ----------
const GOAL_LEVELS = [[150, "Light", "Leve"], [300, "Steady", "Constante"], [500, "Ambitious", "Ambiciosa"], [800, "Intense", "Intensa"]];
const GOAL_BONUS = 50;
const goalTarget = () => S.goal?.target || 300;
const weekPoints = () => Math.max(0, (S.xp || 0) - (S.week?.xp0 ?? S.xp ?? 0) - (S.week?.goalHit ? GOAL_BONUS : 0));
const goalRun = () => (S.goalRun && (S.goalWeek === mondayOf() || S.goalWeek === mondayOf(new Date(Date.now() - 7 * 864e5))) ? S.goalRun : 0);
// The weekly goal card is hidden for now (owner: Today was getting busy). true brings back the card, the +50 bonus
// and its line in the points sheet; the code and the learner's chosen goal are kept.
const GOAL_ON = false;
// While the goal is hidden, bonuses already earned are taken back (owner: "weekly goal points should be gone").
function dropGoalBonus() {
  const b = S.xpBy?.bonus || 0;
  if (GOAL_ON || !b) return;
  S.xp = Math.max(0, (S.xp || 0) - b); S.xpBy.bonus = 0;
  S.goalBonusRemoved = (S.goalBonusRemoved || 0) + b;
  if (S.week?.goalHit) S.week.goalHit = false;
  persist();
}
function goalCheck() {
  if (!GOAL_ON || !S.week || S.week.goalHit || weekPoints() < goalTarget()) return;
  const prev = mondayOf(new Date(Date.now() - 7 * 864e5));
  S.week.goalHit = true; S.goalRun = (S.goalWeek === prev ? S.goalRun || 0 : 0) + 1; S.goalWeek = mondayOf();
  xpBy(); S.xpBy.bonus = (S.xpBy.bonus || 0) + GOAL_BONUS; S.xp += GOAL_BONUS; persist();
  setTimeout(() => { try { sfx("win"); confetti(); } catch {} toast(L(`Weekly goal reached! +${GOAL_BONUS} bonus points`, `Meta da semana batida! +${GOAL_BONUS} pontos de bônus`)); }, 600);
}
// Speaking time, in total and per day (every recording counts: takes, reads, drills, duels).
// Speaking time: the total, and the day it belongs to. Inside a lesson that is the lesson's day. Practice outside a lesson
// (tongue twisters, Leader Studio) counts on the day the learner spoke in today, also after the app was closed; only in the
// total when they haven't done any lesson today. (It used to go to the last lesson opened, even one only looked at.)
let curDay = null; // the lesson on screen
function addTalk(secs, day = curDay) {
  S.talkSeconds += secs;
  const today = new Date().toDateString();
  if (day) S.talkDay = { date: today, day };
  else if (S.talkDay?.date === today) day = S.talkDay.day;
  if (day) { const d = dayState(day); d.talk = (d.talk || 0) + secs; }
  persist();
}
// Each day's speaking goal in minutes: what its lesson offers when every step is done once as asked (lines repeated as many
// times as the screen says), rounded down to half a minute. The optional extras (tongue twisters, the free take) are not in it.
function dayGoal(d) {
  const say = (t, wpm = 150) => (words(tok(String(t)).replace(/\[[^\]]*\]/g, " ")).length / wpm) * 60, line = (t) => say(t, 130); // the fast end of the pace the course asks for, so a fluent learner gets there too
  const sum = (list, f) => (list || []).reduce((a, x) => a + f(x), 0), ex = d.prompt?.examples || [];
  const secs = sum(d.steps, (st) => {
    if (st.type === "record") return st.mode === "read" ? say(scriptFor(st.script)) : readsExample(st, d.prompt) ? (sum(ex, exWords) / ex.length / 150) * 60 : st.target || 0;
    if (st.type === "learn") return 3 * sum(st.repeat, (x) => line(itemText(x)));
    if (st.type === "repeat") return 3 * sum(st.items, (x) => line(itemText(x)));
    if (st.type === "drill") return (st.reps || 1) * sum(st.items, (x) => (x.open ? 15 : line(x.text))); // open: an instruction, answered in a few sentences of their own
    if (st.type === "sounds") return 3 * sum(S.sounds.length ? S.sounds : Object.keys(SOUND_PATTERNS).slice(0, 2), (k) => line(SOUND_PATTERNS[k]?.sentence || ""));
    if (st.type === "stress") return 3 * sum(COGNATES, (c) => line(c.word));
    if (st.type === "duel") return 5; // eight single words
    if (st.type === "line") return 3 * line(lineFor(d.day));
    return 0;
  });
  return Math.max(1, Math.floor(secs / 30) / 2);
}
const minText = (n) => (isPT() ? String(n).replace(".", ",") : String(n));
function audioURL(blob) { return blob ? URL.createObjectURL(blob) : null; }

let player = null;
async function playClip(id) {
  const blob = await getClip(id);
  if (!blob) return toast(L("Recording not found on this device", "Gravação não encontrada neste aparelho"));
  stopSpeech();
  if (player) player.pause();
  player = new Audio(await polishedURL(blob, id)); // the polished copy: clean, steady level, every detail kept
  player.play().catch(() => toast(L("Tap again to play", "Toque de novo para tocar")));
}

// ---------- small sounds and celebration (Settings → Appearance → Sounds) ----------
let sfxCtx = null;
function sfx(kind) {
  if (S.profile.sounds === false) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; sfxCtx ||= new AC(); if (sfxCtx.state === "suspended") sfxCtx.resume();
    const notes = { ding: [[880, 0, .12], [1320, .09, .2]], win: [[523, 0, .12], [659, .1, .12], [784, .2, .12], [1047, .3, .35]], best: [[784, 0, .1], [988, .09, .1], [1319, .18, .3]], tap: [[660, 0, .06]] }[kind] || [];
    const t0 = sfxCtx.currentTime + 0.02;
    for (const [f, at, len] of notes) {
      const o = sfxCtx.createOscillator(), g = sfxCtx.createGain();
      o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(sfxCtx.destination);
      g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(0.16, t0 + at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
      o.start(t0 + at); o.stop(t0 + at + len + 0.02);
    }
  } catch {}
}
function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = document.createElement("div"); box.className = "confetti"; box.setAttribute("aria-hidden", "true");
  const cols = ["var(--accent)", "#FFC83D", "#0B7A4B", "#E5484D", "#7C5CFF"];
  box.innerHTML = Array.from({ length: 46 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cols[i % cols.length]};animation-delay:${(Math.random() * 0.5).toFixed(2)}s;animation-duration:${(1.8 + Math.random() * 1.4).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--x:${Math.round(Math.random() * 120 - 60)}px"></i>`).join("");
  document.body.append(box); setTimeout(() => box.remove(), 3800);
}

// model download progress (shown wherever #dl exists)
const dlFiles = {};
onProgress((m) => {
  dlFiles[m.file] = m;
  const total = Object.values(dlFiles).reduce((a, f) => a + f.total, 0);
  const loaded = Object.values(dlFiles).reduce((a, f) => a + f.loaded, 0);
  if (total && loaded >= total) { document.querySelectorAll("[data-dlprog]").forEach((el) => (el.textContent = L("Speech model ready. Scoring…", "Modelo de fala pronto. Avaliando…"))); return; }
  document.querySelectorAll("[data-dlprog]").forEach((el) => {
    el.textContent = L(`Downloading the speech model (one time): ${Math.round(loaded / 1048576)} of ${Math.round(total / 1048576)} MB`, `Baixando o modelo de fala (só uma vez): ${Math.round(loaded / 1048576)} de ${Math.round(total / 1048576)} MB`);
  });
});

// Decode → analyse → transcribe. Returns { sound, text, error }
async function processBlob(blob, statusEl, opts = {}) {
  // While the recording is checked, the recording box shows an overlay (like "Converting to audio…" on text boxes)
  const recBox = opts.box || (statusEl && (statusEl.previousElementSibling?.matches?.("[data-recbox]") ? statusEl.previousElementSibling : statusEl.parentElement?.querySelector?.("[data-recbox]")));
  if (!recBox?.isConnected) return processInner(blob, statusEl, opts);
  const ov = document.createElement("div"); ov.className = "gover recover"; ov.setAttribute("role", "status");
  ov.innerHTML = `<span class="spinner"></span><b data-ovt>${L("Analyzing your voice…", "Analisando sua voz…")}</b><span class="small" data-ovsub></span>`;
  recBox.classList.add("hasover"); recBox.append(ov);
  const set = (h) => {
    const t = h.replace(/<span class="spinner"><\/span>\s*/, "");
    const listening = /data-dlprog/.test(t);
    ov.querySelector("[data-ovt]").innerHTML = listening ? L("Listening to what you said…", "Ouvindo o que você disse…") : t;
    ov.querySelector("[data-ovsub]").innerHTML = listening ? `<span data-dlprog>${S.profile.modelReady ? "" : L("The first time can take a minute", "Na primeira vez pode levar um minuto")}</span>` : "";
  };
  try { return await processInner(blob, { set innerHTML(h) { set(h); } }, opts); }
  finally { ov.remove(); recBox.classList.remove("hasover"); if (statusEl && /spinner/.test(statusEl.innerHTML)) statusEl.innerHTML = ""; }
}
async function processInner(blob, statusEl, opts = {}) {
  const set = (h) => statusEl && (statusEl.innerHTML = h);
  set(`<span class="spinner"></span> ${L("Analyzing your voice…", "Analisando sua voz…")}`);
  let samples, sound;
  try { samples = await decodeTo16k(blob); sound = analyse(samples); }
  catch (e) { return { error: L("Could not read the recording on this browser. Try Chrome or Safari.", "Não foi possível ler a gravação neste navegador. Tente o Chrome ou o Safari.") }; }
  try { sound.vm = voiceMeter(samples); } catch { sound.vm = null; }
  set(`<span class="spinner"></span> <span data-dlprog>${L("Listening to what you said… (first time can take a minute)", "Ouvindo o que você disse… (na primeira vez pode levar um minuto)")}</span>`);
  try {
    if (opts.words) { const out = await transcribeWords(samples, S.profile.model); return { sound, text: cleanText(out.text), chunks: (out.chunks || []).filter((c) => cleanText(c.text)), samples }; }
    const text = cleanText(await transcribe(samples, S.profile.model));
    return { sound, text, samples };
  } catch (e) {
    return { sound, samples, text: "", error: L("The speech model isn't available right now (are you offline on first use?). Your recording is saved; scores use sound only.", "O modelo de fala não está disponível agora (você está sem internet no primeiro uso?). Sua gravação foi salva; a nota usa só o som.") };
  }
}


// Scores for one recording, from what was heard (r.text) and the sound.
function scoreMetrics(step, script, r) {
  const metrics = step.mode === "read" ? readMetrics(script, r.text, r.sound) : freeMetrics(r.text, r.sound);
  if (r.error) delete metrics.match;
  metrics.vm = r.sound.vm;
  if (r.text) { const pl = powerLanguage(r.text); metrics.power = pl.score; metrics.powerFlags = pl.flags; }
  if (step.checks && r.text) metrics.checks = runChecks(step.checks, r.text);
  return metrics;
}
// The speech model: fetched in the background as soon as it's needed (first screen, first session).
// Recordings made before it was ready are kept and scored as soon as it is.
let modelP = null;
function ensureModel() {
  return (modelP ||= warmUp(S.profile.model).then(() => { S.profile.modelReady = true; persist(); rescorePending(); return true; }).catch(() => { modelP = null; return false; }));
}
let rescoring = false;
async function rescorePending() {
  if (rescoring) return; rescoring = true;
  // one take at a time, each with a time limit; a take that can't be scored never blocks the others (v26.1: one stuck take
  // used to stop every recovered take behind it, and the card stayed on "75 of 75 MB")
  const withTime = (p, ms) => Promise.race([p, new Promise((res) => setTimeout(() => res({ timeout: true }), ms))]);
  let changed = false;
  try {
    for (const d of ALL) for (const [i, res] of [...Object.entries(S.days[d.day]?.steps || {}), ["free", S.days[d.day]?.free]]) { // free: the optional take in their own words
      if (!res?.pending || !res.clipId) continue;
      const step = i === "free" ? hotStep(d) : d.steps[+i]; if (!step) continue;
      const blob = await getClip(res.clipId);
      if (!blob) { diag(`rescore ${res.clipId}: no audio, left unscored`); delete res.pending; res.unscored = true; changed = true; continue; }
      const r = await withTime(processBlob(blob, null), 120e3);
      if (r.timeout || !r.sound || r.error) {
        res.scoreTries = (res.scoreTries || 0) + 1; changed = true;
        diag(`rescore ${res.clipId}: try ${res.scoreTries} failed (${r.timeout ? "timeout" : !r.sound ? "no sound: " + (r.error || "") : r.error})`);
        if (!r.sound && !r.timeout || res.scoreTries >= 3) { delete res.pending; res.unscored = true; if (r.sound) res.metrics = { ...res.metrics, speakSeconds: r.sound.speakSeconds }; }
        else if (r.error && !r.timeout) break; // the speech model isn't available: try again later
        continue;
      }
      const script = step.mode === "read" ? scriptFor(step.script) : "";
      res.metrics = scoreMetrics(step, script, r); res.transcript = r.text; delete res.pending; delete res.scoreTries; changed = true;
      diag(`rescore ${res.clipId}: scored (${Math.round(res.metrics.speakSeconds || 0)} s)`);
      for (const k of Object.keys(S.baseline)) if (S.baseline[k]?.at === res.at) { S.baseline[k].metrics = res.metrics; S.baseline[k].transcript = r.text; delete S.baseline[k].pending; }
      persist();
      // show the new score if that step (or a summary screen) is open and nobody is recording
      if (!document.querySelector(".recdot") && /^#\/(day\/|done\/|progress|$)/.test(location.hash || "#/")) { toast(L("Your recording has been scored", "Sua gravação recebeu a nota")); route(); }
    }
  } catch (e) { diag(`rescore error: ${e?.message || e}`); }
  finally { rescoring = false; if (changed) persist(); }
}
// In the learner's own words: the part of what they said that the feedback is about.
function ownWords(text, m, wrong = []) { // wrong: slips(), so a sentence with a wrong word is never the "strongest"
  const t = (text || "").trim(); if (!t) return null;
  const around = (re) => {
    const x = re.exec(t); if (!x) return null;
    const pre = t.slice(0, x.index).trim().split(/\s+/).slice(-5).join(" "), post = t.slice(x.index + x[0].length).trim().split(/\s+/).slice(0, 6).join(" ");
    return `${pre ? "…" + esc(pre) + " " : ""}<mark>${esc(x[0])}</mark>${post ? " " + esc(post) + "…" : ""}`;
  };
  if (m.fillers > 0) { const q = around(/\b(um+|uh+|erm?|ah+|hmm+|you know|i mean|kind of|sort of)\b/i); if (q) return { label: L("You said", "Você disse"), html: q, tip: L("Try the same sentence with a silent pause instead.", "Diga a mesma frase com uma pausa em silêncio no lugar.") }; }
  if (m.powerFlags?.length) { const ph = m.powerFlags[0].phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); const q = around(new RegExp(ph, "i")); if (q) return { label: L("You said", "Você disse"), html: q, tip: L("Say it again without the marked words.", "Diga de novo sem as palavras marcadas.") }; }
  const bad = new Set(wrong.flatMap((d) => [...d.gotAt, ...(d.got ? [] : d.near)])); let from = 0;
  const all = t.split(/(?<=[.!?]["”']?)\s+/), sents = all.filter((x) => { const n = x.split(/\s+/).length, at = from; from += n; for (let k = at; k < from; k++) if (bad.has(k)) return false; return (all.length < 2 || /[.!?]["”']?$/.test(x)) && n >= 6 && n <= 20 && !/\b(um+|uh+|erm?|i think|maybe|sorry|kind of|sort of)\b/i.test(x); });
  if (sents.length) return { label: L("Your strongest sentence", "Sua frase mais forte"), html: esc(sents.sort((a, b) => b.length - a.length)[0]), tip: L("Clear and complete. Keep sentences like this one.", "Clara e completa. Continue com frases assim.") };
  return null;
}

// Audio player for your recordings: play/pause, back/forward 10 s, speed.
const SPEEDS = [1, 0.75, 1.25];
function playerHTML(clipId, label) {
  return `<div class="gplayer clip" data-player="${esc(clipId)}">
    <button class="gplay" type="button" data-pp aria-label="${L("Play", "Tocar")} ${esc(label)}">${PLAY_SVG}</button>
    <div class="gmeta"><div class="row between" style="gap:8px"><b>${esc(label)}</b><span class="small muted" data-pt></span></div>
      <input type="range" class="gseek" min="0" max="100" step="0.1" value="0" data-seek aria-label="${L("Position in", "Posição em")} ${esc(label)}">
      <div class="gchips"><button class="gchip" type="button" data-jump="-10">−10s</button><button class="gchip" type="button" data-jump="10">+10s</button><button class="gchip" type="button" data-speed aria-label="${L("Playback speed", "Velocidade")}">1×</button></div>
    </div></div>`;
}
// Prepare the polished copy of the recordings on screen (the first 6), so a tap plays at once (phones block sound that starts
// late), and show how long each one is. The time stays empty until it is known, never 0:00.
function warmClips(root) {
  const ids = [...new Set([...root.querySelectorAll("[data-player], [data-tryplay]")].map((e) => e.dataset.player || e.dataset.tryplay))];
  (async () => { for (const [i, id] of ids.entries()) { try {
    const els = [...root.querySelectorAll("[data-player]")].filter((e) => e.dataset.player === id);
    if (i >= 6 && !els.length) continue;
    const b = await getClip(id); if (!b || !b.size) continue;
    if (i < 6) await polishedURL(b, id);
    if (!els.length) continue;
    const s = await clipSeconds(b, id);
    if (s) els.forEach((e) => { const pt = e.querySelector("[data-pt]"); if (pt && !pt.textContent) pt.textContent = fmtTime(s); });
  } catch {} } })();
}
function wirePlayers(root) {
  warmClips(root);
  root.querySelectorAll("[data-player]").forEach((el) => {
    let audio = null, si = 0;
    const pp = el.querySelector("[data-pp]"), seek = el.querySelector("[data-seek]"), pt = el.querySelector("[data-pt]");
    const paintSeek = () => seek.style.setProperty("--p", seek.value + "%");
    const icon = (playing) => (pp.innerHTML = playing ? PAUSE_SVG : PLAY_SVG);
    async function ensure() {
      if (audio) return audio;
      const blob = await getClip(el.dataset.player);
      if (!blob) { toast(L("Recording not found on this device", "Gravação não encontrada neste aparelho")); return null; }
      pp.innerHTML = '<span class="spinner"></span>';
      audio = new Audio(await polishedURL(blob, el.dataset.player)); icon(false);
      audio.playbackRate = SPEEDS[si];
      audio.ontimeupdate = () => { const d = audio.duration || 0; pt.textContent = `${fmtTime(audio.currentTime)} / ${isFinite(d) ? fmtTime(d) : "–"}`; if (isFinite(d) && d) { seek.value = (audio.currentTime / d) * 100; paintSeek(); } };
      audio.onended = () => icon(false);
      return audio;
    }
    pp.onclick = async () => {
      const a = await ensure(); if (!a) return;
      if (a.paused) { stopSpeech(); if (window.__sllPlaying && window.__sllPlaying !== a) window.__sllPlaying.pause(); window.__sllPlaying = a; a.play().then(() => icon(true)).catch(() => toast(L("Tap again to play", "Toque de novo para tocar"))); a.onpause = () => icon(false); }
      else a.pause();
    };
    el.querySelectorAll("[data-jump]").forEach((b) => (b.onclick = async () => { const a = await ensure(); if (!a) return; a.currentTime = Math.max(0, Math.min((a.duration || 1e9) - 0.05, a.currentTime + +b.dataset.jump)); }));
    el.querySelector("[data-speed]").onclick = async (e) => { si = (si + 1) % SPEEDS.length; e.target.textContent = SPEEDS[si] + "×"; const a = await ensure(); if (a) a.playbackRate = SPEEDS[si]; };
    seek.oninput = async () => { paintSeek(); const a = await ensure(); if (a && isFinite(a.duration)) a.currentTime = (seek.value / 100) * a.duration; };
  });
}

// ---------- recorder widget ----------
// Time bar used by every recorder in the app: full width over the whole recording time.
// With a goal: blue until the goal, green at the goal, yellow 15 s after it (wrap up), red at the end.
// Without a goal: blue, then red at the end. Recording stops by itself at the limit.
function timeBar(max, target = 0) {
  const endS = max >= 40 ? 10 : Math.max(1, Math.round(max * 0.25));
  const redAt = max - endS > target ? max - endS : max, yellowAt = target ? Math.min(target + 15, redAt) : max;
  const idle = target ? L(`Goal: speak for ${fmtTime(target)} · max ${fmtTime(max)}`, `Meta: falar por ${fmtTime(target)} · máx. ${fmtTime(max)}`) : L(`Max ${fmtTime(max)}`, `Máx. ${fmtTime(max)}`);
  const TXT = { "": idle, good: L("Goal reached. Keep going or tap stop.", "Meta atingida. Continue ou toque em parar."), wrap: L("Time to wrap up.", "Hora de concluir."),
    end: endS >= 5 ? L(`Finish your sentence: ${endS} seconds left.`, `Termine a frase: faltam ${endS} segundos.`) : L("Time's almost up.", "O tempo está acabando.") };
  const html = `<div class="stack tbwrap" style="width:100%;gap:6px"><div class="bar timebar" data-tbar><i data-goal style="width:0%"></i>${target ? `<b class="goalmark" style="left:${(target / max) * 100}%" aria-hidden="true"></b>` : ""}</div>
    <span class="small muted" data-goaltxt style="text-align:center">${idle}</span></div>`;
  let root = null, phase = null;
  const set = (p) => {
    if (p === phase || !root) return; phase = p;
    const bar = root.querySelector("[data-tbar]"), gt = root.querySelector("[data-goaltxt]");
    bar.dataset.phase = p; gt.dataset.phase = p; gt.textContent = TXT[p];
  };
  return {
    html,
    mount(el) { root = el; phase = null; set(""); },
    update(t) {
      if (!root) return;
      root.querySelector("[data-goal]").style.width = Math.min(100, (t / max) * 100) + "%";
      set(t >= redAt && redAt < max ? "end" : t >= yellowAt && yellowAt > target && target ? "wrap" : target && t >= target ? "good" : "");
    },
    reset() { if (!root) return; root.querySelector("[data-goal]").style.width = "0%"; set(""); }
  };
}

function mountRecorder(el, { max = 60, target = 0, label = L("Tap to record", "Toque para gravar"), onBlob, onTick = null, onCancel = null, echo = false }) {
  const tb = timeBar(max, target);
  el.innerHTML = `
    <div class="stack" style="gap:8px">
      <div class="recmini"><button class="recbtn" data-rec aria-label="${L("Start recording", "Começar a gravar")}">${I.mic.replace('stroke="currentColor"', 'stroke="#fff"')}</button>
        <div class="stack" style="flex:1;gap:2px;min-width:0"><div class="row" style="gap:12px;align-items:baseline"><span class="timer" style="font-size:30px;text-align:left" data-timer>0:00</span><span class="small muted" data-state>${esc(label)}</span><button type="button" class="reccancel" data-reccancel hidden>${L("Cancel", "Cancelar")}</button></div>
        <div class="wave grey" data-wave style="justify-content:flex-start">${"<i></i>".repeat(36)}</div></div></div>
      ${tb.html}
    </div>`;
  tb.mount(el);
  const btn = el.querySelector("[data-rec]"), timer = el.querySelector("[data-timer]"), wave = el.querySelector("[data-wave]"), st = el.querySelector("[data-state]");
  const bars = [...wave.children], cx = el.querySelector("[data-reccancel]");
  let rec = null, raf = 0, limit = 0, hist = new Array(36).fill(0);
  // Cancel: throw this take away (nothing is saved or checked) and go back to the start
  cx.onclick = () => {
    if (!rec) return;
    cancelAnimationFrame(raf); clearTimeout(limit);
    rec.cancel(); rec = null; stopSpeech();
    cx.hidden = true; timer.textContent = "0:00"; tb.reset();
    btn.innerHTML = I.mic.replace('stroke="currentColor"', 'stroke="#fff"'); btn.setAttribute("aria-label", L("Start recording", "Começar a gravar"));
    st.className = "small muted"; st.textContent = L("Canceled. Tap to start again", "Cancelada. Toque para começar de novo");
    hist.fill(0); bars.forEach((b) => (b.style.height = "")); wave.classList.add("grey");
    onCancel?.();
  };
  async function begin() {
    stopSpeech();
    rec = new Recorder();
    try { await rec.start({ echo }); } catch (e) { rec = null; st.innerHTML = L("<b>Microphone blocked.</b> Allow microphone access for this site in your browser settings, then try again.", "<b>Microfone bloqueado.</b> Permita o acesso ao microfone para este site nas configurações do navegador e tente de novo."); return; }
    if (!el.isConnected) { rec.cancel(); rec = null; return; } // the screen or sheet was closed while the microphone was starting
    btn.innerHTML = '<span class="sq"></span>'; btn.setAttribute("aria-label", L("Stop recording", "Parar a gravação"));
    wave.classList.remove("grey");
    st.className = "recdot"; st.textContent = L("Recording", "Gravando");
    cx.hidden = false;
    tb.reset();
    // stop at the limit even if the screen stops drawing frames
    clearTimeout(limit); limit = setTimeout(() => end(), max * 1000 + 150);
    const loop = () => {
      if (!rec) return;
      const t = Math.min(max, rec.elapsed());
      timer.textContent = fmtTime(t);
      tb.update(t);
      hist.push(rec.level()); hist = hist.slice(-36);
      bars.forEach((b, i) => (b.style.height = 3 + hist[i] * 40 + "px"));
      if (onTick) onTick(t);
      if (t >= max) return end();
      raf = requestAnimationFrame(loop);
    };
    loop();
  }
  async function end() {
    cancelAnimationFrame(raf); clearTimeout(limit);
    if (!rec) return;
    const r = rec; rec = null; // stop at once: the button and label change straight away
    cx.hidden = true;
    const secs = Math.min(max, r.elapsed());
    timer.textContent = fmtTime(secs);
    btn.innerHTML = I.mic.replace('stroke="currentColor"', 'stroke="#fff"'); btn.setAttribute("aria-label", L("Record again", "Gravar de novo"));
    st.className = "small muted"; st.textContent = secs >= max ? L("Time's up. Tap to record again", "Tempo esgotado. Toque para gravar de novo") : L("Tap to record again", "Toque para gravar de novo");
    wave.classList.add("grey");
    const blob = await r.stop();
    if (secs < 1 || !blob) return toast(L("Too short. Speak a little longer", "Muito curto. Fale um pouco mais"));
    onBlob(blob, secs);
  }
  btn.onclick = () => (rec ? end() : begin());
  return { cancel: () => { cancelAnimationFrame(raf); clearTimeout(limit); rec?.cancel(); rec = null; } };
}

// small inline recorder for repeat items (button toggles); same time bar, same auto-stop
function inlineRecord(button, { max = 15, onBlob }) {
  button.dataset.mic = ""; // hidden wherever a finished day is read only (.review [data-mic])
  let rec = null, limit = 0, raf = 0, label = "", box = null;
  const tb = timeBar(max);
  async function end() {
    cancelAnimationFrame(raf); clearTimeout(limit);
    if (!rec) return;
    const r = rec; rec = null;
    button.innerHTML = label; box?.remove(); box = null;
    await new Promise((res) => setTimeout(res, 350)); // keep the end: people often tap Stop on the last word
    const b = await r.stop();
    if (b) onBlob(b);
  }
  button.onclick = async () => {
    if (rec) return end();
    stopSpeech();
    const r = new Recorder();
    try { await r.start(); } catch { return toast(L("Allow microphone access for this site", "Permita o acesso ao microfone para este site")); }
    rec = r; label = button.innerHTML;
    button.innerHTML = `<span class="recdot">${L("Stop", "Parar")}</span>`;
    box = document.createElement("div"); box.className = "inlinetb"; box.innerHTML = tb.html;
    (button.closest(".row, .btnrow") || button).after(box); tb.mount(box);
    limit = setTimeout(() => end(), max * 1000 + 150);
    const loop = () => { if (rec !== r) return; const t = Math.min(max, r.elapsed()); tb.update(t); if (t >= max) return end(); raf = requestAnimationFrame(loop); };
    loop();
  };
}

// Settings → Check for updates: ask the server for a new version now, install it, reload.
// sll-v258 → 258
// The version on GitHub's main branch, before the site has published it (GitHub's public API, no account needed).
async function pushedVersion() {
  try {
    const r = await fetchT("https://api.github.com/repos/luiz-machado-pt/speak-like-a-leader/contents/js/app.js?ref=main", { cache: "no-store", headers: { accept: "application/vnd.github.raw" } });
    if (!r.ok) return null;
    return appVer(await r.text());
  } catch { return null; }
}
// Versions are compared with the one RUNNING on screen (APP_VERSION), never with what is saved on the phone: the automatic
// updater (index.html) may have saved the new version already ("Update ready"), while the screen still runs the old one.
const appVer = (txt) => /export const APP_VERSION = "([^"]+)"/.exec(txt || "")?.[1] || null;
const verNewer = (a, b) => { const x = String(a || "0").split(".").map(Number), y = String(b || "0").split(".").map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
// the version the site serves now (the top of js/app.js only, past every cache)
// every update request gives up after 12 s (a slow mobile connection must not leave the button "Checking…" forever)
const fetchT = (u, o = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); return fetch(u, { ...o, signal: c.signal }).finally(() => clearTimeout(t)); };
async function servedApp() { const r = await fetchT("js/app.js?check=" + Date.now(), { cache: "no-store", headers: { range: "bytes=0-4095" } }); return appVer(await r.text()); }
// The check keeps going when the learner leaves Settings (updWait): coming back shows it still waiting, and a version that
// arrives meanwhile is installed and opened the next time they go to Today or Settings (never in the middle of a lesson).
let updWait = null, updReady = false;
const updEls = () => [document.querySelector("[data-checkupd]"), document.querySelector("[data-updmsg]")];
// One calm line while an update is on its way (owner: the long text and the busy button looked cluttered): the Check button
// steps aside, a small spinner and "Getting version X ready…", with a short note under it.
function updStatus(main, note = "") {
  const [btn, msg] = updEls(); if (!btn || !msg) return;
  btn.hidden = true;
  msg.innerHTML = `<span class="updline"><span class="spinner"></span>${main}</span>${note ? `<span class="updnote">${note}</span>` : ""}`;
}
function updShow() {
  const [btn, msg] = updEls(); if (!btn || !msg) return;
  if (updReady) return updStatus(L("Opening the new version…", "Abrindo a nova versão…"));
  if (!updWait) return;
  updStatus(updWait.target ? L(`Getting version ${esc(updWait.target)} ready…`, `Preparando a versão ${esc(updWait.target)}…`) : L("Getting the new version ready…", "Preparando a nova versão…"),
    L("Usually 1–2 minutes. You can keep using the app.", "Geralmente 1–2 minutos. Você pode continuar usando o app."));
}
const updReload = () => location.replace(location.pathname + "?u=" + Date.now() + location.hash);
// called on every screen change: open the installed version on Today or Settings
function updMaybeOpen() { if (updReady && /^#\/(settings)?$|^$/.test(location.hash)) { updStatus(L("Opening the new version…", "Abrindo a nova versão…")); updReload(); } else updShow(); }
async function served() { return /const CACHE = "([^"]+)"/.exec(await (await fetchT("sw.js?check=" + Date.now(), { cache: "no-store" })).text())?.[1]; }
// Installed = the new version's files are in place and no worker is still installing. The automatic updater (index.html)
// may have installed it already ("Update ready" bar): then there is nothing to wait for.
async function installVersion(latest) {
  const isIn = async (r) => !!document.querySelector(".updbar") || ((await caches.has(latest).catch(() => false)) && !r?.installing && !r?.waiting);
  let r2 = await navigator.serviceWorker.getRegistration().catch(() => null);
  if (await isIn(r2)) return;
  r2 = await navigator.serviceWorker.register("sw.js?v=" + latest, { updateViaCache: "none" });
  const t0 = Date.now();
  while (Date.now() - t0 < 30000) { if (await isIn(r2)) return; await new Promise((res) => setTimeout(res, 400)); }
}
// A wait survives closing the app: what it waits for is saved (sll.updWait) and resumed at the next start (resumeUpdWait).
const UPD_KEY = "sll.updWait";
async function waitAndInstall(target, t0 = Date.now()) {
  if (updWait || updReady) return;
  updWait = { t0, target };
  try { localStorage.setItem(UPD_KEY, JSON.stringify({ t0, target })); } catch {}
  updShow();
  let site = null;
  while (Date.now() - t0 < 10 * 60e3) {
    if (updReady) return; // opened through the "Update ready" bar
    try { site = (await servedApp()) || site; } catch {}
    if (verNewer(site, APP_VERSION)) break;
    updShow();
    await new Promise((res) => setTimeout(res, 15000));
  }
  updWait = null;
  try { localStorage.removeItem(UPD_KEY); } catch {}
  if (!verNewer(site, APP_VERSION)) { const [b, m] = updEls(); if (m) m.textContent = L("The new version isn't ready yet. Try again in a few minutes.", "A nova versão ainda não está pronta. Tente de novo em alguns minutos."); if (b) { b.hidden = false; b.disabled = false; b.textContent = L("Check", "Verificar"); } return; }
  await installSite(site);
}
async function installSite(site) {
  updExpect(site);
  updStatus(L(`Installing version ${esc(site)}…`, `Instalando a versão ${esc(site)}…`));
  // Install from an address made for this version (a server copy of plain "sw.js" can be minutes old); nothing to wait
  // for if the automatic updater already installed it.
  try { await installVersion(await served()); } catch { if (!document.querySelector(".updbar")) throw new Error("install"); }
  if (updReady) return; // the "Update ready" bar got there first (updBarSeen)
  try { localStorage.removeItem(UPD_WANT); } catch {}
  updReady = true;
  updMaybeOpen();
  if (!/^#\/(settings)?$|^$/.test(location.hash)) toast(L("New version installed: it opens when you go back to Today.", "Nova versão instalada: ela abre quando você voltar para Hoje."));
}
// The learner asked for the update (tapped Check, at most 15 minutes ago): if index.html's automatic updater finishes first
// and shows its "Update ready" bar, that IS the new version: open it instead of waiting for a tap on the bar.
const UPD_WANT = "sll.updWanted";
const updWanted = () => { try { return Date.now() - (+localStorage.getItem(UPD_WANT) || 0) < 15 * 60e3; } catch { return false; } };
// "Updates install by themselves" (owner): a version downloaded in the background always opens without a tap: at once when
// the learner just opened the app (first minute) or asked for it, on a calm screen; otherwise at the next visit to Today or
// Settings. Never inside a lesson, a recording or Listen mode.
const calmScreen = () => /^(#\/(settings|progress|course)?)?$/.test(location.hash);
function updBarSeen() {
  if (updReady) return;
  const wanted = !!(updWait || updWanted());
  if (updWait?.target) updExpect(updWait.target);
  updReady = true; updWait = null;
  try { localStorage.removeItem(UPD_KEY); localStorage.removeItem(UPD_WANT); } catch {}
  if ((wanted || performance.now() < 60e3) && calmScreen() && !document.querySelector(".sheet-wrap") && !isSpeaking()) { updStatus(L("Opening the new version…", "Abrindo a nova versão…")); return updReload();  }
  updMaybeOpen();
  if (wanted && !/^#\/(settings)?$|^$/.test(location.hash)) toast(L("New version installed: it opens when you go back to Today.", "Nova versão instalada: ela abre quando você voltar para Hoje."));
}
if (typeof MutationObserver !== "undefined") new MutationObserver(() => { if (document.querySelector(".updbar")) updBarSeen(); }).observe(document.body, { childList: true });
// Safety net: before opening a new version the app notes it (sll.updExpect). If it starts again and still runs an older one
// (the new files didn't install, e.g. a dropped connection), it clears its saved APP files once (never progress, recordings,
// course audio or the speech model) and reloads straight from the site.
const UPD_EXPECT = "sll.updExpect";
function updExpect(v) { try { localStorage.setItem(UPD_EXPECT, JSON.stringify({ v, at: Date.now(), tries: 0 })); } catch {} }
async function updVerify() {
  let e = null; try { e = JSON.parse(localStorage.getItem(UPD_EXPECT) || "null"); } catch {}
  if (!e) return;
  if (!verNewer(e.v, APP_VERSION) || e.tries >= 1 || Date.now() - e.at > 30 * 60e3) { try { localStorage.removeItem(UPD_EXPECT); } catch {} return; }
  try { localStorage.setItem(UPD_EXPECT, JSON.stringify({ ...e, tries: e.tries + 1 })); } catch {}
  try { const rs = await navigator.serviceWorker?.getRegistrations?.(); await Promise.all((rs || []).map((r) => r.unregister())); } catch {}
  try { await Promise.all((await caches.keys()).filter((k) => /^sll-v\d+$/.test(k)).map((k) => caches.delete(k))); } catch {}
  location.replace(location.pathname + "?u=" + Date.now() + location.hash);
}
// at start: a wait from before the app was closed (at most 15 minutes old) goes on by itself
function resumeUpdWait() {
  let w = null; try { w = JSON.parse(localStorage.getItem(UPD_KEY) || "null"); } catch {}
  if (!w) return;
  if (!verNewer(w.target, APP_VERSION) || Date.now() - w.t0 > 15 * 60e3) { try { localStorage.removeItem(UPD_KEY); } catch {} return; }
  waitAndInstall(w.target, Math.max(w.t0, Date.now() - 5 * 60e3)).catch(() => {});
}
async function checkForUpdate(btn, msg) {
  if (updWait || updReady) return updShow();
  try { localStorage.setItem(UPD_WANT, String(Date.now())); } catch {}
  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> ${L("Checking…", "Verificando…")}`;
  const reg = await Promise.race([navigator.serviceWorker?.getRegistration?.().catch(() => null), new Promise((res) => setTimeout(() => res(null), 5000))]);
  const done = () => { const [b] = updEls(); if (b && !updWait && !updReady) { b.hidden = false; b.disabled = false; b.textContent = L("Check", "Verificar"); } };
  try {
    const site = await servedApp();
    if (!site) throw new Error("no version");
    if (!reg) return updReload();
    if (verNewer(site, APP_VERSION)) return await installSite(site);
    // The site may still be publishing a version that was just released (GitHub Pages takes 1 to 10 minutes):
    // ask GitHub what is on the main branch; if it's newer, keep checking (also from other screens, and after a restart).
    const pushed = await pushedVersion();
    if (!pushed || !verNewer(pushed, APP_VERSION)) { try { localStorage.removeItem(UPD_WANT); } catch {} msg.textContent = L(`You have the latest version (${APP_VERSION}).`, `Você já tem a versão mais recente (${APP_VERSION}).`); return; }
    waitAndInstall(pushed).catch(() => {}).finally(done);
  } catch { updWait = null; const [, m] = updEls(); if (m) m.textContent = L("No connection. Try again when you're online.", "Sem conexão. Tente de novo quando estiver online."); }
  finally { done(); }
}

// ---------- full course: access code ----------
function accessCard() {
  if (codeOk(S.license?.code)) return `<div class="card outline"><b>${I.check} ${L("Full course unlocked", "Curso completo liberado")}</b><span class="small muted">${L(`Access code ${esc(formatCode(S.license.code))}. Keep it: you need it on a new phone.`, `Código de acesso ${esc(formatCode(S.license.code))}. Guarde-o: você vai precisar dele num celular novo.`)}</span></div>`;
  return `<div class="card outline"><b>${L("Access code", "Código de acesso")}</b><span class="small muted">${L(`Days 1–${FREE_DAYS} are free. Enter your code to open Days ${FREE_DAYS + 1}–${ALL.length}.`, `Os dias 1–${FREE_DAYS} são grátis. Digite seu código para abrir os dias ${FREE_DAYS + 1}–${ALL.length}.`)}</span>${codeForm()}</div>`;
}
const codeForm = () => `<form class="codeform" data-codeform novalidate><label class="small" for="code-in">${L("Access code", "Código de acesso")}</label>
  <div class="row" style="gap:8px"><input id="code-in" data-codein type="text" inputmode="text" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="SLL-XXXX-XXXX" maxlength="20" style="flex:1;min-width:0;text-transform:uppercase;letter-spacing:.06em">
  <button class="btn primary" type="submit">${L("Unlock", "Liberar")}</button></div><span class="small" data-codemsg role="status"></span></form>`;
function wireCodeForm(root, after) {
  const f = root.querySelector("[data-codeform]"); if (!f) return;
  f.onsubmit = (e) => {
    e.preventDefault();
    const v = f.querySelector("[data-codein]").value, msg = f.querySelector("[data-codemsg]");
    if (!v.trim()) { msg.className = "small bad"; msg.textContent = L("Type the code from your purchase email.", "Digite o código do e-mail da compra."); return; }
    if (isValidCode(v) && isRevoked(v)) { msg.className = "small bad"; msg.textContent = L("This code was canceled after a refund. Questions: support@sharp-answers.com", "Este código foi cancelado após um reembolso. Dúvidas: support@sharp-answers.com"); return; }
    if (!isValidCode(v)) { msg.className = "small bad"; msg.textContent = L("That code doesn't work. Check the letters and try again.", "Esse código não funciona. Confira as letras e tente de novo."); return; }
    saveCode(v); toast(L("Full course unlocked", "Curso completo liberado")); after ? after() : route();
    codeOnline(v);
  };
}
// The code also goes to the online account: it is attached there, or (new phone, no account yet)
// it brings the saved progress back. Unlocking itself never waits for this: it works offline.
async function codeOnline(code) {
  const r = await codeToAccount(code);
  if (r?.revoked) { route(); toast(L("This code was canceled after a refund. Questions: support@sharp-answers.com", "Este código foi cancelado após um reembolso. Dúvidas: support@sharp-answers.com"), 5000); }
  else if (r?.restored) { route(); toast(L("Progress restored", "Progresso recuperado"), 3500); }
}
function saveCode(v) { track("code_ok", true); S.license = { code: formatCode(v), at: new Date().toISOString() }; persist(); }
// Link from the purchase email or thank-you page: #/unlock/SLL-XXXX-XXXX
function unlockWith(code) {
  if (codeOk(code)) { saveCode(code); history.replaceState(null, "", "#/"); route(); toast(L("Full course unlocked", "Curso completo liberado")); codeOnline(code); }
  else { history.replaceState(null, "", "#/unlock"); unlockScreen(); toast(L("That code doesn't work", "Esse código não funciona")); }
}
function unlockScreen(day) {
  if (hasAccess()) { history.replaceState(null, "", "#/"); return home(); }
  track("unlock_view", true);
  const left = promoLeft(), promo = promoOn(left), finished = S.days[FREE_DAYS]?.done;
  // English interface: prices and checkout in euros (if the euro offers exist, or before any checkout exists)
  const eur = !isPT() && (CHECKOUT_URL_EUR || !CHECKOUT_URL);
  const PR = eur ? { ...PRICE, ...PRICE_EUR } : PRICE;
  const buyURL = eur ? (promo && CHECKOUT_URL_PROMO_EUR) || CHECKOUT_URL_EUR : (promo && CHECKOUT_URL_PROMO) || CHECKOUT_URL;
  refreshPromo().then((n) => { if (n !== left && location.hash.startsWith("#/unlock") && !hasAccess()) unlockScreen(day); }); // live count of launch places
  shell(`<div class="topbar"><a class="icon-btn" href="#/" aria-label="${L("Back to Today", "Voltar para Hoje")}">${I.back}</a><span class="label" style="flex:1">${L("Full course", "Curso completo")}</span></div>
    <div class="stack" style="gap:6px"><h1 style="font-size:28px">${finished ? L("You finished the free days", "Você terminou os dias grátis") : day ? (typeof day === "string" ? L(`${esc(day)} is in the full course`, `O ${esc(day)} faz parte do curso completo`) : L(`Day ${day} is in the full course`, `O ${esc(dayLabel(dayDef(day)) || "Dia " + day)} faz parte do curso completo`)) : L("Unlock the full course", "Libere o curso completo")}</h1>
      <p class="muted">${L(`Keep going: Days ${FREE_DAYS + 1} to ${ALL.length}, 15 minutes a day.`, `Continue: dias ${FREE_DAYS + 1} a ${ALL.length}, 15 minutos por dia.`)}</p></div>
    <div class="card textcard"><span class="label">${L("What you get", "O que você recebe")}</span>
      <ul class="paylist"><li>${L(`${ALL.length - FREE_DAYS} more guided days: meetings, presentations, the Boss Challenges`, `Mais ${ALL.length - FREE_DAYS} dias guiados: reuniões, apresentações e os Boss Challenges`)}</li><li>${L("Leader Lines and the before/after of your own voice", "As Leader Lines e o antes e depois da sua própria voz")}</li><li>${L("Listen mode for the car, and offline use", "Modo Ouvir para o carro, e uso offline")}</li><li>${L(`One payment, no subscription · ${GUARANTEE_DAYS}-day money-back guarantee`, `Pagamento único, sem mensalidade · garantia de ${GUARANTEE_DAYS} dias ou seu dinheiro de volta`)}</li></ul>
      <div class="price">${promo ? `<b>${PR.promo}</b><span class="small muted">${esc(T(PRICE, "promoLabel"))} · ${L(`then ${PR.regular}`, `depois ${PR.regular}`)}${left != null ? ` · ${L(`${left} of ${PRICE.promoLimit} left`, `restam ${left} de ${PRICE.promoLimit}`)}` : ""}</span>` : `<b>${PR.regular}</b>`}</div>
      ${buyURL ? `<a class="btn primary block" href="${esc(buyURL)}" target="_blank" rel="noopener" onclick="window.__sllTrack&&window.__sllTrack('buy_click')">${L("Buy the full course ↗", "Comprar o curso completo ↗")}</a><span class="small muted">${L("You get your access code by email right after paying (Pix or card).", "Você recebe seu código de acesso por e-mail logo após o pagamento (Pix ou cartão).")}</span>` : `<span class="small muted">${L("Sales open soon. If you already paid, enter the code you received.", "As vendas abrem em breve. Se você já pagou, digite o código que recebeu.")}</span>`}</div>
    <div class="card"><b>${L("I have a code", "Tenho um código")}</b><span class="small muted">${L("From your purchase email or a gift card.", "Do e-mail da compra ou de um cartão-presente.")}</span>${codeForm()}<a href="#" class="small" data-forgot>${L("I forgot my code", "Esqueci meu código")}</a></div>
    <p class="small muted" style="text-align:center"><a href="#/terms">${L("Terms of sale", "Termos de venda")}</a> · <a href="#/privacy">${L("Privacy and AI voices", "Privacidade e vozes de IA")}</a></p>`, { tab: "home" });
  wireCodeForm(app, () => { location.hash = day ? `#/day/${day}/${resumeAt(day)}` : "#/"; });
  app.querySelector("[data-forgot]").onclick = (e) => { e.preventDefault(); forgotSheet(); };
}
// Launch places left (first PRICE.promoLimit buyers), from the code service; remembered for offline.
function promoLeft() { try { const v = localStorage.getItem("sll.promoLeft"); return v == null ? null : Number(v); } catch { return null; } }
async function refreshPromo() {
  const base = serverURL(); if (!base || !navigator.onLine) return promoLeft();
  try { const r = await fetch(base + "/promo", { cache: "no-store" }); if (!r.ok) return promoLeft(); const { left } = await r.json(); if (Number.isFinite(left)) localStorage.setItem("sll.promoLeft", String(left)); return left; } catch { return promoLeft(); }
}
// "I forgot my code": the code service emails the purchase code again (only if that email bought).
function forgotSheet() {
  if (!syncOn()) { location.href = `mailto:${SELLER.email}?subject=${encodeURIComponent(L("Access code", "Código de acesso"))}`; return; }
  openSheet(L("I forgot my code", "Esqueci meu código"), `<p class="muted">${L("Type the email you used to buy. We'll send your access code again.", "Digite o e-mail que você usou na compra. Enviamos seu código de acesso de novo.")}</p>
    <form class="stack" style="gap:10px" data-fform novalidate><label>${L("Email", "E-mail")} <input type="email" data-femail autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="ana@email.com" value="${esc(S.account?.email || "")}"></label>
    <button class="btn primary block" type="submit">${L("Send my code", "Enviar meu código")}</button><span class="small" data-fmsg role="status"></span></form>`, (sh) => {
    const f = sh.querySelector("[data-fform]"), msg = sh.querySelector("[data-fmsg]"), btn = f.querySelector("button");
    f.onsubmit = async (e) => {
      e.preventDefault();
      const v = sh.querySelector("[data-femail]").value.trim();
      if (!validEmail(v)) { msg.className = "small bad"; msg.textContent = L("Check the email address.", "Confira o endereço de e-mail."); return; }
      btn.disabled = true; msg.className = "small muted"; msg.innerHTML = `<span class="spinner"></span> ${L("Sending…", "Enviando…")}`;
      const ok = await forgotCode(v);
      btn.disabled = false;
      msg.className = ok ? "small" : "small bad";
      msg.textContent = ok ? L("If there is a purchase with this email, we sent the code again. Check your inbox and spam folder.", "Se houver uma compra com este e-mail, enviamos o código de novo. Confira a caixa de entrada e o spam.") : L("No connection. Try again when you're online.", "Sem conexão. Tente de novo quando estiver online.");
    };
  });
}

// ---------- online backup: the link from the "continue where you stopped" email ----------
async function restoreScreen(token) {
  const top = `<div class="topbar"><a class="icon-btn" href="#/" aria-label="${L("Back to Today", "Voltar para Hoje")}">${I.back}</a><span class="label" style="flex:1">${L("Your progress", "Seu progresso")}</span></div>`;
  shell(`${top}<div class="card textcard" style="align-items:center;text-align:center;padding:28px 18px"><span class="spinner"></span><b>${L("Bringing back your progress…", "Recuperando seu progresso…")}</b></div>`, { tab: "home" });
  const r = await claim(token);
  if (location.hash !== `#/restore/${token}`) return; // the learner went elsewhere meanwhile
  if (r.ok) {
    S.profile.onboarded ||= !!S.profile.name; persist();
    try { navigator.storage?.persist?.(); } catch {}
    history.replaceState(null, "", "#/"); route();
    toast(L("Progress restored", "Progresso recuperado"), 3500);
    return;
  }
  const net = r.error === "net" || r.error === "off";
  shell(`${top}<div class="stack" style="gap:6px"><h1 style="font-size:28px">${net ? L("No connection", "Sem conexão") : L("This link no longer works", "Este link não funciona mais")}</h1>
      <p class="muted">${net ? L("Connect to the internet and try again.", "Conecte-se à internet e tente de novo.") : L("Each link works once, for 24 hours. We can send you a code instead.", "Cada link funciona uma vez, por 24 horas. Podemos enviar um código.")}</p></div>
    ${net ? `<button class="btn primary block" data-retry>${L("Try again", "Tentar de novo")}</button>` : `<form class="card stack" style="gap:10px" data-lform novalidate><label>${L("Your email", "Seu e-mail")} <input type="email" data-lemail autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="ana@email.com" value="${esc(S.account?.email || "")}"></label>
      <button class="btn primary block" type="submit">${L("Send me a code", "Enviar um código")}</button><span class="small" data-lmsg role="status"></span></form>`}
    <a class="btn ghost block" href="#/">${L("Continue on this phone", "Continuar neste celular")}</a>`, { tab: "home" });
  if (net) return (app.querySelector("[data-retry]").onclick = () => restoreScreen(token));
  wireLinkForm(app.querySelector("[data-lform]"));
}
// Small form: email → a new "continue" link. Used on the restore screen and in Settings.
function wireLinkForm(f) {
  const msg = f.querySelector("[data-lmsg]"), btn = f.querySelector("button");
  f.onsubmit = async (e) => {
    e.preventDefault();
    const v = f.querySelector("[data-lemail]")?.value.trim() || S.account?.email;
    if (!validEmail(v)) { msg.className = "small bad"; msg.textContent = L("Check the email address.", "Confira o endereço de e-mail."); return; }
    btn.disabled = true; msg.className = "small muted"; msg.innerHTML = `<span class="spinner"></span> ${L("Sending…", "Enviando…")}`;
    const ok = await requestLink(v);
    btn.disabled = false; msg.className = ok ? "small" : "small bad";
    msg.textContent = ok ? L(`If ${v} has saved progress, a code is on its way. Type it in Settings.`, `Se ${v} tiver progresso salvo, um código está a caminho. Digite-o em Ajustes.`) : L("No connection. Try again when you're online.", "Sem conexão. Tente de novo quando estiver online.");
  };
}

// ---------- privacy and terms ----------
function infoPage(kind) {
  const who = SELLER.name ? esc(SELLER.name) : L("the course author", "o autor do curso");
  const contact = SELLER.email ? `<a href="mailto:${esc(SELLER.email)}">${esc(SELLER.email)}</a>` : L("the email address on your purchase receipt", "o endereço de e-mail no seu recibo de compra");
  const sec = (t, body) => `<div class="card textcard"><b>${t}</b>${body}</div>`;
  const P = (t) => `<p class="small">${t}</p>`;
  const cloud = syncOn(); // online backup switched on (code service address set)
  const body = !isPT() ? (kind === "privacy" ? [
    ...(cloud ? [
      sec("Your data", P("The app saves everything on this phone first. To keep it safe and bring it back on another phone, it also keeps a copy online, linked to your email.")),
      sec("What is backed up online", P("Your email, first name, industry, progress, scores, the text of what you said (transcripts), your access code, and your two Day 1 recordings (so you can compare Day 1 with today on any phone). All your other recordings stay only on this phone. Tester notes are not uploaded.") + P("Where: Cloudflare (servers in the EU and the US). Why: to back up and restore your progress, to skip the daily reminder when you have already practiced, and to count your week's points (others see them only if you join the ranking). Nothing else. We don't sell or share it.")),
      sec("How long", P("Until you delete it. Accounts with no activity for 24 months are deleted.")),
      sec("Emails", P("We email you what you ask for (a code to continue, your access code) and a short daily practice reminder, only on days you haven't practiced yet, at the time you choose. Turn the reminder off any time in Settings → Daily reminder or with the link in the email. Weekly English tips only if you checked the box; turn it off any time in Settings → Account and backup.")),
      sec("Phone notifications", P("Only if you turn them on in Settings → Daily reminder. Your phone gives us an anonymous address for the reminder (from Apple, Google or Mozilla); it is deleted when you turn the notification off or delete your data.")),
      sec("Weekly ranking", P("The box to join starts checked on the welcome form: uncheck it there if you don't want to take part. If you join, other learners see your nickname with your points this week. Never your email. You can change the name or leave any time in Settings → Account and backup; leaving removes you from the list as soon as the app is online. The weekly numbers are deleted with your account.")),
      sec("Usage numbers", P("To improve the course, the app counts a few anonymous steps (for example: Day 1 started, Day 3 finished, Buy tapped), and the course page counts visits and taps on Buy. If you came from one of our links, a general label in it (for example: LinkedIn) is kept on this phone and counted with those steps, so we know which links help. Only daily totals are kept, with no name, email, ID or IP address, and nothing that identifies you. The label is never added to your account or your backup. If the app hits an error, it sends a short technical report (the error, the screen, the phone type and app version), also without personal data, so we can fix it.")),
    ] : [sec("Your data stays on your phone", P("There is no account and no server. Your profile, progress, scores, notes and voice recordings are stored only on this device, in the app's own storage. We can't see them."))]),
    sec("Your voice", P(`Recordings are turned into text on this device by a speech model that runs on the phone. ${cloud ? "Only your two Day 1 recordings are uploaded, for the backup." : "Your voice is never uploaded."}`)),
    sec("AI voices", P("The course voice, Adam, is an AI voice made with ElevenLabs. The lesson audio was generated in advance; nothing you type or say is sent to ElevenLabs.")),
    sec("What the app downloads", P("The app and lesson audio come from GitHub Pages. The speech model and voice engine are downloaded once from Hugging Face and jsDelivr. Fonts come from Google Fonts, and Leader Studio videos from YouTube (privacy-enhanced mode). These services see your IP address when they deliver files, like any website.")),
    sec("Payment", P(`If you buy the full course, payment is handled by the checkout platform, under its own privacy policy. The app only stores your access code${cloud ? ", on this device and in your online backup" : ", on this device"}.`)),
    sec("Delete everything", P(`Settings → Your data → <b>Delete all my data</b> removes everything from this device at once${cloud ? ", and your online backup too" : ""}. Backup files you saved yourself are in your Files app: delete those too. ${cloud ? `You can also ask ${contact} to delete your account.` : `Questions: ${contact}.`}`)),
  ] : [
    sec("What you buy", P(`An access code that unlocks Days ${FREE_DAYS + 1} to ${ALL.length} of Speak Like a Leader and all of Leader Studio, sold by ${who}. One code is for one person. You can use it on your own devices, for as long as the app is available. Days 1 to ${FREE_DAYS} are free.`)),
    sec("Price and payment", P("The price is the one shown at checkout. Payment, receipts and invoices are handled by the checkout platform. Your access code arrives by email right after payment.")),
    sec(`${GUARANTEE_DAYS}-day money-back guarantee`, P(`If the course isn't right for you, ask for a refund within ${GUARANTEE_DAYS} days of buying, no questions asked, through the checkout platform or ${contact}. If the law of your country gives you a longer right to cancel, that right applies.`)),
    sec("How the course works", P("Speak Like a Leader is a self-study app. It gives practice and automatic feedback; results depend on your practice, and the automatic scores are guides, not certificates of level. We improve the lessons over time.") + P("The course voice is an AI voice (ElevenLabs).")),
    ...(cloud ? [sec("Your account and backup", P("Your email is your account: the app backs up your progress online so you can continue on another phone. You can delete it any time in Settings → Delete all my data. Details in Privacy."))] : []),
    sec("Fair use", P("Please don't share or resell your access code. The lessons, texts and audio are for your personal learning.")),
    sec("Contact", P(`${SELLER.name ? who : "The course author"}${SELLER.country ? `, ${esc(SELLER.country)}` : ""}. Contact: ${contact}. These terms don't remove any consumer rights you have under the law of your country.`)),
  ]) : kind === "privacy" ? [
    ...(cloud ? [
      sec("Seus dados", P("O app salva tudo primeiro neste celular. Para manter seus dados seguros e trazê-los de volta em outro celular, ele também guarda uma cópia online, ligada ao seu e-mail.")),
      sec("O que fica salvo online", P("Seu e-mail, primeiro nome, área, progresso, notas, o texto do que você falou (transcrições), seu código de acesso e suas duas gravações do Dia 1 (para comparar o Dia 1 com hoje em qualquer celular). Todas as outras gravações ficam só neste celular. As anotações de teste não são enviadas.") + P("Onde: Cloudflare (servidores na União Europeia e nos EUA). Para quê: salvar e recuperar seu progresso, não enviar o lembrete diário quando você já treinou e contar seus pontos da semana (os outros só veem se você participar do ranking). Nada mais. Não vendemos nem compartilhamos seus dados.")),
      sec("Por quanto tempo", P("Até você apagar. Contas sem atividade por 24 meses são apagadas.")),
      sec("E-mails", P("Enviamos o que você pede (um código para continuar, seu código de acesso) e um lembrete curto de treino, só nos dias em que você ainda não treinou, no horário que você escolher. Desligue o lembrete quando quiser em Ajustes → Lembrete diário ou pelo link no e-mail. Dicas semanais de inglês, só se você marcou a opção; desligue quando quiser em Ajustes → Conta e backup.")),
      sec("Notificações no celular", P("Só se você ligar em Ajustes → Lembrete diário. Seu celular nos dá um endereço anônimo para o lembrete (da Apple, Google ou Mozilla); ele é apagado quando você desliga a notificação ou apaga seus dados.")),
      sec("Ranking da semana", P("A opção de participar já vem marcada no formulário de início: desmarque ali se não quiser participar. Se você participar, outros alunos veem seu apelido com seus pontos da semana. Nunca o seu e-mail. Você pode mudar o nome ou sair quando quiser em Ajustes → Conta e backup; ao sair, seu nome some da lista assim que o app estiver online. Os números da semana são apagados junto com a sua conta.")),
      sec("Números de uso", P("Para melhorar o curso, o app conta alguns passos de forma anônima (por exemplo: Dia 1 iniciado, Dia 3 concluído, Comprar tocado), e a página do curso conta visitas e toques em Comprar. Se você veio de um dos nossos links, uma etiqueta geral que vem nele (por exemplo: LinkedIn) fica guardada neste celular e é contada junto com esses passos, para sabermos quais links ajudam. Só guardamos totais por dia, sem nome, e-mail, identificador ou endereço IP, e nada que identifique você. A etiqueta nunca entra na sua conta nem no seu backup. Se o app tiver um erro, ele envia um relatório técnico curto (o erro, a tela, o tipo de celular e a versão do app), também sem dados pessoais, para podermos corrigir.")),
    ] : [sec("Seus dados ficam no seu celular", P("Não há conta nem servidor. Seu perfil, progresso, notas, anotações e gravações de voz ficam guardados só neste aparelho, no armazenamento do próprio app. Nós não temos acesso a eles."))]),
    sec("Sua voz", P(`As gravações são transformadas em texto neste aparelho, por um modelo de fala que roda no celular. ${cloud ? "Só as suas duas gravações do Dia 1 são enviadas, para o backup." : "Sua voz nunca é enviada pela internet."}`)),
    sec("Vozes de IA", P("A voz do curso, Adam, é uma voz de IA feita com a ElevenLabs. O áudio das lições foi gerado com antecedência; nada do que você digita ou fala é enviado à ElevenLabs.")),
    sec("O que o app baixa", P("O app e o áudio das lições vêm do GitHub Pages. O modelo de fala e o mecanismo de voz são baixados uma vez do Hugging Face e do jsDelivr. As fontes vêm do Google Fonts, e os vídeos do Leader Studio, do YouTube (modo de privacidade aprimorada). Esses serviços veem seu endereço IP quando entregam os arquivos, como qualquer site.")),
    sec("Pagamento", P(`Se você comprar o curso completo, o pagamento é processado pela plataforma de checkout, de acordo com a política de privacidade dela. O app guarda apenas o seu código de acesso${cloud ? ", neste aparelho e no seu backup online" : ", neste aparelho"}.`)),
    sec("Apagar tudo", P(`Ajustes → Seus dados → <b>Apagar todos os meus dados</b> remove tudo deste aparelho de uma vez${cloud ? ", e também o backup online" : ""}. Os arquivos de backup que você mesmo salvou ficam no app Arquivos: apague-os também. ${cloud ? `Você também pode pedir a ${contact} que apague sua conta.` : `Dúvidas: ${contact}.`}`)),
  ] : [
    sec("O que você compra", P(`Um código de acesso que libera os dias ${FREE_DAYS + 1} a ${ALL.length} do Speak Like a Leader e todo o Leader Studio, vendido por ${who}. Um código é para uma pessoa. Você pode usá-lo nos seus próprios aparelhos, enquanto o app estiver disponível. Os dias 1 a ${FREE_DAYS} são grátis.`)),
    sec("Preço e pagamento", P("O preço é o que aparece no checkout. Pagamento, recibos e notas fiscais são processados pela plataforma de checkout. Seu código de acesso chega por e-mail logo após o pagamento.")),
    sec(`Garantia de ${GUARANTEE_DAYS} dias ou seu dinheiro de volta`, P(`Se o curso não for para você, peça o reembolso em até ${GUARANTEE_DAYS} dias após a compra, sem precisar explicar o motivo, pela plataforma de checkout ou por ${contact}. Se a lei do seu país lhe der um prazo maior para desistir da compra, vale esse prazo.`)),
    sec("Como o curso funciona", P("O Speak Like a Leader é um app de estudo individual. Ele oferece prática e feedback automático; os resultados dependem da sua prática, e as notas automáticas são uma orientação, não um certificado de nível. Melhoramos as lições ao longo do tempo.") + P("A voz do curso é uma voz de IA (ElevenLabs).")),
    ...(cloud ? [sec("Sua conta e backup", P("Seu e-mail é a sua conta: o app guarda uma cópia do seu progresso online para você continuar em outro celular. Você pode apagá-la quando quiser em Ajustes → Apagar todos os meus dados. Detalhes em Privacidade."))] : []),
    sec("Uso justo", P("Por favor, não compartilhe nem revenda seu código de acesso. As lições, os textos e os áudios são para o seu aprendizado pessoal.")),
    sec("Contato", P(`${SELLER.name ? who : "O autor do curso"}${SELLER.country ? `, ${esc(SELLER.country)}` : ""}. Contato: ${contact}. Estes termos não eliminam nenhum direito do consumidor que você tenha pela lei do seu país.`)),
  ];
  const title = kind === "privacy" ? L("Privacy and AI voices", "Privacidade e vozes de IA") : L("Terms of sale", "Termos de venda");
  shell(`<div class="topbar"><a class="icon-btn" href="#/settings" aria-label="${L("Back", "Voltar")}">${I.back}</a><span class="label" style="flex:1">${title}</span></div>
    <h1 style="font-size:28px">${title}</h1>${body.join("")}`, { tab: "settings" });
}

// ---------- layout ----------
let verTaps = 0, verTapAt = 0;
// Speak Like a Traveler shares the app's screens: its words differ (Checkpoint for Boss, Traveler Line,
// trip for industry). Only the interface changes here; lesson texts are the course's own.
const TERMS = [
  [/ and all of Leader Studio/g, ""], [/ e todo o Leader Studio/g, ""], [/Speak Like a Leader/g, "Speak Like a Traveler"],
  [/Leader Line/g, "Traveler Line"], [/A leader says:/g, "A traveler says:"], [/Um líder diz:/g, "Um viajante diz:"],
  [/Boss Final/g, "Checkpoint Final"], [/Boss Challenge/g, "Checkpoint"], [/\bBoss\b/g, "Checkpoint"],
  [/reading texts, examples, meetings and Director questions/g, "examples and role-play answers"],
  [/os textos de leitura, os exemplos, as reuniões e as perguntas do Diretor/g, "os exemplos e as respostas das conversas"],
  [/\bIndustry\b/g, "Trip"], [/\bindustry\b/g, "trip"], [/\bSua área\b/g, "Sua viagem"], [/\bsua área\b/g, "sua viagem"], [/Nova área/g, "Nova viagem"], [/^Área$/g, "Viagem"],
];
// visible text only: tags and their attributes (data-industry, classes) stay as they are
const tv = (html) => (TRV ? String(html).split(/(<[^>]*>)/).map((part) => (part.startsWith("<") ? part : TERMS.reduce((h, [re, to]) => h.replace(re, to), part))).join("") : html);
// A learner's own recording (players, tries, playClip) stops when its screen or sheet goes away
function stopRecordings() {
  try { window.__sllPlaying?.pause(); } catch {}
  try { player?.pause(); } catch {}
}
function shell(inner, { tab = "", session = false } = {}) {
  document.documentElement.classList.remove("kb"); // a new screen: the field that had the keyboard is gone
  inner = tv(inner);
  stopRecordings();
  app.innerHTML = `<main class="${session ? "insession" : ""}">${inner}</main>
    ${S.profile.tester ? `<button class="notebtn" data-fb aria-label="${L("Note an improvement", "Anotar uma melhoria")}" title="${L("Note an improvement", "Anotar uma melhoria")}">${I.note}</button>` : ""}
    <nav class="tabs" aria-label="${L("Main", "Principal")}"><div class="inner">
      <a href="#/" class="${tab === "home" ? "on" : ""}">${I.home}${L("Today", "Hoje")}</a>
      <a href="#/course" class="${tab === "calendar" ? "on" : ""}">${I.map}${L("Course", "Curso")}</a>
      <a href="#/progress" class="${tab === "progress" ? "on" : ""}">${I.chart}${L("Progress", "Progresso")}</a>
      <a href="#/settings" class="${tab === "settings" ? "on" : ""}">${I.gear}${L("Settings", "Ajustes")}</a></div><div class="brandline" aria-label="${COURSE_NAMES[COURSE]}, ${L("version", "versão")} ${APP_VERSION}">${COURSE_NAMES[COURSE]} <span aria-hidden="true">·</span> v${APP_VERSION}</div></nav>`;
  if (app.querySelector("[data-fb]")) app.querySelector("[data-fb]").onclick = openFeedback;
  // five quick taps on the version line turn the tester tools on or off
  const bl = app.querySelector(".brandline");
  if (bl && !CUSTOMER_RELEASE) bl.onclick = () => { const now = Date.now(); verTaps = now - verTapAt < 600 ? verTaps + 1 : 1; verTapAt = now; if (verTaps >= 5) { verTaps = 0; S.profile.tester = !S.profile.tester; persist(); toast(S.profile.tester ? L("Tester tools on", "Ferramentas de teste ligadas") : L("Tester tools off", "Ferramentas de teste desligadas")); route(); } };
  paginate(app);
  window.scrollTo(0, 0);
  // the "Update ready" banner sits just above the menu
  const nv = app.querySelector("nav.tabs"); if (nv) document.documentElement.style.setProperty("--navh", nv.offsetHeight + "px");
}

// Every recording kept on this phone, in one .zip, with readable names (Day 03 - Step title.m4a …).
function clipName(id, type) {
  const ext = /mp4|aac|m4a/.test(type) ? "m4a" : /ogg/.test(type) ? "ogg" : /wav/.test(type) ? "wav" : "webm";
  const clean = (t) => String(t || "").replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
  // the day as the learner knows it (labels skip Boss days: internal day 8 is "Day 7"), zero-padded so files sort
  const dd = (n) => { const d = dayDef(n); if (d?.boss) return L(`Week ${d.week} Boss`, `Boss Semana ${d.week}`); const k = +String(d?.label || n).replace(/\D+/g, "") || n; return L(`Day ${String(k).padStart(2, "0")}`, `Dia ${String(k).padStart(2, "0")}`); };
  let m;
  if ((m = /^d(\d+)s(\d+)(?:i(\d+))?$/.exec(id))) { const st = dayDef(+m[1])?.steps?.[+m[2]]; return `${dd(+m[1])} - ${clean(T(st || {}, "title") || L("Recording", "Gravação"))}${m[3] ? ` - ${+m[3] + 1}` : ""}.${ext}`; }
  if ((m = /^d(\d+)free$/.exec(id))) return `${dd(+m[1])} - ${FREE_NAME()}.${ext}`;
  if (id === "baseline-read") return `${dd(1)} - ${L("Starting line (read aloud)", "Ponto de partida (leitura)")}.${ext}`;
  if (id === "baseline-free") return `${dd(1)} - ${L("Starting line (free)", "Ponto de partida (livre)")}.${ext}`;
  if (id === "hello") return `${dd(1)} - ${L("First sentence", "Primeira frase")}.${ext}`;
  if (id.startsWith("studio-t-")) { const t = TECHNIQUES.find((x) => x.id === id.slice(9)); return `Leader Studio - ${clean(t ? T(t, "name") : id.slice(9))}.${ext}`; }
  if (id.startsWith("studio-")) { const sp = SPEECHES.find((x) => x.id === id.slice(7)); return `Leader Studio - ${clean(sp ? `${sp.speaker}, ${T(sp, "title")}` : id.slice(7))}.${ext}`; }
  if (id.startsWith("try:")) { const p = id.slice(4).split(":"); return `${L("Practice", "Prática")} - ${clean(p.slice(1, -1).join(":"))} - ${+p[p.length - 1] + 1}.${ext}`; }
  return `${clean(id)}.${ext}`;
}
async function downloadRecordings(btn) {
  const label = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> ${L("Preparing your recordings…", "Preparando suas gravações…")}`;
  try {
    const files = [], used = new Set();
    for (const id of await listClips()) {
      const blob = await getClip(id); if (!blob || !blob.size) continue;
      let name = clipName(id, blob.type || ""), k = 2;
      while (used.has(name)) name = name.replace(/(\.\w+)$/, ` (${k++})$1`);
      used.add(name); files.push({ name, blob });
    }
    if (!files.length) return toast(L("There are no recordings on this phone yet", "Ainda não há gravações neste celular"));
    files.sort((a, b) => a.name.localeCompare(b.name));
    const zip = await makeZip(files), fname = `speak-like-a-leader-${L("recordings", "gravacoes")}.zip`;
    const file = new File([zip], fname, { type: "application/zip" });
    // phones: the share sheet (Save to Files, AirDrop, email…); elsewhere: a normal download
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e?.name === "AbortError") return; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(zip); a.download = fname; document.body.appendChild(a); a.click(); a.remove();
    toast(L(`${files.length} recordings saved`, `${files.length} gravações salvas`));
  } catch { toast(L("Couldn't prepare the recordings. Please try again.", "Não foi possível preparar as gravações. Tente de novo.")); }
  finally { btn.disabled = false; btn.innerHTML = label; }
}

// Bottom sheet for details, so screens stay short.
function openSheet(title, html, onMount, onClose) {
  stopRecordings(); stopSpeech(); // a new sheet: whatever was playing behind it stops (it has its own players)
  title = tv(title); html = tv(html);
  const w = document.createElement("div");
  w.className = "sheet-wrap";
  w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grab"></div>
    <div class="row between"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="${L("Close", "Fechar")}">${I.close}</button></div>${html}</div>`;
  document.body.appendChild(w);
  const close = () => { onClose?.(); w.remove(); stopSpeech(); stopRecordings(); }; // closing a sheet stops whatever it was playing
  w.addEventListener("click", (e) => { if (e.target === w) close(); });
  w.querySelector("[data-close]").onclick = close;
  if (onMount) onMount(w.querySelector(".sheet"), close);
  return close;
}
// One item at a time: every [data-pages] container shows one card, with "Card 2 of 7" and dots on it. The buttons that turn
// the cards are the step's own bar (stepBar) or, in a sheet, a bar right under the cards (sheetPager).
let openLast = false; // ‹ on a step's first card opens the step before on its last card
function paginate(root) {
  root.querySelectorAll("[data-pages]").forEach((box) => {
    const pages = [...box.children], n = pages.length;
    if (n < 2) return;
    let i = openLast ? n - 1 : Math.min(n - 1, +box.dataset.start || 0);
    pages.forEach((p, k) => p.insertAdjacentHTML("afterbegin", `<div class="cardcount"><span>${L(`Card ${k + 1} of ${n}`, `Cartão ${k + 1} de ${n}`)}</span><span class="pager-dots" aria-hidden="true">${pages.map((_, d) => `<i${d === k ? ' class="on"' : ""}></i>`).join("")}</span></div>`));
    const show = () => pages.forEach((p, k) => p.classList.toggle("page-hidden", k !== i));
    box.pager = {
      first: () => i === 0, last: () => i === n - 1,
      turn: (d) => { stopSpeech(); i = Math.max(0, Math.min(n - 1, i + d)); show(); },
      // a tap while this card is recording only stops and keeps the recording: the result appears on this card
      recording: () => { const b = pages[i].querySelector("[data-mic] .recdot")?.closest("button"); b?.click(); return !!b; }
    };
    show();
  });
  openLast = false;
}
const barHTML = `<div class="stepbar"><button class="btn ghost" type="button" data-pv>‹</button><button class="btn primary" type="button" data-pn></button></div>`;
// Cards in a sheet (examples, tongue twisters): the same bar; on the last card it closes the sheet.
function sheetPager(sh, close) {
  paginate(sh);
  const box = sh.querySelector("[data-pages]"), pg = box?.pager; if (!pg) return;
  box.insertAdjacentHTML("afterend", barHTML);
  const back = sh.querySelector("[data-pv]"), fwd = sh.querySelector("[data-pn]");
  const draw = () => { back.disabled = pg.first(); back.setAttribute("aria-label", L("Previous card", "Cartão anterior")); fwd.textContent = pg.last() ? L("Close", "Fechar") : `${L("Next", "Próximo")} ›`; };
  back.onclick = () => { if (pg.recording()) return; pg.turn(-1); draw(); };
  fwd.onclick = () => { if (pg.recording()) return; if (pg.last()) return close(); pg.turn(1); draw(); };
  draw();
}
// The one bar of a step (owner: two Next buttons close together confuse): ‹ and a single big Next, always in the same place.
// It turns the cards first, then opens the next step, whose name is on the button.
function stepBar(day, idx) {
  const D = dayDef(day), main = app.querySelector("main"), pg = main.querySelector("[data-pages]")?.pager, review = main.classList.contains("review");
  const end = idx + 1 >= D.steps.length;
  const nb = main.querySelector("[data-next]");
  if (nb) nb.outerHTML = barHTML; else main.insertAdjacentHTML("beforeend", barHTML);
  const back = main.querySelector("[data-pv]"), fwd = main.querySelector("[data-pn]");
  const draw = () => {
    const first = !pg || pg.first(), last = !pg || pg.last();
    back.hidden = first && idx === 0 && !review;
    back.setAttribute("aria-label", !first ? L("Previous card", "Cartão anterior") : idx > 0 ? L("Previous step", "Etapa anterior") : L("Back to the course map", "Voltar para o mapa do curso"));
    const name = end ? "" : stepLabel(D.steps[idx + 1]).replace(/\s*\([^)]*\)$/, "");
    fwd.classList.toggle("longname", last && name.length > 22);
    fwd.innerHTML = !last ? `${L("Next", "Próximo")} ›` : end ? L("Done", "Concluir") : `<span>${L("Next", "A seguir")}: ${esc(name)}</span> ›`;
  };
  const turn = (d) => { pg.turn(d); draw(); window.scrollTo(0, 0); };
  back.onclick = () => {
    if (pg?.recording()) return;
    if (pg && !pg.first()) return turn(-1);
    stopSpeech(); openLast = idx > 0; location.hash = idx > 0 ? `#/day/${day}/${idx - 1}` : "#/course";
  };
  fwd.onclick = () => {
    if (pg?.recording()) return;
    if (pg && !pg.last()) return turn(1);
    if (!review) return next(day, idx);
    stopSpeech(); location.hash = end ? "#/course" : `#/day/${day}/${idx + 1}`;
  };
  draw();
}
function pointsInfo() {
  const total = S.xp || 0, by = { ...xpBy() };
  // after a restore or merge the saved parts can differ from the total: the difference is earlier practice
  const known = Object.entries(by).filter(([k]) => k !== "other").reduce((a, [, v]) => a + v, 0);
  by.other = Math.max(0, total - known);
  const week = S.week ? Math.max(0, total - (S.week.xp0 ?? total)) : 0;
  const NAMES = { lessons: L("Daily recordings", "Gravações do dia"), days: L("Days finished", "Dias concluídos"), drills: L("Drill lines", "Frases de treino"),
    repeat: L("Tongue twisters and repeat lines", "Trava-línguas e repetições"), studio: "Leader Studio", listen: L("Listen episodes", "Episódios do modo Ouvir"),
    game: L("Sound game", "Jogo dos sons"), bonus: L("Weekly goal bonus", "Bônus da meta semanal"), other: L("Earlier practice", "Prática anterior") };
  const rows = Object.entries(by).filter(([, v]) => v > 0).sort((x, y) => (x[0] === "other") - (y[0] === "other") || y[1] - x[1]);
  const max = Math.max(1, ...rows.map(([, v]) => v));
  openSheet(L("Your points", "Seus pontos"), `
    <div class="ptstotal"><b>${total}</b><span>${L("points since you started", "pontos desde o início")}</span></div>
    <div class="ptsweeks"><div><b>${week}</b><span>${L("This week", "Esta semana")}</span></div><div><b>${Math.max(0, total - week)}</b><span>${L("Before this week", "Antes desta semana")}</span></div></div>
    ${rows.length ? `<span class="label">${L("Where they come from", "De onde vêm")}</span>
    <div class="ptsby">${rows.map(([k, v]) => `<div class="ptsrow"><span>${esc(NAMES[k] || k)}</span><b>${v}</b><i><em style="width:${Math.max(3, (v / max) * 100).toFixed(1)}%"></em></i></div>`).join("")}</div>` : ""}
    <span class="label">${L("How to earn points", "Como ganhar pontos")}</span>
    <div class="cmp"><div><span>${L("Each recording", "Cada gravação")}</span><b>${L("+10 to +35", "+10 a +35")}</b></div><div><span>${L("Each drill line", "Cada frase de treino")}</span><b>+3</b></div><div><span>${L("Each tongue twister or repeat line try", "Cada tentativa de trava-língua ou repetição")}</span><b>+3 ${L("to", "a")} +5</b></div><div><span>${L("Each word in the sound game", "Cada palavra no jogo dos sons")}</span><b>+2</b></div><div><span>${L("Finishing a day", "Concluir um dia")}</span><b>+50</b></div><div><span>${L("A Listen episode", "Um episódio do modo Ouvir")}</span><b>+25 ${L("or more", "ou mais")}</b></div><div><span>${L("A Leader Studio speech or style, first time", "Um discurso ou estilo do Leader Studio, primeira vez")}</span><b>+15</b></div><div><span>${L("Leader Studio, each extra try", "Leader Studio, cada tentativa extra")}</span><b>+3 ${L("to", "a")} +5</b></div>${GOAL_ON ? `<div><span>${L("Reaching your weekly goal", "Bater a meta da semana")}</span><b>+${GOAL_BONUS}</b></div>` : ""}</div>
    <p class="small muted">${L(`Extra tries of the same tongue twister or Leader Studio item earn points ${REWARDED_PER_DAY} times a day; after that they're practice. "Earlier practice" is points earned before the app listed where they came from.`, `Tentativas extras do mesmo trava-língua ou item do Leader Studio dão pontos ${REWARDED_PER_DAY} vezes por dia; depois disso são prática. "Prática anterior" são pontos ganhos antes de o app mostrar de onde vinham.`)}</p>
    <p class="small muted">${L("Points are the total of all your practice since you started. Your rank (Contributor → Voice → Presence → Leader) comes from passing each week's Boss Challenge, not from points.", "Os pontos são a soma de toda a sua prática desde o início. Seu nível (Contributor → Voice → Presence → Leader) vem de passar no Boss Challenge de cada semana, não dos pontos.")}</p>`);
}
function rowInfo() {
  openSheet(L("Days in a row", "Dias seguidos"), `<p>${L("The number of days in a row you practiced, in Speak or Listen mode. Miss a day and it starts again from 1.", "Quantos dias seguidos você praticou, no modo Falar ou Ouvir. Se pular um dia, a contagem volta para 1.")}</p><p class="small muted">${L("Practice a little every day: it's how speaking habits change.", "Pratique um pouco todo dia: é assim que os hábitos de fala mudam.")}</p>`);
}

function openFeedback() {
  const d = document.createElement("dialog");
  const where = location.hash || "#/";
  const m = where.match(/day\/(\d+)\/(\d+)/);
  d.innerHTML = `<form method="dialog" class="stack">
      <h2>${L("Note an improvement", "Anotar uma melhoria")}</h2>
      <p class="muted small">${L("What was confusing, boring, broken, or could be better here? Notes are saved on this device and included in your test report.", "O que ficou confuso, chato, quebrado ou poderia ser melhor aqui? As notas ficam salvas neste aparelho e entram no seu relatório de teste.")}</p>
      <textarea rows="5" required placeholder="${L("e.g. The prompt was unclear, I didn't know what to say…", "ex.: O tema não estava claro, não sabia o que dizer…")}"></textarea>
      <div class="row" style="justify-content:flex-end"><button class="btn small ghost" value="cancel">${L("Cancel", "Cancelar")}</button><button class="btn small primary" value="save">${L("Save note", "Salvar nota")}</button></div>
    </form>`;
  document.body.appendChild(d);
  d.showModal();
  d.addEventListener("close", () => {
    const text = d.querySelector("textarea").value.trim();
    if (d.returnValue === "save" && text) {
      S.feedback.push({ at: new Date().toISOString(), day: m ? +m[1] : null, where: m ? `step ${+m[2] + 1}` : where.replace("#/", "") || "home", text });
      persist(); toast(L("Note saved", "Nota salva"));
    }
    d.remove();
  });
}

// ---------- screens ----------
// Home photos (Unsplash licence): full addresses, because CSS resolves url() from the stylesheet's folder
const homeImg = (n) => new URL(`img/home/${n}.jpg`, location.href).href;
// The Today photo follows the learner's industry: [file in img/home, focus point]
const HERO_PHOTOS = { food: ["kitchen", "52% 0%"], tech: ["tech-meeting", "74% 30%", "bright"], sales: ["sales", "50% 40%"], marketing: ["marketing-board", "40% 30%"], finance: ["finance-charts", "52% 30%", "bright"], hr: ["hr", "52% 30%"], ops: ["ops", "50% 30%", "bright"], health: ["health-doctor", "46% 30%"] };
const heroPhoto = () => (TRV ? pack().photo || ["tr-vacation", "50% 40%"] : HERO_PHOTOS[S.profile[IND]] || ["business", "58% 30%"]);
// ---------- Monday recap: last week's points, minutes and ranking place, once at the start of a new week ----------
// The week starts on Monday (like the ranking). At the first open of a week, last week's totals are kept in S.recap.
function mondayOf(d = new Date()) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10); }
function weekTick() {
  const wk = mondayOf();
  if (S.week?.id === wk) return;
  if (S.week?.id) {
    const points = Math.max(0, (S.xp || 0) - (S.week.xp0 || 0)), minutes = Math.round(Math.max(0, (S.talkSeconds || 0) - (S.week.talk0 || 0)) / 60);
    S.recap = points || minutes ? { week: S.week.id, points, minutes } : null;
  }
  S.week = { id: wk, xp0: S.xp || 0, talk0: S.talkSeconds || 0 }; persist();
}
function goalCard() {
  if (!GOAL_ON) return "";
  const target = goalTarget(), pts = weekPoints(), pct = Math.min(1, pts / target), hit = !!S.week?.goalHit;
  const now = new Date(), daysLeft = 7 - ((now.getDay() + 6) % 7); // today included
  const R = 46, C = 2 * Math.PI * R, run = goalRun();
  return `<section class="goalcard${hit ? " hit" : ""}" data-goal>
    <div class="goalring" role="img" aria-label="${L(`${pts} of ${target} points this week`, `${pts} de ${target} pontos nesta semana`)}">
      <svg viewBox="0 0 108 108" aria-hidden="true"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--g1)"/><stop offset="1" stop-color="var(--g2)"/></linearGradient></defs>
        <circle cx="54" cy="54" r="${R}" class="gtrack"/><circle cx="54" cy="54" r="${R}" class="gbar" stroke="url(#gg)" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}" transform="rotate(-90 54 54)"/></svg>
      <span class="gpct">${hit ? "★" : Math.round(pct * 100) + "%"}</span></div>
    <div class="goaltxt">
      <span class="goallabel">${L("Weekly goal", "Meta da semana")}</span>
      <b class="goalnum">${pts}<span> / ${target} ${L("pts", "pts")}</span></b>
      <span class="goalsub">${hit ? L(`Goal reached · +${GOAL_BONUS} bonus earned`, `Meta batida · +${GOAL_BONUS} de bônus`) : L(`${target - pts} to go · ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`, `faltam ${target - pts} · ${daysLeft} ${daysLeft === 1 ? "dia" : "dias"}`)}</span>
      <div class="goalchips">${run ? `<span class="gchip2">🔥 ${L(`${run} ${run === 1 ? "week" : "weeks"} in a row`, `${run} ${run === 1 ? "semana" : "semanas"} seguidas`)}</span>` : `<span class="gchip2 soft">+${GOAL_BONUS} ${L("bonus when you reach it", "de bônus ao bater")}</span>`}<button type="button" class="gchip2 btnish" data-goalset>${L("Change", "Mudar")}</button></div>
    </div></section>`;
}
function wireGoal() {
  const b = app.querySelector("[data-goalset]"); if (!b) return;
  b.onclick = () => openSheet(L("Your weekly goal", "Sua meta da semana"), `<p class="small muted">${L(`Points you want to earn each week, Monday to Sunday. Reach it for +${GOAL_BONUS} bonus points and keep your streak going.`, `Pontos que você quer ganhar por semana, de segunda a domingo. Bata a meta para ganhar +${GOAL_BONUS} pontos de bônus e manter sua sequência.`)}</p>
    <div class="goalopts">${GOAL_LEVELS.map(([v, en, pt]) => `<button type="button" class="goalopt${v === goalTarget() ? " on" : ""}" data-gv="${v}"><b>${v}</b><span>${L(en, pt)}</span><small>${L(`about ${Math.max(1, Math.round(v / 150))} ${Math.max(1, Math.round(v / 150)) === 1 ? "day" : "days"} of practice`, `cerca de ${Math.max(1, Math.round(v / 150))} ${Math.max(1, Math.round(v / 150)) === 1 ? "dia" : "dias"} de treino`)}</small></button>`).join("")}</div>`, (sh, close) => {
    sh.querySelectorAll("[data-gv]").forEach((x) => (x.onclick = () => { S.goal = { target: +x.dataset.gv }; persist(); goalCheck(); close(); home(); }));
  });
}
function recapCard() {
  const r = S.recap; if (!r || r.seen) return "";
  return `<section class="card textcard recap" data-recap>
    <div class="row between"><span class="label">${L("Your week in review", "Sua semana em resumo")}</span><button class="icon-btn" data-recapclose aria-label="${L("Close", "Fechar")}">${I.close}</button></div>
    <div class="recapnums"><div><b>${r.points}</b><span>${L("points", "pontos")}</span></div><div><b>${r.minutes}</b><span>${L(r.minutes === 1 ? "minute spoken" : "minutes spoken", r.minutes === 1 ? "minuto falado" : "minutos falados")}</span></div><div data-recapplace hidden><b></b><span>${L("in the ranking", "no ranking")}</span></div></div>
    <p class="small">${L(`A new week starts now. Can you beat ${r.points} points?`, `Uma nova semana começa agora. Consegue passar de ${r.points} pontos?`)}</p>
    <button class="btn primary block" data-recapgo>${L("Let's go", "Vamos lá")}</button></section>`;
}
function wireRecap() {
  const box = app.querySelector("[data-recap]"); if (!box) return;
  const done = () => { S.recap.seen = true; persist(); box.remove(); };
  box.querySelector("[data-recapclose]").onclick = done; box.querySelector("[data-recapgo]").onclick = done;
  // last week's place, when the learner is in the ranking (the server knows it)
  if (syncOn()) rankGet("points").then((j) => {
    const last = j?.me?.last; if (!last?.rank || !box.isConnected) return;
    const el = box.querySelector("[data-recapplace]"); el.hidden = false;
    el.querySelector("b").textContent = ordinal(last.rank);
    el.querySelector("span").textContent = `${{ 1: "🥇 ", 2: "🥈 ", 3: "🥉 " }[last.rank] || ""}${L("in the ranking", "no ranking")}`;
  }).catch(() => {});
}
// How much of the course is finished: done days out of all 24, Boss days included, so 100% means the Final Boss too.
// Today (the slim line) and the Course tab both use it: the two numbers always match.
function courseDone() {
  const done = (ds) => ds.filter((d) => S.days[d.day]?.done).length, n = done(ALL);
  return { n, left: ALL.length - n, pct: Math.round((n / ALL.length) * 100), weeks: [1, 2, 3, 4].map((w) => { const ds = ALL.filter((d) => d.week === w); return Math.round((done(ds) / ds.length) * 100); }) };
}
function courseLine() {
  const c = courseDone(), go = !c.left ? L("Course complete", "Curso concluído") : c.left === 1 ? L("1 day to go", "falta 1 dia") : L(`${c.left} days to go`, `faltam ${c.left} dias`);
  return `<a class="cline" href="#/course" aria-label="${L(`${c.pct}% of the course done, ${go}`, `${c.pct}% do curso feito, ${go}`)}"><b>${c.pct}%</b><span class="clbar" aria-hidden="true">${c.weeks.map((w) => `<i><u style="width:${w}%"></u></i>`).join("")}</span><span class="clgo">${go}</span></a>`;
}
function home() {
  if (!S.profile.onboarded) return onboarding();
  weekTick();
  dropGoalBonus();
  if (TRV && !S.profile.trip) return tripPicker();
  document.documentElement.dataset.home = "photo"; // white page, photo Today card and posters
  const n = currentDay(), D = dayDef(n);
  const stepNames = D.steps.map(stepLabel);
  shell(`
    <header class="hhead">
      <span class="hdate">${new Date().toLocaleDateString(L("en-GB", "pt-BR"), { weekday: "long", day: "numeric", month: "long" })}</span>
      <div class="hrow"><h1 class="hhello">${L("Hello", "Olá")}${S.profile.name ? ", " + esc(S.profile.name) : ""}</h1>
      <div class="hpills">
        <button class="hpill" data-rowinfo aria-label="${L(`${S.streak} ${S.streak === 1 ? "day" : "days"} in a row`, `${S.streak} ${S.streak === 1 ? "dia seguido" : "dias seguidos"}`)}"><span class="hico">${I.flame}</span><b>${S.streak}</b></button>
        <button class="hpill" data-ptsinfo aria-label="${L(`${S.xp} points`, `${S.xp} pontos`)}"><span class="hico pts">★</span><b>${S.xp}</b></button>
      </div></div>
    </header>
    ${courseLine()}
    ${recapCard()}
    <section class="hero${heroPhoto()[2] ? " bright" : ""}" style="--hero-img:url(${homeImg(heroPhoto()[0])});--hero-pos:${heroPhoto()[1]}">
      <div class="herochips"><span class="hchip">${esc(dayLabel(D))}</span><span class="hchip">${L("Week", "Semana")} ${D.week} · ${weekName(D.week)}</span><span class="hchip">${D.minutes} min</span></div>
      <div class="herodays" aria-label="${L("This week", "Esta semana")}">${ALL.filter((d) => d.week === D.week).map((d) => { const done = S.days[d.day]?.done, now = d.day === n, boss = d.boss || /boss/i.test(d.label || "");
        return `<span class="hd${done ? " done" : now ? " now" : ""}${boss ? " boss" : ""}" title="${esc(dayLabel(d))}">${done ? I.check : boss ? "★" : esc((dayLabel(d).match(/\d+/) || [""])[0])}</span>`; }).join(`<i class="hdl"></i>`)}</div>
      <h2 class="herotitle">${esc(T(D, "title"))}</h2><p class="herosum">${esc(T(D, "summary"))}</p>
      <button class="herosteps" data-steps>${L(`${stepNames.length} steps · see today's plan`, `${stepNames.length} etapas · ver o plano de hoje`)}</button>
    <div role="group" aria-label="${L("Session mode", "Modo da sessão")}" class="modes heromodes"><button class="${S.profile.mode !== "listen" ? "on" : ""}" data-mode="speak">${I.mic} ${L("Speak mode", "Modo Falar")}</button><button class="${S.profile.mode === "listen" ? "on" : ""}" data-mode="listen">${I.headphones} ${L("Listen · quiet", "Ouvir · em silêncio")}</button></div>
    ${needsCode(n) ? `<div class="card accent paycard"><b>${L("You finished the free days", "Você terminou os dias grátis")}</b><span class="small">${L(`Days ${FREE_DAYS + 1} to ${ALL.length} are in the full course.`, `Os dias ${FREE_DAYS + 1} a ${ALL.length} fazem parte do curso completo. Continue com o seu código de acesso.`)}</span>
      <a class="btn primary block" href="#/unlock">${I.lock} ${L("Unlock the full course", "Liberar o curso completo")}</a></div>` : S.profile.mode === "listen"
      ? `<a class="btn primary block" href="#/listen/${n}">${I.headphones} ${D.boss ? L("Play the Boss Preview", "Ouvir o Boss Preview") : L("Play today's episode", "Ouvir o episódio de hoje")} · ${episodeMinutes(D)} min</a>`
      : `<a class="btn primary block" href="#/day/${n}/${resumeAt(n)}">${I.mic.replace('stroke="currentColor"', 'stroke="#fff"').replace("<svg", '<svg width="18" height="18"')} ${resumeAt(n) ? L(`Continue · step ${resumeAt(n) + 1} of ${D.steps.length}`, `Continuar · etapa ${resumeAt(n) + 1} de ${D.steps.length}`) : L("Start", "Começar")}</a>`}
    </section>
    ${goalCard()}
    ${remNote()}
    ${syncOn() ? `<a class="card rankmini" href="#/progress" data-rankmini hidden></a>` : ""}
    ${S.account?.waiting && !S.account?.sk ? `<div class="card accent codecard"><b>${L("Continue where you stopped", "Continue de onde parou")}</b><span class="small">${L(`This email already has saved progress. Type the code we sent to ${esc(S.account.email)}.`, `Este e-mail já tem progresso salvo. Digite o código que enviamos para ${esc(S.account.email)}.`)}</span>${codeClaimHTML("stack", false)}</div>` : ""}
    ${installCard()}
    ${vsStartCard()}
    ${speakLaterCard()}
    <div class="hsec"><span class="label">${L("Practice any time", "Pratique quando quiser")}</span></div>
    <div class="posters">
      <a class="poster ptw" href="#/twisters"><div class="pcover" style="--pimg:url(${homeImg("twisters")})"><span>TH</span><span>S</span><span>-ED</span></div>
        <b>${L("Tongue twisters", "Trava-línguas")}</b><span class="small muted">${twisterLine()}</span></a>
      ${TRV ? "" : `<a class="poster pst" href="#/studio"><div class="pcover" style="--pimg:url(${homeImg("stage")})"><i>“</i><small>${SPEECHES.slice(0, 4).map((x) => esc(x.speaker.split(" ").slice(-1)[0])).join(" · ")}</small></div>
        <b>Leader Studio</b><span class="small muted">${studioDone() ? L(`${studioDone()} of ${SPEECHES.length + TECHNIQUES.length} done`, `${studioDone()} de ${SPEECHES.length + TECHNIQUES.length} feitos`) : L(`${SPEECHES.length} speeches · 3 min`, `${SPEECHES.length} discursos · 3 min`)}</span></a>`}
    </div>`, { tab: "home" });
  app.querySelector("[data-ptsinfo]").onclick = pointsInfo;
  wireRemNote(app);
  app.querySelector("[data-rowinfo]").onclick = rowInfo;
  fillRankMini(app.querySelector("[data-rankmini]"));
  wireInstallCard();
  wireCodeClaim(app.querySelector(".codecard [data-codeclaim]"), () => home());
  wireRecap();
  wireGoal();
  app.querySelector("[data-steps]").onclick = () => openSheet(L("Today's plan", "Plano de hoje"), `<ol class="steps">${stepNames.map((x, i) => `<li><span class="n">${i + 1}</span><span style="flex:1">${esc(x)}</span></li>`).join("")}</ol>
    ${gymOptionAt(D) >= 0 && S.profile.mode !== "listen" ? `<p class="small">${L(`Optional: Mouth Gym · ${T(gymFor(n), "name")} · 2 min`, `Opcional: Mouth Gym · ${T(gymFor(n), "name")} · 2 min`)}</p>` : ""}
    <p class="small muted">${S.profile.mode === "listen" ? L("Listen mode turns these into a quiet audio episode.", "O modo Ouvir transforma estas etapas num episódio de áudio para ouvir em silêncio.") : L(`About ${D.minutes} minutes of listening, practicing and recording. Speaking goal: ${dayGoal(D)} min.`, `Cerca de ${D.minutes} minutos ouvindo, praticando e gravando. Meta de fala: ${minText(dayGoal(D))} min.`)}</p>`);
  app.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => { S.profile.mode = b.dataset.mode; persist(); home(); }));
}

// "Add to Home Screen" card, after Day 1, until installed or dismissed. Convenience only: progress is
// backed up online, so nothing depends on it. Android/Chrome offers its own install prompt (one tap).
let installEvt = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; });
const isInstalled = () => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch { return false; } };
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
function installCard() {
  if (isInstalled() || S.profile.installHidden || !S.days[1]?.done) return "";
  const steps = isIOS()
    ? L(`In your browser, tap <b>Share</b> <span aria-hidden="true">⬆︎</span> (Safari: bottom bar · Chrome: top right), then <b>Add to Home Screen</b>.`, `No seu navegador, toque em <b>Compartilhar</b> <span aria-hidden="true">⬆︎</span> (Safari: barra de baixo · Chrome: canto superior direito) e depois em <b>Adicionar à Tela de Início</b>.`)
    : installEvt ? "" : L(`In the browser menu <b>⋮</b>, tap <b>Install app</b> or <b>Add to Home screen</b>.`, `No menu do navegador <b>⋮</b>, toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.`);
  return `<div class="card installcard" data-install><div class="row between" style="align-items:flex-start;gap:10px"><b>${L("Put the app on your Home Screen", "Coloque o app na sua Tela de Início")}</b>
      <button class="icon-btn small" data-installx aria-label="${L("Hide", "Ocultar")}">${I.close}</button></div>
    <span class="small muted">${L("It opens full screen with one tap, like any app.", "Ele abre em tela cheia com um toque, como qualquer app.")}</span>
    ${steps ? `<span class="small">${steps}</span>` : `<button class="btn small primary" style="align-self:flex-start" data-installgo>${L("Install", "Instalar")}</button>`}</div>`;
}
function wireInstallCard() {
  const c = app.querySelector("[data-install]"); if (!c) return;
  c.querySelector("[data-installx]").onclick = () => { S.profile.installHidden = true; persist(); c.remove(); };
  const go = c.querySelector("[data-installgo]");
  if (go) go.onclick = async () => { try { installEvt.prompt(); const r = await installEvt.userChoice; installEvt = null; if (r?.outcome === "accepted") { track("installed", true); c.remove(); } } catch {} };
}
// Tongue twisters page (from Today): grouped by sound, each with listen (slow / natural) and Say it.
// Free days: 3 twisters, each for a different sound: [group, item] = TH, S + consonant, -ed. The rest is in the full course.
// Tongue twisters: one general set (the default) plus one set per native language. Free trial: the first 3 general ones.
const TWISTER_FREE = 3;
const TWISTER_TOTAL = TWISTER_SETS.reduce((a, g) => a + g.items.length, 0);
// How many different twisters have a saved try of their own (a try where nothing was heard doesn't count,
// unless the twister was said before: `said`, because only the newest 3 tries are kept); free trial: of the free ones.
const twistersDone = () => TWISTER_SETS.reduce((a, g) => a + g.items.filter((t, i) => (hasAccess() || (g.id === "general" && i < TWISTER_FREE))
  && (S.twTries?.[`tw-${g.id}-${i}-0:${t.text}`] || []).some((x) => x && (!x.miss || x.said))).length, 0);
// The line under "Tongue twisters" on Today: how many there are, then "X of Y done" from the first one on (like Leader Studio).
function twisterLine() {
  const done = twistersDone(), total = hasAccess() ? TWISTER_TOTAL : TWISTER_FREE;
  if (done) return L(`${done} of ${total} done`, `${done} de ${total} feitos`);
  return hasAccess() ? L(`${total} twisters · 2 min`, `${total} frases · 2 min`) : L(`${total} free · 2 min`, `${total} grátis · 2 min`);
}
function twisters() {
  const open = hasAccess();
  const setId = TWISTER_SETS.some((g) => g.id === S.profile.twSet) ? S.profile.twSet : "general";
  const set = TWISTER_SETS.find((g) => g.id === setId);
  const isFree = (i) => open || (setId === "general" && i < TWISTER_FREE);
  const tabs = `<div class="twtabs" role="tablist" aria-label="${L("Tongue twister sets", "Conjuntos de trava-línguas")}">${TWISTER_SETS.map((g) => `<button type="button" role="tab" data-twset="${g.id}" class="${g.id === setId ? "on" : ""}" aria-selected="${g.id === setId}"${g.id === "ar" ? ' dir="rtl"' : ""}>${esc(g.id === "general" ? L(g.name, g.name_pt) : g.name)}</button>`).join("")}</div>`;
  const note = setId === "general"
    ? L("Useful for everyone. Pick your native language above for the sounds that are hardest for you.", "Úteis para todos. Escolha sua língua materna acima para os sons mais difíceis para você.")
    : L(`For native speakers of ${set.lang_en}: the English sounds that are usually hardest.`, `Para quem fala ${set.lang_pt}: os sons do inglês que costumam ser mais difíceis.`);
  const head = (t) => `<div class="stack" style="gap:2px"><span class="label">${esc(T(t, "sound"))}</span><span class="small muted">${esc(T(t, "tip"))}</span></div>`;
  const locked = (t) => `<div class="stack" style="gap:10px">${head(t)}<a class="item twlocked" href="#/unlock" aria-label="${L("Locked: in the full course", "Bloqueado: faz parte do curso completo")}"><span class="text" aria-hidden="true">${esc(t.text)}</span><span class="tag paytag" style="align-self:flex-start">${I.lock}${L("Full course", "Curso completo")}</span></a></div>`;
  const freeOnes = set.items.map((t, i) => (isFree(i) ? `<div class="stack" style="gap:10px">${head(t)}<div class="stack twlist">${repeatItems([t.text], `tw-${setId}-${i}-`)}</div></div>` : "")).join("");
  const lockedOnes = set.items.map((t, i) => (isFree(i) ? "" : locked(t))).join("");
  const upsell = open ? "" : `<div class="card accent twupsell"><b>${I.lock} ${L(`${TWISTER_TOTAL - TWISTER_FREE} more tongue twisters in the full course`, `Mais ${TWISTER_TOTAL - TWISTER_FREE} trava-línguas no curso completo`)}</b>
      <span class="small">${L("10 general ones plus 5 for each native language: Portuguese, Spanish, French, Chinese and Arabic.", "10 gerais e mais 5 para cada língua materna: português, espanhol, francês, chinês e árabe.")}</span>
      <a class="btn primary block" href="#/unlock">${L("See the full course", "Ver o curso completo")}</a></div>`;
  shell(`<div class="topbar"><a class="icon-btn" href="#/" aria-label="${L("Back to Today", "Voltar para Hoje")}">${I.back}</a><span class="label" style="flex:1">${L("Practice any time", "Pratique quando quiser")}</span></div>
    <div class="stack" style="gap:6px"><h1 style="font-size:28px">${L("Tongue twisters", "Trava-línguas")}</h1>
      <p class="muted">${L("Listen, then say it: slow and huge first, then at natural speed. Great for getting your voice ready before a meeting.", "Ouça e repita: primeiro devagar e exagerado, depois na velocidade normal. Ótimo para preparar a voz antes de uma reunião.")}</p></div>
    ${tabs}
    <p class="small muted" style="margin-top:-4px">${note}</p>
    ${open ? "" : setId === "general" ? `<p class="small" style="font-weight:600;color:var(--good)">${L(`${TWISTER_FREE} free twisters, each for a different sound. Try them now.`, `${TWISTER_FREE} trava-línguas grátis, cada um para um som diferente. Experimente agora.`)}</p>` : ""}
    ${freeOnes}${open ? "" : upsell + lockedOnes}`, { tab: "home" });
  app.querySelectorAll("[data-twset]").forEach((b) => (b.onclick = () => { S.profile.twSet = b.dataset.twset; persist(); twisters(); }));
  set.items.forEach((t, i) => { if (isFree(i)) wireRepeat([t.text], `tw-${setId}-${i}-`); });
}
// The transcript with every point to work on marked where it happened (owner): how each sentence ended
// (fell, stayed flat, went up, faded), fillers and weak words. Endings are placed by time: each phrase's end
// (voiceMeter) is matched to the nearest sentence end, at the same share of the speaking time.
// opts.slips (slips() in score.js): wrong words of a take that follows an example, tapped to hear the right one.
const FILLER_WORDS = ["um", "uh", "erm", "er", "ah", "hmm"], FILLER_PHRASES2 = ["you know", "i mean", "kind of", "sort of"];
function annotatedTranscript(text, m, opts = {}) {
  const vm = m?.vm, toks = String(text || "").split(/(\s+)/), words = [];
  toks.forEach((t, i) => { if (/\S/.test(t)) words.push(i); });
  if (!words.length) return "";
  const norm = (w) => w.toLowerCase().replace(/[^a-z']/g, "");
  const cls = {}; // token index → classes
  const add = (ti, c) => (cls[ti] = (cls[ti] || []).concat(c));
  // fillers
  words.forEach((ti, k) => { if (FILLER_WORDS.includes(norm(toks[ti]))) add(ti, "f-fill"); });
  for (const ph of FILLER_PHRASES2) { const n = ph.split(" ").length; for (let k = 0; k + n <= words.length; k++) if (words.slice(k, k + n).map((ti) => norm(toks[ti])).join(" ") === ph) words.slice(k, k + n).forEach((ti) => add(ti, "f-fill")); }
  // weak words (power language)
  for (const f of m.powerFlags || []) { const pw = f.phrase.toLowerCase().split(/\s+/).map(norm).filter(Boolean); if (!pw.length || /×/.test(f.phrase)) continue;
    for (let k = 0; k + pw.length <= words.length; k++) if (pw.every((w, j) => norm(toks[words[k + j]]) === w)) words.slice(k, k + pw.length).forEach((ti) => add(ti, "f-weak")); }
  // endings → sentence ends
  const ends = {}; let placed = 0;
  const endsAt = words.map((ti, k) => (/[.!?]["”']?$/.test(toks[ti]) || k === words.length - 1 ? k : -1)).filter((k) => k >= 0);
  if (vm?.endings?.length && vm.end > vm.start && vm.endings.every((e) => e.t != null)) {
    for (const e of vm.endings) {
      const at = ((e.t - vm.start) / (vm.end - vm.start)) * (words.length - 1);
      let best = -1, dist = 1e9;
      for (const k of endsAt) { const d = Math.abs(k - at); if (d < dist && ends[k] == null) { dist = d; best = k; } }
      if (best >= 0 && dist <= Math.max(4, words.length * 0.08)) { ends[best] = e; placed++; }
    }
  }
  const mark = (e) => {
    const dir = e.dir === "down" ? ["e-down", "↘", L("fell", "caiu")] : e.dir === "up" ? ["e-up", "↗", L("went up", "subiu")] : ["e-flat", "→", L("stayed flat", "ficou reto")];
    return ` <span class="emark ${dir[0]}${e.strong ? "" : " e-fade"}" title="${dir[2]}${e.strong ? "" : ", " + L("faded", "sumiu")}">${dir[1]}${e.strong ? "" : "<small>" + L("faded", "sumiu") + "</small>"}</span>`;
  };
  const voiceAt = opts.missed?.size ? spokenAt(text) : [];
  const wrong = opts.slips || [], exampleAt = wrong.length ? spokenAt(opts.example) : [];
  const hear = (d, shown) => !d.want ? `<span class="miss">${esc(shown)}</span>` : `<span class="miss" role="button" tabindex="0" data-wsay="${exampleAt[d.at]}" aria-label="${L(`Hear “${esc(d.want)}”`, `Ouvir “${esc(d.want)}”`)}">${esc(shown)}</span>`;
  const html = toks.map((t, i) => {
    if (!/\S/.test(t)) return t;
    const k = words.indexOf(i), c = cls[i], slip = wrong.find((d) => d.gotAt.includes(k));
    const miss = opts.missed?.has(k);
    const w = miss ? `<span class="miss" role="button" tabindex="0" data-wsay="${voiceAt[k]}" aria-label="${L(`Hear “${esc(t)}”`, `Ouvir “${esc(t)}”`)}">${esc(t)}</span>`
      : slip ? hear(slip, t)
      : c ? `<span class="${[...new Set(c)].join(" ")}">${esc(t)}</span>` : esc(t);
    return w + (ends[k] ? mark(ends[k]) : "");
  }).join("");
  const nFill = Object.values(cls).filter((c) => c.includes("f-fill")).length, nWeak = Object.values(cls).filter((c) => c.includes("f-weak")).length;
  const es = Object.values(ends), notDown = es.filter((e) => e.dir !== "down").length, faded = es.filter((e) => !e.strong).length;
  const todo = [];
  const nMiss = opts.missed?.size || 0;
  if (nMiss) todo.push(L(`${nMiss} word${nMiss > 1 ? "s" : ""} the machine didn't catch, marked: tap to hear how ${nMiss > 1 ? "they sound" : "it sounds"}`, `${nMiss} palavra${nMiss > 1 ? "s" : ""} que a máquina não entendeu, marcada${nMiss > 1 ? "s" : ""}: toque para ouvir como se fala`));
  if (wrong.length) todo.push(`${wrong.slice(0, 5).map((d) => slipText(d, hear(d, shortWords(d.want)))).join("<br>")}${wrong.length > 5 ? "<br>" + L(`and ${wrong.length - 5} more`, `e mais ${wrong.length - 5}`) : ""}<br><span class="muted">${L("Tap a marked word to hear how it sounds.", "Toque numa palavra marcada para ouvir como se fala.")}</span>`);
  if (notDown) todo.push(L(`${notDown} sentence end${notDown > 1 ? "s" : ""} didn't fall (→ ↗): say the last word lower, like a period`, `${notDown} ${notDown > 1 ? "finais" : "final"} de frase não ca${notDown > 1 ? "íram" : "iu"} (→ ↗): diga a última palavra mais grave, como um ponto final`));
  if (faded) todo.push(L(`${faded} sentence${faded > 1 ? "s" : ""} faded at the end: keep the volume up to the last word`, `${faded} frase${faded > 1 ? "s" : ""} sumi${faded > 1 ? "ram" : "u"} no final: mantenha o volume até a última palavra`));
  if (nFill) todo.push(L(`${nFill} filler${nFill > 1 ? "s" : ""}: pause in silence instead`, `${nFill} vício${nFill > 1 ? "s" : ""} de linguagem: faça uma pausa em silêncio`));
  if (nWeak) todo.push(L(`Weak words, marked in orange: say it directly`, `Palavras fracas, marcadas em laranja: diga de forma direta`));
  const legend = [nMiss ? `<span class="miss lg">${L("missed", "não entendida")}</span>` : "", wrong.some((d) => d.got) ? `<span class="miss lg">${L("wrong word", "palavra errada")}</span>` : "", placed ? `<span class="emark e-down">↘</span> ${L("fell (good)", "caiu (bom)")}` : "", placed ? `<span class="emark e-flat">→</span> ${L("flat", "reto")}` : "", placed ? `<span class="emark e-up">↗</span> ${L("went up", "subiu")}` : "", nFill ? `<span class="f-fill">${L("filler", "vício")}</span>` : "", nWeak ? `<span class="f-weak">${L("weak words", "palavras fracas")}</span>` : ""].filter(Boolean).join(" · ");
  return `<div class="card outline annot"><span class="label">${opts.label || L("What the machine heard", "O que a máquina ouviu")}</span>
    ${todo.length ? `<div class="annottodo"><b>${L("To work on", "Para trabalhar")}</b><ul>${todo.map((x) => `<li>${x}</li>`).join("")}</ul></div>` : placed ? `<p class="small" style="margin:0"><b>${L("Every sentence ended well.", "Todas as frases terminaram bem.")}</b></p>` : ""}
    ${legend ? `<p class="small muted annotlegend">${legend}</p>` : ""}
    <p class="annottext script">${opts.missed ? html : `“${html}”`}</p>
    ${vm?.endings?.length && !placed ? `<p class="small muted" style="margin:0">${L("Sentence endings are marked on recordings made from now on.", "Os finais de frase são marcados nas gravações feitas a partir de agora.")}</p>` : ""}</div>`;
}
// "“waiting” sounded like “rating”": one wrong word in a take that follows an example. `want`: HTML for the right word.
const shortWords = (t) => { const w = t.split(" "); return w.length > 4 ? w.slice(0, 4).join(" ") + "…" : t; };
const slipText = (d, want = esc(shortWords(d.want))) => (!d.want ? L(`You added “${esc(d.got)}”`, `Você acrescentou “${esc(d.got)}”`) : d.got ? L(`“${want}” sounded like “${esc(shortWords(d.got))}”`, `“${want}” soou como “${esc(shortWords(d.got))}”`) : L(`“${want}” wasn't heard`, `“${want}” não foi ouvido`));
// The wrong words of a take that follows one of the day's examples (First Take, Hot Take): { text: that example as the voice says it, list }
const readsExample = (st, P) => !!(st && P?.examples?.length && st.type === "record" && st.mode !== "read" && !st.cards && !st.ask && !st.promptText);
function slipsOf(day, st, r) {
  const P = dayDef(day)?.prompt;
  return readsExample(st, P) && r?.transcript && r.role !== "free" ? slips(P.examples.map((t) => exampleSpeech(t)), r.transcript) : { text: "", list: [] };
}
// Before → after table (one look everywhere, owner): rows are [name, was, now, trend]
const cmpTable = (rows, before, after) => `<div class="takecmp" role="table" aria-label="${L("What changed", "O que mudou")}">
  <div class="tch" role="row"><span role="columnheader"></span><span role="columnheader">${before}</span><span role="columnheader">${after}</span></div>
  ${rows.map(([n, was, now, t]) => `<div class="tcr" role="row"><span role="rowheader">${n}</span><span role="cell">${was}</span><b role="cell" class="${t}">${now}<span class="better" title="${t === "up" ? L("better", "melhor") : t === "down" ? L("worse", "pior") : L("the same", "igual")}">${trendMark(t)}</span></b></div>`).join("")}</div>`;
// Every details card, before → after, for a comparison table: [name, was, now, trend]
function takeRows(a, b) {
  const rows = [], dist = (x) => Math.abs(x - 140);
  if (a?.match != null && b?.match != null) rows.push([L("Clarity", "Clareza"), a.match + "%", b.match + "%", trend(b.match - a.match)]);
  if (a?.wpm && b?.wpm) rows.push([L("Pace", "Ritmo"), a.wpm + " wpm", b.wpm + " wpm", trend(dist(a.wpm) - dist(b.wpm))]);
  if (a?.fillersPerMin != null && b?.fillersPerMin != null) rows.push([L("Fillers per minute", "Vícios de linguagem por minuto"), num(a.fillersPerMin), num(b.fillersPerMin), trend(a.fillersPerMin - b.fillersPerMin)]);
  if (a?.speakSeconds && b?.speakSeconds) rows.push([L("Time speaking", "Tempo falando"), Math.round(a.speakSeconds) + " s", Math.round(b.speakSeconds) + " s", trend(Math.round(b.speakSeconds) - Math.round(a.speakSeconds))]);
  return rows.concat(voiceRows(a, b));
}
// The rest of the details cards, before → after, for comparison tables: [name, was, now, trend]
function voiceRows(a, b) {
  const out = [], va = a?.vm, vb = b?.vm;
  if (va && vb) {
    if (va.melody != null && vb.melody != null) out.push([L("Melody", "Melodia"), va.melody + " st", vb.melody + " st", trend(+(vb.melody - va.melody).toFixed(1))]);
    if (va.falling != null && vb.falling != null) out.push([L("Pitch at the end", "Tom no final"), va.falling + "%", vb.falling + "%", trend(vb.falling - va.falling)]);
    if (va.strongEnds != null && vb.strongEnds != null) out.push([L("Volume at the end", "Volume no final"), va.strongEnds + "%", vb.strongEnds + "%", trend(vb.strongEnds - va.strongEnds)]);
  }
  if (a?.power != null && b?.power != null) out.push([L("Power language", "Linguagem de poder"), a.power, b.power, trend(b.power - a.power)]);
  return out;
}
// Comparisons (owner): better in green, worse in red, the same in yellow. Pass how much it improved (>0 better).
const trend = (gain) => (gain > 0 ? "up" : gain < 0 ? "down" : "same");
const trendMark = (t) => (t === "up" ? " ✓" : t === "down" ? " ✗" : " =");
// One Leader Studio speech a week (owner): Week N suggests speech N; once it's done, the next one not done yet, as a bonus.
// Shown at the end of every day, so the learner always knows which speech belongs to this week.
function weekSpeechCard(week) {
  if (!week || TRV) return ""; // Traveler has no Leader Studio
  const st = studioState(), own = SPEECHES[week - 1];
  const sp = own && !st[own.id]?.done ? own : SPEECHES.find((x) => !st[x.id]?.done);
  if (!sp) return "";
  if (studioLocked("s", sp.id)) return "";
  const bonus = sp !== own;
  const ownDone = own && st[own.id]?.done;
  return `<a class="card textcard weekspeech" href="#/studio/s/${sp.id}">
    <div class="stack" style="gap:6px;min-width:0">
      <span class="label">${bonus ? L(`Leader Studio · Week ${week} done ✓ · a bonus speech`, `Leader Studio · Semana ${week} feita ✓ · um discurso extra`) : L(`Leader Studio · speech of Week ${week}`, `Leader Studio · discurso da Semana ${week}`)}</span>
      <b style="font-family:var(--head);font-size:18px">${esc(sp.speaker)}: ${esc(T(sp, "title"))}</b>
      <span class="small">${bonus && ownDone ? L("You've done this week's speech. Want one more?", "Você já fez o discurso desta semana. Quer mais um?") : L("One speech a week: hear how a real leader does it, spot the technique, then say it in your own words. About 3 minutes.", "Um discurso por semana: ouça como um líder de verdade faz, descubra a técnica e diga com suas próprias palavras. Cerca de 3 minutos.")}</span>
    </div><span class="chev" aria-hidden="true">›</span></a>`;
}
// Home: what Leader Studio is, who is in it, and how far the learner got.
function studioHomeCard() {
  const total = SPEECHES.length + TECHNIQUES.length, done = studioDone();
  return `<a class="card studiocard homestudio" href="#/studio">
    <div class="stack" style="gap:6px;min-width:0">
      <span class="label">${L("Optional extra · any time", "Extra opcional · quando quiser")}</span>
      <b style="font-family:var(--head);font-size:18px">Leader Studio</b>
      <span class="small">${L("Hear how real leaders speak, spot the technique they use, then say it in your own words.", "Ouça como grandes líderes falam, descubra a técnica que usam e diga com suas próprias palavras.")}</span>
      <div class="chips">${SPEECHES.map((x) => `<span class="chip">${esc(x.speaker.split(" ").slice(-1)[0])}</span>`).join("")}</div>
      <span class="small muted">${done ? L(`${done} of ${total} done`, `${done} de ${total} feitos`) : L(`${SPEECHES.length} speeches · ${TECHNIQUES.length} techniques`, `${SPEECHES.length} discursos · ${TECHNIQUES.length} técnicas`)} · ${L("3 minutes each", "3 minutos cada")}</span>
    </div><span class="chev" aria-hidden="true">›</span></a>`;
}
const resumeAt = (n) => { const d = S.days[n]; return d && !d.done && d.at > 0 && d.at < dayDef(n).steps.length ? d.at : 0; };
// "You vs. your Day 1" on Today (owner's choice, v27.28): every skill of the Day 1 recordings against the latest recording of the same kind
// (reading against reading, free speech against free speech). at(v): where the dot goes, 0 to 1, always further right = better.
// A skill missing from the Day 1 recording or from every later one (older recordings) is left out, never shown as 0.
function vsStart() {
  const rs = allResults().filter((r) => !r.pending), { read, free } = S.baseline;
  const reads = rs.filter((r) => r.metrics.match != null), frees = rs.filter((r) => r.metrics.match == null && r.metrics.words > 40);
  const ends = (k) => (m) => (m.vm?.endings && !m.vm.endings.length ? null : m.vm?.[k]), off = (v) => Math.abs(v - 140);
  const pace = (v) => (v > 160 ? L("a little fast. Aim for about 140 words per minute.", "um pouco rápido. O ideal é cerca de 140 palavras por minuto.")
    : v < 120 ? L("a little slow. Aim for about 140 words per minute.", "um pouco devagar. O ideal é cerca de 140 palavras por minuto.")
      : TRV ? L("still in the calm zone. About 140 words per minute is ideal.", "ainda na zona calma. O ideal é cerca de 140 palavras por minuto.") : L("still in the leader zone. About 140 words per minute is ideal.", "ainda na zona de líder. O ideal é cerca de 140 palavras por minuto."));
  return [
    { name: L("Clarity", "Clareza"), base: read, list: reads, get: (m) => m.match, pct: true, at: (v) => (v - 70) / 30, tip: () => L("open your mouth more and finish every word.", "abra mais a boca e termine cada palavra.") },
    { name: L("Melody", "Melodia"), base: free, list: frees, get: (m) => m.vm?.melody, unit: L("semitones", "semitons"), at: (v) => v / 10, tip: () => L("let your voice go higher on the words that matter.", "suba a voz nas palavras que importam.") },
    { name: L("Pitch at the end", "Tom no final"), base: free, list: frees, get: ends("falling"), pct: true, at: (v) => v / 100, tip: () => L("say the last word lower, like a period.", "diga a última palavra mais grave, como um ponto final.") },
    { name: L("Volume at the end", "Volume no final"), base: free, list: frees, get: ends("strongEnds"), pct: true, at: (v) => v / 100, tip: () => L("keep the volume up to the last word.", "mantenha o volume até a última palavra.") },
    { name: L("Fillers", "Vícios de linguagem"), base: free, list: frees, get: (m) => m.fillersPerMin, unit: L("per minute", "por minuto"), gain: (a, b) => a - b, at: (v) => 1 - v / 10, tip: () => L("pause in silence instead.", "faça uma pausa em silêncio.") },
    { name: L("Pace", "Ritmo"), base: free, list: frees, get: (m) => m.wpm || null, unit: L("words per min", "palavras por min"), gain: (a, b) => off(a) - off(b), at: (v) => 1 - off(v) / 80, tip: pace }
  ].map((x) => {
    const was = x.base?.metrics && !x.base.pending ? x.get(x.base.metrics) : null, last = x.list.filter((r) => r.day > 1 && x.get(r.metrics) != null).pop();
    if (was == null || !last) return null;
    const now = x.get(last.metrics), t = trend(x.gain ? x.gain(was, now) : now - was), place = (v) => Math.max(.04, Math.min(.96, v)), GAP = .12; // a change always shows: two dots, never one on top of the other
    let from = place(x.at(was)), to = place(x.at(now));
    if (t === "up" && to - from < GAP) { to = Math.min(.96, from + GAP); from = to - GAP; }
    if (t === "down" && from - to < GAP) { to = Math.max(.04, from - GAP); from = to + GAP; }
    return { ...x, was, now, from, to, t, change: x.at(now) - x.at(was) };
  }).filter(Boolean);
}
function vsStartCard() {
  const order = ["up", "same", "down"], v = vsStart().sort((a, b) => order.indexOf(a.t) - order.indexOf(b.t)); // the rows follow the bar above them
  if (!v.length) return S.talkSeconds > 30 ? `<a class="vscard" href="#/progress"><div class="vshead"><span class="vslabel">${L("You so far", "Você até agora")}</span></div>
    <div class="vsbig"><b>${Math.round(S.talkSeconds / 60)}</b><span class="vsunit">min</span></div><span class="vsnote">${L("spoken out loud. Each minute counts.", "falando em voz alta. Cada minuto conta.")}</span></a>` : "";
  const ups = v.filter((x) => x.t === "up").length, work = v.filter((x) => x.t === "down").sort((a, b) => a.change - b.change)[0]; // the biggest step back
  const say = { up: L("better", "melhor"), same: L("the same", "igual"), down: L("worse", "pior") }, pc = (n) => (n * 100).toFixed(1) + "%";
  return `<a class="vscard" href="#/progress">
    <div class="vshead"><span class="vslabel">${L("You vs. your Day 1", "Você vs. seu Dia 1")}</span><span class="chev" aria-hidden="true">›</span></div>
    <b class="vsh">${ups ? L(`Better on ${ups} of ${v.length}`, `Melhor em ${ups} de ${v.length}`) : work ? L("Keep going", "Continue praticando") : L("Holding steady", "Estável")}</b>
    <div class="vsseg" aria-hidden="true">${v.map((x) => `<i class="${x.t}"></i>`).join("")}</div>
    <div class="vsleg" aria-hidden="true"><span><i></i>${L("Day 1", "Dia 1")}</span><span><i class="now"></i>${L("Now", "Agora")}</span><span>${L("better", "melhor")} →</span></div>
    <div class="vsrows">${v.map((x) => `<div class="vsrow1"><span class="vsn">${x.name}</span>
      <span class="vstrack ${x.t}" aria-hidden="true"><u style="left:${pc(Math.min(x.from, x.to))};width:${pc(Math.abs(x.to - x.from))}"></u>${x.t === "same" ? "" : `<i class="was" style="left:${pc(x.from)}"></i>`}<i style="left:${pc(x.to)}"></i></span>
      <span class="vsv"><span>${num(x.was)} → </span><b class="${x.t}">${num(x.now)}${x.pct ? "%" : ""}<span role="img" aria-label="${say[x.t]}">${trendMark(x.t)}</span></b>${x.unit ? `<small>${x.unit}</small>` : ""}</span></div>`).join("")}</div>
    <div class="vstip">${work ? `<b>${L("To work on", "Para trabalhar")}</b><span>${work.name}: ${work.tip(work.now)}</span>` : `<span>${L("Nothing went down. Keep it up!", "Nada piorou. Continue assim!")}</span>`}</div>
  </a>`;
}

// ---------------- Leader Studio ----------------
const studioState = () => (S.studio ||= {});
// Leader Studio: the first leader (speech + style) is free, as a taster; the rest is in the full course.
const studioFree = () => [SPEECHES[0]?.id, SPEECHES[0] && "t:" + SPEECHES[0].technique];
const studioLocked = (kind, id) => !hasAccess() && !studioFree().includes(kind === "t" ? "t:" + id : id);
const studioDone = () => Object.values(studioState()).filter((x) => x?.done).length;
const passageSpeech = (p) => p; // "//" and "/" become pauses in splitForSpeech (speechkey.js)
const passagePlain = (p) => p.replace(/\s*\/+\s*/g, " ");
const passageHTML = (p) => esc(p).replace(/\s*(\/\/|\/)\s*/g, (m, x) => (x === "//" ? ` <span class="pm long" aria-label="${L("long pause", "pausa longa")}">//</span> ` : ` <span class="pm" aria-label="${L("short pause", "pausa curta")}">/</span> `));
const studioTop = (label) => `<div class="topbar"><a class="icon-btn" href="#/studio" aria-label="${L("Back to Leader Studio", "Voltar para o Leader Studio")}">${I.back}</a><span class="label" style="flex:1">${esc(label)}</span></div>`;
function studio() {
  const st = studioState();
  const lockTag = `<span class="tag paytag">${I.lock}${L("Locked", "Bloqueado")}</span>`;
  const tick = (id, locked) => (locked ? lockTag : st[id]?.done ? `<span class="tag done">${L("Done", "Feito")}</span>` : `<span class="chev" aria-hidden="true">›</span>`);
  const href = (kind, id, path) => (studioLocked(kind, id) ? "#/unlock" : path);
  shell(`<div class="topbar"><a class="icon-btn" href="#/course" aria-label="${L("Back to the course map", "Voltar para o mapa do curso")}">${I.back}</a><span class="label" style="flex:1">Leader Studio · ${L("optional extra", "extra opcional")}</span></div>
    <div class="stack" style="gap:6px"><h1 style="font-size:28px">${L("Learn from great speeches", "Aprenda com grandes discursos")}</h1>
      <p class="muted">${L("Watch how a leader delivers one line. Notice the technique. Then use it in your own words.", "Veja como um líder diz uma frase. Repare na técnica. Depois use-a com suas próprias palavras.")}</p>
      ${hasAccess() ? "" : `<p class="small muted">${L("The first leader is free to try. The others are in the full course.", "O primeiro líder é grátis para experimentar. Os outros fazem parte do curso completo.")}</p>`}</div>
    <div class="stack" style="gap:14px">${SPEECHES.map((x) => { const t = TECHNIQUES.find((k) => k.id === x.technique);
      return `<div class="card leadercard"><div class="stack" style="gap:2px"><b style="font-family:var(--head);font-size:19px">${esc(x.speaker)}</b>
        <span class="small muted">${esc(T(x, "country"))} · ${esc(T(x, "title"))}, ${esc(x.date.split(" ").pop())}</span></div>
        <a class="lstep" href="${href("s", x.id, `#/studio/s/${x.id}`)}"><span class="n">1</span><span class="stack" style="gap:1px;flex:1;min-width:0"><b>${L("Study the speech", "Estude o discurso")}</b><span class="small muted">${esc(T(x, "focus"))}</span></span>${tick(x.id, studioLocked("s", x.id))}</a>
        ${t ? `<a class="lstep" href="${studioLocked("s", x.id) ? "#/unlock" : `#/studio/t/${t.id}?from=${x.id}`}"><span class="n">2</span><span class="stack" style="gap:1px;flex:1;min-width:0"><b>${L("Speak in the style", "Fale no estilo")} · ${esc(T(t, "name"))}</b><span class="small muted">${esc(T(t, "line"))}</span></span>${tick("t-" + t.id, studioLocked("s", x.id))}</a>` : ""}</div>`; }).join("")}</div>
    ${(() => { const more = TECHNIQUES.filter((t) => !SPEECHES.some((x) => x.technique === t.id)); return more.length ? `<span class="label">${L("More styles to practice", "Mais estilos para praticar")}</span>
    <div class="stack" style="gap:10px">${more.map((x) => `<a class="card studiocard" href="${href("t", x.id, `#/studio/t/${x.id}`)}"><div class="stack" style="gap:2px"><b style="font-family:var(--head);font-size:17px">${esc(T(x, "name"))}</b>
      <span class="small muted">${esc(T(x, "line"))}</span></div>${tick("t-" + x.id, studioLocked("t", x.id))}</a>`).join("")}</div>` : ""; })()}
    <p class="small muted">${L("The voice in this app is the app's own voice. It never imitates a speaker: you watch the real recording on the official archive.", "A voz deste app é a voz do próprio app. Ela nunca imita quem fez o discurso: você assiste à gravação real no arquivo oficial.")}</p>`, { tab: "calendar" });
}
// The video plays only the part of the speech the exercise is about (YouTube start/end).
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const clipSrc = (sp, n = 0) => `https://www.youtube-nocookie.com/embed/${esc(sp.embed)}?rel=0&modestbranding=1&playsinline=1${sp.clip ? `&start=${sp.clip[0]}&end=${sp.clip[1]}` : ""}&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${n ? "&autoplay=1&r=" + n : ""}`;
// Clip effects: fade in from black with the speaker's name, fade to black before the end, then an
// end card (covers YouTube's suggested videos). The player tells us its state and time by postMessage.
function wireClip(wrap, sp, replay) {
  const fr = wrap.querySelector("iframe"), fade = wrap.querySelector(".vfade"), cap = wrap.querySelector(".vcap");
  let started = false, out = false;
  const hello = () => { try { fr.contentWindow.postMessage(JSON.stringify({ event: "listening", id: sp.id, channel: "widget" }), "*"); } catch {} };
  const flash = () => { fade.style.transition = "none"; fade.style.opacity = "1"; requestAnimationFrame(() => requestAnimationFrame(() => { fade.style.transition = ""; fade.style.opacity = "0"; })); };
  fr.addEventListener("load", () => { started = out = false; hello(); setTimeout(hello, 600); setTimeout(hello, 1500); });
  const onMsg = (e) => {
    if (!wrap.isConnected) return window.removeEventListener("message", onMsg);
    if (e.source !== fr.contentWindow) return;
    let d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; }
    if (!d || typeof d !== "object") return;
    const info = d.info && typeof d.info === "object" ? d.info : {};
    const st = d.event === "onStateChange" ? d.info : info.playerState, t = info.currentTime;
    if (st === 1 && !started) { started = true; wrap.classList.remove("ended"); flash(); cap.classList.add("show"); setTimeout(() => cap.classList.remove("show"), 3200); }
    if (sp.clip && typeof t === "number") {
      if (!out && t >= sp.clip[1] - 1.1) { out = true; fade.style.opacity = "1"; }
      else if (out && t < sp.clip[1] - 1.6) { out = false; fade.style.opacity = "0"; }
    }
    if (st === 0) { wrap.classList.add("ended"); fade.style.opacity = "1"; }
  };
  window.addEventListener("message", onMsg);
  wrap.querySelector("[data-vreplay]").onclick = replay;
}
// Under Clarity: the line with the words that were not understood marked (tap to hear them), and what was heard instead
function notUnderstood(plain, r) {
  if (r.match == null || r.match >= 100) return "";
  if (!r.text) return `<p class="small muted" style="margin:0">${L("Record the line again to see which words were not understood.", "Grave a frase de novo para ver quais palavras não foram entendidas.")}</p>`; // saved before v27.13
  const { miss, got } = unheard(plain, r.text), toks = (t) => t.split(/\s+/).filter(Boolean);
  const said = toks(plain).map((t, k) => (miss.has(k) ? `<span class="miss" role="button" tabindex="0" data-wsay="${k}" aria-label="${L(`Hear “${esc(t)}”`, `Ouvir “${esc(t)}”`)}">${esc(t)}</span>` : esc(t))).join(" ");
  return `<div class="ownwords notheard"><span class="label">${L("Not understood: tap to hear", "Não entendido: toque para ouvir")}</span><p class="script">${said}</p>
    <span class="small heardline">${L("Heard:", "Ouvido:")} “${toks(r.text).map((t, k) => (got.has(k) ? `<mark>${esc(t)}</mark>` : esc(t))).join(" ")}”</span></div>`;
}
function studioSpeech(id) {
  const sp = SPEECHES.find((x) => x.id === id); if (!sp) return (location.hash = "#/studio");
  const st = studioState(), tech = TECHNIQUES.find((t) => t.id === sp.technique);
  const marks = (sp.passage.match(/\/+/g) || []).length, plain = passagePlain(sp.passage);
  shell(`${studioTop(L("Study a speech", "Estude um discurso"))}
    <div class="stack" style="gap:4px"><h2>${esc(sp.speaker)}</h2><p class="muted">${esc(T(sp, "title"))} · ${esc(T(sp, "where"))}, ${esc(T(sp, "date"))}</p></div>
    <div class="card"><span class="label">1 · ${sp.kind === "video" ? L("Watch the original", "Assista ao original") : L("Read the original", "Leia o original")}</span>
      <p class="small">${sp.kind === "video" ? L("Find the line below and listen two or three times. Listen to the silences, not only the words.", "Encontre a frase abaixo e ouça duas ou três vezes. Ouça os silêncios, não só as palavras.") : L("Read the line in its place in the speech. If you can find a recording, listen to the silences, not only the words.", "Leia a frase no contexto do discurso. Se encontrar uma gravação, ouça os silêncios, não só as palavras.")}</p>
      ${sp.embed ? `<div class="vidwrap" data-vwrap><iframe data-vid src="${clipSrc(sp)}" title="${esc(sp.speaker)}: ${esc(T(sp, "title"))}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><div class="vfade" aria-hidden="true"></div>
          <div class="vcap" aria-hidden="true"><b>${esc(sp.speaker)}</b><span>${esc(T(sp, "title"))} · ${esc(sp.date.slice(-4))}</span></div>
          <div class="vend"><span class="small" style="opacity:.8">${L("End of the clip", "Fim do trecho")}</span><b>${esc(sp.speaker)}</b><button class="btn small primary" data-vreplay>${I.play} ${L("Watch again", "Ver de novo")}</button><a class="small" style="color:#fff;opacity:.85" href="https://www.youtube.com/watch?v=${esc(sp.embed)}" target="_blank" rel="noopener">${L("Watch the full video ↗", "Ver o vídeo completo ↗")}</a></div></div>
        ${sp.clip ? `<span class="small"><b>${L("Only the part with the line", "Só o trecho com a frase")}</b> · ${mmss(sp.clip[0])}–${mmss(sp.clip[1])} (${sp.clip[1] - sp.clip[0]} s)</span>` : ""}
        <div class="row vlinks">${sp.clip ? `<button class="btn small ghost" data-replay>${L("Replay the clip", "Ver o trecho de novo")}</button>` : ""}<a class="btn small ghost" href="https://www.youtube.com/watch?v=${esc(sp.embed)}" target="_blank" rel="noopener">${L("Full video ↗", "Vídeo completo ↗")}</a></div>
        <span class="small muted">${L(`From ${esc(sp.source)}. Needs an internet connection.`, `Fonte: ${esc(T(sp, "source"))}. Precisa de internet.`)} <a href="${esc(sp.url)}" target="_blank" rel="noopener">${/text|transcript/i.test(sp.linkLabel) ? L("Read the full speech", "Ler o discurso completo") : L("Official page", "Página oficial")} ↗</a></span>`
      : `<a class="btn small primary" style="align-self:flex-start" href="${esc(sp.url)}" target="_blank" rel="noopener">${esc(T(sp, "linkLabel"))} ↗</a>
      <span class="small muted">${L(`Opens ${esc(sp.source)}.`, `Abre ${esc(T(sp, "source"))}.`)}</span>`}</div>
    <div class="card accent"><span class="label">2 · ${L("The line", "A frase")} · ${esc(T(sp, "focus"))}</span>
      <p class="leaderline passage" data-passage>${passageHTML(sp.passage)}</p>
      <span class="small muted"><span class="pm">/</span> ${L("short pause", "pausa curta")} &nbsp; <span class="pm long">//</span> ${L("long pause", "pausa longa")}</span>
      ${voicePlayerHTML(L("Hear the rhythm", "Ouvir o ritmo"))}
      <label class="toggle small"><input type="checkbox" data-slow checked> ${L("Slow voice", "Voz lenta")}</label>
      <span class="small muted">${L("This is the app's voice showing the pauses, not the speaker.", "Esta é a voz do app mostrando as pausas, não a voz de quem discursou.")}</span></div>
    <div class="card outline"><span class="label">3 · ${L("What to notice", "Repare")}</span><ul class="notice">${T(sp, "notice").map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div>
    <div class="stack" style="gap:8px"><span class="label">4 · ${L("Your turn: say the line with the pauses", "Sua vez: diga a frase com as pausas")}</span><div data-recbox></div><div class="status" data-status></div><div class="stack" data-out style="gap:12px"></div></div>
    ${tech ? `<a class="btn ghost block" href="#/studio/t/${tech.id}?from=${sp.id}">${L(`Now practice “${esc(tech.name)}”`, `Agora pratique “${esc(T(tech, "name"))}”`)}</a>` : ""}`, { session: true });
  const q = (x) => app.querySelector(x);
  let replays = 0; const replay = () => { stopSpeech(); q("[data-vwrap]").classList.remove("ended"); q("[data-vid]").src = clipSrc(sp, ++replays); };
  const rp = q("[data-replay]"); if (rp) rp.onclick = replay;
  if (q("[data-vwrap]")) wireClip(q("[data-vwrap]"), sp, replay);
  wireVoicePlayer(q("[data-vp]"), () => speakHL(q("[data-passage]"), passageSpeech(sp.passage), { slow: q("[data-slow]").checked, voiceName: S.profile.voice, long: true }));
  const show = (r, pts = 0) => {
    const paceOk = r.wpm <= 125, pauseOk = r.pauses >= Math.ceil(marks / 2);
    q("[data-out]").innerHTML = `<div class="resultcard"><div class="pointsrow"><span class="label">${L("Your delivery", "Sua entrega")}</span>${pts ? `<span class="ptsbadge">+${pts} ★ ${L("points", "pontos")}</span>` : ""}</div>
      <div class="cmp">
        ${r.match != null ? `<div><span>${L("Clarity", "Clareza")}</span><span><b class="${r.match >= 85 ? "up" : ""}">${L(`${r.match}% understood`, `${r.match}% entendido`)}</b></span></div>${notUnderstood(plain, r)}` : ""}
        <div><span>${L("Pace", "Ritmo")}</span><span><b class="${paceOk ? "up" : ""}">${r.wpm || "–"} wpm</b> <span class="small muted">${paceOk ? L("slow and sure", "devagar e seguro") : L("slower: aim under 125", "mais devagar: abaixo de 125")}</span></span></div>
        <div><span>${L("Pauses", "Pausas")}</span><span><b class="${pauseOk ? "up" : ""}">${L(`${r.pauses} of ${marks}`, `${r.pauses} de ${marks}`)}</b> <span class="small muted">${pauseOk ? L("they heard the silence", "o silêncio foi ouvido") : L("hold each pause longer", "segure mais cada pausa")}</span></span></div></div>
      <p class="small">${paceOk && pauseOk ? L("<b>That's the rhythm.</b> Now use it in your own sentence.", "<b>Esse é o ritmo.</b> Agora use-o numa frase sua.") : L("<b>One more time:</b> take a breath at every mark, and wait a little longer than feels natural.", "<b>Mais uma vez:</b> respire em cada marca e espere um pouco mais do que parece natural.")}</p>
      ${playerHTML("studio-" + sp.id, L("Your recording", "Sua gravação"))}</div>`;
    wirePlayers(q("[data-out]")); wireWordSay(q("[data-out]"), sp.passage);
  };
  if (st[id]?.last) show(st[id].last);
  mountRecorder(q("[data-recbox]"), { max: 40, label: L("Tap and say the line", "Toque e diga a frase"), onBlob: async (blob) => {
    q("[data-out]").innerHTML = "";
    const r = await processBlob(blob, q("[data-status]")); q("[data-status]").innerHTML = "";
    if (!r.sound) return (q("[data-out]").innerHTML = `<div class="alert">${esc(r.error || L("Something went wrong. Please try again.", "Algo deu errado. Tente de novo."))}</div>`);
    if (noVoice(r)) return (q("[data-out]").innerHTML = NO_VOICE);
    const m = readMetrics(plain, r.text, r.sound);
    await putClip("studio-" + sp.id, blob);
    const last = { match: r.error ? null : m.match, wpm: r.error ? Math.round(words(plain).length / (Math.max(r.sound.speakSeconds, 1) / 60)) : m.wpm, pauses: r.sound.pauses, text: r.error ? "" : r.text || "", at: Date.now() };
    const first = !st[id]?.done;
    // points every time: 15 the first time, then 3 per extra try (5 when it's clear)
    const pts = first ? 15 : !earnTry("studio:" + id) ? 0 : (last.match == null || last.match >= 85 ? 5 : 3);
    if (!pts) noPointsNote();
    st[id] = { done: true, last, dates: studioDates(st[id], last.at) }; addTalk(r.sound.speakSeconds); if (pts) addXP(pts, "studio"); persist();
    show(last, pts); sfx(first ? "win" : "ding");
    q("[data-out]").scrollIntoView({ behavior: "smooth", block: "start" });
  } });
}
function studioTechnique(id, fromId) {
  const t = TECHNIQUES.find((x) => x.id === id); if (!t) return (location.hash = "#/studio");
  const st = studioState(), key = "t-" + id, from = SPEECHES.find((x) => x.id === fromId && x.technique === id) || SPEECHES.find((x) => x.technique === id);
  shell(`${studioTop(L("Speak in the style", "Fale no estilo"))}
    <div class="stack" style="gap:4px"><h2>${esc(T(t, "name"))}</h2><p class="muted">${esc(T(t, "line"))}</p></div>
    <div class="card"><span class="label">${L("How it works", "Como funciona")}</span><p class="small">${esc(T(t, "how"))}</p>
      ${from ? `<a class="small" href="#/studio/s/${from.id}">${L(`Hear it in ${esc(from.speaker)}'s ${esc(from.title)}`, `Ouça no discurso de ${esc(from.speaker)} (${esc(T(from, "title"))})`)} ›</a>` : ""}</div>
    <div class="card accent"><span class="label">${L("Hear the difference", "Ouça a diferença")}</span>
      <div class="ab"><button class="btn small ghost" style="background:#fff" data-flat>${I.speaker} ${L("Without", "Sem")}</button><span class="small" data-flatt>${esc(t.flat)}</span></div>
      <div class="ab"><button class="btn small primary" data-styled>${I.speaker} ${L(`With ${esc(t.name)}`, "Com a técnica")}</button><span class="small"><b data-styledt>${esc(t.styled.replace(/\s*\[p\]\s*/g, " ").trim()).replace(/\s*\[(?:P|w:\d+)\]\s*/g, ` <i class="pausemark">${L("(pause)", "(pausa)")}</i> `)}</b></span></div></div>
    <div class="card outline"><span class="label">${L("Your turn: a sentence from your work", "Sua vez: uma frase do seu trabalho")}</span>
      <p class="example" style="font-weight:600">${esc(t.frame)}</p><span class="small muted">${L("For example:", "Por exemplo:")} “${esc(t.example)}”</span></div>
    <div data-recbox></div><div class="status" data-status></div><div class="stack" data-out style="gap:12px"></div>`, { session: true });
  const q = (x) => app.querySelector(x);
  q("[data-flat]").onclick = () => speakHL(q("[data-flatt]"), t.flat, { voiceName: S.profile.voice });
  q("[data-styled]").onclick = () => speakHL(q("[data-styledt]"), t.styled, { voiceName: S.profile.voice });
  const judge = (text, sound) => {
    const tx = " " + (text || "").toLowerCase() + " ";
    if (t.check === "pause") return sound.pauses >= 1 ? { ok: true, msg: L(`We heard ${sound.pauses} clear pause${sound.pauses > 1 ? "s" : ""}. Silence is working for you.`, `Ouvimos ${sound.pauses} ${sound.pauses > 1 ? "pausas claras" : "pausa clara"}. O silêncio está trabalhando por você.`) } : { ok: false, msg: L("No clear pause heard yet. Stop completely and count “one, two” before your point.", "Ainda não ouvimos uma pausa clara. Pare totalmente e conte “um, dois” antes do seu ponto principal.") };
    if (t.check === "opener") { const ok = sound.pauses >= 1 && (text || "").split(/[.!?:]+/).filter((x) => x.trim()).length >= 2; return ok ? { ok, msg: L("A short opener, a pause, then your line. The room is with you.", "Uma abertura curta, uma pausa e depois a sua frase. A sala está com você.") } : { ok, msg: sound.pauses < 1 ? L("Wait a moment after the opener: the pause is where the smile happens.", "Espere um instante depois da abertura: é na pausa que vem o sorriso.") : L("Keep it to two short sentences: the opener, then the line.", "Use duas frases curtas: a abertura e depois a frase.") }; }
    if (t.check === "three") { const ok = /[^,.]+,\s*[^,.]+,?\s*(and|or)\s+[^,.]+/.test(tx) || sound.pauses >= 2; return ok ? { ok, msg: L("Three items, clearly separated. The last one lands.", "Três itens, bem separados. O último fecha com força.") } : { ok, msg: L("Make the three items shorter, and leave a small gap between them.", "Deixe os três itens mais curtos, com um pequeno espaço entre eles.") }; }
    if (t.check === "signpost") { const ok = /\b(two|three|four|five|2|3|4|5)\s+(\w+\s+)?(points?|things?|stories|reasons?|steps?|topics?|ideas?|updates?|questions?|options?)\b/.test(tx) || (/\bfirst\b/.test(tx) && /\bsecond\b/.test(tx)); return ok ? { ok, msg: L("Clear signpost: people know your plan before you start.", "Roteiro claro: as pessoas conhecem seu plano antes de você começar.") } : { ok, msg: L("Start with the plan: “I have three points.” Then “First… Second… Third…”.", "Comece pelo plano: “I have three points.” Depois: “First… Second… Third…”.") }; }
    if (t.check === "short") {
      const ss = (text || "").split(/[.!?]+/).map((x) => x.trim()).filter(Boolean), n = ss.map((x) => x.split(/\s+/).length);
      const avg = n.length ? Math.round(n.reduce((x, y) => x + y, 0) / n.length) : 0, ok = ss.length >= 2 && avg <= 12;
      return ok ? { ok, msg: L(`${ss.length} short sentences, about ${avg} words each. Clear and sure.`, `${ss.length} frases curtas, com cerca de ${avg} palavras cada. Claro e seguro.`) } : { ok, msg: ss.length < 2 ? L("Split it into two or three short sentences, with a stop after each.", "Divida em duas ou três frases curtas, com uma parada depois de cada uma.") : L(`Your sentences are about ${avg} words long. Aim for 10 or fewer: one idea per sentence.`, `Suas frases têm cerca de ${avg} palavras. Tente 10 ou menos: uma ideia por frase.`) };
    }
    if (t.check === "contrast") { const ok = /\b(not|isn't|aren't|don't|won't)\b[^.?!]*[.?!,;]?\s*(but|it's|it is|we|this is|they)\b/.test(tx); return ok ? { ok, msg: L("Clear contrast: what it is not, then what it is.", "Contraste claro: o que não é, depois o que é.") } : { ok, msg: L("Use the frame: “This is not ___. It's ___.”", "Use a estrutura: “This is not ___. It's ___.”") }; }
    const vm = sound.vm; const ok = !!vm && vm.falling >= 60;
    return ok ? { ok, msg: L(`Your sentences ended down (${vm.falling}%). You sound sure.`, `Suas frases terminaram para baixo (${vm.falling}%). Você soa seguro.`) } : { ok, msg: L("Let your voice fall on the last word, like a period you can hear.", "Deixe a voz descer na última palavra, como um ponto final que dá para ouvir.") };
  };
  const show = (r, pts = 0) => {
    q("[data-out]").innerHTML = `<div class="resultcard"><div class="pointsrow"><span class="label">${r.ok ? L("You've got it", "Conseguiu") : L("Almost", "Quase")}</span>${pts ? `<span class="ptsbadge">+${pts} ★ ${L("points", "pontos")}</span>` : ""}</div>
      <p class="small"><b>${esc(r.msg)}</b></p>
      ${r.text ? `<div class="ownwords"><span class="label">${L("You said", "Você disse")}</span><p>“${esc(r.text)}”</p></div>` : ""}
      ${playerHTML("studio-" + key, L("Your recording", "Sua gravação"))}
      <a class="btn ${r.ok ? "primary" : "ghost"} block" href="#/studio">${L("Back to Leader Studio", "Voltar para o Leader Studio")}</a></div>`;
    wirePlayers(q("[data-out]"));
  };
  if (st[key]?.last) show(st[key].last);
  mountRecorder(q("[data-recbox]"), { max: 30, label: L("Tap and say your sentence", "Toque e diga sua frase"), onBlob: async (blob) => {
    q("[data-out]").innerHTML = "";
    const r = await processBlob(blob, q("[data-status]")); q("[data-status]").innerHTML = "";
    if (!r.sound) return (q("[data-out]").innerHTML = `<div class="alert">${esc(r.error || L("Something went wrong. Please try again.", "Algo deu errado. Tente de novo."))}</div>`);
    if (noVoice(r)) return (q("[data-out]").innerHTML = NO_VOICE);
    await putClip("studio-" + key, blob);
    const j = judge(r.text, r.sound), last = { ...j, text: r.text || "", at: Date.now() };
    const first = !st[key]?.done && j.ok;
    // points every time: 15 the first time it works, then 5 per good try (3 for one that isn't there yet)
    const pts = first ? 15 : !earnTry("studio:" + key) ? 0 : j.ok ? 5 : 3;
    if (!pts) noPointsNote();
    st[key] = { done: st[key]?.done || j.ok, last, dates: studioDates(st[key], last.at) }; addTalk(r.sound.speakSeconds); if (pts) addXP(pts, "studio"); persist();
    show(last, pts); sfx(j.ok ? (first ? "win" : "ding") : "tap");
    q("[data-out]").scrollIntoView({ behavior: "smooth", block: "start" });
  } });
}

// ---------------- Calendar (month + course map) ----------------
let calMonth = null, calView = "course", calSel = null;
// every day a Leader Studio item was practiced (for the calendar), the newest 60
const studioDates = (prev, at) => [...new Set([...(prev?.dates || []), new Date(at || Date.now()).toDateString()])].slice(-60);
function practiceDays() {
  // date string -> { spoke: [labels], listened: [labels] }
  const map = {};
  // course: { label: {spoke, listened} }, studio: [{ who, what }], tw: count (for the day details); spoke/listened colour the day
  const day = (k) => (map[k] ||= { spoke: [], listened: [], course: {}, studio: [], tw: 0 });
  const add = (ts, kind, label) => { if (!ts) return; const k = new Date(ts).toDateString(); day(k)[kind].push(label); ((day(k).course[label] ||= {})[kind] = true); };
  for (const d of ALL) {
    const st = S.days[d.day]; if (!st) continue;
    const ats = Object.values(st.steps || {}).map((r) => r?.at).filter(Boolean);
    [...new Set(ats.map((t) => new Date(t).toDateString()))].forEach((k) => add(new Date(k).getTime(), "spoke", dayWithTitle(d)));
    if (st.listenedAt) add(st.listenedAt, "listened", dayWithTitle(d));
  }
  // Tongue twisters (owner): one line per day with how many were practiced. Tries carry their date since v26.5; today's
  // practice before that is known from the daily points counter (S.tryDay).
  const tw = {};
  for (const [key, tries] of Object.entries(S.twTries || {})) {
    if (!key.startsWith("tw")) continue;
    for (const x of tries || []) if (x?.at) (tw[new Date(x.at).toDateString()] ||= new Set()).add(key);
  }
  if (S.tryDay?.day) for (const k of Object.keys(S.tryDay.n || {})) if (k.startsWith("tw:")) (tw[new Date(S.tryDay.day).toDateString()] ||= new Set()).add(k.slice(3));
  for (const [k, set] of Object.entries(tw)) { const e = day(k); e.spoke.push("tw"); e.tw = set.size; }
  // Leader Studio: each speech or style on the days it was practiced (owner)
  for (const [key, v] of Object.entries(S.studio || {})) {
    if (!v) continue;
    const t = key.startsWith("t:") ? TECHNIQUES.find((x) => x.id === key.slice(2)) : null, sp = t ? null : SPEECHES.find((x) => x.id === key);
    if (!t && !sp) continue;
    const item = t ? { who: T(t, "name"), what: L("Style", "Estilo") } : { who: sp.speaker, what: T(sp, "title") };
    const ds = new Set([...(v.dates || []), ...(v.last?.at ? [new Date(v.last.at).toDateString()] : [])]);
    for (const k of ds) { const e = day(k); e.spoke.push("studio"); if (!e.studio.some((x) => x.who === item.who)) e.studio.push(item); }
  }
  return map;
}
// Weeks open on the course map: the learner's last choice (kept on the phone); at first, the week of the next day
// plus any week with a day in progress (e.g. Day 8 started while Day 1 is not done yet).
function weekOpen(CD) {
  let saved = null; try { saved = JSON.parse(localStorage.getItem("sll.weeksOpen") || "null"); } catch {}
  if (Array.isArray(saved)) return new Set(saved);
  return new Set([CD.week, ...ALL.filter((d) => resumeAt(d.day)).map((d) => d.week)]);
}
function courseMap() {
  const cur = currentDay(), CD = dayDef(cur), at = resumeAt(cur);
  const { n: doneN, pct } = courseDone();
  const status = (d) => {
    const st = S.days[d.day];
    if (st?.done) return `<span class="tag done">${I.check}${L("Done", "Feito")}</span>`;
    if (needsCode(d.day)) return `<span class="tag paytag">${I.lock}${L("Locked", "Bloqueado")}</span>`;
    if (!unlocked(d.day)) return `<span class="tag">${L("After", "Depois do")} ${esc(dayLabel(dayDef(d.day - 1)))}</span>`; // free, opens when the day before is done
    const r = resumeAt(d.day);
    if (r) return `<span class="tag now">${L("Step", "Etapa")} ${r + 1}/${d.steps.length}</span>`;
    if (st?.listened) return `<span class="tag">${L("Listened", "Ouvido")}</span>`;
    return `<span class="tag">${d.minutes} min</span>`;
  };
  return `<div class="card mapsum">
      <div class="row between"><span class="label">${L("Your course", "Seu curso")}</span><span class="small muted">${L(`${doneN} of ${ALL.length} days`, `${doneN} de ${ALL.length} dias`)} · ${pct}%</span></div>
      <div class="mbar big"><i style="width:${pct}%"></i></div>
      <div class="leftoff"><span class="small muted">${at ? L("You left off at", "Você parou em") : doneN ? L("Up next", "A seguir") : L("Start here", "Comece aqui")}</span>
        <b>${esc(dayWithTitle(CD))}</b>
        ${at ? `<span class="small muted">${L(`Step ${at + 1} of ${CD.steps.length}`, `Etapa ${at + 1} de ${CD.steps.length}`)}: ${esc(stepLabel(CD.steps[at]))}</span><div class="mbar"><i style="width:${Math.round((at / CD.steps.length) * 100)}%"></i></div>` : ""}
        <a class="btn primary block" href="#/day/${cur}/${at}">${at ? L("Continue where you left off", "Continuar de onde parou") : L("Start " + esc(CD.label), "Começar o " + esc(dayLabel(CD)))}</a></div></div>
    ${hasAccess() ? "" : `<a class="card outline freenote" href="#/unlock"><span class="small">${L(`<b>Days 1–${FREE_DAYS} are free.</b> Day ${FREE_DAYS + 1} onward is in the full course.`, `<b>Os dias 1–${FREE_DAYS} são grátis.</b> Do dia ${FREE_DAYS + 1} em diante, é o curso completo.`)}</span><span class="small linkish">${I.lock} ${L("Unlock", "Liberar")}</span></a>`}
    ${[1, 2, 3, 4].map((w) => { const ds = ALL.filter((d) => d.week === w); const done = ds.filter((d) => S.days[d.day]?.done).length;
      return `<details class="week" data-week="${w}" ${weekOpen(CD).has(w) ? "open" : ""}><summary><span class="wk"><span>${L("Week", "Semana")} ${w} · ${weekName(w)}</span><span class="small muted">${done}/${ds.length}</span></span><div class="mbar"><i style="width:${Math.round((done / ds.length) * 100)}%"></i></div></summary>
        <div class="daylist">${ds.map((d) => `<a class="${d.day === cur ? "here" : ""}" href="${needsCode(d.day) ? "#/unlock" : unlocked(d.day) ? `#/day/${d.day}/${resumeAt(d.day)}` : "#/course"}" ${needsCode(d.day) || unlocked(d.day) ? "" : 'aria-disabled="true" style="opacity:.5"'}><b style="width:56px;flex:none;font-size:13px;color:var(--muted)">${esc(dayLabel(d))}</b><span style="flex:1;min-width:0">${esc(titleAfterLabel(d))}${d.day === cur ? `<span class="herepill">${L("You are here", "Você está aqui")}</span>` : ""}</span>${status(d)}</a>`).join("")}</div></details>`; }).join("")}
`;
}
function calendar(view) {
  if (view) calView = view;
  const now = new Date();
  calSel ||= now.toDateString(); // the day whose practice is shown below the calendar (today until another is tapped)
  calMonth ||= new Date(now.getFullYear(), now.getMonth(), 1);
  const map = practiceDays();
  const y = calMonth.getFullYear(), mo = calMonth.getMonth();
  const first = (new Date(y, mo, 1).getDay() + 6) % 7, days = new Date(y, mo + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first; i++) cells.push(`<button class="out" tabindex="-1" aria-hidden="true"></button>`);
  for (let d = 1; d <= days; d++) {
    const k = new Date(y, mo, d).toDateString(), e = map[k];
    const cls = [e?.spoke.length ? "did" : e?.listened.length ? "listened" : "", k === now.toDateString() ? "today" : "", k === calSel ? "sel" : ""].join(" ");
    cells.push(`<button class="${cls}" data-date="${k}" aria-label="${new Date(y, mo, d).toLocaleDateString(L("en-GB", "pt-BR"), { day: "numeric", month: "long" })}${e ? L(": practiced", ": praticou") : ""}">${d}</button>`);
  }
  const monthCount = Object.keys(map).filter((k) => { const t = new Date(k); return t.getFullYear() === y && t.getMonth() === mo; }).length;
  shell(`<div class="pagehead"><h1 style="font-size:28px;padding-top:6px">${calView === "month" ? L("Calendar", "Calendário") : L("Course map", "Mapa do curso")}</h1></div>
    <div class="seg2"><button class="${calView === "course" ? "on" : ""}" data-view="course">${L("Course map", "Mapa do curso")}</button><button class="${calView === "month" ? "on" : ""}" data-view="month">${L("Calendar", "Calendário")}</button></div>
    ${calView === "month" ? `
      <div class="row between"><button class="icon-btn" data-mprev aria-label="${L("Previous month", "Mês anterior")}">${I.back}</button><b>${calMonth.toLocaleDateString(L("en-GB", "pt-BR"), { month: "long", year: "numeric" })}</b><button class="icon-btn" data-mnext aria-label="${L("Next month", "Próximo mês")}" style="transform:rotate(180deg)">${I.back}</button></div>
      <div class="cal">${(isPT() ? ["S", "T", "Q", "Q", "S", "S", "D"] : ["M", "T", "W", "T", "F", "S", "S"]).map((x) => `<span class="dow">${x}</span>`).join("")}${cells.join("")}</div>
      <div class="callegend small muted"><span><i class="sw did"></i>${L("Spoke out loud", "Falou em voz alta")}</span><span><i class="sw listened"></i>${L("Only listened", "Só ouviu")}</span><span><i class="sw today"></i>${L("Today", "Hoje")}</span></div>
      <p class="small muted" style="margin:0">${L(`${monthCount} practice day${monthCount === 1 ? "" : "s"} this month. Tap a day to see what you did.`, `${monthCount} ${monthCount === 1 ? "dia" : "dias"} de prática este mês. Toque num dia para ver o que você fez.`)}</p>
      <div class="card outline small" data-dayinfo></div>`
    : courseMap()}`, { tab: "calendar" });
  app.querySelectorAll("details.week").forEach((d) => d.addEventListener("toggle", () => {
    const open = [...app.querySelectorAll("details.week[open]")].map((x) => +x.dataset.week);
    try { localStorage.setItem("sll.weeksOpen", JSON.stringify(open)); } catch {}
  }));
  app.querySelectorAll("[data-view]").forEach((b) => (b.onclick = () => { calView = b.dataset.view; history.replaceState(null, "", calView === "month" ? "#/calendar" : "#/course"); calendar(); }));
  if (calView === "month") {
    app.querySelector("[data-mprev]").onclick = () => { calMonth = new Date(y, mo - 1, 1); calendar(); };
    app.querySelector("[data-mnext]").onclick = () => { calMonth = new Date(y, mo + 1, 1); calendar(); };
    const showDay = (k) => {
      const e = map[k], when = new Date(k).toLocaleDateString(L("en-GB", "pt-BR"), { weekday: "long", day: "numeric", month: "long" });
      // grouped by kind, one clean row per item (owner: the "Spoke: … / Listened: …" list was hard to read)
      const tag = (on, t) => (on ? `<span class="caltag">${t}</span>` : "");
      const sec = (title, rows) => (rows ? `<div class="calsec"><span class="calsech">${title}</span>${rows}</div>` : "");
      const course = e ? Object.entries(e.course).map(([lab, f]) => `<div class="calrow"><span>${esc(lab)}</span><span class="caltags">${tag(f.spoke, L("Spoke", "Falou"))}${tag(f.listened, L("Listened", "Ouviu"))}</span></div>`).join("") : "";
      const studio = e?.studio.length ? e.studio.map((x) => `<div class="calrow"><span><b>${esc(x.who)}</b> · ${esc(x.what)}</span></div>`).join("") : "";
      const tw = e?.tw ? `<div class="calrow"><span>${L(`${e.tw} practiced`, `${e.tw} praticado${e.tw > 1 ? "s" : ""}`)}</span></div>` : "";
      app.querySelector("[data-dayinfo]").innerHTML = `<b class="calwhen">${esc(when)}</b>${e ? sec(L("Course", "Curso"), course) + sec("Leader Studio", studio) + sec(L("Tongue twisters", "Trava-línguas"), tw) : `<span class="muted">${L("No practice on this day.", "Nenhuma prática neste dia.")}</span>`}`;
    };
    showDay(calSel);
    app.querySelectorAll("[data-date]").forEach((b) => (b.onclick = () => {
      calSel = b.dataset.date;
      app.querySelectorAll(".cal .sel").forEach((x) => x.classList.remove("sel")); b.classList.add("sel"); // the tapped day is marked
      showDay(calSel);
    }));
  }
}

// size of the speech model the learner will download (the accurate one is the default)
const modelMB = () => (S.profile.model === "tiny" ? 40 : 80);
function stepLabel(s) {
  const title = T(s, "title");
  return ({ record: s.role === "cold" ? L("First Take", "Primeira tentativa (sem ensaio)") : s.role === "hot" ? L("Hot Take", "Improviso") : title?.split(/[—:]/)[0].trim() || L("Record", "Gravar"), gym: title || "Mouth Gym", learn: L("Listen & Learn", "Ouça e aprenda"), repeat: L("Speak Drills", "Treino de fala"), roleplay: L("Role-play", "Conversa"), checkpoint: L("Result", "Resultado"), line: "Leader Line", rate: L("Rate yourself", "Avalie-se"), pick: L("Choose your sounds", "Escolha seus sons"), sounds: L("Sound practice", "Prática de sons"), duel: L("Machine Duel", "Duelo com a máquina"), stress: L("Stress drills", "Treino de sílaba tônica"), boss: L("Your stars", "Suas estrelas"), drill: title || L("Speak Drills", "Treino de fala"), listen: title || L("Listen", "Ouvir"), summary: title || L("Your stars", "Suas estrelas"), final: TRV ? L("Your Traveler Score", "Seu Traveler Score") : L("Your Leader Score", "Seu Leader Score") })[s.type] || s.type;
}

function onboarding() {
  shell(`
    <div class="langsw" role="group" aria-label="Idioma / Language"><button type="button" data-lang="pt" aria-pressed="${isPT()}" lang="pt-BR">PT</button><button type="button" data-lang="en" aria-pressed="${!isPT()}" lang="en">EN</button></div>
    <div class="stack" style="gap:8px;padding-top:24px"><span class="label" style="color:var(--accent)">${COURSE_NAMES[COURSE]}</span>
      <h1>${TRV ? L("Travel without freezing in English.", "Viaje sem travar no inglês.") : L("Sound clear. Be seen as a leader.", "Fale com clareza. Seja visto como líder.")}</h1>
      <p class="muted">${L("15–20 minutes a day. You speak out loud, you listen, you compare.", "15–20 minutos por dia. Você fala em voz alta, ouve e compara.")}</p></div>
    <div class="card welcomepitch"><ul class="paylist">
      <li>${L("<b>3 days free</b>, no credit card needed", "<b>3 dias grátis</b>, sem cartão de crédito")}</li>
      <li>${L("Each day: hear the example, record your version, get immediate feedback", "Cada dia: ouça o exemplo, grave sua versão e receba feedback na hora")}</li>
      <li>${TRV ? L("Airport, hotel, restaurant and more, with answers for your kind of trip", "Aeroporto, hotel, restaurante e mais, com respostas para o seu tipo de viagem") : L("Texts and audio from your field, on your phone", "Textos e áudios da sua área, no seu celular")}</li></ul>
      <a class="small" href="${TRV ? "traveler/" : "leader/"}${L("en/", "")}" style="font-weight:600;color:var(--accent);margin-top:4px">${L("See how the course works ›", "Veja como o curso funciona ›")}</a></div>
    <label>${L("Your first name", "Seu primeiro nome")} <input type="text" data-name autocomplete="given-name" placeholder="Ana" value="${esc(S.profile.name)}"></label>
    <label>${L("Your email", "Seu e-mail")} <input type="email" data-email autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="ana@email.com" value="${esc(S.account?.email || "")}"></label>
    <p class="small bad" data-emailhint hidden style="margin-top:-8px">${L("This email looks incomplete. Example: ana@gmail.com", "Esse e-mail parece incompleto. Exemplo: ana@gmail.com")}</p>
    <p class="small muted" style="margin-top:-8px">${L("To save your progress and get it back on any phone.", "Para salvar seu progresso e recuperá-lo em qualquer celular.")}</p>
    <label class="checkrow"><input type="checkbox" data-mkt ${S.account?.marketing ? "checked" : ""}><span>${TRV ? L("Send me weekly English tips for travel (free)", "Quero receber dicas semanais de inglês para viagem (grátis)") : L("Send me weekly English tips for meetings (free)", "Quero receber dicas semanais de inglês para reuniões (grátis)")}</span></label>
    ${syncOn() ? `<div class="stack rankjoin" style="gap:8px"><label class="checkrow"><input type="checkbox" data-rankon ${(S.rank ? S.rank.on : true) ? "checked" : ""}><span>${L("Join the weekly ranking", "Participar do ranking da semana")}</span></label>
      <p class="small muted">${L("Other learners see your nickname. We never show your email or full name.", "Outros alunos veem seu apelido. Nunca mostramos seu e-mail nem seu nome completo.")}</p>
      <label data-rankfield ${(S.rank ? S.rank.on : true) ? "" : "hidden"}>${L("Nickname in the ranking", "Apelido no ranking")} <input type="text" data-rankname maxlength="24" autocomplete="off" placeholder="Ana S." value="${esc(S.rank?.name || "")}"></label>
      <p class="small bad" data-rankmsg hidden></p></div>` : ""}
    <label>${L("Your industry", "Sua área")} <select data-industry><option value="" ${S.profile[IND] ? "" : "selected"} disabled>${L("Choose your industry", "Escolha sua área")}</option>${INDUSTRY_ORDER.map((k) => `<option value="${k}" ${S.profile[IND] === k ? "selected" : ""}>${esc(indName(k))}</option>`).join("")}</select></label>
    <p class="small muted">${TRV ? L("Used to choose the examples and answers for your kind of trip.", "Usada para escolher os exemplos e as respostas para o seu tipo de viagem.") : L("Used to choose reading texts, meetings and questions from your world.", "Usada para escolher textos, reuniões e perguntas do seu mundo.")}</p>
    <div class="card" data-step="mic"><b>${L("1. Allow the microphone", "1. Permita o microfone")}</b><p class="small muted">${L("You'll speak in every session.", "Você vai falar em todas as sessões.")}</p><button class="btn small ghost" data-mic>${L("Test microphone", "Testar o microfone")}</button><div class="result" data-micres></div></div>
    <div class="card" data-step="model"><b>${L("2. Download the speech model (once)", "2. Baixe o modelo de fala (uma vez)")}</b><p class="small muted">${L(`About ${modelMB()} MB. Use Wi-Fi. After this, it works offline and turns your voice into text on your phone.`, `Cerca de ${modelMB()} MB. Use o Wi-Fi. Depois disso, funciona offline e transforma sua voz em texto no próprio celular.`)}</p><button class="btn small ghost" data-model>${L("Download now", "Baixar agora")}</button><div class="result" data-dlbox></div></div>
    <div class="howto" data-ready></div>
    <button class="btn primary block" data-go>${L("Start Day 1", "Começar o Dia 1")}</button>
    <button class="btn ghost block" data-anyway hidden>${L("Continue anyway", "Continuar mesmo assim")}</button>
    <p class="small muted" data-anywaynote hidden style="text-align:center;margin-top:-6px">${L("No microphone or internet right now? You can start now. The phone asks for the microphone the first time you record, and the speech model can be downloaded later in Settings. Until then you can listen and read, but not get your score.", "Sem microfone ou internet agora? Você pode começar mesmo assim. O celular pede o microfone na primeira gravação, e o modelo de fala pode ser baixado depois em Ajustes. Até lá, você pode ouvir e ler, mas não recebe sua nota.")}</p>`, { session: true });
  const q = (s) => app.querySelector(s);
  // Day 1 starts only when the form is filled and steps 1 and 2 are done: the first lesson records
  // and scores the learner's voice, so it needs the microphone and the speech model.
  const todo = () => [
    !q("[data-name]").value.trim() && L("type your first name", "digite seu primeiro nome"),
    !validEmail(q("[data-email]").value) && (q("[data-email]").value.trim() ? L("fix the email address (example: ana@gmail.com)", "corrija o e-mail (exemplo: ana@gmail.com)") : L("type your email", "digite seu e-mail")),
    !q("[data-industry]").value && L("choose your industry", "escolha sua área"),
    !S.profile.micOk && L("test the microphone (step 1)", "teste o microfone (passo 1)"),
    !S.profile.modelReady && L("download the speech model (step 2)", "baixe o modelo de fala (passo 2)"),
  ].filter(Boolean);
  const check = () => {
    const t = todo(), box = q("[data-ready]"), go = q("[data-go]");
    go.disabled = t.length > 0;
    // Only the form is required to continue anyway: steps 1 and 2 can wait (no microphone, offline, on a plane).
    const formOk = q("[data-name]").value.trim() && validEmail(q("[data-email]").value) && q("[data-industry]").value;
    q("[data-anyway]").hidden = q("[data-anywaynote]").hidden = !(t.length && formOk);
    box.className = t.length ? "howto" : "howto ok";
    box.innerHTML = t.length ? `${I.info}<span><b>${L("To start Day 1:", "Para começar o Dia 1:")}</b> ${t.join(", ")}.</span>` : `${I.check}<span>${L("<b>All set.</b> You can start Day 1.", "<b>Tudo pronto.</b> Você já pode começar o Dia 1.")}</span>`;
  };
  // Weekly ranking (optional): the display name starts as "First L." from the name typed above, until edited.
  const rk = q("[data-rankon]"), rn = q("[data-rankname]");
  let rnEdited = !!S.rank?.name;
  const rankChoice = () => {
    if (!rk) return null;
    const name = validRankName(rn.value) || (!rn.value.trim() ? validRankName(defaultRankName(q("[data-name]").value)) : "");
    return { on: rk.checked && !!name, name: name || S.rank?.name || "", at: Date.now() };
  };
  const rankUI = () => {
    if (!rk) return;
    q("[data-rankfield]").hidden = !rk.checked;
    if (rk.checked && !rnEdited) rn.value = defaultRankName(q("[data-name]").value);
    const bad = rk.checked && rn.value.trim() && !validRankName(rn.value);
    const m = q("[data-rankmsg]"); m.hidden = !bad;
    m.textContent = bad ? L("Use 2 to 24 letters, numbers, spaces, dots or hyphens.", "Use de 2 a 24 letras, números, espaços, pontos ou hífens.") : "";
  };
  const keep = () => { S.profile.name = q("[data-name]").value.trim(); S.profile[IND] = q("[data-industry]").value; const em = q("[data-email]").value.trim(); if (em || S.account) setAccount(em, q("[data-mkt]").checked); rankUI(); if (rk && (rk.checked || S.rank)) S.rank = rankChoice(); persist(); check(); }; // kept if the page reloads during the download
  q("[data-name]").oninput = keep; q("[data-industry]").onchange = keep; q("[data-email]").oninput = () => {
    const el = q("[data-email]"), clean = el.value.replace(/\s+/g, ""); // no spaces in an email (phones add them after autocorrect)
    if (clean !== el.value) el.value = clean;
    emailMark();
    keep();
  };
  q("[data-email]").onblur = () => { const el = q("[data-email]"); el.value = el.value.trim().replace(/\.+$/, ""); keep(); emailMark(); };
  // live check: the field turns red (with a hint) as soon as the address doesn't look like an email
  function emailMark() { const el = q("[data-email]"), v = el.value.trim(), bad = !!v && !validEmail(v); el.classList.toggle("invalid", bad); el.setAttribute("aria-invalid", bad); q("[data-emailhint]").hidden = !bad; }
  emailMark(); q("[data-mkt]").onchange = keep;
  if (rk) { rk.onchange = () => { S.rank = rankChoice(); keep(); }; /* kept even when it is the first thing touched */ rn.oninput = () => { rnEdited = !!rn.value.trim(); keep(); }; rankUI(); }
  // PT | EN: save what was typed, then reload in the other language
  app.querySelectorAll("[data-lang]").forEach((b) => (b.onclick = () => { if (b.dataset.lang === (isPT() ? "pt" : "en")) return; keep(); S.profile.lang = b.dataset.lang; persist(); location.reload(); }));
  check();
  // Test results: a coloured box with an icon (green done, red problem, blue working), and the
  // step's card gets a green outline and a tick when it's done.
  const result = (step, kind, html, btnLabel) => {
    const card = q(`[data-step="${step}"]`), box = card.querySelector(".result"), btn = card.querySelector("button");
    box.className = `result ${kind}`;
    box.innerHTML = kind === "busy" ? `<span class="spinner"></span><span>${html}</span>` : `${kind === "ok" ? I.check : I.info}<span>${html}</span>`;
    card.classList.toggle("stepdone", kind === "ok");
    if (btnLabel) btn.textContent = btnLabel;
  };
  const MIC_OK = L("<b>Microphone works.</b>", "<b>O microfone funciona.</b>"), MODEL_OK = L("<b>Speech model ready.</b> It works offline from now on.", "<b>Modelo de fala pronto.</b> A partir de agora, funciona offline.");
  if (S.profile.micOk) result("mic", "ok", MIC_OK, L("Test again", "Testar de novo"));
  if (S.profile.modelReady) result("model", "ok", MODEL_OK, L("Downloaded", "Baixado"));
  if (S.profile.modelReady && q("[data-model]")) q("[data-model]").disabled = true;
  q("[data-mic]").onclick = async () => {
    result("mic", "busy", L("Testing…", "Testando…"));
    try { const r = new Recorder(); await r.start(); setTimeout(() => r.cancel(), 400); S.profile.micOk = true; persist(); result("mic", "ok", MIC_OK, L("Test again", "Testar de novo")); }
    catch { result("mic", "bad", L("<b>Microphone blocked.</b> On iPhone: Settings → Safari → Microphone → Allow (or tap “aA” in the address bar → Website Settings). Then tap Try again.", "<b>Microfone bloqueado.</b> No iPhone: Ajustes → Safari → Microfone → Permitir (ou toque em “aA” na barra de endereço → Ajustes do Site). Depois toque em Tentar de novo."), L("Try again", "Tentar de novo")); }
    check();
  };
  q("[data-model]").onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true;
    result("model", "busy", `<span data-dlprog>${L("Starting download…", "Iniciando o download…")}</span>`);
    try { await warmUp(S.profile.model); S.profile.modelReady = true; persist(); result("model", "ok", MODEL_OK, L("Downloaded", "Baixado")); }
    catch (e) { b.disabled = false; result("model", "bad", L(`<b>Download failed.</b> ${esc(e.message)}. Check your Wi-Fi and tap Try again.`, `<b>O download falhou.</b> ${esc(e.message)}. Confira o Wi-Fi e toque em Tentar de novo.`), L("Try again", "Tentar de novo")); }
    check();
  };
  // Start: saved on the phone first; the online account is made in the background (never waits for the network).
  const start = () => {
    S.profile.name = q("[data-name]").value.trim(); S.profile[IND] = q("[data-industry]").value;
    setAccount(q("[data-email]").value, q("[data-mkt]").checked);
    if (rk && (rk.checked || S.rank)) S.rank = rankChoice(); // sent to the server once the account exists (sync.js)
    S.profile.onboarded = true; persist(); track("welcome_done", true); location.hash = "#/hello";
    try { navigator.storage?.persist?.(); } catch {} // ask the browser not to clear this site's storage
    ensureAccount();
  };
  q("[data-anyway]").onclick = () => { if (q("[data-name]").value.trim() && validEmail(q("[data-email]").value) && q("[data-industry]").value) { track("welcome_skip_steps", true); start(); } else check(); };
  q("[data-go]").onclick = () => { if (todo().length) return check(); start(); };
}
// First win: 10 seconds, one sentence, hear yourself. Also gets the microphone permission and
// starts fetching the speech model, so Day 1 begins without waiting.
function hello() {
  const line = TRV ? TR_HELLO : "Thanks for waiting. Here's where we are.";
  shell(`<div class="stack" style="gap:8px;padding-top:28px"><span class="label" style="color:var(--accent)">${L("Your first 10 seconds", "Seus primeiros 10 segundos")}</span>
      <h1>${L("Say one sentence", "Diga uma frase")}${S.profile.name ? ", " + esc(S.profile.name.split(" ")[0]) : ""}.</h1>
      <p class="muted">${L("Listen, then say it out loud. That's all it takes to start.", "Ouça e depois diga em voz alta. Só isso para começar.")}</p></div>
    <div class="card accent" style="padding:22px"><p class="leaderline">“<span data-hl>${esc(line)}</span>”</p>
      ${voicePlayerHTML(L("Listen", "Ouvir"))}</div>
    <button class="btn primary block" data-say>${I.mic} ${L("Say it", "Falar")}</button>
    <div class="stack" data-hout style="gap:10px"></div>
    <div class="status small muted" data-hmodel></div>
    <a class="btn ghost block" href="#/day/1/0" data-skip>${L("Skip for now", "Pular por enquanto")}</a>`, { session: true });
  const q = (x) => app.querySelector(x);
  wireVoicePlayer(q("[data-vp]"), () => speakHL(q("[data-hl]"), line, { voiceName: S.profile.voice }));
  q("[data-hmodel]").innerHTML = S.profile.modelReady ? "" : `<span class="spinner"></span> <span data-dlprog>${L("Getting the speech model ready in the background (one time)…", "Preparando o modelo de fala em segundo plano (só uma vez)…")}</span>`;
  ensureModel().then((ok) => { const el = document.querySelector("[data-hmodel]"); if (el) el.textContent = ok ? L("Speech model ready. It works offline from now on.", "Modelo de fala pronto. A partir de agora, funciona offline.") : ""; });
  inlineRecord(q("[data-say]"), { max: 10, onBlob: async (blob) => {
    await putClip("hello", blob); addXP(5); sfx("win"); confetti();
    q("[data-hout]").innerHTML = `<div class="card outline"><b>${L("That's your voice. You've started.", "Essa é a sua voz. Você começou.")}</b><p class="small muted">${L("Every day you'll record, listen and compare, and hear yourself get clearer.", "Todo dia você vai gravar, ouvir e comparar, e perceber sua fala ficando mais clara.")}</p>${playerHTML("hello", L("Your first recording", "Sua primeira gravação"))}</div>
      <a class="btn primary block" href="#/day/1/0">${L("Start Day 1", "Começar o Dia 1")}</a>`;
    wirePlayers(q("[data-hout]")); q("[data-skip]").remove(); q("[data-say]").classList.replace("primary", "ghost");
  } });
}

function sessionHeader(day, idx) {
  const D = dayDef(day);
  return `<div class="topbar">
      <a class="icon-btn" href="#/" aria-label="${L("Close session", "Fechar a sessão")}">${I.close}</a>
      <div class="dots" style="grid-template-columns:repeat(${D.steps.length},1fr)">${D.steps.map((_, i) => `<span class="${i < idx ? "done" : i === idx ? "now" : ""}"></span>`).join("")}</div>
      <span class="small muted" style="white-space:nowrap">${idx + 1}/${D.steps.length}</span>
    </div>
    <span class="label">${D.boss ? (D.final ? L("Final Boss", "Boss Final") : L(`Week ${D.week} Boss`, `Boss da Semana ${D.week}`)) : esc(dayLabel(D))} · ${esc(stepLabel(D.steps[idx]))}</span>${idx === gymOptionAt(D) ? gymOption(day) : ""}`;
}
const next = (day, idx) => {
  stopSpeech();
  const D = dayDef(day);
  location.hash = idx + 1 < D.steps.length ? `#/day/${day}/${idx + 1}` : `#/done/${day}`;
};
const continueBtn = (label = L("Continue", "Continuar")) => `<button class="btn primary block" data-next>${label}</button>`;

function session(day, idx, redo = false) {
  curDay = day;
  if (idx === 0) track(`day${day}_start`, true);
  const D = dayDef(day);
  if (!D || !D.steps[idx]) return (location.hash = "#/");
  const step = D.steps[idx];
  const dst = dayState(day); if (!dst.done && dst.at !== idx) { dst.at = idx; persist(); }
  if (step.type !== "learn") ensureModel();
  const fn = { drill: stepDrill, listen: stepListen, summary: stepSummary, final: stepFinal, record: stepRecord, gym: stepGym, learn: stepLearn, repeat: stepRepeat, rate: stepRate, line: stepLine, pick: stepPick, sounds: stepSounds, duel: stepDuel, stress: stepStress, boss: stepBoss, roleplay: stepRoleplay, checkpoint: stepCheckpoint }[step.type];
  fn(day, idx, step);
  if (dst.done && !redo) return reviewMode(day, idx);
  if (app.querySelector("main [data-pages]")?.pager) return stepBar(day, idx); // cards to turn: one bar for the cards and the step
  const nb = app.querySelector("[data-next]");
  if (nb && !nb.onclick) nb.onclick = () => next(day, idx);
}
// A finished day opens read only (owner): everything can be read and heard again, nothing recorded or changed,
// and the bar (stepBar) turns the cards and the steps. (The Boss result's "Redo" links open a step with /redo.)
function reviewMode(day, idx) {
  const D = dayDef(day), main = app.querySelector("main"); if (!main) return;
  main.classList.add("review");
  main.querySelectorAll('input[type="range"], input[type="text"], textarea, [data-ear]').forEach((x) => (x.disabled = true)); // listening options (Slow voice) stay
  const lab = main.querySelector(":scope > .label");
  lab?.insertAdjacentHTML("afterend", `<div class="reviewnote">${I.check} ${L(`${esc(dayLabel(D))} is complete: review only`, `${esc(dayLabel(D))} concluído: só para rever`)}</div>`);
  if (D.steps[idx]?.type === "line" && (S.linesLater || []).includes(day))
    main.querySelector("[data-howto]")?.insertAdjacentHTML("beforebegin", `<a class="btn primary block" href="#/day/${day}/${idx}/redo">${I.mic.replace('stroke="currentColor"', 'stroke="#fff"')} ${L("Say it now: still to do", "Falar agora: ainda falta")}</a>`);
  stepBar(day, idx);
}

// ----- record step (Cold / Hot / read) -----
// Fill an example: {name}/{role}/{company} from the profile, [hints] become blanks to say out loud.
// Example texts: {name}/{role}/{company} come from the profile; [hints] are blanks the learner fills in.
// Edits are saved per example, so the learner only reads when recording.
const fillsFor = (key) => ((S.fills ||= {})[key] ||= {});
// The phone's keyboard starts every blank with a capital ("my job is To show…"). In the middle of
// a sentence, a first word that is an everyday word (the, to, we, planning…) goes back to lower case.
const LOWER_START = /^(The|A|An|To|We|Our|My|In|On|For|With|By|At|Of|And|It|This|That|These|Those|They|He|She|Is|Are|Was|Were|Some|All|Many|New|More|Their|His|Her|Your|From|When|How|What)$/;
function fixFill(v, before) {
  v = String(v || "").replace(/\s+/g, " ").trim();
  if (!v) return v;
  const mid = before.trim() && !/[.!?]["”']?\s*$/.test(before);
  const w = v.split(" ")[0];
  if (mid && (LOWER_START.test(w) || /^[A-Z][a-z]+(ing|ed)$/.test(w))) v = v[0].toLowerCase() + v.slice(1);
  return v;
}
// Examples are fixed (no editing): every blank shows and says its example, so the whole text is
// pre-recorded in the course voice. {name}/{role}/{company} are the example person (PROFILE_EX).
// Length of an example as the learner sees it: words, and the time to say it at a calm 130 words a minute
const exWords = (t) => (exampleHTML(t).replace(/<[^>]+>/g, " ").match(/[\p{L}\p{N}][\p{L}\p{N}'’.,%-]*/gu) || []).length;
const exTime = (t) => { const sec = Math.round((exWords(t) / 130) * 60 / 5) * 5; return sec < 60 ? `${sec} s` : `${Math.floor(sec / 60)} min${sec % 60 ? ` ${sec % 60} s` : ""}`; };
// What the Mouth Gym voice says, as shown on screen (pause marks removed)
// A line with pause marks, as the learner sees it: [P] a long pause sign, [p] a short one (CSS only, so the word highlight
// ignores it), [w:ms] nothing
const pauseHTML = (t) => esc(t).replace(/\s*\[w:\d+\]\s*/g, " ").replace(/\s*\[(p|P)\]\s*/g, (m, k) => ` <span class="pmark${k === "P" ? " long" : ""}" role="img" aria-label="${L("pause", "pausa")}"></span> `).trim();
const gymText = (t) => t.replace(/\s*\[(?:p|P|w:\d+)\]\s*/g, " ").replace(/\s+([.,])/g, "$1").trim();
function exampleHTML(t) {
  return t.split(/(\{name\}|\{role\}|\{company\}|\[[^\]]+\])/).map((part) => {
    const k = part.match(/^\{(\w+)\}$/);
    if (k) return esc(PROFILE_EX[k[1]] || "");
    const h = part.match(/^\[(.+)\]$/);
    if (h) {
      if (isPauseMark(h[1])) return "";
      const { hint, ex } = blankOf(h[1]);
      if (isMarker(hint)) return `<span class="muted">(${esc(hint.replace(/\.$/, ""))}…)</span>`;
      return esc(ex || hint);
    }
    return esc(part);
  }).join("");
}
// Keywords view of a guide: the opening words of each sentence and the learner's own words,
// so they speak from notes instead of reading a script.
function keywordsHTML(t, key = "") {
  const prof = {}, fills = {}; // fixed examples
  let b = -1, before = "";
  const segs = [];
  t.split(/(\{name\}|\{role\}|\{company\}|\[[^\]]+\])/).forEach((part) => {
    const k = part.match(/^\{(\w+)\}$/), h = part.match(/^\[(.+)\]$/);
    if (k) { segs.push(prof[k[1]] ? { fill: prof[k[1]] } : { blank: PROFILE_EX[k[1]] || k[1] }); }
    else if (h) { b++; const { hint, ex } = blankOf(h[1]); if (!isMarker(hint)) { const v = fixFill(fills[b], before); segs.push(v ? { fill: v } : { blank: ex || hint }); } }
    else { before = part; (part.match(/[^.!?]+[.!?]*\s*|[.!?]+\s*/g) || []).forEach((x) => { if (x.trim()) segs.push({ text: x.trim() }); if (/[.!?]\s*$/.test(x)) segs.push({ brk: true }); }); }
  });
  const lines = [[]];
  segs.forEach((x) => (x.brk ? lines.push([]) : lines[lines.length - 1].push(x)));
  return `<ol class="kwlist">${lines.filter((l) => l.length).map((l) => {
    const first = l.find((x) => x.text), start = first ? first.text.split(/\s+/).slice(0, 3).join(" ").replace(/[,.;:]$/, "") : "";
    const keys = l.filter((x) => x.fill || x.blank).map((x) => (x.fill ? `<span class="filled">${esc(x.fill)}</span>` : `<mark class="blank">${esc(x.blank)}</mark>`)).join(" ");
    return `<li>${l[0].text ? `<b>${esc(start)}…</b> ` : ""}${keys}</li>`;
  }).join("")}</ol>`;
}
// Karaoke: highlight, word by word, the text being read aloud. `box` is the scrolling text box,
// `text` what is spoken. Returns the onWord callback to pass to speak().
const normWord = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
function karaoke(box, text, from = null) {
  const host = box.querySelector(".example, .script") || box;
  // wrap every word of the text in a span (keeping the green "filled" spans around them)
  if (!host.querySelector(".kw")) {
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT), nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((n) => {
      if (!n.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) frag.append(part);
        else { const sp = document.createElement("span"); sp.className = "kw"; sp.textContent = part; frag.append(sp); }
      });
      n.replaceWith(frag);
    });
  }
  const els = [...host.querySelectorAll(".kw")];
  // match spoken words to words on screen (blanks that are not filled in are on screen but not spoken)
  const map = []; let j = 0;
  if (from) { const f = from.querySelector(".kw") || (from.classList?.contains("kw") ? from : null); const fi = els.indexOf(f); if (fi > 0) j = fi; }
  for (const w of spokenWords(text)) {
    const nw = normWord(w); let hit = -1;
    for (let k = j; k < Math.min(els.length, j + 12); k++) if (normWord(els[k].textContent) === nw) { hit = k; break; }
    if (hit < 0 && !nw) hit = -1;
    if (hit >= 0) j = hit + 1;
    map.push(hit);
  }
  box.classList.add("kara");
  // Phrases: the highlight is one connected band over the phrase being read (up to a comma or
  // full stop, max 7 words); a darker fill sweeps through it as the words are said.
  const ph = []; let pid = 0, cnt = 0;
  els.forEach((e, n) => {
    ph[n] = pid; cnt++;
    if (/[,.;:!?—–]["'”’)]*$/.test(e.textContent) || cnt >= 7) { pid++; cnt = 0; }
  });
  let layer = box.querySelector(":scope > .klayer");
  if (!layer) { layer = document.createElement("div"); layer.className = "klayer"; layer.setAttribute("aria-hidden", "true"); box.prepend(layer); }
  // one rectangle per line of a run of words, relative to the box
  const lines = (from, to) => {
    const rg = document.createRange(); rg.setStartBefore(els[from]); rg.setEndAfter(els[to]);
    // measure from the layer itself: for text that wraps, the box's outline starts at the
    // leftmost line, but the layer is anchored where the first line starts
    const b = layer.getBoundingClientRect(), out = [];
    for (const r of rg.getClientRects()) {
      if (r.width < 1) continue;
      const cy = r.top + r.height / 2, L = out.find((l) => Math.abs(l.cy - cy) < 8);
      const x1 = r.left - b.left, x2 = r.right - b.left, y1 = r.top - b.top, y2 = r.bottom - b.top;
      if (L) { L.x1 = Math.min(L.x1, x1); L.x2 = Math.max(L.x2, x2); L.y1 = Math.min(L.y1, y1); L.y2 = Math.max(L.y2, y2); }
      else out.push({ cy, x1, x2, y1, y2 });
    }
    return out;
  };
  let cur = -1, curP = -1, band = null;
  const keepInView = (el) => {
    const b = box.getBoundingClientRect(), r = el.getBoundingClientRect(), top = r.top - b.top;
    if (top < 8 || top + r.height > box.clientHeight - 8) box.scrollTo({ top: box.scrollTop + top - box.clientHeight / 3, behavior: "smooth" });
  };
  const fadeOut = (g) => { if (!g) return; g.classList.remove("in"); setTimeout(() => g.remove(), 450); };
  return (i) => {
    if (!box.isConnected) return;
    if (i < 0) { box.classList.remove("playing"); fadeOut(band); band = null; els.forEach((e) => e.classList.remove("lit")); cur = curP = -1; return; }
    const k = map[i];
    if (k == null || k < 0 || k === cur) return;
    box.classList.add("playing");
    const p = ph[k];
    const first = ph.indexOf(p), last = ph.lastIndexOf(p);
    if (p !== curP) {
      fadeOut(band);
      const old = els.filter((e) => e.classList.contains("lit"));
      setTimeout(() => old.forEach((e) => { if (ph[els.indexOf(e)] !== curP) e.classList.remove("lit"); }), 120);
      band = document.createElement("div"); band.className = "kband";
      band.innerHTML = lines(first, last).map((l) => `<div class="kline" style="left:${l.x1 - 4}px;top:${l.y1 - 1}px;width:${l.x2 - l.x1 + 8}px;height:${l.y2 - l.y1 + 2}px"><i></i></div>`).join("");
      layer.append(band); void band.offsetWidth; band.classList.add("in");
      curP = p; keepInView(els[first]);
    }
    // the fill reaches the end of the word being said now, line by line
    const said = lines(first, k), parts = band.querySelectorAll(".kline");
    parts.forEach((ln, n) => {
      const top = parseFloat(ln.style.top), w = parseFloat(ln.style.width);
      const s = said.find((l) => Math.abs(l.y1 - 1 - top) < 8);
      const lastSaid = said.length && Math.abs(said[said.length - 1].y1 - 1 - top) < 8;
      const prior = !s && said.some((l) => l.y1 - 1 < top - 8) ? 0 : null;
      const width = s ? (lastSaid ? s.x2 - s.x1 + 8 : w) : said.length && said[said.length - 1].y1 - 1 > top + 8 ? w : 0;
      ln.firstChild.style.width = Math.min(w, width) + "px";
    });
    // words inside the coloured fill turn white (only while their phrase is being read)
    for (let n = first; n <= last; n++) els[n].classList.toggle("lit", n <= k);
    keepInView(els[k]);
    cur = k;
  };
}
// Speak a text and light up its words on screen (the same highlight everywhere in the app).
// `el` is the element that shows the text; `from` (optional) is where in it the spoken part starts.
// While the voice is being made, the text box shows "Converting to audio…" with a percentage.
function speakHL(el, text, opts = {}, from = null) {
  const hl = el && el.isConnected ? karaoke(el, text, from) : null;
  const user = opts.onWord, userPrep = opts.onPrepare;
  const box = el?.closest?.("[data-readbox], .textbox, .card, .item") || el;
  let ov = null, pct = "";
  const showOv = () => {
    if (ov || !box?.isConnected) return;
    ov = document.createElement("div"); ov.className = "gover"; ov.setAttribute("role", "status");
    ov.innerHTML = `<span class="spinner"></span><b>${L("Converting to audio…", "Convertendo em áudio…")}</b><span class="small" data-ovpct>${pct}</span>`;
    box.classList.add("hasover"); box.append(ov);
  };
  const hideOv = () => { clearTimeout(ovT); ov?.remove(); ov = null; box?.classList.remove("hasover"); speechListeners.delete(lis); };
  const ovT = setTimeout(showOv, 450); // quick ones (already made) never flash it
  let seen = false;
  const lis = (st) => { if (st === "loading" && !seen) { seen = true; return; } if (st !== "loading") hideOv(); };
  speechListeners.add(lis);
  return speak(text, { ...opts,
    onPrepare: (d, t) => { pct = Math.round((d / t) * 100) + "%"; const x = ov?.querySelector("[data-ovpct]"); if (x) x.textContent = pct; try { userPrep && userPrep(d, t); } catch {} },
    onWord: (i) => { try { hl && hl(i); } catch {} user && user(i); } }).finally(hideOv);
}
function exampleSpeech(t, key = "") {
  const prof = {}, fills = {}; // fixed examples: exactly what was pre-recorded
  let b = -1;
  return t.replace(/\{(\w+)\}|\[([^\]]+)\]/g, (m, k, inner, off) => {
    if (k) return prof[k] || PROFILE_EX[k] || "[p]";
    if (isPauseMark(inner)) return m;
    b++; const { hint, ex } = blankOf(inner);
    if (isMarker(hint)) return "[P]";
    return fixFill(fills[b], t.slice(0, off).replace(/\[[^\]]+\]|\{\w+\}/g, "x")) || ex || "[p]"; // the example until the learner changes it
  });
}
function wireBlanks(root, key, onChange) {
  root.querySelectorAll(".eblank").forEach((el) => {
    const ex = el.dataset.ex || "";
    const save = () => {
      let v = el.textContent.replace(/\s+/g, " ").trim();
      if (v === ex) v = ""; // the example itself: keep it as the example (it plays in the recorded voice)
      el.classList.toggle("dflt", !v && !!ex);
      if (el.dataset.prof) S.profile[el.dataset.prof] = v;
      else if (v) fillsFor(key)[el.dataset.bk] = v;
      else delete fillsFor(key)[el.dataset.bk];
      persist(); onChange && onChange();
    };
    // "empty" also when the phone leaves a stray line break behind after deleting
    const isEmpty = () => !el.textContent.replace(/\u200B/g, "").trim();
    const tidy = () => { if (isEmpty() && el.childNodes.length) el.textContent = ""; };
    tidy();
    el.addEventListener("focus", () => {
      tidy();
      // an example: select it all, so typing replaces it
      if (el.classList.contains("dflt")) {
        const selAll = () => { if (document.activeElement !== el || el.textContent.trim() !== ex) return; try { const r = document.createRange(); r.selectNodeContents(el); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); } catch {} };
        selAll(); setTimeout(selAll, 0); // again after the tap places the cursor (phones), unless typing started
      }
      if (isEmpty()) {
        el.classList.add("boxed");
        // put the cursor inside the blank (some phones leave it outside an empty one)
        try { const r = document.createRange(); r.selectNodeContents(el); r.collapse(true); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); } catch {}
      }
    });
    el.addEventListener("input", () => { if (isEmpty()) tidy(); });
    el.addEventListener("input", save);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); el.blur(); } });
    el.addEventListener("paste", (e) => { e.preventDefault(); document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text").replace(/\s+/g, " ")); });
    el.addEventListener("blur", () => { tidy(); el.classList.remove("boxed"); if (isEmpty() && ex) { el.textContent = ex; save(); } });
  });
}

function examplesSheet(day, P, onPick, start = 0) {
  const ex = P.examples || [];
  const keyOf = (i) => `d${day}e${i}`;
  openSheet(L("Ready-to-use examples", "Exemplos prontos"), `
    <span class="label">${L("Follow the frame", "Siga o roteiro")}</span><ol class="frame">${T(P, "frame").map((f, i) => `<li><span class="n">${i + 1}</span>${esc(f.replace(/\s*[↘↗]\s*/g, " ").trim())}</li>`).join("")}</ol>
    ${P.wordBank ? `<div class="chips">${P.wordBank.map((w) => `<span class="chip">${esc(w)}</span>`).join("")}</div>` : ""}
    <div data-pages data-start="${start}">${ex.map((t, i) => `<div class="card accent"><b>${esc(tok(T(P, "suggestions")?.[i] || L("Example ", "Exemplo ") + (i + 1)))}</b>
      <p class="example" data-ex="${i}">${exampleHTML(t)}</p>
      <div class="btnrow"><button class="btn small ghost" style="background:#fff" data-exlisten="${i}">${I.speaker} ${L("Listen", "Ouvir")}</button><button class="btn small primary" data-exuse="${i}">${L("Use as my guide", "Usar como guia")}</button></div></div>`).join("")}</div>`,
    (sh, close) => {
      sheetPager(sh, close);
      sh.querySelectorAll("[data-exlisten]").forEach((b) => (b.onclick = () => { const i = +b.dataset.exlisten; speakHL(sh.querySelector(`[data-ex="${i}"]`), exampleSpeech(ex[i], keyOf(i)), { voiceName: S.profile.voice, long: true }); }));
      sh.querySelectorAll("[data-exuse]").forEach((b) => (b.onclick = () => { close(); onPick(+b.dataset.exuse); }));
    });
}

// Pick a card (topic) for a step; "sameCardAs" reuses the card of another role in this session.
function cardFor(day, step, fresh = false) {
  const ds = dayState(day); ds.cards ||= {};
  const deckList = deck(step.cards);
  if (step.sameCardAs && ds.cards[step.sameCardAs] && !fresh) return (ds.cards[step.role] = ds.cards[step.sameCardAs]);
  if (!ds.cards[step.role] || fresh) { const used = Object.values(ds.cards); const pool = deckList.filter((c) => !used.includes(c)); ds.cards[step.role] = (pool.length ? pool : deckList)[Math.floor(Math.random() * (pool.length || deckList.length))]; persist(); }
  return ds.cards[step.role];
}
function questionFor(day, step) {
  const ds = dayState(day); ds.seed ??= Math.floor(Math.random() * 100); persist();
  const qs = deck(step.ask);
  return qs[(ds.seed + step.askIndex * 3) % qs.length];
}
function directorVoice() { return "@alt1"; } // a different voice from the coach (natural or device)
const DOJO_HINT = `<p class="small muted">${L("Tip: when someone interrupts, say", "Dica: quando alguém interromper, diga")} <b>“Let me finish this point, and then I'd love your view.”</b> ${L("Keep your volume, don't speed up.", "Mantenha o volume, não acelere.")}</p>`;

// Whisper writes things like [BLANK_AUDIO] or (silence) when it hears nothing.
const cleanText = (t) => (t || "").replace(/\[[^\]]*\]|\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
const NO_VOICE = `<div class="alert">${L("<b>We couldn't hear you.</b> Check that the microphone is allowed and not muted, hold the phone a little closer, and speak at a normal volume. Then tap the microphone and try again.", "<b>Não conseguimos ouvir você.</b> Confira se o microfone está permitido e fora do mudo, aproxime um pouco o celular e fale num volume normal. Depois toque no microfone e tente de novo.")}</div>`;
// a quick "Thanks for waiting." is only about 0.7 s of speech, so the floor must stay low; an empty transcript catches silence
const noVoice = (r) => !!r.sound && (r.sound.speakSeconds < 0.3 || (!r.error && words(r.text).length === 0));

function stepRecord(day, idx, step) {
  const D = dayDef(day), P = D.prompt;
  const script = step.mode === "read" ? scriptFor(step.script) : "";
  const coldIdx = D.steps.findIndex((s) => s.role === "cold");
  const isHot = step.role === "hot";
  const card = step.cards ? cardFor(day, step) : null;
  const question = step.ask ? questionFor(day, step) : null;
  const promptText = step.promptText ? TEXTS[step.promptText] : P.text;
  const listenStep = step.replayListen ? D.steps.find((x) => x.type === "listen") : null;
  const hasExamples = readsExample(step, P);
  const ds = dayState(day);
  // Hot Take after a First Take: the same example (or none), locked, so the before and after compare the same text
  const coldDone = isHot && coldIdx >= 0 ? ds.steps[coldIdx] : null;
  const lockGuide = !!(hasExamples && coldDone && coldDone.guide != null);
  if (lockGuide) { const g = coldDone.guide >= 0 ? coldDone.guide : null; if (ds.guide !== g) { ds.guide = g; persist(); } }
  // With ready-made answers the learner reads one of them (no free text): the Hot Take then says the same text, so the
  // before and after compare like with like. Until one is chosen, the answers are shown and the recorder waits.
  const needPick = !!(hasExamples && ds.guide == null && !lockGuide);
  shell(`${sessionHeader(day, idx)}
    <h2>${esc(T(step, "title"))}</h2>
    ${step.note ? `<p class="small muted">${esc(T(step, "note"))}</p>` : ""}
    ${question ? `<div class="card" style="background:var(--ink);color:#fff"><span class="label" style="color:color-mix(in srgb, var(--accent) 40%, #fff)">${L("The Director asks", "O Diretor pergunta")}</span><h3 style="font-size:19px;line-height:1.3" data-qtext>“${esc(question)}”</h3>
        <button class="btn small" style="align-self:flex-start;background:#1F2338;color:#fff" data-ask>${I.speaker} ${L("Hear the question", "Ouvir a pergunta")}</button></div>` : ""}
    ${card ? `<div class="card accent"><div class="row between"><span class="label">${L("Your card", "Seu cartão")}</span>${step.sameCardAs ? "" : `<button class="btn small ghost" style="background:#fff" data-newcard>${L("New card", "Novo cartão")}</button>`}</div><h3 style="font-size:18px" data-card>${esc(card)}</h3></div>` : ""}
    ${step.mode === "read"
      ? `<div class="textbox" data-readbox data-selfui><p class="script" data-script>${(script.match(/[^.!?]+[.!?]+/g) || [script]).map((t, i) => `<span class="sent" role="button" tabindex="0" data-sent="${i}">${esc(t.trim())}</span>`).join(" ")}</p></div>
         ${voicePlayerHTML(L("Hear the text", "Ouvir o texto"))}
         <div class="btnrow readopts" style="align-items:center"><label class="toggle small"><input type="checkbox" data-slowmodel> ${L("Slow voice", "Voz lenta")}</label><span class="small muted" data-senthint>${L("Tap a sentence to hear only that one.", "Toque numa frase para ouvir só ela.")}</span></div>`
      : question || hasExamples ? "" : `<div class="card"><span class="label">${L("Your prompt", "Sua pergunta")}</span><p style="font-weight:600" data-prompt>${esc(promptText)}</p>${isPT() && (step.promptText ? step.promptText_pt : P.text_pt) ? `<p class="gloss" lang="pt-BR">${esc(step.promptText ? step.promptText_pt : P.text_pt)}</p>` : ""}${P.starter && !card ? `<p class="small muted">${L("Starter", "Para começar")}: “${esc(P.starter)}”</p>` : ""}</div>`}
    ${hasExamples ? `${ds.guide != null ? `<div class="guidecard" data-guidecard>
        <div class="guidehead"><span class="label">${ds.guide != null && T(P, "suggestions")?.[ds.guide] ? esc(tok(T(P, "suggestions")[ds.guide])) : L("Your guide", "Seu guia")}</span>
          <div class="gactions"><button class="gbtn" data-kwview aria-pressed="${ds.kw ? "true" : "false"}">${ds.kw ? L("Full text", "Texto") : L("Keywords", "Tópicos")}</button>${lockGuide ? "" : `<button class="gbtn" data-editguide>${I.pen} ${L("Change", "Trocar")}</button>`}</div></div>
        <div class="gtextwrap"><div class="textbox" data-guide></div>
          <div class="gover" data-gover hidden><span class="spinner"></span><b>${L("Converting to audio…", "Convertendo em áudio…")}</b><span class="small" data-goverpct></span></div></div>
        <div class="gplayer" data-selfui>
          <button class="gplay" data-guidelisten aria-label="${L("Listen to your guide", "Ouvir seu guia")}">${I.play}</button>
          <div class="gmeta"><b data-gstate>${L("Listen to your guide", "Ouvir seu guia")}</b><div class="gprog"><i data-gprog></i></div>${SKIP_CHIPS.replace("data-pzspeed", "data-gspeed")}</div>
          <button class="gstop" data-gstop aria-label="${L("Stop", "Parar")}" hidden><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2"/></svg></button>
        </div></div>` : ""}
      ${needPick ? `<div class="pick3" data-pick3>
        <p class="pickhint" data-howto>${L("Choose a situation, then record it. In the Hot Take you'll say the same text again.", "Escolha uma situação e depois grave. No Improviso você vai dizer o mesmo texto de novo.")}</p>
        <div class="pickdots" role="tablist" aria-label="${L("Answers", "Respostas")}">${P.examples.map((t, i) => `<span class="pickcol"><button type="button" role="tab" class="pickdot${i === (ds.peek ?? 0) ? " on" : ""}" aria-selected="${i === (ds.peek ?? 0)}" data-peek="${i}" aria-label="${L(`Example ${i + 1}, ${exWords(t)} words`, `Exemplo ${i + 1}, ${exWords(t)} palavras`)}"><span>${i + 1}</span></button><span class="pickwords">${L(`${exWords(t)} words`, `${exWords(t)} palavras`)}</span></span>`).join("")}</div>
        ${P.examples.map((t, i) => `<div class="pickcard" data-pickcard="${i}"${i === (ds.peek ?? 0) ? "" : " hidden"}>
          <span class="picktitle">${esc(tok(T(P, "suggestions")?.[i] || L("Answer ", "Resposta ") + (i + 1)))}</span>
          <span class="pickmeta">${L(`${exWords(t)} words · about ${exTime(t)} to say`, `${exWords(t)} palavras · cerca de ${exTime(t)} para falar`)}</span>
          <p class="example" data-exin="${i}">${exampleHTML(t)}</p>
          <div class="pickactions" data-pausebelow><button class="btn small ghost" data-exinlisten="${i}">${I.speaker} ${L("Listen", "Ouvir")}</button><button class="btn primary" data-exinuse="${i}">${L("Use this example", "Usar este exemplo")}</button></div></div>`).join("")}</div>` : ""}` : ""}
    ${listenStep ? `<button class="btn small ghost" style="align-self:flex-start" data-replay>${I.speaker} ${L("Replay the meeting", "Ouvir a reunião de novo")}</button>` : ""}
    ${isHot && !(hasExamples && ds.guide != null) ? `<p class="small muted">${lockGuide ? (ds.guide != null ? L("Same text as your First Take, so you can compare before and after. Today's skill:", "Mesmo texto da sua primeira tentativa, para comparar o antes e o depois. Habilidade de hoje:") : L("Same prompt as your First Take, in your own words again, so you can compare before and after. Today's skill:", "Mesmo tema da sua primeira tentativa, de novo com suas palavras, para comparar o antes e o depois. Habilidade de hoje:")) : L("Same prompt as your First Take. Today's skill:", "Mesmo tema da sua primeira tentativa. Habilidade de hoje:")} <b>${esc(T(D, "summary"))}</b></p>` : ""}
    ${step.interrupt ? DOJO_HINT : ""}
    ${step.prep ? `<button class="btn small ghost" data-prep>${L(`Take ${step.prep} seconds to think`, `Pense por ${step.prep} segundos`)}</button>` : ""}
    <div data-recbox></div><div class="status" data-status></div><div class="stack" data-out style="gap:12px"></div>`, { session: true });
  const q = (sel) => app.querySelector(sel);
  const slowModel = () => !!q("[data-slowmodel]")?.checked;
  const sents = script.match(/[^.!?]+[.!?]+/g) || [script];
  const hint = q("[data-senthint]");
  const unselect = () => { app.querySelectorAll(".sent.on").forEach((x) => x.classList.remove("on")); if (hint) hint.textContent = L("Tap a sentence to hear only that one.", "Toque numa frase para ouvir só ela."); };
  if (step.mode === "read") {
    wireVoicePlayer(q("[data-vp]"), () => { unselect(); speakHL(q("[data-readbox]"), script, { slow: slowModel(), voiceName: S.profile.voice, long: true }); });
    setTimeout(() => { if (q("[data-readbox]")?.isConnected && !isSpeaking()) prepareSpeech(script, { voiceName: S.profile.voice }); }, 800);
  }
  app.querySelectorAll("[data-sent]").forEach((el) => {
    const go = () => {
      // tapping the selected sentence again unselects it: Play then reads the whole text
      if (el.classList.contains("on")) { unselect(); stopSpeech(); return; }
      unselect(); el.classList.add("on");
      if (hint) hint.textContent = L("Tap it again (or press Play) for the whole text.", "Toque de novo (ou no Play) para ouvir o texto todo.");
      q("[data-vp]")?.dispatchEvent(new Event("vp-claim"));
      speakHL(q("[data-readbox]"), sents[+el.dataset.sent].trim(), { slow: slowModel(), voiceName: S.profile.voice, long: true }, el);
    };
    el.onclick = go; el.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go());
  });
  const showGuide = () => { const g = q("[data-guide]"); if (!g || ds.guide == null || !P.examples?.[ds.guide]) return; g.hidden = false; g.innerHTML = ds.kw ? keywordsHTML(P.examples[ds.guide], `d${day}e${ds.guide}`) + `<p class="small muted" style="margin-top:8px">${L("Speak from these notes. Don't read: look up and talk.", "Fale a partir destas notas. Não leia: olhe para a frente e fale.")}</p>` : `<p class="example">${exampleHTML(P.examples[ds.guide], { key: `d${day}e${ds.guide}` })}</p>`; };
  showGuide();
  app.querySelectorAll("[data-peek]").forEach((b) => (b.onclick = () => {
    stopSpeech(); ds.peek = +b.dataset.peek;
    app.querySelectorAll("[data-peek]").forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", on); });
    app.querySelectorAll("[data-pickcard]").forEach((c) => (c.hidden = +c.dataset.pickcard !== ds.peek));
  }));
  app.querySelectorAll("[data-exinlisten]").forEach((b) => (b.onclick = () => { const i = +b.dataset.exinlisten; speakHL(q(`[data-exin="${i}"]`), exampleSpeech(P.examples[i], `d${day}e${i}`), { voiceName: S.profile.voice, long: true }); }));
  app.querySelectorAll("[data-exinuse]").forEach((b) => (b.onclick = () => { stopSpeech(); ds.guide = +b.dataset.exinuse; persist(); stepRecord(day, idx, step); }));
  if (q("[data-examples]")) q("[data-examples]").onclick = () => examplesSheet(day, P, (i) => { ds.guide = i; persist(); stepRecord(day, idx, step); });
  if (q("[data-editguide]")) q("[data-editguide]").onclick = () => { stopSpeech(); ds.peek = ds.guide; ds.guide = null; persist(); stepRecord(day, idx, step); }; // back to the 1 · 2 · 3 choice
  // Guide player: one round button plays / pauses / resumes; speed and stop sit beside it.
  const gp = q("[data-guidecard]");
  if (gp) {
    let guideOn = false;
    const play = gp.querySelector("[data-guidelisten]"), gst = gp.querySelector("[data-gstate]"), prog = gp.querySelector("[data-gprog]"), stopB = gp.querySelector("[data-gstop]");
    const PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
    const show = (st) => {
      if (!gp.isConnected) return speechListeners.delete(show);
      const on = guideOn && st !== "idle";
      gp.dataset.state = on ? st : "idle";
      const inner = gp.querySelector(".gplayer"); if (inner) inner.dataset.state = gp.dataset.state; // unlocks −10s / +10s while playing
      play.innerHTML = on && st === "loading" ? '<span class="spinner"></span>' : on && st === "playing" ? PAUSE : I.play;
      play.setAttribute("aria-label", on && st === "playing" ? L("Pause", "Pausar") : on && st === "paused" ? L("Continue", "Continuar") : L("Listen to your guide", "Ouvir seu guia"));
      gst.textContent = !on ? L("Listen to your guide", "Ouvir seu guia") : st === "loading" ? L("Converting…", "Convertendo…") : st === "paused" ? L("Paused", "Pausado") : L("Playing your guide", "Tocando seu guia");
      const over = gp.querySelector("[data-gover]");
      over.hidden = !(on && st === "loading"); if (over.hidden) gp.querySelector("[data-goverpct]").textContent = "";
      stopB.hidden = !on;
    };
    speechListeners.add(show);
    play.onclick = () => {
      if (guideOn && isSpeaking()) return isPaused() ? resumeSpeech() : pauseSpeech();
      const text = exampleSpeech(P.examples[ds.guide], `d${day}e${ds.guide}`);
      const hl = ds.kw ? () => {} : karaoke(q("[data-guide]"), text), total = spokenWords(text).length || 1;
      guideOn = true; prog.style.width = "0%"; show("loading");
      speak(text, { voiceName: S.profile.voice, long: true,
        onPrepare: (d, t) => { if (guideOn && d < t) { const pc = Math.round((d / t) * 100) + "%"; gst.textContent = `${L("Converting…", "Convertendo…")} ${pc}`; gp.querySelector("[data-goverpct]").textContent = pc; } },
        onWord: (i) => {
        if (i < 0) { guideOn = false; prog.style.width = "0%"; show("idle"); } else prog.style.width = ((i + 1) / total) * 100 + "%";
        hl(i);
      } });
    };
    stopB.onclick = () => { linesToken++; stopSpeech(); };
    // get the guide ready in the natural voice in the background, so Listen starts at once
    setTimeout(() => { if (gp.isConnected) prepareSpeech(exampleSpeech(P.examples[ds.guide], `d${day}e${ds.guide}`), { voiceName: S.profile.voice }); }, 800);
    gp.querySelector("[data-gspeed]").onclick = (e) => nextSpeed(e.currentTarget);
  }
  if (q("[data-kwview]")) q("[data-kwview]").onclick = () => { stopSpeech(); ds.kw = !ds.kw; persist(); stepRecord(day, idx, step); };
  if (q("[data-noguide]")) q("[data-noguide]").onclick = () => { ds.guide = null; persist(); stepRecord(day, idx, step); };
  if (q("[data-ask]")) q("[data-ask]").onclick = () => speakHL(q("[data-qtext]"), question, { voiceName: directorVoice() });
  if (q("[data-newcard]")) q("[data-newcard]").onclick = () => { q("[data-card]").textContent = cardFor(day, step, true); };
  if (q("[data-replay]")) q("[data-replay]").onclick = () => playLines(linesOf(listenStep));
  if (q("[data-prep]")) q("[data-prep]").onclick = (e) => {
    let t = step.prep; const btn = e.currentTarget; btn.disabled = true;
    const tick = () => { btn.textContent = t > 0 ? `${L("Thinking…", "Pensando…")} ${t}` : L("Now tap the microphone", "Agora toque no microfone"); if (t-- > 0) setTimeout(tick, 1000); };
    tick();
  };

  const prev = ds.steps[idx];
  if (prev?.metrics) showResult(prev, true);

  let interrupted = false;
  if (needPick) return;
  mountRecorder(q("[data-recbox]"), {
    max: step.seconds, target: step.target || 0, label: step.mode === "read" ? L("Tap and read aloud", "Toque e leia em voz alta") : L("Tap and speak", "Toque e fale"),
    echo: !!step.interrupt, // the app speaks during this take: keep the browser's echo cancellation on
    onCancel: () => { interrupted = false; },
    onTick: step.interrupt ? (t) => { if (!interrupted && t >= step.interrupt.at) { interrupted = true; const l = step.interrupt.lines; speak(l[Math.floor(Math.random() * l.length)], { voiceName: directorVoice() }); } } : null,
    onBlob: async (blob, secs) => {
      // saved before anything else: if the phone reloads the page while checking a long take, it isn't lost
      const key = `${day}:${idx}`;
      try { await putClip("pending-take", blob); S.pendingTake = { key, at: Date.now(), secs: Math.round(secs || 0) }; persist(); } catch {}
      await checkTake(blob);
      if (S.pendingTake?.key === key) { delete S.pendingTake; persist(); delClip("pending-take"); }
    }
  });
  async function checkTake(blob) {
      interrupted = false;
      q("[data-out]").innerHTML = "";
      const r = await processBlob(blob, q("[data-status]"));
      q("[data-status]").innerHTML = "";
      if (!r.sound) { q("[data-out]").innerHTML = `<div class="alert">${esc(r.error || L("Something went wrong. Please try again.", "Algo deu errado. Tente de novo."))}</div>`; return; }
      if (noVoice(r)) { q("[data-out]").innerHTML = NO_VOICE; q("[data-out]").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      if (r.error) q("[data-status]").innerHTML = `<span class="small">${esc(r.error)}</span>`;
      const metrics = scoreMetrics(step, script, r);
      const clipId = `${CP}d${day}s${idx}`;
      await putClip(clipId, blob);
      const result = { role: step.role, transcript: r.text, metrics, peaks: r.sound.peaks, at: Date.now(), clipId, card, question, ...(step.role === "cold" && hasExamples ? { guide: ds.guide ?? -1 } : {}) };
      if (r.error) { result.pending = true; q("[data-status]").innerHTML = ""; ensureModel(); }
      q("[data-recbox]")?.classList.remove("recdock"); q("[data-recbox]")?.querySelectorAll(".dockhint, .docksub").forEach((x) => x.remove());
      diag(`take saved d${day}s${idx} ${step.role || ""} ${Math.round(r.sound.speakSeconds || 0)} s${result.pending ? " (pending: " + r.error + ")" : ""}`);
      dayState(day).steps[idx] = result; // the day as it is NOW (a sync may have refreshed it since this screen opened)
      if (step.baseline && !S.baseline[step.baseline]) { await putClip(CP + "baseline-" + step.baseline, blob); S.baseline[step.baseline] = { ...result, clipId: CP + "baseline-" + step.baseline, script: step.mode === "read" ? script : undefined, industry: S.profile[IND] || IND_DEFAULT }; if (!CP) queueClip("baseline-" + step.baseline); }
      addTalk(r.sound.speakSeconds, day);
      addXP(xpFor(result));
      persist();
      showResult(result, false);
      if (!result.pending) sfx(isBest(result) ? "best" : "ding");
      q("[data-out]").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  // a take that was stopped but never checked (the page reloaded): offer to check it now
  if (S.pendingTake?.key === `${day}:${idx}`) {
    const pt = S.pendingTake, box = document.createElement("div");
    box.className = "card accent pendingtake";
    box.innerHTML = `<b>${L("Your last recording wasn't checked yet", "Sua última gravação ainda não foi verificada")}</b>
      <span class="small">${L(`Recorded at ${new Date(pt.at).toLocaleTimeString(L("en-GB", "pt-BR"), { hour: "2-digit", minute: "2-digit" })}${pt.secs ? ` · ${fmtTime(pt.secs)}` : ""}. The phone closed the screen before the check finished.`, `Gravada às ${new Date(pt.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}${pt.secs ? ` · ${fmtTime(pt.secs)}` : ""}. O celular fechou a tela antes de terminar a verificação.`)}</span>
      <div class="btnrow"><button class="btn primary" data-ptgo>${L("Check it now", "Verificar agora")}</button><button class="btn ghost" data-ptno style="background:#fff">${L("Discard", "Descartar")}</button></div>`;
    q("[data-recbox]").before(box);
    box.querySelector("[data-ptno]").onclick = () => { delete S.pendingTake; persist(); delClip("pending-take"); box.remove(); };
    box.querySelector("[data-ptgo]").onclick = async () => {
      const blob = await getClip("pending-take");
      box.remove(); if (!blob) { delete S.pendingTake; persist(); return toast(L("That recording is no longer on this phone", "Essa gravação não está mais neste celular")); }
      await checkTake(blob);
      delete S.pendingTake; persist(); delClip("pending-take");
    };
  }
  // With an example to read, the recorder card carries the instruction, right under the example (until recorded)
  if (step.mode === "read" && !prev?.metrics) {
    const rb = q("[data-recbox]"); rb.classList.add("recdock");
    rb.insertAdjacentHTML("afterbegin", `<p class="dockhint">${L("Tap the microphone and read the text aloud", "Toque no microfone e leia o texto em voz alta")}</p>
      <p class="docksub">${L("Your way, at your normal pace. Listening first is fine.", "Do seu jeito, no seu ritmo normal. Pode ouvir antes.")}</p>`);
  }
  if (hasExamples && ds.guide != null && !prev?.metrics) {
    const rb = q("[data-recbox]"); rb.classList.add("recdock");
    rb.insertAdjacentHTML("afterbegin", `<p class="dockhint">${isHot ? L("Tap the microphone and read it again", "Toque no microfone e leia de novo") : L("Tap the microphone and read it aloud", "Toque no microfone e leia em voz alta")}</p>
      <p class="docksub">${isHot ? `${L("Same text as your First Take. Today's skill:", "Mesmo texto da sua primeira tentativa. Habilidade de hoje:")} <b>${esc(T(D, "summary"))}</b>` : L("No practice first: this is your <b>before</b>. In the Hot Take you'll say it again.", "Sem ensaiar: este é o seu <b>antes</b>. No Improviso você vai dizer de novo.")}</p>`);
  }

  function showResult(res, old) {
    const m = res.metrics, vm = m.vm;
    const cold = isHot || step.sameCardAs ? ds.steps[coldIdx] : null;
    const base = step.compareBaseline ? (step.compareBaseline === true ? S.baseline.read : S.baseline[step.compareBaseline]) : null;
    const ref = cold || base;
    const c = coach(D.focus, m, ref?.metrics);
    const showVoice = vm && D.week >= 2, showPower = !TRV && m.power != null && D.week >= 3;
    const okChecks = m.checks?.filter((k) => k.ok).length;
    const headline = m.match != null ? L(`${m.match}% understood`, `${m.match}% entendido`) : step.buzzer ? L(`${Math.max(0, 100 - 5 * (m.fillers || 0))} Filler Buzzer points`, `${Math.max(0, 100 - 5 * (m.fillers || 0))} pontos no Filler Buzzer`) : m.checks?.length ? L(`Structure ${okChecks}/${m.checks.length}`, `Estrutura ${okChecks}/${m.checks.length}`) : L(`${Math.round(m.speakSeconds)} seconds of speaking`, `${Math.round(m.speakSeconds)} segundos de fala`);
    const delta = ref && m.match != null && ref.metrics.match != null ? ` <span class="chip on">${m.match - ref.metrics.match >= 0 ? "+" : ""}${m.match - ref.metrics.match} vs ${cold ? L("Round 1", "Rodada 1") : L("Day 1", "Dia 1")}</span>` : "";
    const k3 = showPower ? `<div><b>${m.power}</b><span>${L("power language", "linguagem de poder")}</span></div>` : showVoice ? `<div><b>${vm.falling}%</b><span>${L("of sentences ended lower", "das frases terminaram mais grave")}</span></div>` : D.focus === "endings" ? `<div><b>${m.pastVerbs?.length ?? 0}</b><span>${L("past verbs heard", "verbos no passado ouvidos")}</span></div>` : `<div><b>${Math.round(m.speakSeconds)}s</b><span>${L("speaking", "falando")}</span></div>`;
    if (res.unscored) {
      q("[data-out]").innerHTML = `<div class="resultcard">
        <span class="label">${L("Recording saved", "Gravação salva")}</span>
        <p class="small" style="margin:0">${L("This recording couldn't be scored. You can listen to it, or try scoring it again.", "Esta gravação não pôde ser avaliada. Você pode ouvi-la ou tentar avaliar de novo.")}</p>
        ${playerHTML(res.clipId, L("Your recording", "Sua gravação"))}
        <button class="btn small ghost" type="button" data-rescore style="align-self:flex-start">${L("Try scoring again", "Tentar avaliar de novo")}</button>
      </div>${freeOption(day, idx)}${continueBtn()}`;
      wirePlayers(q("[data-out]"));
      q("[data-next]").onclick = () => next(day, idx);
      q("[data-rescore]").onclick = () => { delete res.unscored; res.pending = true; res.scoreTries = 0; persist(); diag(`rescore requested d${day}s${idx}`); ensureModel().then(() => rescorePending()); route(); };
      return;
    }
    if (res.pending) {
      q("[data-out]").innerHTML = `<div class="resultcard">
        <span class="label">${L("Recording saved", "Gravação salva")}</span>
        <div><b style="font-family:var(--head);font-size:24px">${L(`${Math.round(m.speakSeconds)} seconds of speaking`, `${Math.round(m.speakSeconds)} segundos de fala`)}</b></div>
        <div class="status"><span class="spinner"></span> <span data-dlprog>${S.profile.modelReady ? L("Scoring your recording…", "Avaliando sua gravação…") : L("Your score is on its way: the speech model is getting ready (one time).", "Sua nota está a caminho: o modelo de fala está sendo preparado (só uma vez).")}</span></div>
        ${res.scoreTries ? `<p class="small muted" style="margin:0">${L(`Scoring didn't work yet (${res.scoreTries} of 3 tries).`, `A avaliação ainda não funcionou (${res.scoreTries} de 3 tentativas).`)}</p>` : ""}
        <button class="btn small ghost" type="button" data-scorenow style="align-self:flex-start">${L("Score it now", "Avaliar agora")}</button>
        <p class="small muted">${L("You can continue. This card fills in by itself, and the score also appears in Progress.", "Você pode continuar. Este cartão se preenche sozinho, e a nota também aparece em Progresso.")}</p>
        ${playerHTML(res.clipId, L("Your recording", "Sua gravação"))}
      </div>${freeOption(day, idx)}${continueBtn()}`;
      wirePlayers(q("[data-out]"));
      q("[data-next]").onclick = () => next(day, idx);
      q("[data-scorenow]").onclick = (e) => { e.target.disabled = true; e.target.innerHTML = `<span class="spinner"></span> ${L("Scoring…", "Avaliando…")}`; diag(`score now tapped d${day}s${idx}`); ensureModel().then(() => rescorePending()).finally(() => route()); };
      ensureModel();
      return;
    }
    const { text: example, list: wrong } = slipsOf(day, step, res);
    const own = ownWords(res.transcript, m, wrong), best = isBest(res);
    q("[data-out]").innerHTML = `<div class="resultcard">
        <span class="label">${old ? L("Your last attempt", "Sua última tentativa") : L("Your result", "Seu resultado")}${best ? ` <span class="chip on" style="margin-left:6px">★ ${L("Personal best", "Recorde pessoal")}</span>` : ""}</span>
        <div><b style="font-family:var(--head);font-size:24px">${esc(headline)}</b>${delta}</div>
        <div class="kpis"><div><b>${m.wpm || "–"}</b><span>${L("words per minute", "palavras por minuto")}</span></div><div><b>${m.fillersPerMin != null ? num(m.fillersPerMin) : "–"}</b><span>${L("fillers per minute", "vícios de linguagem por minuto")}</span></div>${k3}</div>
        ${wrong.length ? `<div class="chips" data-slips>${wrong.slice(0, 3).map((d) => `<span class="chip miss">${slipText(d)}</span>`).join("")}${wrong.length > 3 ? `<span class="chip">${L(`${wrong.length - 3} more in the details`, `Mais ${wrong.length - 3} nos detalhes`)}</span>` : ""}</div>` : ""}
        <p class="small"><b>${L("Well done:", "Muito bem:")}</b> ${esc(c.strength)}</p><p class="small"><b>${L("One fix:", "Um ajuste:")}</b> ${esc(c.fix)}</p>
        ${own ? `<div class="ownwords"><span class="label">${own.label}</span><p>“${own.html}”</p><span class="small muted">${own.tip}</span></div>` : ""}
        ${playerHTML(res.clipId, L("Your recording", "Sua gravação"))}
        <div class="btnrow"><button class="btn small ghost" data-details>${L("See details", "Ver detalhes")}</button></div>
      </div>${freeOption(day, idx)}${continueBtn()}`;
    wirePlayers(q("[data-out]"));
    q("[data-next]").onclick = () => next(day, idx);
    q("[data-details]").onclick = () => {
      const missedSet = missedPositions(script, res.transcript, m); // the words the machine didn't catch: each can be tapped to hear it
      openSheet(L("Details", "Detalhes"), `
        ${m.checks?.length ? `<div class="card outline"><span class="label">${L("Structure check", "Checagem de estrutura")}</span>${m.checks.map((k) => `<div class="row"><span class="chip ${k.ok ? "on" : "miss"}">${k.ok ? "✓" : "–"}</span><span>${esc(checkLabel(k.label))}</span></div>`).join("")}</div>` : ""}
        <div class="metrics"><div class="metric"><span>${L("Pace", "Ritmo")}</span><b>${m.wpm || "–"}</b><span>${L("words per minute", "palavras por minuto")}</span></div><div class="metric"><span>${L("Fillers", "Vícios de linguagem")}</span><b>${num(m.fillersPerMin)}</b><span>${L("per minute", "por minuto")}</span></div><div class="metric"><span>${L("Speaking", "Fala")}</span><b>${Math.round(m.speakSeconds)}s</b><span>${L("out loud", "em voz alta")}</span></div></div>
        ${showVoice ? `<div class="metrics"><div class="metric"><span>${L("Melody", "Melodia")}</span><b>${vm.melody}</b><span>${L("semitones", "semitons")}</span></div><div class="metric"><span>${L("Pitch at the end", "Tom no final")}</span><b>${vm.falling}%</b><span>${L("of sentences went down", "das frases desceram")}</span></div><div class="metric"><span>${L("Volume at the end", "Volume no final")}</span><b>${vm.strongEnds}%</b><span>${L("of sentences kept it up", "das frases mantiveram")}</span></div></div>` : ""}
        ${showPower && m.powerFlags?.length ? `<div class="card outline"><span class="label">${L("Words that made you sound smaller", "Palavras que diminuíram você")}</span><div class="chips">${m.powerFlags.map((f) => `<span class="chip miss">${esc(f.phrase)} · ${esc(catLabel(f.cat))}</span>`).join("")}</div></div>` : ""}
        ${ref ? `<div class="card outline"><span class="label">${L("What changed", "O que mudou")}</span>
          ${cmpTable(takeRows(ref.metrics, m), cold ? L("Round 1", "Rodada 1") : L("Day 1", "Dia 1"), cold ? L("Round 2", "Rodada 2") : L("Today", "Hoje"))}</div>` : ""}
        ${cold ? playerHTML(cold.clipId, L("Round 1", "Rodada 1")) : base?.clipId ? playerHTML(base.clipId, L("Day 1", "Dia 1")) : ""}${playerHTML(res.clipId, cold ? L("Round 2", "Rodada 2") : L("Your recording", "Sua gravação"))}
        <p class="small muted">${L("<b>Ear review:</b> play it with your phone face down. Would you follow this speaker?", "<b>Revisão de ouvido:</b> toque a gravação com o celular virado para baixo. Você seguiria essa pessoa falando?")}</p>
        ${script ? annotatedTranscript(script, m, { missed: missedSet, label: L("Your text: what to work on", "Seu texto: o que trabalhar") }) : res.transcript ? annotatedTranscript(res.transcript, m, { slips: wrong, example }) : ""}
        <div class="row"><span class="small muted">${L("Was the coach helpful?", "O coach ajudou?")}</span><button class="btn small ghost" data-vote="up">${L("Yes", "Sim")}</button><button class="btn small ghost" data-vote="down">${L("No", "Não")}</button></div>`,
        (sh) => { wirePlayers(sh); wireWordSay(sh, script || example); sh.querySelectorAll("[data-vote]").forEach((b) => (b.onclick = () => { res.coachVote = b.dataset.vote; persist(); toast(L("Thanks, noted", "Obrigado, anotado")); })); });
    };
  }
}

// ----- the free take: after the Hot Take, the same situation once more in the learner's own words (optional) -----
// Only on days whose Hot Take reads an example. Kept in S.days[n].free (never in `steps`: step numbers, scores and comparisons
// don't change), with its recording as "d<day>free". The latest one is kept, like every other take.
const hotStep = (D) => D.steps.find((x) => x.role === "hot");
const FREE_NAME = () => L("In your own words", "Com suas palavras");
function freeOption(day, idx) {
  const D = dayDef(day), st = D.steps[idx]; if (st.role !== "hot" || !readsExample(st, D.prompt)) return "";
  const f = dayState(day).free, s = Math.round(f?.metrics?.speakSeconds || 0);
  return `<button type="button" class="freeopt${f ? " done" : ""}" data-mic data-freeopt="${day}"><span class="fi">${f ? I.check : I.mic}</span>
    <span class="ft"><b>${FREE_NAME()}</b><span>${f ? L(`${s} s recorded. Tap to hear it or go again.`, `${s} s gravados. Toque para ouvir ou repetir.`) : L("Same situation, no text", "A mesma situação, sem o texto")}</span></span><span class="fm">${f ? "" : L("Optional", "Opcional")} ›</span></button>`;
}
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-freeopt]"); if (b) openFreeTake(+b.dataset.freeopt); });
function openFreeTake(day) {
  if (app.querySelector(".recdot")) return toast(L("Finish your recording first", "Termine sua gravação primeiro")); // two microphones at once
  const D = dayDef(day), st = hotStep(D), guide = dayState(day).guide ?? 0, t = D.prompt.examples[guide] || D.prompt.examples[0];
  let shut = false;
  const close = openSheet(FREE_NAME(), `<p class="muted">${TRV ? L("Say it again without reading. Use these notes, change the details to your own trip, and keep talking up to the mark on the bar.", "Diga de novo sem ler. Use estas notas, troque os detalhes pelos da sua viagem e continue falando até a marca na barra.")
    : L("Say it again without reading. Use these notes, change the details to your own job, and keep talking up to the mark on the bar.", "Diga de novo sem ler. Use estas notas, troque os detalhes pelos do seu trabalho e continue falando até a marca na barra.")}</p>
    <div class="textbox freenotes">${keywordsHTML(t, `d${day}e${guide}`)}</div>
    <div data-recbox></div><div class="status" data-status></div><div class="stack" data-out style="gap:12px"></div>`, (sh) => {
    const q = (x) => sh.querySelector(x), out = q("[data-out]");
    const show = (f) => {
      const m = f.metrics || {}, c = f.pending || f.unscored ? null : coach(D.focus, m, null);
      out.innerHTML = `<div class="resultcard"><div><b style="font-family:var(--head);font-size:24px">${L(`${Math.round(m.speakSeconds || 0)} seconds in your own words`, `${Math.round(m.speakSeconds || 0)} segundos com suas palavras`)}</b></div>
          ${c ? `<p class="small"><b>${L("Well done:", "Muito bem:")}</b> ${esc(c.strength)}</p><p class="small"><b>${L("One fix:", "Um ajuste:")}</b> ${esc(c.fix)}</p>` : f.unscored ? `<p class="small">${L("This recording couldn't be scored. You can listen to it, or try scoring it again.", "Esta gravação não pôde ser avaliada. Você pode ouvi-la ou tentar avaliar de novo.")}</p><button class="btn small ghost" type="button" data-freerescore style="align-self:flex-start">${L("Try scoring again", "Tentar avaliar de novo")}</button>` : `<p class="small muted">${L("Recording saved. The details appear in Progress once it has been scored.", "Gravação salva. Os detalhes aparecem em Progresso quando ela tiver nota.")}</p>`}
          ${playerHTML(f.clipId, L("Your recording", "Sua gravação"))}</div>
        <button class="btn primary block" type="button" data-freedone>${L("Done", "Concluir")}</button>`;
      wirePlayers(out); q("[data-freedone]").onclick = () => close();
      if (q("[data-freerescore]")) q("[data-freerescore]").onclick = () => { const x = dayState(day).free; delete x.unscored; x.pending = true; x.scoreTries = 0; persist(); show(x); ensureModel().then(() => rescorePending()).then(() => { if (!shut && dayState(day).free) show(dayState(day).free); }); };
    };
    mountRecorder(q("[data-recbox]"), { max: st.seconds, target: st.target || 0, label: L("Tap and speak", "Toque e fale"), onBlob: async (blob, secs) => {
      out.innerHTML = "";
      const f = await saveFree(day, blob, secs, q("[data-status]"));
      if (shut) { if (f.take) toast(L("Recording saved", "Gravação salva")); return; }
      if (f.take) { show(f.take); sfx("ding"); } else out.innerHTML = f.html;
      out.scrollIntoView({ behavior: "smooth", block: "start" });
    } });
    if (dayState(day).free) show(dayState(day).free);
  }, () => { // closing while recording keeps the take, like a tap on Stop
    if (shut) return; shut = true;
    window.removeEventListener("hashchange", close);
    const box = document.querySelector(".freenotes")?.parentElement;
    if (box?.querySelector(".recdot")) box.querySelector("[data-rec]").click();
  });
  window.addEventListener("hashchange", close); // the phone's Back button
}
// Checks and saves a free take. Kept aside first, in its own place (never over a Hot Take still to be
// checked), so it isn't lost if the phone closes the app meanwhile.
async function saveFree(day, blob, secs, statusEl, tries = 0) {
  const clipId = `${CP}d${day}free`, D = dayDef(day);
  try { await putClip(CP + "pending-free", blob); S.pendingFree = { day, at: Date.now(), secs: Math.round(secs || 0), tries }; persist(); } catch {}
  const mine = S.pendingFree;
  const r = await processBlob(blob, statusEl);
  if (statusEl) statusEl.innerHTML = "";
  let take = null;
  if (r.sound && !noVoice(r)) {
    await putClip(clipId, blob);
    take = { role: "free", transcript: r.text, metrics: scoreMetrics(hotStep(D), "", r), at: Date.now(), clipId, ...(r.error ? { pending: true } : {}) };
    diag(`take saved ${clipId} ${Math.round(r.sound.speakSeconds || 0)} s${r.error ? " (pending: " + r.error + ")" : ""}`);
    dayState(day).free = take; // the day as it is NOW (a sync may have refreshed it)
    addTalk(r.sound.speakSeconds, day);
    if (earnTry("free:" + day)) addXP(xpFor(take)); else noPointsNote();
    persist();
    if (r.error) ensureModel();
    const b = app.querySelector(`[data-freeopt="${day}"]`); if (b) b.outerHTML = freeOption(day, D.steps.indexOf(hotStep(D)));
  }
  if (S.pendingFree === mine) { delete S.pendingFree; persist(); delClip(CP + "pending-free"); }
  return { take, html: r.sound ? NO_VOICE : `<div class="alert">${esc(r.error || L("Something went wrong. Please try again.", "Algo deu errado. Tente de novo."))}</div>` };
}
// At start: a free take the phone closed before it was checked. Checked again once; if that closes the app too, it is kept
// without a score instead of trying at every start.
async function resumeFreeTake() {
  const pt = S.pendingFree; if (!pt) return;
  const blob = dayDef(pt.day) ? await getClip(CP + "pending-free") : null; if (S.pendingFree !== pt) return;
  const drop = () => { delete S.pendingFree; persist(); delClip(CP + "pending-free"); };
  if (!blob) return drop();
  if (pt.tries >= 1) {
    const clipId = `${CP}d${pt.day}free`; await putClip(clipId, blob);
    dayState(pt.day).free = { role: "free", transcript: "", metrics: { speakSeconds: pt.secs }, at: pt.at, clipId, unscored: true };
    diag(`free take ${clipId} kept without a score`); addTalk(pt.secs, pt.day); drop();
  } else if (!(await saveFree(pt.day, blob, pt.secs, null, 1)).take) return;
  toast(L("Your last recording was saved", "Sua última gravação foi salva"));
}
setTimeout(() => resumeFreeTake().catch(() => {}), 3000);

// Tap a word the machine missed: the course voice says it (the word lights up while it plays)
function wireWordSay(root, script) {
  root.querySelectorAll("[data-wsay]").forEach((el) => {
    const go = async () => {
      if (app.querySelector(".recdot")) return toast(L("Finish your recording first", "Termine sua gravação primeiro")); // the voice would end up in the learner's take
      if (window.__sllPlaying && !window.__sllPlaying.paused) window.__sllPlaying.pause();
      root.querySelectorAll(".miss.saying").forEach((x) => x.classList.remove("saying", "loading"));
      el.classList.add("saying", "loading");
      const ok = await sayWord(script, +el.dataset.wsay, S.profile.voice);
      el.classList.remove("saying", "loading");
      if (ok !== true) toast(L(`Couldn't play this word (${ok || "?"}). Send a screenshot to support.`, `Não foi possível tocar esta palavra (${ok || "?"}). Envie um print para o suporte.`));
    };
    el.onclick = go; el.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go());
  });
}
// ----- lines to say as written: the right sound only counts on the right words (owner: a wrong word is never green) -----
const LINE_CHECKS = ["pace", "pause", "fall", "rise", "strong", "emphasis", "free"], OWN_WORDS = ["swap", "checks"]; // OWN_WORDS: an example is shown, rewording it is fine
// null when there is nothing to compare: the learner's own words, or the speech model couldn't listen
const wordsOf = (it, r) => (it.open || r.error ? null : LINE_CHECKS.includes(it.check?.type) ? lineCheck(it.text, r.text) : OWN_WORDS.includes(it.check?.type) ? swapWords(it.text, r.text) : null);
const WORDS_UNCHECKED = () => `<span class="heardline">${L("Words not checked: the speech model isn't available right now.", "Palavras não verificadas: o modelo de fala não está disponível agora.")}</span>`;
const lowCaps = (t) => t.replace(/\b[A-Z']{2,}\b/g, (w) => w.toLowerCase()); // "the BUDGET" (stress mark) is shown as "budget"
function wordsNote(wc, text) { // which words were heard differently, and the sentence that was heard with them marked
  const d = wc.diffs, q = (t) => `“${esc(lowCaps(t))}”`;
  const many = d.length > 2 || d.some((x) => x.want.split(" ").length > 3); // naming them all would be longer than the line
  const chip = many ? L("Several words sounded different. Say the line again.", "Várias palavras soaram diferentes. Diga a frase de novo.")
    : d.map((x) => (!x.want ? L(`You added ${q(x.got)}`, `Você acrescentou ${q(x.got)}`) : x.got ? L(`${q(x.want)} sounded like ${q(x.got)}`, `${q(x.want)} soou como ${q(x.got)}`) : L(`${q(x.want)} wasn't heard`, `${q(x.want)} não foi ouvido`))).join(" · ");
  let rest = text, out = "";
  for (const { got } of d) { const k = got ? rest.indexOf(got) : -1; if (k < 0) continue; out += esc(rest.slice(0, k)) + `<mark>${esc(got)}</mark>`; rest = rest.slice(k + got.length); }
  return { chip: `<span class="chip miss">${chip}</span>`, heard: `<span class="heardline">${L("Heard:", "Ouvido:")} “${out + esc(rest)}”</span>` };
}
// ----- emphasis: which word did you make the hero? -----
function emphasisResult(target, r, wc = null) {
  const toks = target.split(/\s+/).filter((w) => /[A-Za-z]/.test(w));
  const clean = toks.map((w) => w.replace(/[^A-Za-z']/g, ""));
  const wanted = clean.map((w, k) => (w.length > 1 && w === w.toUpperCase() ? k : -1)).filter((k) => k >= 0);
  const heard = (r.chunks || []).filter((c) => /[a-z]/i.test(c.text));
  const sameWords = heard.length === clean.length && heard.every((c, k) => c.text.toLowerCase().replace(/[^a-z']/g, "") === clean[k].toLowerCase());
  const em = r.samples ? emphasis(r.samples, clean, sameWords ? heard : null) : null;
  if (!em) return { ok: false, html: `<span class="chip miss">${L("Couldn't hear the words clearly. Try again, a little louder.", "Não deu para ouvir as palavras com clareza. Tente de novo, um pouco mais alto.")}</span>` };
  const ok = wanted.length > 1 ? wanted.every((k) => em.top2.includes(k)) : wanted.includes(em.top);
  const max = Math.max(...em.scores), min = Math.min(...em.scores);
  const bars = clean.map((w, k) => {
    const h = 8 + ((em.scores[k] - min) / ((max - min) || 1)) * 40, hero = (wanted.length > 1 ? em.top2 : [em.top]).includes(k);
    return `<span class="emw"><i style="height:${h.toFixed(0)}px;background:${hero ? (!wanted.includes(k) ? "#E08A00" : wc?.ok ? "var(--good)" : "var(--ink-2)") : "#CDD1DA"}"></i><b style="${wanted.includes(k) ? "text-decoration:underline" : ""}">${esc(w.toLowerCase())}</b></span>`;
  }).join("");
  const and = L("” and “", "” e “");
  const said = (wanted.length > 1 ? em.top2 : [em.top]).map((k) => clean[k].toLowerCase()).join(and), goal = wanted.map((k) => clean[k].toLowerCase()).join(and);
  const note = wc && !wc.ok ? wordsNote(wc, r.text) : null;
  return { ok: ok && !note, html: `<span class="resultstack"><span class="chip ${ok ? (wc?.ok ? "on" : "") : "miss"}">${ok && !wc?.ok ? "✓ " : ""}${ok ? L(`Hero word: “${esc(said)}”. Well placed.`, `Palavra heroína: “${esc(said)}”. Bem colocada.`) : L(`Your strongest word sounded like “${esc(said)}”. Target: “${esc(goal)}”.`, `Sua palavra mais forte pareceu ser “${esc(said)}”. Alvo: “${esc(goal)}”.`)}</span>${note ? note.chip + note.heard : ""}${wc ? "" : WORDS_UNCHECKED()}</span>
    <div class="emrow" role="img" aria-label="${L("Stress on each word, the tallest bar is the strongest", "Ênfase em cada palavra; a barra mais alta é a mais forte")}">${bars}</div>
    <span class="small muted">${sameWords ? L("Measured from your voice: pitch, loudness and length.", "Medido pela sua voz: tom, volume e duração.") : L("Estimated from your voice: pitch, loudness and length.", "Estimado pela sua voz: tom, volume e duração.")}</span>` };
}

// ----- generic drill (Weeks 2-4): listen → say → check -----
function evaluate(check, text, sound, target) {
  const vm = sound?.vm, f = freeMetrics(text, sound);
  switch (check?.type) {
    case "pace": { const ok = f.wpm >= check.lo && f.wpm <= check.hi; return { ok, msg: L(`${f.wpm} words per minute ${ok ? "· right speed" : f.wpm > check.hi ? "· a bit fast" : "· a bit slow"}`, `${f.wpm} palavras por minuto ${ok ? "· velocidade certa" : f.wpm > check.hi ? "· um pouco rápido" : "· um pouco devagar"}`) }; }
    case "pause": { const ok = sound.pauses >= check.min; return { ok, msg: L(`${sound.pauses} pause${sound.pauses === 1 ? "" : "s"} ${ok ? "· well placed" : `· try ${check.min}`}`, `${sound.pauses} ${sound.pauses === 1 ? "pausa" : "pausas"} ${ok ? (sound.pauses === 1 ? "· bem colocada" : "· bem colocadas") : `· tente ${check.min}`}`) }; }
    case "fall": case "rise": {
      const dir = vm?.lastDir || "flat", want = check.type === "fall" ? "down" : "up";
      return { ok: dir === want, msg: L(`Your ending went ${dir === "down" ? "↘ down" : dir === "up" ? "↗ up" : "→ flat"}${dir === want ? "" : `. Target: ${want === "down" ? "↘ down" : "↗ up"}`}`, `Seu final ${dir === "down" ? "↘ desceu" : dir === "up" ? "↗ subiu" : "→ ficou reto"}${dir === want ? "" : `. Alvo: ${want === "down" ? "↘ descer" : "↗ subir"}`}`) };
    }
    case "strong": { const ok = vm ? vm.lastStrong : true; return { ok, msg: ok ? L("Strong ending", "Final forte") : L("Your last word faded. Push a little air into it.", "Sua última palavra enfraqueceu. Coloque um pouco mais de ar nela.") }; }
    case "swap": { const r = swapCheck(text, check); return { ok: r.ok, msg: r.ok ? L("Leader version", "Versão de líder") : r.banned.length ? `${L("Remove", "Tire")}: “${r.banned.join("”, “")}”` : `${L("Try", "Tente")}: “${target}”` }; }
    case "checks": { const cs = runChecks(check.names, text); const ok = cs.every((c) => c.ok); return { ok, msg: cs.map((c) => `${c.ok ? "✓" : "–"} ${checkLabel(c.label)}`).join(" · ") }; }
    case "free": return { ok: true, msg: L("Recorded. Listen back: does it sound the way you meant?", "Gravado. Ouça de novo: soou do jeito que você queria?") };
    default: { const a = align(target, text); return { ok: a.match >= 90, msg: L(`${a.match}% understood`, `${a.match}% entendido`) }; }
  }
}
// What was said on this step's cards since the app opened (never saved or backed up): going back with ‹ shows it again.
const saidCards = new Map();
function stepDrill(day, idx, step) {
  step = { ...step, intro: tok(T(step, "intro")), items: step.items.map((it) => ({ ...it, text: tok(it.text), cue: it.cue && tok(it.cue) })) };
  const reps = step.reps || 1;
  const gloss = (t) => (isPT() && t ? `<p class="gloss" lang="pt-BR">${esc(t)}</p>` : "");
  shell(`${sessionHeader(day, idx)}<h2>${esc(T(step, "title"))}</h2><p class="muted">${esc(step.intro || "")}${reps > 1 ? L(` Say each line <b>${reps} times</b>.`, ` Diga cada frase <b>${reps} vezes</b>.`) : ""}</p>
    <div data-pages>${step.items.map((it, i) => `<div class="item">
      ${it.cue ? `<span class="small muted">${step.voiceCue ? L("The situation", "A situação") : L("Instead of", "Em vez de")}</span><span class="text" style="color:var(--muted)" data-cu="${i}">${esc(it.cue)}</span>${gloss(it.cue_pt)}
        ${step.voiceCue ? `<button class="btn small ghost" style="align-self:flex-start" data-cl="${i}">${I.speaker} ${L("Hear the situation", "Ouvir a situação")}</button>` : ""}
        <span class="small" style="font-weight:600;color:var(--good)">${step.voiceCue ? L("You could say", "Você poderia dizer") : L("A leader says", "Um líder diz")}</span><span class="text" data-dt="${i}">${esc(it.text)}</span>`
        : `<span class="text" data-dt="${i}">${esc(it.text)}</span>${gloss(it.text_pt)}`}
      ${it.tag ? `<span class="chip" style="align-self:flex-start;background:var(--accent-soft);color:var(--accent)">${esc(T(it, "tag"))}</span>` : ""}
      <div class="row" style="flex-wrap:wrap">${it.open ? "" : `<button class="btn small ghost" data-dl="${i}">${I.speaker} ${it.cue ? (step.voiceCue ? L("Hear it", "Ouvir") : L("Hear the example", "Ouvir o exemplo")) : L("Listen", "Ouvir")}</button>`}
        <button class="btn small primary" data-ds="${i}">${I.mic} ${L("Say it", "Falar")}${reps > 1 ? ` · 0/${reps}` : ""}</button></div>
      <span class="result-line" data-dr="${i}"></span><div data-dp="${i}"></div></div>`).join("")}</div>
    ${continueBtn()}`, { session: true });
  step.items.forEach((it, i) => {
    let n = 0;
    const cb = app.querySelector(`[data-cl="${i}"]`); // the colleague's line, in another voice
    if (cb) cb.onclick = () => speakHL(app.querySelector(`[data-cu="${i}"]`), it.cue.replace(/^[A-Z][a-z]+: /, "").replace(/\s*\([^)]*\)\s*$/, "").replace(/[“”]/g, ""), { voiceName: directorVoice() });
    const lb = app.querySelector(`[data-dl="${i}"]`);
    if (lb) lb.onclick = () => speakHL(app.querySelector(`[data-dt="${i}"]`), it.text, { voiceName: S.profile.voice, tone: it.tone }); // the line to say, in the learner's voice (and with the card's intention)
    const res = app.querySelector(`[data-dr="${i}"]`), btn = app.querySelector(`[data-ds="${i}"]`), dp = app.querySelector(`[data-dp="${i}"]`);
    const id = `${CP}d${day}s${idx}i${i}`, was = saidCards.get(`${id}:${it.text}`);
    const count = () => { if (reps > 1) btn.innerHTML = n >= reps ? `${I.mic} ${L("Once more", "Mais uma")}` : `${I.mic} ${L("Say it", "Falar")} · ${n}/${reps}`; if (n >= reps) btn.classList.replace("primary", "ghost"); }; // said: Next is the blue button now
    const showTry = () => { dp.innerHTML = playerHTML(id, L("Your try", "Sua tentativa")); wirePlayers(dp); };
    const keep = () => { saidCards.set(`${id}:${it.text}`, { n, html: res.innerHTML }); showTry(); };
    if (was) { n = was.n; res.innerHTML = was.html; count(); showTry(); }
    inlineRecord(btn, {
      max: it.open ? 60 : 20,
      onBlob: async (blob) => {
        const isEmph = it.check?.type === "emphasis";
        const r = await processBlob(blob, res, { words: isEmph });
        if (!r.sound) return (res.textContent = r.error);
        if (noVoice(r)) return (res.innerHTML = `<span class="chip miss">${L("We couldn't hear you. Check the microphone and try again.", "Não conseguimos ouvir você. Confira o microfone e tente de novo.")}</span>`);
        addTalk(r.sound.speakSeconds, day); addXP(3, "drills");
        await putClip(id, blob);
        n++; count(); // a recording nobody can hear doesn't count: Say it stays blue
        if (isEmph) {
          const e2 = emphasisResult(it.text, r, wordsOf(it, r));
          res.innerHTML = e2.html;
          const ds = dayState(day); ds.items ||= {}; ds.items[`${idx}.${i}`] = { ok: e2.ok, text: r.text, at: Date.now() }; persist();
          return keep();
        }
        const e = r.error && !["pace", "pause", "fall", "rise", "strong", "free"].includes(it.check?.type) ? { ok: true, msg: L("Saved (score needs the speech model).", "Salvo (a nota precisa do modelo de fala).") } : evaluate(it.check, r.error ? it.text : r.text, r.sound, it.text); // no speech model: the speed is measured on the line itself
        const wc = wordsOf(it, r), note = wc && !wc.ok ? wordsNote(wc, r.text) : null, unchecked = r.error && LINE_CHECKS.includes(it.check?.type);
        if (note || unchecked) res.innerHTML = `<span class="resultstack"><span class="chip ${e.ok ? "" : "miss"}">${e.ok ? "✓ " : ""}${esc(e.msg)}</span>${note ? note.chip + note.heard : WORDS_UNCHECKED()}</span>`;
        else res.innerHTML = `<span class="chip ${e.ok ? "on" : "miss"}">${esc(e.msg)}</span>${r.text ? ` <span class="muted">${L("Heard:", "Ouvido:")} “${esc(r.text)}”</span>` : ""}`;
        const ds = dayState(day); ds.items ||= {}; ds.items[`${idx}.${i}`] = { ok: e.ok && !note, text: r.text, at: Date.now() }; persist();
        keep();
      }
    });
  });
}

// ----- listen step: the model voice (or several voices) reads a text -----
let linesToken = 0;
async function playLines(lines, els = []) {
  const my = ++linesToken;
  const vs = englishVoices(), who = [...new Set(lines.map((l) => l.who))];
  for (const [li, l] of lines.entries()) {
    if (my !== linesToken) { seqProg = null; return; }
    seqProg = { i: li, n: lines.length };
    await speakHL(els[li], l.text, { voiceName: `@alt${who.indexOf(l.who) + 1}`, long: lines.length > 1, cont: l !== lines[0] });
    await new Promise((r) => setTimeout(r, 350));
    while (isPaused() && my === linesToken) await new Promise((r) => setTimeout(r, 150));
  }
  if (my === linesToken) seqProg = null;
}
function stepListen(day, idx, step) {
  const text = step.script ? scriptFor(step.script) : "";
  step = { ...step, lines: step.lines ? linesOf(step) : null };
  shell(`${sessionHeader(day, idx)}<h2>${esc(T(step, "title"))}</h2><p class="muted">${esc(T(step, "note") || "")}</p>
    ${step.lines ? `<div class="card textcard" data-ltext>${step.lines.map((l) => `<p data-lline><b>${esc(l.who)}:</b> ${esc(l.text)}</p>`).join("")}</div>
      <p class="small muted">${L("Tip: hide the text and just listen the first time. You can replay it while you speak.", "Dica: na primeira vez, não leia o texto, só ouça. Você pode ouvir de novo enquanto fala.")}</p>` : `<div class="card textcard" data-ltext><p class="script">${esc(text)}</p></div>`}
    ${voicePlayerHTML(step.lines ? L("Listen to the meeting", "Ouvir a reunião") : L("Listen to the text", "Ouvir o texto"))}
    ${continueBtn()}`, { session: true });
  wireVoicePlayer(app.querySelector("[data-vp]"), () => (step.lines ? playLines(step.lines, [...app.querySelectorAll("[data-lline]")]) : speakHL(app.querySelector("[data-ltext]"), text, { slow: step.slow, voiceName: S.profile.voice, long: true })));
  if (!step.lines && !step.slow) setTimeout(() => { if (app.querySelector("[data-ltext]") && !isSpeaking()) prepareSpeech(text, { voiceName: S.profile.voice }); }, 800);
}

// ----- summary step: stars from this session's recordings -----
function stepSummary(day, idx, step) {
  const st = Object.values(dayState(day).steps || {});
  const byRole = (r) => st.find((x) => x?.role === r)?.metrics;
  const rows = step.rules.map((rule) => {
    const label = T(rule, "label"), none = L("not recorded", "não gravado"), shown = (s) => L(s, String(s).replace(/ semitones$/, " semitons"));
    if (rule.roles) { const ms = rule.roles.map(byRole).filter(Boolean); if (!ms.length) return { label, ok: false, show: none }; const v = rule.agg(ms); return { label, ok: rule.test(v), show: shown(rule.show(v)) }; }
    const m = byRole(rule.role), c = rule.vs ? byRole(rule.vs) : null;
    if (!m) return { label, ok: false, show: none };
    return { label, ok: !!rule.test(m, c), show: shown(rule.show(m, c)) };
  });
  const stars = rows.filter((r) => r.ok).length;
  dayState(day).stars = stars; persist();
  const D = dayDef(day);
  shell(`${sessionHeader(day, idx)}
    ${D.boss ? `<div class="hero-dark"><h1>${esc(T(D, "title").replace(/^Boss: /, ""))}</h1><p>${L(`${stars} of ${rows.length} stars. Your best attempt counts: go back and redo any round.`, `${stars} de ${rows.length} estrelas. Vale a sua melhor tentativa: volte e refaça qualquer rodada.`)}</p></div>` : `<h2>${esc(T(step, "title"))}</h2>`}
    <div class="card outline">${rows.map((r) => `<div class="row" style="align-items:flex-start">${I.star(r.ok)}<div class="stack" style="gap:0"><span>${esc(r.label)}</span><b class="small">${esc(r.show)}</b></div></div>`).join("")}</div>
    ${D.boss ? `<div class="row" style="flex-wrap:wrap">${D.steps.map((x, i) => (x.type === "record" ? `<a class="btn small ghost" href="#/day/${day}/${i}/redo">${L("Redo", "Refazer")} ${esc(T(x, "title").split("·")[0].trim())}</a>` : "")).join("")}</div>` : ""}
    ${step.rank ? `<div class="card accent"><b>${L("Rank up", "Novo nível")}: ${esc(step.rank)}</b><p class="small">${L(`Finish this challenge to unlock Week ${D.week + 1}.`, `Conclua este desafio para liberar a Semana ${D.week + 1}.`)}</p></div>` : ""}
    ${continueBtn(D.boss ? L(`Finish Week ${D.week}`, `Concluir a Semana ${D.week}`) : L("Continue", "Continuar"))}`, { session: true });
}

// ----- final boss: Leader Score, Day 1 vs now -----
function leaderDims(free, read, talk) {
  const clamp = (v) => Math.max(0, Math.min(5, +v.toFixed(1)));
  const fm = talk || free || {};
  return {
    Clarity: clamp(read?.match != null ? (read.match - 70) / 6 : 2.5),
    Pace: clamp(fm.wpm ? 5 - Math.max(0, Math.abs(fm.wpm - 140) - 20) / 12 : 2.5),
    Volume: clamp(fm.vm ? fm.vm.strongEnds / 20 : 2.5),
    Melody: clamp(fm.vm ? fm.vm.melody / 2 : 2.5),
    Pauses: clamp(fm.fillersPerMin != null ? 5 - fm.fillersPerMin : 2.5),
    Power: clamp(fm.power != null ? fm.power / 20 : powerLanguage(fm.transcript || "").score / 20)
  };
}
// Score dimensions stay English inside the data (they are keys); these are the names on screen.
const DIM_PT = { Clarity: "Clareza", Pace: "Ritmo", Volume: "Volume", Melody: "Melodia", Pauses: "Pausas", Power: "Poder", "Power language": "Linguagem de poder" };
const dimName = (k) => L(k, DIM_PT[k]);
function radarSVG(a, b) {
  const keys = Object.keys(b), cx = 150, cy = 130, R = 100;
  const pt = (k, v, i) => { const ang = -Math.PI / 2 + (i * 2 * Math.PI) / keys.length; return [cx + Math.cos(ang) * (v / 5) * R, cy + Math.sin(ang) * (v / 5) * R]; };
  const poly = (o) => keys.map((k, i) => pt(k, o[k], i).join(",")).join(" ");
  const grid = [5, 2.5].map((g) => `<polygon points="${keys.map((k, i) => pt(k, g, i).join(",")).join(" ")}" fill="none" stroke="#E6E8EE"/>`).join("");
  const labels = keys.map((k, i) => { const [x, y] = pt(k, 6.1, i); return `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="600" fill="#0F1222">${dimName(k)}</text>`; }).join("");
  return `<svg viewBox="0 0 300 262" width="100%" role="img" aria-label="${TRV ? L("Traveler Score, Day 1 compared with today", "Traveler Score, Dia 1 comparado com hoje") : L("Leader Score, Day 1 compared with today", "Leader Score, Dia 1 comparado com hoje")}: ${keys.map((k) => `${dimName(k)} ${a[k]} ${L("to", "para")} ${b[k]}`).join(", ")}">${grid}
    <polygon points="${poly(a)}" fill="#9AA1B2" fill-opacity=".2" stroke="#8A91A3" stroke-width="1.5" stroke-dasharray="4 3"/>
    <polygon points="${poly(b)}" fill="var(--accent)" fill-opacity=".16" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>${labels}</svg>`;
}
function finalData() {
  const st = Object.values(dayState(24).steps || {});
  const g = (r) => st.find((x) => x?.role === r);
  const day1 = leaderDims(S.baseline.free?.metrics ? { ...S.baseline.free.metrics, transcript: S.baseline.free.transcript } : null, S.baseline.read?.metrics, null);
  const now = leaderDims(g("final-free")?.metrics, g("final-read")?.metrics, g("final-talk")?.metrics);
  if (TRV) { delete day1.Power; delete now.Power; } // Traveler: no talk round, no power language
  return { day1, now };
}
function stepFinal(day, idx) {
  const { day1, now } = finalData();
  const up = Object.keys(now).filter((k) => now[k] > day1[k]);
  const D = dayDef(day), rpI = D.steps.findIndex((x) => x.type === "roleplay"); // Traveler: Round 3, the Travel Day
  const trip = rpI >= 0 ? { done: (dayState(day).rp?.[rpI] || []).length, total: D.steps[rpI].turns.length } : null;
  dayState(day).stars = up.length + (trip && trip.done >= trip.total ? 1 : 0); persist();
  shell(`${sessionHeader(day, idx)}
    <div class="hero-dark"><h1>${TRV ? L("Your Traveler Score", "Seu Traveler Score") : L("Your Leader Score", "Seu Leader Score")}</h1><p>${L("Every star is an improvement over your own Day 1.", "Cada estrela é uma melhora em relação ao seu próprio Dia 1.")}</p></div>
    <div class="card outline" style="align-items:center">${radarSVG(day1, now)}
      <div class="row small muted" style="gap:16px"><span class="row" style="gap:6px"><i class="dot" style="background:#9AA1B2"></i>${L("Day 1", "Dia 1")}</span><span class="row" style="gap:6px"><i class="dot" style="background:var(--accent)"></i>${L("Today", "Hoje")}</span></div></div>
    <div class="card outline">${Object.keys(now).map((k) => `<div class="row" style="align-items:center">${I.star(now[k] > day1[k])}<span style="flex:1">${dimName(k)}</span><span class="small muted">${day1[k]} → <b style="color:var(--ink)">${now[k]}</b> / 5</span></div>`).join("")}</div>
    ${trip ? `<div class="card outline"><div class="row" style="align-items:center">${I.star(trip.done >= trip.total)}<span style="flex:1">${L("The Travel Day: every question answered", "O dia de viagem: todas as perguntas respondidas")}</span><b>${trip.done}/${trip.total}</b></div></div>` : ""}
    <p class="small muted">${L("Day 1 scores come from your first recordings. Skills measured only from Week 2 (volume, melody) start at a neutral 2.5.", "As notas do Dia 1 vêm das suas primeiras gravações. As habilidades medidas só a partir da Semana 2 (volume, melodia) começam num valor neutro de 2,5.")}</p>
    <a class="btn ghost block" href="#/certificate">${L("View your certificate", "Ver seu certificado")}</a>
    ${continueBtn(L("Finish the course", "Concluir o curso"))}`, { session: true });
}
function certificate() {
  const { day1, now } = finalData();
  const name = S.profile.name || L("Learner", "Participante");
  shell(`<div class="card outline" style="padding:28px;gap:14px;text-align:center;align-items:center;border:2px solid var(--accent)">
      <span class="label" style="color:var(--accent)">${COURSE_NAMES[COURSE]} · ${L("Module 1", "Módulo 1")}</span>
      <h1 style="font-size:28px">${L("Certificate of completion", "Certificado de conclusão")}</h1>
      <p class="muted">${L("This certifies that", "Certificamos que")}</p><h2 style="font-size:30px">${esc(name)}</h2>
      <p>${TRV ? L("completed 4 weeks of English-for-travel speaking practice: getting there, settling in, eating and shopping, and handling problems on the road.", "concluiu 4 semanas de prática de inglês para viagem: chegar, se instalar, comer e comprar, e resolver problemas no caminho.") : L("completed 4 weeks of leadership speaking practice: clear articulation, vocal variety, leader language and commanding the room.", "concluiu 4 semanas de prática de comunicação para líderes: articulação clara, variedade vocal, linguagem de líder e domínio da sala.")}</p>
      <div class="cmp" style="width:100%;text-align:left">${Object.keys(now).map((k) => `<div><span>${dimName(k)}</span><span><s>${day1[k]}</s><b class="${trend(now[k] - day1[k])}">${now[k]} / 5${trendMark(trend(now[k] - day1[k]))}</b></span></div>`).join("")}</div>
      <p class="small muted">${L(`${Math.round(S.talkSeconds / 60)} minutes of speaking out loud`, `${Math.round(S.talkSeconds / 60)} minutos falando em voz alta`)} · ${L("Rank", "Nível")}: ${esc(rankNow())} · ${new Date().toLocaleDateString(L("en-GB", "pt-BR"), { day: "numeric", month: "long", year: "numeric" })}</p>
    </div>
    <button class="btn primary block" data-print>${L("Print or save as PDF", "Imprimir ou salvar em PDF")}</button>
    <a class="btn ghost block" href="#/progress">${L("Back to progress", "Voltar para o progresso")}</a>`, { tab: "progress" });
  app.querySelector("[data-print]").onclick = () => window.print();
}

// ----- mouth gym -----
const gymRows = (moves) => `<div class="stack gymlist">${moves.map((g, i) => `<button type="button" class="gymrow textcard" data-g="${i}">
      <span class="gymhead"><span class="n">${i + 1}</span><b>${esc(T(g, "action"))}</b>${g.reps ? `<span class="gymbadge">${g.reps > 1 ? `${g.reps} × ${g.secs} s` : `${g.secs} s`}</span>` : ""}${I.speaker.replace("<svg", '<svg width="16" height="16"')}</span>
      <span class="gymsay" data-gsay>${esc(gymText(g.say))}</span>
      <span class="gymturn" data-gturn hidden><span class="gymbar"><i></i></span><span class="gymlabel"></span></span></button>`).join("")}</div>`;
const gymIntro = () => L("Out loud, with big movements. Tap each line to hear it. Skip any move that hurts.", "Em voz alta, com movimentos grandes. Toque em cada linha para ouvir. Pule o que doer.");
// Days without a Mouth Gym step: one quiet line that opens the day's routine in a sheet. Nothing is saved and no points change.
const gymDone = new Set(); // days whose whole routine was played since the app opened
const gymOption = (day) => `<button type="button" class="gymopt${gymDone.has(day) ? " done" : ""}" data-gymopt="${day}"><span class="gi">${gymDone.has(day) ? I.check : I.mouth}</span>
    <span class="gt"><b>Mouth Gym</b><span>${esc(T(gymFor(day), "name"))}</span></span><span class="gm">${L("Optional · 2 min", "Opcional · 2 min")} ›</span></button>`;
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-gymopt]"); if (b) openGym(+b.dataset.gymopt); });
function openGym(day) {
  if (app.querySelector(".recdot")) return toast(L("Finish your recording first", "Termine sua gravação primeiro")); // the voice would end up in the learner's take
  const G = gymFor(day);
  const close = openSheet("Mouth Gym", `<p class="muted"><b>${esc(T(G, "name"))}.</b> ${gymIntro()}</p><button class="btn primary block" data-all>${L("Play the whole routine", "Tocar a rotina toda")}</button>${gymRows(G.moves)}`,
    (sh) => wireGym(sh, G.moves, () => { gymDone.add(day); const b = app.querySelector(`[data-gymopt="${day}"]`); if (b) b.outerHTML = gymOption(day); }));
  window.addEventListener("hashchange", close, { once: true }); // the phone's Back button leaves the screen: the routine stops too
}
function stepGym(day, idx, step) {
  const G = gymFor(day);
  shell(`${sessionHeader(day, idx)}
    <h2>${esc(T(step, "title") || "Mouth Gym")}</h2><p class="muted"><b>${esc(T(G, "name"))}.</b> ${gymIntro()}</p>
    ${gymRows(G.moves)}
    <button class="btn ghost" data-all>${L("Play the whole routine", "Tocar a rotina toda")}</button>
    ${step.twisters ? `<button class="btn ghost" data-tw>${L("Tongue twisters · 3 speeds", "Trava-línguas · 3 velocidades")}</button>` : ""}
    ${continueBtn()}`, { session: true });
  wireGym(app, G.moves);
  if (step.twisters) app.querySelector("[data-tw]").onclick = () => openSheet(L("Tongue twisters", "Trava-línguas"), `<p class="small muted">${L("Slow and huge, then medium, then natural.", "Devagar e bem grande, depois médio, depois natural.")}</p><div data-pages>${repeatItems(TONGUE_TWISTERS, "t")}</div>`, (sh, close) => { sh.classList.toggle("review", !!app.querySelector("main.review")); sheetPager(sh, close); wireRepeatIn(sh, TONGUE_TWISTERS, "t"); });
}

// Shared by the Mouth Gym step and the optional sheet. Leaving the screen or closing the sheet stops the routine.
function wireGym(root, moves, onAll) {
  // each line: the voice reads it (words light up), then "Your turn" counts down the exercise time on screen
  let run = 0;
  const box = root.querySelector(".gymlist");
  const wait = (ms, id) => new Promise((res) => setTimeout(() => res(id === run && box.isConnected), ms));
  async function doLine(i, id) {
    const g = moves[i], row = root.querySelector(`[data-g="${i}"]`); if (!row?.isConnected) return false;
    row.classList.add("on");
    await speakHL(row.querySelector("[data-gsay]"), g.say, { voiceName: S.profile.voice });
    if (id !== run || !box.isConnected) { row.classList.remove("on"); return false; }
    const turn = row.querySelector("[data-gturn]"), bar = turn.querySelector("i"), label = turn.querySelector(".gymlabel");
    for (let r = 1; r <= (g.reps || 0); r++) {
      turn.hidden = false; bar.style.transition = "none"; bar.style.width = "0%"; void bar.offsetWidth;
      bar.style.transition = `width ${g.secs}s linear`; bar.style.width = "100%";
      for (let t = g.secs; t > 0; t--) { label.textContent = g.reps > 1 ? L(`Your turn · round ${r} of ${g.reps} · ${t} s`, `Sua vez · rodada ${r} de ${g.reps} · ${t} s`) : L(`Your turn · ${t} s`, `Sua vez · ${t} s`); if (!(await wait(1000, id))) { turn.hidden = true; row.classList.remove("on"); return false; } }
      try { sfx("ding"); } catch {}
      if (r < g.reps) { label.textContent = L("Rest…", "Descanse…"); if (!(await wait(1200, id))) { turn.hidden = true; row.classList.remove("on"); return false; } }
    }
    turn.hidden = true; row.classList.remove("on");
    row.classList.add("done"); // every exercise turns green when it's done, with or without a timed turn
    return true;
  }
  root.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { const id = ++run; stopSpeech(); doLine(+b.dataset.g, id); }));
  root.querySelector("[data-all]").onclick = async () => { const id = ++run; stopSpeech(); for (let i = 0; i < moves.length; i++) { root.querySelector(`[data-g="${i}"]`)?.scrollIntoView({ block: "center" }); if (!(await doLine(i, id))) return; await wait(500, id); } onAll?.(); };
}

// ----- repeat items (listen → say → scored) -----
const itemText = (it) => (typeof it === "string" ? it : it.text);
function repeatItems(items, key) {
  return items.map((it, i) => `<div class="item">
    ${it.cue ? `<span class="small muted">${L("Instead of:", "Em vez de:")} <s>${esc(it.cue)}</s></span><span class="small" style="font-weight:600;color:var(--good)">${L("A leader says:", "Um líder diz:")}</span>` : ""}
    <span class="text" data-rt="${key}${i}">${pauseHTML(itemText(it))}</span>
    <div class="row" style="flex-wrap:wrap"><button class="btn small ghost" data-slow="${key}${i}">${L("Slow", "Lento")}</button><button class="btn small ghost" data-nat="${key}${i}">Natural</button><button class="btn small primary" data-say="${key}${i}">${I.mic} ${L("Say it", "Falar")} · 0/3</button></div>
    <span class="result-line" data-res="${key}${i}"></span></div>`).join("");
}
function wireRepeat(items, key, onScore, reps = 3, onTry = null) { return wireRepeatIn(app, items, key, onScore, reps, onTry); }
// One player for the tries' own recordings: tap to play, tap again to pause; other audio stops.
let tryAudio = null, tryBtn = null;
async function playTry(btn) {
  if (tryBtn === btn && tryAudio) { if (tryAudio.paused) { tryAudio.play(); btn.innerHTML = PAUSE_SVG; } else { tryAudio.pause(); btn.innerHTML = PLAY_SVG; } return; }
  if (tryAudio) { tryAudio.pause(); if (tryBtn) tryBtn.innerHTML = PLAY_SVG; }
  const blob = await getClip(btn.dataset.tryplay);
  if (!blob) return toast(L("Recording not found on this device", "Gravação não encontrada neste aparelho"));
  stopSpeech(); if (window.__sllPlaying) window.__sllPlaying.pause();
  btn.innerHTML = '<span class="spinner"></span>';
  tryAudio = new Audio(await polishedURL(blob, btn.dataset.tryplay)); tryBtn = btn; window.__sllPlaying = tryAudio;
  tryAudio.onended = () => { btn.innerHTML = PLAY_SVG; };
  btn.innerHTML = PAUSE_SVG; tryAudio.play().catch(() => { btn.innerHTML = PLAY_SVG; toast(L("Tap again to play", "Toque de novo para tocar")); });
}
function wireRepeatIn(root, items, key, onScore, reps = 3, onTry = null) {
  const app = root, day = curDay; // the lesson these lines belong to (null outside lessons), also if the learner leaves while a try is scored
  items.map(itemText).forEach((t, i) => {
    let n = 0;
    const id = key + i;
    // every try stays on screen as a numbered row (the newest 3); tongue twisters also keep them for next time
    // tongue twisters and Leader Lines ("x") keep their tries (v26.1: Leader Line takes used to vanish with the screen)
    const keepTries = key.startsWith("tw") || key === "x", triesKey = `${key}${i}:${t}`, cardKey = `${location.hash}|${triesKey}`;
    let tries = keepTries ? [...(S.twTries?.[triesKey] || [])] : [...(saidCards.get(cardKey) || [])]; // the other lines: until the app closes
    const resEl = app.querySelector(`[data-res="${id}"]`);
    let list = resEl && resEl.parentNode.querySelector(`[data-tries="${id}"]`);
    if (resEl && !list) { list = document.createElement("div"); list.className = "tries"; list.dataset.tries = id; resEl.after(list); }
    // one calm line per try: play, score, try number, points, delete; what the machine heard only when it differs
    const TRASH = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>`;
    const heard = (x) => { const want = new Set(words(t)); return x.text.split(/(\s+)/).map((w) => (/\S/.test(w) && !want.has(words(w)[0]) ? esc(w).replace(/[\p{L}\p{N}'’-]+/u, (m) => `<mark>${m}</mark>`) : esc(w))).join(""); };
    // tries saved before pause marks were ignored in scoring (v24.8): score them again from what was heard
    if (/\[(?:p|P|w:\d+)\]/.test(t)) tries.forEach((x) => { if (x.text && x.match != null) x.match = align(t, x.text).match; });
    const drawTries = () => { if (!list) return; list.innerHTML = tries.map((x) => `<div class="try">
      ${x.clip ? `<button class="trplay" type="button" data-tryplay="${esc(x.clip)}" aria-label="${L(`Play try ${x.n}`, `Ouvir a ${x.n}ª tentativa`)}">${PLAY_SVG}</button>` : `<span class="trplay off" aria-hidden="true"></span>`}
      <span class="trscore ${x.match == null ? "none" : x.match >= 90 ? "good" : "fair"}">${x.match != null ? `${x.match}%` : "–"}</span>
      <span class="tn">${L(`Try ${x.n}`, `${x.n}ª tentativa`)}</span>
      ${x.pts ? `<span class="trpts${x.fresh ? " pop" : ""}">+${x.pts} ★</span>` : x.practice ? `<span class="trpts practice">${L("practice", "treino")}</span>` : ""}
      <button class="trdel" type="button" data-trydel="${x.n}" aria-label="${L(`Delete try ${x.n}`, `Apagar a ${x.n}ª tentativa`)}">${TRASH}</button>
      ${x.match == null && x.msg ? `<p class="trnote${x.miss ? " warn" : ""}">${esc(x.msg)}</p>` : x.text && x.match < 100 ? `<p class="trnote">${L("Heard:", "Ouvimos:")} “${heard(x)}”</p>` : ""}
    </div>`).join(""); warmClips(list); };
    // play a try's own recording (one at a time; tapping again pauses)
    list?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-tryplay]"); if (b) return playTry(b);
      // delete a try: its row and its recording go (the points it earned stay)
      const d = e.target.closest("[data-trydel]"); if (!d) return;
      const x = tries.find((y) => y.n === +d.dataset.trydel); if (!x) return;
      if (x.clip) { if (tryBtn && tryBtn.dataset.tryplay === x.clip) { tryAudio?.pause(); tryAudio = tryBtn = null; } if (!tries.some((y) => y !== x && y.clip === x.clip)) delClip(x.clip); }
      tries = tries.filter((y) => y !== x); drawTries();
      if (!keepTries) saidCards.set(cardKey, tries);
      if (keepTries) { S.twTries ||= {}; S.twTries[triesKey] = tries; persist(); }
    });
    let lastClip = null;
    const addTry = (x) => {
      if (x.miss && tries.some((y) => !y.miss || y.said)) x.said = true; // said before: stays done when newer tries push that one out (twistersDone)
      tries.push({ n, at: Date.now(), ...x, ...(lastClip ? { clip: lastClip } : {}) }); tries = tries.slice(-reps); drawTries(); // at: for the calendar
      tries.forEach((x) => delete x.fresh);
      if (!keepTries) saidCards.set(cardKey, tries);
      if (keepTries) { S.twTries ||= {}; S.twTries[triesKey] = tries; persist(); }
    };
    if (tries.length) {
      n = tries[tries.length - 1].n; drawTries();
      const b = app.querySelector(`[data-say="${id}"]`);
      if (b && reps > 1) { b.innerHTML = n >= reps ? `${I.mic} ${L("Once more", "Mais uma")}` : `${I.mic} ${L("Say it", "Falar")} · ${n}/${reps}`; if (n >= reps) b.classList.replace("primary", "ghost"); }
    }
    const tEl = app.querySelector(`[data-rt="${id}"]`);
    const sl = app.querySelector(`[data-slow="${id}"]`), nt = app.querySelector(`[data-nat="${id}"]`); // absent when the screen uses the standard player
    // always the standard player (play/pause, progress, speed, Stop), also for short lines
    if (sl) sl.onclick = () => speakHL(tEl, t, { slow: true, long: true, voiceName: S.profile.voice });
    if (nt) nt.onclick = () => speakHL(tEl, t, { long: true, voiceName: S.profile.voice });
    const res = app.querySelector(`[data-res="${id}"]`), sayBtn = app.querySelector(`[data-say="${id}"]`); // kept: the learner may leave the screen while a try is scored
    inlineRecord(sayBtn, {
      onBlob: async (blob) => {
        const clip = `try:${triesKey}:${(n + 1) % reps}`; try { await putClip(clip, blob); lastClip = clip; } catch { lastClip = null; }
        n++;
        try { onTry && onTry(i, n); } catch {}
        if (reps > 1) sayBtn.innerHTML = n >= reps ? `${I.mic} ${L("Once more", "Mais uma")}` : `${I.mic} ${L("Say it", "Falar")} · ${n}/${reps}`;
        if (reps > 1 && n >= reps) sayBtn.classList.replace("primary", "ghost");
        const r = await processBlob(blob, res);
        if (!r.sound) { res.textContent = ""; return addTry({ msg: r.error || L("Recording failed", "A gravação falhou"), miss: true }); }
        if (noVoice(r)) { res.textContent = ""; return addTry({ msg: L("We couldn't hear you. Check the microphone.", "Não conseguimos ouvir você. Confira o microfone."), miss: true }); }
        addTalk(r.sound.speakSeconds, day);
        // every try earns points (extra practice too): 3, plus 2 for a clear one
        const earns = !key.startsWith("tw") || earnTry("tw:" + triesKey); // tongue twisters: 3 rewarded tries a day each
        if (!earns) noPointsNote();
        if (r.error) { if (earns) addXP(3, "repeat"); res.textContent = ""; return addTry({ msg: L("Saved, no score offline", "Salvo, sem nota offline"), pts: earns ? 3 : 0, practice: !earns }); }
        const a = align(t, r.text), pts = earns ? 3 + (a.match >= 90 ? 2 : 0) : 0; if (pts) addXP(pts, "repeat");
        res.textContent = ""; addTry({ match: a.match, text: r.text, pts, practice: !earns, fresh: 1 });
        onScore && onScore(i, a.match);
      }
    });
  });
}
function stepRepeat(day, idx, step) {
  shell(`${sessionHeader(day, idx)}<h2>${esc(T(step, "title"))}</h2><p class="small muted">${L("Say each line <b>3 times</b>: slow and big, medium, natural.", "Diga cada frase <b>3 vezes</b>: devagar e grande, médio, natural.")}</p>
    <div data-pages>${repeatItems(step.items, "r")}</div>${continueBtn()}`, { session: true });
  wireRepeat(step.items, "r");
}

function stepLearn(day, idx, step) {
  shell(`${sessionHeader(day, idx)}<h2>${esc(T(step, "title"))}</h2>
    <div data-pages>${step.cards.map((c, i) => `<div class="card textcard"><p style="font-size:17px;line-height:1.55" data-ct="${i}">${esc(c)}</p>${isPT() && step.cards_pt?.[i] ? `<p class="gloss" lang="pt-BR">${esc(step.cards_pt[i])}</p>` : ""}<button class="btn small ghost" style="align-self:flex-start;background:#fff" data-c="${i}">${I.speaker} ${L("Listen", "Ouvir")}</button></div>`).join("")}${step.repeat?.length ? repeatItems(step.repeat, "l") : ""}</div>
    ${continueBtn()}`, { session: true });
  app.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => speakHL(app.querySelector(`[data-ct="${b.dataset.c}"]`), step.cards[+b.dataset.c], { voiceName: S.profile.voice })));
  setTimeout(async () => { for (const c of step.cards) { if (!app.querySelector("[data-ct]") || isSpeaking()) return; await prepareSpeech(c, { voiceName: S.profile.voice }); } }, 500);
  if (step.repeat?.length) wireRepeat(step.repeat, "l");
}

function stepRate(day, idx) {
  const dims = ["Clarity", "Pace", "Volume", "Melody", "Pauses", "Power language"];
  dims.forEach((d) => (S.rating[d] ??= 3)); persist();
  shell(`${sessionHeader(day, idx)}<h2>${L("Rate yourself", "Avalie-se")}</h2><p class="muted">${L("From 1 to 5. Be honest: only you see this. You'll rate again at the end of the course.", "De 1 a 5. Seja sincero: só você vê isto. Você vai se avaliar de novo no fim do curso.")}</p>
    ${dims.map((d) => `<label>${dimName(d)} <input type="range" min="1" max="5" step="1" value="${S.rating[d] || 3}" data-dim="${d}"><span class="small muted" data-v="${d}">${S.rating[d] || 3}</span></label>`).join("")}
    ${continueBtn()}`, { session: true });
  app.querySelectorAll("[data-dim]").forEach((r) => (r.oninput = () => { S.rating[r.dataset.dim] = +r.value; app.querySelector(`[data-v="${r.dataset.dim}"]`).textContent = r.value; persist(); }));
}

function stepLine(day) {
  const idx = dayDef(day).steps.length - 1;
  const owed = dayState(day).done && (S.linesLater || []).includes(day); // opened from Speak Later on Today
  const line = lineFor(day).replace(/\s*\[p\]\s*/g, " ");
  const REPS = 3;
  shell(`${sessionHeader(day, idx)}
    <div class="card accent textcard" style="padding:22px 20px;gap:14px"><span class="label">Leader Line · ${esc(dayLabel(dayDef(day)))}</span>
      <p class="leaderline" data-rt="x0">“${esc(line)}”</p>
      <p class="small muted" style="margin:0">${L(`Say it ${REPS} times: warm, clear, ending down.`, `Diga ${REPS} vezes: tom acolhedor, claro, final para baixo.`)}</p>
      ${voicePlayerHTML(L("Listen", "Ouvir"))}
      <div class="row" style="align-items:center;justify-content:space-between;gap:12px"><label class="toggle small"><input type="checkbox" data-lslow> ${L("Slow voice", "Voz lenta")}</label>
      <button class="btn primary" data-say="x0">${I.mic} ${L("Say it", "Falar")} · 0/${REPS}</button></div>
      <span class="result-line" data-res="x0"></span></div>
    <div class="howto" data-howto>${I.mic}<span>${L(`<b>To collect this card, record yourself ${REPS} times.</b> Tap <b>Say it</b>, say the line, tap again to stop.`, `<b>Para ganhar este cartão, grave-se ${REPS} vezes.</b> Toque em <b>Falar</b>, diga a frase e toque de novo para parar.`)}</span></div>
    <button class="btn primary block" data-collect disabled>${L("Collect card", "Ganhar cartão")} · 0/${REPS}</button>
    ${owed ? "" : `<button class="btn small ghost" style="align-self:center" data-later>${L("Can't speak now? Say it later", "Não pode falar agora? Fale depois")}</button>`}`, { session: true });
  const collect = app.querySelector("[data-collect]");
  wireVoicePlayer(app.querySelector("[data-vp]"), () => speakHL(app.querySelector('[data-rt="x0"]'), line, { slow: app.querySelector("[data-lslow]").checked, voiceName: S.profile.voice }));
  wireRepeat([line], "x", null, REPS, (_, n) => {
    collect.textContent = n >= REPS ? L("Collect card", "Ganhar cartão") : `${L("Collect card", "Ganhar cartão")} · ${n}/${REPS}`;
    if (n >= REPS) { collect.disabled = false; S.linesLater = (S.linesLater || []).filter((d) => d !== day); persist(); app.querySelector("[data-howto]").innerHTML = `${I.check}<span>${L(`<b>Done: you said it ${REPS} times.</b> Collect your card.`, `<b>Pronto: você disse ${REPS} vezes.</b> Ganhe seu cartão.`)}</span>`; app.querySelector("[data-howto]").classList.add("ok"); }
  });
  const finish = () => { if (!S.cards.includes(line)) S.cards.push(line); persist(); location.hash = owed ? "#/" : `#/done/${day}`; };
  collect.onclick = () => { if (owed) toast(L("Done: this Leader Line is said", "Pronto: esta Leader Line foi falada")); finish(); };
  if (app.querySelector("[data-later]")) app.querySelector("[data-later]").onclick = () => { S.linesLater = [...new Set([...(S.linesLater || []), day])]; finish(); };
}

// ----- Day 4 -----
function stepPick(day, idx) {
  const missed = new Set([...(S.baseline.read?.metrics?.missed || []), ...(S.baseline.free?.metrics?.missed || [])]);
  const rec = Object.entries(SOUND_PATTERNS).filter(([, p]) => p.watch.some((w) => missed.has(w))).map(([k]) => k);
  if (!S.sounds.length) S.sounds = rec.slice(0, 2);
  const render = () => {
    shell(`${sessionHeader(day, idx)}<h2>${L("Choose your 2 Signature Sounds", "Escolha seus 2 sons-chave")}</h2>
      <div class="card textcard sigintro"><p>${L("<b>Your Signature Sounds</b> are the 2 English sounds that most often change your words for a listener, like “tink” for <i>think</i>. Fixing just these two makes you clearer fast.", "<b>Seus sons-chave</b> são os 2 sons do inglês que mais mudam suas palavras para quem ouve, como “tink” em vez de <i>think</i>. Corrigir só esses dois já deixa você bem mais claro.")}</p>
        <p class="small muted">${rec.length ? L("We suggest them from your Day 1 reading (marked below). You can change them.", "Sugerimos a partir da sua leitura do Dia 1 (marcados abaixo). Você pode trocar.") : L("Pick the two that feel hardest for you.", "Escolha os dois que parecem mais difíceis para você.")}</p></div>
      <div class="stack">${Object.entries(SOUND_PATTERNS).map(([k, p]) => `<button class="pattern ${S.sounds.includes(k) ? "on" : ""}" data-p="${k}">
        ${rec.includes(k) ? `<span class="rec">${L("Suggested for you", "Sugerido para você")}</span>` : ""}<b>${esc(T(p, "name"))}</b><span class="small muted">${L("Typical slip", "Erro comum")}: ${esc(T(p, "slip"))}</span></button>`).join("")}</div>
      ${continueBtn(S.sounds.length ? L(`Continue with ${S.sounds.length} sound${S.sounds.length > 1 ? "s" : ""}`, `Continuar com ${S.sounds.length} ${S.sounds.length > 1 ? "sons" : "som"}`) : L("Choose at least one", "Escolha pelo menos um"))}`, { session: true });
    const nb = app.querySelector("[data-next]");
    nb.disabled = !S.sounds.length;
    nb.onclick = () => next(day, idx);
    app.querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => {
      const k = b.dataset.p;
      S.sounds = S.sounds.includes(k) ? S.sounds.filter((x) => x !== k) : [...S.sounds, k].slice(-2);
      persist(); render();
    }));
  };
  render();
}
function stepSounds(day, idx) {
  const pats = S.sounds.map((k) => SOUND_PATTERNS[k]).filter(Boolean);
  shell(`${sessionHeader(day, idx)}<h2>${L("Practice your two sounds", "Pratique seus dois sons")}</h2>
    <div data-pages>${pats.map((p, j) => `<div class="card outline"><b>${esc(T(p, "name"))}</b><p class="small">${esc(T(p, "tip"))}</p>
      <div class="chips">${p.words.map((w) => `<button class="chip" style="border:none;cursor:pointer" data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div>
      <div>${repeatItems([p.sentence], "s" + j + "_")}</div></div>`).join("")}</div>
    ${continueBtn()}`, { session: true });
  app.querySelectorAll("[data-w]").forEach((b) => (b.onclick = () => speak(b.dataset.w, { slow: true, voiceName: S.profile.voice })));
  pats.forEach((p, j) => wireRepeat([p.sentence], "s" + j + "_"));
}
function stepDuel(day, idx) {
  const pool = S.sounds.flatMap((k) => SOUND_PATTERNS[k]?.words || []).filter((w) => !w.includes(" "));
  const rounds = Array.from({ length: 8 }, (_, i) => pool[(i * 3 + 1) % pool.length] || "three");
  let r = 0, points = 0;
  const render = () => {
    if (r >= rounds.length) {
      addXP(points * 2, "game");
      shell(`${sessionHeader(day, idx)}<h2>${L("Machine Duel", "Duelo com a máquina")}</h2><div class="card good"><span class="bigscore">${points}/${rounds.length}</span><p>${L(`The machine heard ${points} of your ${rounds.length} words correctly.`, `A máquina entendeu ${points} das suas ${rounds.length} palavras.`)}</p></div>${continueBtn()}`, { session: true });
      app.querySelector("[data-next]").onclick = () => next(day, idx);
      return;
    }
    shell(`${sessionHeader(day, idx)}<h2>${L("Machine Duel", "Duelo com a máquina")}</h2><p class="muted">${L(`Say the word. If the machine hears it, you score. Round ${r + 1} of ${rounds.length} · ${points} points`, `Diga a palavra. Se a máquina entender, você pontua. Rodada ${r + 1} de ${rounds.length} · ${points} ${points === 1 ? "ponto" : "pontos"}`)}</p>
      <div class="card" style="align-items:center;padding:32px"><span class="leaderline" style="font-size:40px">${esc(rounds[r])}</span>
        <button class="btn small ghost" style="background:#fff" data-hear>${I.speaker.replace("<svg", '<svg width="16" height="16"')} ${L("Hear it", "Ouvir")}</button></div>
      <button class="btn primary block" data-duel>${I.mic} ${L("Say it", "Falar")}</button><div class="status" data-st></div>
      <button class="btn ghost block" data-skip>${L("Skip", "Pular")}</button>`, { session: true });
    app.querySelector("[data-hear]").onclick = () => speak(rounds[r], { slow: true, voiceName: S.profile.voice });
    app.querySelector("[data-skip]").onclick = () => { r++; render(); };
    inlineRecord(app.querySelector("[data-duel]"), {
      max: 4,
      onBlob: async (blob) => {
        const st = app.querySelector("[data-st]");
        const res = await processBlob(blob, st);
        if (res.sound) addTalk(res.sound.speakSeconds, day);
        const ok = !res.error && heardWord(rounds[r], res.text);
        if (ok) points++;
        st.innerHTML = ok ? `<span class="chip on">${L("Point! Heard", "Ponto! Ouvido:")} “${esc(res.text)}”</span>` : `<span class="chip miss">${L(`Heard “${esc(res.text || "…")}”. Listen and try the next one.`, `Ouvido: “${esc(res.text || "…")}”. Ouça e tente a próxima.`)}</span>`;
        setTimeout(() => { r++; render(); }, 1400);
      }
    });
  };
  render();
}
function stepStress(day, idx) {
  shell(`${sessionHeader(day, idx)}<h2>${L("Look-alike words", "Palavras parecidas")}</h2><p class="muted">${L("These look like words in many languages, but in English the star is somewhere else. Tap your knee on the star.", "Parecem palavras de muitas línguas, mas em inglês a estrela está em outro lugar. Bata no joelho na sílaba-estrela.")}</p>
    <div data-pages>${COGNATES.map((c, i) => `<div class="item"><div class="row between"><span class="text">${esc(c.word)}</span><b style="color:var(--accent)">${esc(c.stress)}</b></div><span class="small muted">${esc(T(c, "note"))}</span>
      <div class="row"><button class="btn small ghost" data-slow="c${i}">${L("Slow", "Lento")}</button><button class="btn small ghost" data-nat="c${i}">Natural</button><button class="btn small primary" data-say="c${i}">${I.mic} ${L("Say it", "Falar")}</button></div><span class="result-line" data-res="c${i}"></span></div>`).join("")}</div>
    ${continueBtn()}`, { session: true });
  wireRepeat(COGNATES.map((c) => c.word), "c");
}

// ----- Boss summary -----
function stepBoss(day, idx) {
  const D = dayDef(day), st = dayState(day).steps;
  const read = Object.values(st).find((x) => x?.role === "boss-read")?.metrics;
  const free = Object.values(st).find((x) => x?.role === "boss-free")?.metrics;
  const base = S.baseline.read?.metrics;
  const s1 = !!read && read.match != null && (read.match >= 95 || (base?.match != null && read.match >= base.match + 5));
  const s2 = !!free && free.wpm >= 110 && free.wpm <= 170 && (free.pastVerbs?.length || 0) >= 5;
  // the third star is the learner's own: they listen to themselves (Round 3, speaking freely; else Round 2) and decide
  const freeRes = Object.values(st).find((x) => x?.role === "boss-free"), readRes = Object.values(st).find((x) => x?.role === "boss-read");
  const earClip = freeRes?.clipId ? [freeRes.clipId, L("Your Round 3", "Sua Rodada 3")] : readRes?.clipId ? [readRes.clipId, L("Your Round 2", "Sua Rodada 2")] : null;
  const earWas = (dayState(day).stars || 0) > (s1 ? 1 : 0) + (s2 ? 1 : 0);
  shell(`${sessionHeader(day, idx)}<div class="hero-dark"><h1>${L("The Clean Read", "A leitura limpa")}</h1><p>${L("Your best attempt counts. Every improvement over Day 1 is a win.", "Vale a sua melhor tentativa. Cada melhora em relação ao Dia 1 é uma vitória.")}</p></div>
    <div class="card outline"><div class="row">${I.star(s1)}<p>${L("Machine Match 95%+ or 5 points above Day 1", "Entendimento da máquina de 95%+ ou 5 pontos acima do Dia 1")} <b>${read?.match ?? "–"}% vs ${base?.match ?? "–"}%</b></p></div>
      <div class="row">${I.star(s2)}<p>${L("Pace 110–170 wpm with 5+ past verbs", "Ritmo de 110–170 wpm com 5+ verbos no passado")} <b>${free?.wpm ?? "–"} wpm · ${free?.pastVerbs?.length ?? 0} ${L("verbs", "verbos")}</b></p></div>
      <div class="earbox"><p class="small">${L("<b>Ear review.</b> Listen to your recording without looking at the screen. Would you follow this speaker in a meeting? Be honest: only you decide this star.", "<b>Revisão de ouvido.</b> Ouça a sua gravação sem olhar para a tela. Você seguiria essa pessoa falando numa reunião? Seja honesto: só você decide esta estrela.")}</p>
        ${earClip ? playerHTML(earClip[0], earClip[1]) : ""}
        <div class="row">${I.star(earWas).replace("class=\"star\"", 'class="star" data-s3')}<label class="toggle"><input type="checkbox" data-ear ${earWas ? "checked" : ""}> ${L("I would follow this speaker", "Eu seguiria essa pessoa falando")}</label></div></div></div>
    <p class="small muted">${L("Want another star? Go back and record a round again: your best one counts.", "Quer outra estrela? Volte e grave uma rodada de novo: vale a sua melhor.")}</p>
    <div class="row"><a class="btn small ghost" href="#/day/${day}/1/redo">${L("Redo Round 2", "Refazer Rodada 2")}</a><a class="btn small ghost" href="#/day/${day}/2/redo">${L("Redo Round 3", "Refazer Rodada 3")}</a></div>
    ${continueBtn(L("Finish Week 1", "Concluir a Semana 1"))}`, { session: true });
  wirePlayers(app);
  app.querySelector("[data-ear]").onchange = (e) => { app.querySelector("[data-s3]").outerHTML = I.star(e.target.checked).replace('class="star"', 'class="star" data-s3'); };
  app.querySelector("[data-next]").onclick = () => { dayState(day).stars = (s1 ? 1 : 0) + (s2 ? 1 : 0) + (app.querySelector("[data-ear]").checked ? 1 : 0); persist(); next(day, idx); };
}

// ----- Speak Like a Traveler -----
// The trip pack, asked once (a Leader learner who opens Traveler is already past the welcome form).
function tripPicker() {
  shell(`<div class="stack" style="gap:8px;padding-top:24px"><span class="label" style="color:var(--accent)">Speak Like a Traveler</span>
      <h1>${L("What kind of trip?", "Que tipo de viagem?")}</h1>
      <p class="muted">${L("The examples and answers follow your trip. You can change it later in Settings.", "Os exemplos e as respostas seguem a sua viagem. Você pode mudar depois em Ajustes.")}</p></div>
    <div class="stack" style="gap:10px">${INDUSTRY_ORDER.map((k) => `<button class="card tripcard" data-trip="${k}"><b>${esc(indName(k))}</b><span class="small muted">${esc(T(INDUSTRIES[k], "hint"))}</span></button>`).join("")}</div>`);
  app.querySelectorAll("[data-trip]").forEach((b) => (b.onclick = () => { S.profile.trip = b.dataset.trip; persist(); home(); }));
}
// Role-play: the other person (second voice) asks, the learner answers out loud. The example answer is
// on screen (no hidden content); the learner may say it or their own words. Each answer is recorded once.
const rpAnswer = (t) => (typeof t.answer === "string" ? t.answer : t.answer[S.profile.trip] || t.answer.vacation);
function stepRoleplay(day, idx, step) {
  const ds = dayState(day), done = ((ds.rp ||= {})[idx] ||= []);
  const answers = step.turns.map(rpAnswer);
  shell(`${sessionHeader(day, idx)}<h2>${esc(T(step, "title"))}</h2>
    <p class="small muted">${L("Hear the question, then answer out loud: say the example or use your own words.", "Ouça a pergunta e responda em voz alta: diga o exemplo ou use suas palavras.")}</p>
    <div class="howto" data-howto>${I.mic}<span>${L(`<b>Answer each question once.</b> Tap <b>Answer</b>, speak, tap again to stop.`, `<b>Responda cada pergunta uma vez.</b> Toque em <b>Responder</b>, fale e toque de novo para parar.`)} <b data-rpcount>${done.length}/${step.turns.length}</b></span></div>
    <div data-pages>${step.turns.map((t, i) => `<div class="item rpturn">
      <div class="card textcard rpask"><span class="label">${esc(T(t.who ? t : step, "who"))}${t.surprise ? ` · <span style="color:var(--accent)">${L("Surprise!", "Surpresa!")}</span>` : ""}</span><p class="rpq" data-rq="${i}">${esc(t.ask)}</p>${isPT() && t.ask_pt ? `<p class="gloss" lang="pt-BR">${esc(t.ask_pt)}</p>` : ""}
        <button class="btn small ghost" style="align-self:flex-start;background:#fff" data-hear="${i}">${I.speaker} ${L("Hear the question", "Ouvir a pergunta")}</button></div>
      <span class="small" style="font-weight:600;color:var(--good)">${L("You could answer:", "Você pode responder:")}</span>
      <span class="text" data-rt="p${i}">${esc(answers[i])}</span>
      <div class="row" style="flex-wrap:wrap"><button class="btn small ghost" data-nat="p${i}">${L("Listen", "Ouvir")}</button><button class="btn small primary" data-say="p${i}">${I.mic} ${L("Answer", "Responder")}</button></div>
      <span class="result-line" data-res="p${i}"></span></div>`).join("")}</div>
    ${continueBtn()}`, { session: true });
  app.querySelectorAll("[data-hear]").forEach((b) => (b.onclick = () => { const i = +b.dataset.hear; speakHL(app.querySelector(`[data-rq="${i}"]`), step.turns[i].ask, { voiceName: ROLE_VOICE }); }));
  wireRepeat(answers, "p", null, 1, (i) => {
    if (!done.includes(i)) done.push(i); persist();
    app.querySelector("[data-rpcount]").textContent = `${done.length}/${step.turns.length}`;
    const b = app.querySelector(`[data-say="p${i}"]`); if (b) { b.innerHTML = `${I.mic} ${L("Answer again", "Responder de novo")}`; b.classList.replace("primary", "ghost"); }
  });
}
// The end of a week: stars for the clean read (vs Day 1), every question answered, and the learner's own ear.
function stepCheckpoint(day, idx) {
  const D = dayDef(day), ds = dayState(day), st = ds.steps;
  const read = Object.values(st).find((x) => x?.role === "boss-read")?.metrics;
  const base = S.baseline.read?.metrics;
  const rps = D.steps.map((x, i) => (x.type === "roleplay" ? i : -1)).filter((i) => i >= 0);
  const rpIdx = rps[rps.length - 1], rp = D.steps[rpIdx], chk = D.steps[idx];
  const count = (i) => (ds.rp?.[i] || []).length;
  const answered = count(rpIdx), total = rp?.turns.length || 0;
  const r2 = !read && rps.length > 1 ? rps[0] : null; // Weeks 2–3: Round 2 is a role-play too
  const s1 = r2 != null ? count(r2) >= D.steps[r2].turns.length : !!read && read.match != null && (read.match >= 95 || (base?.match != null && read.match >= base.match + 5));
  const s2 = total > 0 && answered >= total;
  shell(`${sessionHeader(day, idx)}<div class="hero-dark"><h1>${esc(T(D, "title").replace(/^Checkpoint: /, ""))}</h1><p>${r2 != null ? L("Your best attempt counts. Pass it to get a passport stamp.", "Vale a sua melhor tentativa. Passe para ganhar um carimbo no passaporte.") : L("Your best attempt counts. Every improvement over Day 1 is a win. Pass it to get a passport stamp.", "Vale a sua melhor tentativa. Cada melhora em relação ao Dia 1 é uma vitória. Passe para ganhar um carimbo no passaporte.")}</p></div>
    <div class="card outline"><div class="row">${I.star(s1)}<p>${r2 != null ? `${esc(T(D.steps[r2], "title").replace(/^.*· /, ""))}: ${L("every line said out loud", "todas as falas ditas em voz alta")} <b>${count(r2)}/${D.steps[r2].turns.length}</b>` : `${L("Machine Match 95%+ or 5 points above Day 1", "Entendimento da máquina de 95%+ ou 5 pontos acima do Dia 1")} <b>${read?.match ?? "–"}% vs ${base?.match ?? "–"}%</b>`}</p></div>
      <div class="row">${I.star(s2)}<p>${L("Every question answered out loud", "Todas as perguntas respondidas em voz alta")} <b>${answered}/${total}</b></p></div>
      <div class="row">${I.star(false).replace("class=\"star\"", 'class="star" data-s3')}<label class="toggle"><input type="checkbox" data-ear> ${chk?.ear ? esc(T(chk, "ear")) : L("Ear review: I stayed calm, and they would understand me", "Revisão de ouvido: fiquei calmo, e me entenderiam")}</label></div></div>
    <p class="small muted">${L("Want another star? Go back and do a round again: your best one counts.", "Quer outra estrela? Volte e refaça uma rodada: vale a sua melhor.")}</p>
    <div class="row"><a class="btn small ghost" href="#/day/${day}/1">${L("Redo Round 2", "Refazer Rodada 2")}</a><a class="btn small ghost" href="#/day/${day}/${rpIdx}">${L("Redo Round 3", "Refazer Rodada 3")}</a></div>
    ${continueBtn(L(`Get your stamp · Week ${D.week}`, `Ganhar o carimbo · Semana ${D.week}`))}`, { session: true });
  app.querySelector("[data-ear]").onchange = (e) => { app.querySelector("[data-s3]").outerHTML = I.star(e.target.checked).replace('class="star"', 'class="star" data-s3'); };
  app.querySelector("[data-next]").onclick = () => { ds.stars = (s1 ? 1 : 0) + (s2 ? 1 : 0) + (app.querySelector("[data-ear]").checked ? 1 : 0); persist(); next(day, idx); };
}

// ----- day complete -----
function done(day) {
  const ds = dayState(day);
  const justDone = !ds.done;
  track(`day${day}_done`, true);
  if (!ds.done) {
    ds.done = true; ds.completedAt = Date.now(); addXP(50, "days");
    const today = new Date().toDateString(), y = new Date(Date.now() - 864e5).toDateString();
    S.streak = S.lastDay === today ? S.streak : S.lastDay === y ? S.streak + 1 : 1;
    S.lastDay = today; persist();
  }
  S.speakLater = (S.speakLater || []).filter((d) => d !== day); persist();
  const nextDay = dayDef(day + 1);
  const DD = dayDef(day), todayMin = (ds.talk || 0) / 60, goal = dayGoal(DD);
  if (justDone) { sfx("win"); confetti(); }
  // Today against Day 1: the same kind of recording, side by side.
  const todays = Object.values(ds.steps).filter((r) => r?.metrics).sort((a, b) => a.at - b.at);
  const scored = todays.filter((r) => !r.pending), waiting = todays.length - scored.length;
  // Best: today's First Take against today's Hot Take (the same text). Otherwise today against Day 1 (a different text).
  const hotT = scored.filter((r) => r.role === "hot").pop(), coldT = scored.filter((r) => r.role === "cold").pop();
  const sameText = !!(hotT && coldT && hotT.clipId && coldT.clipId);
  const main = sameText ? hotT : hotT || scored[scored.length - 1];
  const base = sameText ? coldT : main ? (main.metrics.match != null ? S.baseline.read : S.baseline.free) : null;
  const rows = [];
  if (main && base?.metrics && base.at !== main.at && !base.pending) {
    const m = main.metrics, bm = base.metrics, dist = (x) => Math.abs(x - 140);
    if (m.match != null && bm.match != null) rows.push({ n: L("Clarity", "Clareza"), was: bm.match + "%", now: m.match + "%", t: trend(m.match - bm.match) });
    if (m.wpm && bm.wpm) rows.push({ n: L("Pace", "Ritmo"), was: bm.wpm + " wpm", now: m.wpm + " wpm", t: trend(dist(bm.wpm) - dist(m.wpm)) });
    if ((m.match == null || sameText) && m.fillersPerMin != null && bm.fillersPerMin != null) rows.push({ n: L("Fillers per minute", "Vícios de linguagem por minuto"), was: bm.fillersPerMin, now: m.fillersPerMin, t: trend(bm.fillersPerMin - m.fillersPerMin) });
    if ((m.match == null || sameText) && m.speakSeconds && bm.speakSeconds) rows.push({ n: L("Time speaking", "Tempo falando"), was: Math.round(bm.speakSeconds) + " s", now: Math.round(m.speakSeconds) + " s", t: trend(Math.round(m.speakSeconds) - Math.round(bm.speakSeconds)) });
    // every card of the details sheet (owner): melody, how sentences ended (pitch and volume), power language
    for (const r of voiceRows(bm, m)) rows.push({ n: r[0], was: r[1], now: r[2], t: r[3] });
  }
  rows.forEach((r) => (r.up = r.t === "up"));
  const ups = rows.filter((r) => r.up).length, bests = scored.filter(isBest).length;
  const compare = rows.length
    ? `<div class="card outline"><span class="label">${sameText ? L("Your First Take vs. your Hot Take", "Sua primeira tentativa vs. seu improviso") : L("You today vs. your Day 1", "Você hoje vs. seu Dia 1")}</span>
        <b style="font-family:var(--head);font-size:18px">${ups ? L(`Better on ${ups} of ${rows.length}`, `Melhor em ${ups} de ${rows.length}`) : L("Holding steady", "Estável")}${bests ? ` <span class="chip on">★ ${L(`${bests} personal best${bests > 1 ? "s" : ""}`, `${bests} ${bests > 1 ? "recordes pessoais" : "recorde pessoal"}`)}</span>` : ""}</b>
        ${cmpTable(rows.map((r) => [r.n, esc(String(r.was)), esc(String(r.now)), r.t]), sameText ? L("First Take", "Primeira tentativa") : L("Day 1", "Dia 1"), sameText ? L("Hot Take", "Improviso") : L("Today", "Hoje"))}
        <p class="small muted">${sameText ? L("Same text, before and after today's skill. Listen to both: your ears are the best judge.", "Mesmo texto, antes e depois da habilidade de hoje. Ouça as duas: seus ouvidos são o melhor juiz.") : L("Different texts: compare how you sound (pace, pauses, confidence), not the words.", "Textos diferentes: compare como você soa (ritmo, pausas, confiança), não as palavras.")}</p>
        ${base.clipId ? playerHTML(base.clipId, sameText ? L("First Take", "Primeira tentativa") : L("Day 1", "Dia 1")) : ""}${playerHTML(main.clipId, sameText ? L("Hot Take", "Improviso") : L("Today", "Hoje"))}</div>`
    : day !== 1 && todays.some((r) => r.clipId)
      // the comparison needs today's scores: until they're ready, play today's own recordings (never Day 1's)
      ? `<div class="card outline"><span class="label">${L("Today's recordings", "Gravações de hoje")}</span>
        <p class="small muted" style="margin:0">${waiting ? L("Still being scored: the comparison appears here in a moment.", "Ainda sendo avaliadas: a comparação aparece aqui em instantes.") : L("Listen to both: your ears are the best judge.", "Ouça as duas: seus ouvidos são o melhor juiz.")}</p>
        ${todays.filter((r) => r.clipId).map((r) => playerHTML(r.clipId, r.role === "cold" ? L("First Take", "Primeira tentativa") : r.role === "hot" ? L("Hot Take", "Improviso") : L("Your recording", "Sua gravação"))).join("")}</div>`
    : day === 1 && S.baseline.free?.clipId
      ? `<div class="card outline"><span class="label">${L("Your starting line", "Seu ponto de partida")}</span><p class="small">${L("This is how you sound today. Every week you'll compare a new recording with this one, and hear the change yourself.", "É assim que você soa hoje. Toda semana você vai comparar uma nova gravação com esta e ouvir a mudança por conta própria.")}</p>${playerHTML(S.baseline.free.clipId, L("Day 1", "Dia 1"))}</div>`
      : "";
  shell(`<div class="stack" style="padding-top:32px;gap:10px"><span class="label" style="color:var(--good)">${DD.final ? L("Course complete", "Curso concluído") : DD.boss ? L(`Week ${DD.week} complete`, `Semana ${DD.week} concluída`) : L(esc(DD.label) + " complete", esc(dayLabel(DD)) + " concluído")}</span>
      <h1>${DD.final ? L("You are a Leader.", "Você é um líder.") : DD.boss ? L(`You finished Week ${DD.week}.`, `Você terminou a Semana ${DD.week}.`) : L("Nice work.", "Bom trabalho.")}</h1>
      ${DD.boss ? `<div class="card accent"><b>${L("Rank", "Nível")}: ${esc(rankNow())}</b><p class="small">${DD.final ? L("Four weeks, done. Keep the habit: one recording a day.", "Quatro semanas concluídas. Mantenha o hábito: uma gravação por dia.") : L(`Week ${DD.week + 1}, ${WEEK_NAMES[DD.week + 1]}, is unlocked.`, `A Semana ${DD.week + 1}, ${weekName(DD.week + 1)}, está liberada.`)}</p></div>` : ""}
      <p class="muted">${L(`Today you spoke for ${todayMin < 1 ? Math.round(todayMin * 60) + " seconds" : todayMin.toFixed(1) + " minutes"}${todayMin >= goal ? ". Goal for this day reached!" : ` (goal for this day: ${goal} ${goal === 1 ? "minute" : "minutes"}).`} In total: ${Math.round(S.talkSeconds / 60)} minutes.`,
        `Hoje você falou por ${todayMin < 1 ? Math.round(todayMin * 60) + " segundos" : todayMin.toFixed(1).replace(".", ",") + " minutos"}${todayMin >= goal ? ". Meta deste dia atingida!" : ` (meta deste dia: ${minText(goal)} ${goal < 2 ? "minuto" : "minutos"}).`} No total: ${Math.round(S.talkSeconds / 60)} minutos.`)}</p></div>
    ${compare}
    ${weekSpeechCard(DD.week)}
    ${waiting ? `<p class="small muted"><span class="spinner" style="display:inline-block;vertical-align:-3px"></span> ${L(`${waiting} recording${waiting > 1 ? "s are" : " is"} still being scored. The numbers appear here and in Progress.`, `${waiting} ${waiting > 1 ? "gravações ainda estão" : "gravação ainda está"} recebendo nota. Os números aparecem aqui e em Progresso.`)}</p>` : ""}
    <div class="metrics"><div class="metric"><span>${L("Points", "Pontos")}</span><b>${S.xp}</b></div><div class="metric"><span>${L("Days in a row", "Dias seguidos")}</span><b>${S.streak}</b></div><div class="metric"><span>${L("Cards", "Cartões")}</span><b>${S.cards.length}</b></div></div>
    ${S.profile.tester ? `<div class="card"><b>${L("How was today? (helps improve the course)", "Como foi hoje? (ajuda a melhorar o curso)")}</b>
      <div class="row">${[1, 2, 3, 4, 5].map((n) => `<button class="btn small ghost" data-r="${n}">${n}</button>`).join("")}</div>
      <textarea rows="3" placeholder="${L("What would you change about today's session?", "O que você mudaria na sessão de hoje?")}" data-dnote></textarea>
      <button class="btn small ghost" data-savenote style="align-self:flex-start">${L("Save feedback", "Salvar opinião")}</button></div>` : ""}
    ${nextDay ? `<a class="btn primary block" href="#/">${L("Next: ", "Próximo: ")}${esc(dayLabel(nextDay))}</a><p class="small muted" style="text-align:center;margin-top:-4px">${esc(titleAfterLabel(nextDay))}</p>` : `<a class="btn primary block" href="#/progress">${L("See your progress", "Ver seu progresso")}</a>`}`, { session: true });
  wirePlayers(app);
  // recordings still being scored: show the comparison here as soon as their scores are ready
  if (waiting) { const here = location.hash, iv = setInterval(() => { if (location.hash !== here) return clearInterval(iv); if (!Object.values(dayState(day).steps).some((r) => r?.pending)) { clearInterval(iv); done(day); } }, 2000); }
  if (waiting) ensureModel();
  if (!S.profile.tester) return;
  let rating = null;
  app.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => { rating = +b.dataset.r; app.querySelectorAll("[data-r]").forEach((x) => x.classList.toggle("primary", x === b)); }));
  app.querySelector("[data-savenote]").onclick = () => {
    const t = app.querySelector("[data-dnote]").value.trim();
    S.feedback.push({ at: new Date().toISOString(), day, where: "end of day", text: `Rating ${rating ?? "–"}/5. ${t}` });
    persist(); toast(L("Feedback saved", "Opinião salva"));
  };
}

// ----- progress -----
// Everything recorded, oldest first: [{day, boss, idx, role, metrics, at}]
function allResults() {
  const out = [];
  for (const d of ALL) for (const [i, r] of Object.entries(S.days[d.day]?.steps || {})) if (r?.metrics) out.push({ day: d.day, boss: !!d.boss, label: d.label, week: d.week, idx: +i, ...r });
  return out.sort((a, b) => a.at - b.at);
}
// Is this result the best so far on its main number (clarity for readings, fillers for free talks)?
function isBest(res) {
  const m = res.metrics; if (!m || res.pending) return false;
  const others = allResults().filter((r) => r.at !== res.at && !r.pending);
  if (m.match != null) { const prev = others.filter((r) => r.metrics.match != null); return prev.length >= 1 && m.match > Math.max(...prev.map((r) => r.metrics.match)); }
  if (m.words > 40 && m.fillersPerMin != null) { const prev = others.filter((r) => r.metrics.match == null && r.metrics.words > 40); return prev.length >= 1 && m.fillersPerMin < Math.min(...prev.map((r) => r.metrics.fillersPerMin)); }
  return false;
}
const dayName = (r) => (r.boss ? L(`W${r.week} Boss`, `Boss S${r.week}`) : L(r.label || "Day " + r.day, String(r.label || "Day " + r.day).replace(/^Day /, "Dia ")));
const shortName = (r) => (r.boss ? (r.day === 24 ? "Final" : "Boss") : (r.label || "Day " + r.day).replace("Day ", "D"));
const ROLE_PT = { Read: "Leitura", Story: "História", Mirror: "Espelho", Talk: "Fala", Take: "Gravação" };
// the owner's names for the two takes (charts and tips); other recordings keep their short names
const takeName = (r) => (r.role === "cold" ? L("First Take", "Primeira tentativa") : r.role === "hot" ? L("Hot Take", "Improviso") : roleName(r));
const roleName = (r) => { const n = ({ cold: "Cold", hot: "Hot", read: "Read", "boss-read": "Read", "boss-free": "Story", "boss-cold": "Cold", "boss-hot": "Hot", "final-read": "Read", "final-free": "Mirror", "final-talk": "Talk" })[r.role] || "Take"; return L(n, ROLE_PT[n] || n); };

// The charts use L/R/T/B as margins, so their words go through `tr` (same as L()).
const tr = L;
// Line chart: Machine Match over every reading, with the 95% goal line.
function matchChart(rs) {
  const pts = rs.filter((r) => r.metrics.match != null).slice(-8);
  if (!pts.length) return `<p class="small muted">${tr("Read a text aloud to start this chart.", "Leia um texto em voz alta para começar este gráfico.")}</p>`;
  const W = 340, H = 200, L = 34, R = 14, T = 22, B = 40, hi = 100;
  const lo = Math.max(0, Math.min(80, Math.floor((Math.min(...pts.map((p) => p.metrics.match)) - 5) / 10) * 10));
  const x = (i) => (pts.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (pts.length - 1));
  const y = (v) => T + ((hi - Math.max(lo, v)) * (H - T - B)) / (hi - lo);
  const grid = [lo, (lo + hi) / 2, hi].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#EEF0F3"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="#5B6070">${v}%</text>`).join("");
  const goal = `<line x1="${L}" x2="${W - R}" y1="${y(95)}" y2="${y(95)}" stroke="#0B7A4B" stroke-width="1.5" stroke-dasharray="4 4"/><text x="${L + 4}" y="${y(95) + 13}" font-size="10" font-weight="600" fill="#0B7A4B">${tr("Goal", "Meta")} 95%</text>`;
  const area = pts.length > 1 ? `<path d="M${x(0)},${y(lo)} ${pts.map((p, i) => `L${x(i)},${y(p.metrics.match)}`).join(" ")} L${x(pts.length - 1)},${y(lo)} Z" fill="url(#mm)" />` : "";
  const line = pts.length > 1 ? `<polyline points="${pts.map((p, i) => `${x(i)},${y(p.metrics.match)}`).join(" ")}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : "";
  const dots = pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.metrics.match)}" r="5" fill="var(--accent)" stroke="#fff" stroke-width="2"/>
    <circle cx="${x(i)}" cy="${y(p.metrics.match)}" r="16" fill="transparent" data-tip="${dayName(p)} · ${roleName(p)}: ${tr(`${p.metrics.match}% understood`, `${p.metrics.match}% entendido`)}"/>
    <text x="${x(i)}" y="${H - 22}" text-anchor="middle" font-size="10" font-weight="600" fill="#3B4150">${shortName(p)}</text><text x="${x(i)}" y="${H - 9}" text-anchor="middle" font-size="9" fill="#5B6070">${roleName(p).toLowerCase()}</text>`).join("");
  const last = pts[pts.length - 1];
  const lastLbl = `<text x="${x(pts.length - 1)}" y="${y(last.metrics.match) - 12}" text-anchor="${pts.length > 1 ? "end" : "middle"}" font-size="12" font-weight="700" fill="#0F1222">${last.metrics.match}%</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${tr("Machine Match for each reading", "Entendimento da máquina em cada leitura")}: ${pts.map((p) => `${dayName(p)} ${p.metrics.match}%`).join(", ")}">
    <defs><linearGradient id="mm" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".18"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
    ${grid}${goal}${area}${line}${dots}${lastLbl}</svg>`;
}

// Dot plot: pace of every recording against the 120–160 "leader zone".
function paceChart(rs) {
  const pts = rs.filter((r) => r.metrics.wpm > 0 && r.metrics.words > 5);
  if (!pts.length) return `<p class="small muted">${tr("Record a First Take to see your pace.", "Grave uma primeira tentativa para ver seu ritmo.")}</p>`;
  // fixed colours (not the menu colour, which can be green too): green inside the zone, amber outside
  const IN = "#0B7A4B", OUT = "#D97706";
  const W = 340, rowH = 34, L = 104, R = 14, T = 26, lo = 60, hi = 220;
  const rows = pts.slice(-8);
  const H = T + rows.length * rowH + 22;
  const x = (v) => L + ((Math.min(hi, Math.max(lo, v)) - lo) * (W - L - R)) / (hi - lo);
  const zone = `<rect x="${x(120)}" y="${T - 8}" width="${x(160) - x(120)}" height="${rows.length * rowH + 4}" rx="6" fill="#E7F6EF"/>
    <text x="${(x(120) + x(160)) / 2}" y="${T - 12}" text-anchor="middle" font-size="10" font-weight="600" fill="${IN}">${TRV ? tr("Calm zone", "Zona calma") : tr("Leader zone", "Zona de líder")} 120–160</text>`;
  const axis = [60, 100, 140, 180, 220].map((v) => `<text x="${x(v)}" y="${H - 4}" text-anchor="middle" font-size="10" fill="#5B6070">${v}</text>`).join("");
  const marks = rows.map((p, i) => {
    const cy = T + i * rowH + rowH / 2 - 6, inZone = p.metrics.wpm >= 120 && p.metrics.wpm <= 160;
    return `<text x="0" y="${cy - 2}" font-size="11" font-weight="600" fill="#3B4150">${dayName(p)}</text><text x="0" y="${cy + 11}" font-size="10" fill="#5B6070">${esc(takeName(p))}</text>
      <line x1="${L}" x2="${W - R}" y1="${cy}" y2="${cy}" stroke="#EEF0F3"/>
      <circle cx="${x(p.metrics.wpm)}" cy="${cy}" r="6" fill="${inZone ? IN : OUT}" stroke="#fff" stroke-width="2"/>
      <circle cx="${x(p.metrics.wpm)}" cy="${cy}" r="15" fill="transparent" data-tip="${dayName(p)} · ${esc(takeName(p))}: ${p.metrics.wpm} ${tr("words per minute", "palavras por minuto")}${inZone ? tr(" (in the zone)", " (na zona)") : p.metrics.wpm > 160 ? tr(" (a bit fast)", " (um pouco rápido)") : tr(" (a bit slow)", " (um pouco devagar)")}"/>`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${tr("Pace of each recording in words per minute", "Ritmo de cada gravação em palavras por minuto")}: ${rows.map((p) => `${dayName(p)} ${takeName(p)} ${p.metrics.wpm}`).join(", ")}">${zone}${marks}${axis}</svg>
    <div class="row small muted" style="gap:14px;flex-wrap:wrap"><span class="row" style="gap:6px"><i class="dot" style="background:${IN}"></i>${tr("120–160: in the zone", "120–160: na zona")}</span><span class="row" style="gap:6px"><i class="dot" style="background:${OUT}"></i>${tr("Too slow or too fast", "Devagar ou rápido demais")}</span></div>`;
}

// Bars: speaking minutes per day.
function talkChart(rs, week) {
  const per = ALL.filter((d) => d.week === week).map((d) => ({ d, min: (S.days[d.day]?.talk ?? rs.filter((r) => r.day === d.day).reduce((a, r) => a + (r.metrics.speakSeconds || 0), 0)) / 60 }));
  per.forEach((p) => { p.goal = dayGoal(p.d); p.done = !!S.days[p.d.day]?.done; }); // the goal shows once the day is finished (owner); every goal still sets the scale, so bars keep their height
  const max = Math.max(...per.map((p) => Math.max(p.min, p.goal))) * 1.08, GOOD = "#0B7A4B"; // never the menu color: it can be green too
  const W = 340, H = 188, L = 34, R = 2, T = 28, B = 42, bw = (W - L - R) / per.length, yOf = (v) => H - B - (v / max) * (H - T - B);
  const bars = per.map((p, i) => {
    const h = Math.max(4, H - B - yOf(p.min)), bx = L + i * bw + 8, w = bw - 16, by = H - B - h, gy = yOf(p.goal);
    return `${p.min > 0 ? `<path d="M${bx},${H - B} V${by + 4} a4,4 0 0 1 4,-4 h${w - 8} a4,4 0 0 1 4,4 V${H - B} Z" fill="var(--accent)"/>` : `<rect x="${bx}" y="${H - B - 3}" width="${w}" height="3" rx="1.5" fill="#E6E8EE"/>`}
      ${p.done ? `<line x1="${bx - 5}" x2="${bx + w + 5}" y1="${gy}" y2="${gy}" stroke="#fff" stroke-width="5"/><line x1="${bx - 4}" x2="${bx + w + 4}" y1="${gy}" y2="${gy}" stroke="${GOOD}" stroke-width="2.5" stroke-linecap="round" data-goal="${p.goal}"/>` : ""}
      ${p.min > 0 ? `<text x="${bx + w / 2}" y="${(p.done ? Math.min(by, gy) : by) - 7}" text-anchor="middle" font-size="11" font-weight="600" fill="#0F1222">${p.min < 1 ? Math.round(p.min * 60) + "s" : minText(p.min.toFixed(1)) + "m"}</text>` : ""}
      <text x="${bx + w / 2}" y="${H - 24}" text-anchor="middle" font-size="10" fill="#5B6070">${esc(p.d.label.replace("Day ", "D"))}</text>
      ${p.done ? `<text x="${bx + w / 2}" y="${H - 6}" text-anchor="middle" font-size="11" font-weight="600" fill="${GOOD}" data-goalnum>${minText(p.goal)}m</text>` : ""}
      <rect x="${L + i * bw}" y="${T}" width="${bw}" height="${H - T}" fill="transparent" data-tip="${esc(dayLabel(p.d))}: ${tr(`${Math.round(p.min * 60)} seconds of speaking`, `${Math.round(p.min * 60)} segundos de fala`)}${p.done ? tr(`, goal ${p.goal} min`, `, meta ${minText(p.goal)} min`) : ""}"/>`; // the tap area last, so a tap on a number works too
  }).join("") + (per.some((p) => p.done) ? `<text x="0" y="${H - 6}" font-size="11" font-weight="600" fill="${GOOD}" data-goalword>${tr("Goal", "Meta")}</text>` : ""); // the word once, on the left (owner)
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${tr("Speaking time per day, with the goal of each finished day", "Tempo de fala por dia, com a meta de cada dia concluído")}: ${per.map((p) => `${dayLabel(p.d)} ${Math.round(p.min * 60)} ${tr("seconds", "segundos")}${p.done ? `, ${tr("goal", "meta")} ${minText(p.goal)} min` : ""}`).join(", ")}"><line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="#E6E8EE"/>${bars}</svg>`;
}

let progTab = "Overview";
// ---------- weekly ranking ("Ranking da semana": Progresso, and one line on Today) ----------
// The server keeps the numbers (server/worker.js, GET /rank); only learners who joined are listed, by display name.
const rankBy = "points"; // the ranking counts points only (owner); the server still knows minutes
const ordinal = (n) => (isPT() ? `${n}º` : n + ((n % 100 > 10 && n % 100 < 14) ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"));
function rankSectionHTML() {
  if (!syncOn()) return "";
  return `<section class="card textcard rankcard" data-rank aria-labelledby="rankh">
    <div class="row between" style="gap:8px"><h2 class="rankh" id="rankh">${L("This week's ranking", "Ranking da semana")}</h2><span class="chip on rankchip" data-rankchip hidden>🥇 ${L("You're leading", "Você está na frente")}</span></div>
    <div class="stack" style="gap:10px" data-rankbody aria-live="polite"></div>
    <p class="small muted">${L("Points earned this week, since Monday. It starts again every Monday; your total since you started is below and on Today.", "Pontos ganhos nesta semana, desde segunda-feira. Recomeça toda segunda; o seu total desde o início está abaixo e em Hoje.")}</p></section>`;
}
function rankBodyHTML(j) {
  const by = j.by === "minutes" ? "minutes" : "points";
  const list = j.top.length
    ? `<ol class="ranklist">${j.top.map((x, i) => `<li class="${x.me ? "me" : ""}"><span class="rpos">${i + 1}</span><span class="rname"><span class="rn">${esc(x.name)}</span>${x.me ? `<span class="you">${L("You", "Você")}</span>` : ""}</span><span class="rnum"><b>${x.points} pts</b></span></li>`).join("")}</ol>`
    : `<p class="small rankempty">${L("Be one of the first this week.", "Seja um dos primeiros desta semana.")}</p>`;
  const me = j.me, joined = me ? me.on : !!S.rank?.on;
  const mine = me ? (by === "minutes" ? L(`${me.minutes} minutes`, `${me.minutes} minutos`) : L(`${me.points} points`, `${me.points} pontos`)) : "";
  let line = "";
  if (joined && me?.rank) {
    line = me.rank === 1 ? L("You're in 1st place. Keep it up!", "Você está em 1º lugar. Continue assim!")
      : me.next ? L(`You're ${ordinal(me.rank)} · ${me.next.gap} ${by === "minutes" ? "min" : me.next.gap === 1 ? "point" : "points"} to pass ${esc(me.next.name)}`, `Você está em ${ordinal(me.rank)} · ${me.next.gap === 1 ? "falta" : "faltam"} ${me.next.gap} ${by === "minutes" ? "min" : me.next.gap === 1 ? "ponto" : "pontos"} para ${esc(me.next.name)}`)
      : L(`You're ${ordinal(me.rank)}.`, `Você está em ${ordinal(me.rank)}.`);
    line = `<p class="small rankme">${line}</p>`;
  } else if (joined) {
    line = `<p class="small rankme">${me ? L(`You: ${mine} this week. Practice to appear in the ranking.`, `Você: ${mine} esta semana. Pratique para aparecer no ranking.`) : L("You joined. Your name appears after your next practice.", "Você entrou. Seu nome aparece depois da sua próxima prática.")}</p>`;
  } else {
    line = `<div class="stack" style="gap:8px"><p class="small rankme">${me ? L(`You: ${mine} this week. Join the ranking to appear.`, `Você: ${mine} esta semana. Entre no ranking para aparecer.`) : L("Join the ranking to appear.", "Entre no ranking para aparecer.")}</p>
      <button class="btn small ghost" style="align-self:flex-start;background:#fff" data-rankjoin>${L("Join the ranking", "Entrar no ranking")}</button></div>`;
  }
  return list + line + pastHTML(me);
}
// Last week's place and the medals won (top 3 by points), so a good week is remembered after Monday's reset.
const MEDAL = { 1: "🥇", 2: "🥈", 3: "🥉" };
function pastHTML(me) {
  if (!me) return "";
  const last = me.last, medals = me.medals || [];
  let out = "";
  if (last?.rank) out += `<p class="small ranklast">${last.rank <= 3 ? `${MEDAL[last.rank]} ` : ""}${(last.points != null ? L(`Last week you finished ${ordinal(last.rank)} with ${last.points} points.`, `Na semana passada você terminou em ${ordinal(last.rank)} com ${last.points} pontos.`) : L(`Last week you finished ${ordinal(last.rank)}.`, `Na semana passada você terminou em ${ordinal(last.rank)}.`))}</p>`;
  if (medals.length) {
    const n = (r) => medals.filter((m) => m.rank === r).length;
    out += `<div class="medals"><span class="label">${L("Your medals", "Suas medalhas")}</span><div class="medalrow">${[1, 2, 3].map((r) => `<button type="button" class="medal${n(r) ? "" : " none"}" data-medal="${r}" aria-label="${L(`${n(r)} × ${ordinal(r)} place: see the weeks`, `${n(r)} × ${ordinal(r)} lugar: ver as semanas`)}">${MEDAL[r]}<b>${n(r)}</b></button>`).join("")}</div></div>`;
  }
  return out;
}
// Tap a medal: the weeks it was won (Monday to Sunday), with the points; the other medals are listed below.
function openMedals(medals, first) {
  const range = (w) => { const a = new Date(w + "T12:00:00"), b = new Date(a); b.setDate(a.getDate() + 6); const f = (d, o) => d.toLocaleDateString(L("en-GB", "pt-BR"), o);
    return a.getMonth() === b.getMonth() ? `${a.getDate()}–${f(b, { day: "numeric", month: "short", year: "numeric" })}` : `${f(a, { day: "numeric", month: "short" })} – ${f(b, { day: "numeric", month: "short", year: "numeric" })}`; };
  const ord = [first, ...[1, 2, 3].filter((r) => r !== first)];
  const rows = ord.flatMap((r) => medals.filter((m) => m.rank === r).sort((x, y) => y.week.localeCompare(x.week)));
  openSheet(L("Your medals", "Suas medalhas"), rows.length
    ? `<ul class="medallist">${rows.map((m) => `<li><span class="mm">${MEDAL[m.rank]}</span><span class="mt"><b>${L(`${ordinal(m.rank)} place`, `${ordinal(m.rank)} lugar`)}</b><span class="small muted">${L("Week of", "Semana de")} ${esc(range(m.week))}</span></span><span class="mp">${m.points != null ? L(`${m.points} pts`, `${m.points} pts`) : ""}</span></li>`).join("")}</ul>
       <p class="small muted">${L("Medals from your last 12 weeks in the ranking, by points.", "Medalhas das suas últimas 12 semanas no ranking, por pontos.")}</p>`
    : `<p class="small">${L("No medals yet. Finish a week in the top 3 to win one.", "Ainda sem medalhas. Termine uma semana entre os 3 primeiros para ganhar uma.")}</p>`);
}
function wireRankSection(box) {
  if (!box) return;
  const body = box.querySelector("[data-rankbody]");
  const draw = (j) => {
    body.innerHTML = rankBodyHTML(j);
    box.querySelector("[data-rankchip]").hidden = !(j.me?.rank === 1 && (j.by === "minutes" ? j.me.minutes : j.me.points) > 0); // only when really 1st this week
    body.querySelectorAll("[data-medal]").forEach((b) => (b.onclick = () => openMedals(j.me?.medals || [], +b.dataset.medal)));
    const jb = body.querySelector("[data-rankjoin]");
    if (jb) jb.onclick = () => openRankSheet(() => load());
  };
  const load = async () => {
    const by = rankBy, c = rankCached(by);
    if (c) draw(c); else body.innerHTML = `<p class="small muted row" style="gap:8px"><span class="spinner"></span>${L("Loading the ranking…", "Carregando o ranking…")}</p>`;
    const j = await rankGet(by);
    if (!box.isConnected || by !== rankBy) return;
    if (j) draw(j);
    else if (!c) {
      // offline, or the server didn't answer: say which, and offer to try again
      body.innerHTML = navigator.onLine === false ? `<p class="small muted">${L("The ranking shows up when you're online.", "O ranking aparece quando você estiver online.")}</p>`
        : `<div class="stack" style="gap:8px"><p class="small muted">${L("The ranking couldn't load right now.", "Não foi possível carregar o ranking agora.")}</p><button class="btn small ghost" style="align-self:flex-start;background:#fff" data-rankretry>${L("Try again", "Tentar de novo")}</button></div>`;
      const rb = body.querySelector("[data-rankretry]"); if (rb) rb.onclick = () => load();
    }
  };
  load();
}
// A small sheet to join: the display name (prefilled "First L."), then Join.
function openRankSheet(after) {
  const start = S.rank?.name || defaultRankName(S.profile.name);
  openSheet(L("Join the weekly ranking", "Entrar no ranking da semana"), `<p class="small muted">${L("Other learners see your nickname with your points this week. We never show your email.", "Outros alunos veem seu apelido com seus pontos da semana. Nunca mostramos seu e-mail nem seu nome completo.")}</p>
    <label>${L("Nickname in the ranking", "Apelido no ranking")} <input type="text" data-rname maxlength="24" autocomplete="off" placeholder="Ana S." value="${esc(start)}"></label>
    <p class="small muted" data-rmsg role="status">${L("2 to 24 letters, numbers, spaces, dots or hyphens.", "De 2 a 24 letras, números, espaços, pontos ou hífens.")}</p>
    <button class="btn primary block" data-rgo>${L("Join the ranking", "Entrar no ranking")}</button>
    <p class="small muted">${L("To leave: Settings → Account and backup.", "Para sair: Ajustes → Conta e backup.")}</p>`, (sh, close) => {
    const inp = sh.querySelector("[data-rname]"), msg = sh.querySelector("[data-rmsg]");
    sh.querySelector("[data-rgo]").onclick = async (e) => {
      const name = validRankName(inp.value);
      if (!name) { msg.className = "small bad"; msg.textContent = L("Use 2 to 24 letters, numbers, spaces, dots or hyphens. No emails or links.", "Use de 2 a 24 letras, números, espaços, pontos ou hífens. Sem e-mails nem links."); return; }
      const b = e.currentTarget; b.disabled = true; b.innerHTML = `<span class="spinner"></span> ${L("Joining…", "Entrando…")}`;
      const r = await rankSet(true, name);
      if (r?.error === "name") { b.disabled = false; b.textContent = L("Join the ranking", "Entrar no ranking"); msg.className = "small bad"; msg.textContent = L("Please choose another name.", "Escolha outro nome, por favor."); return; }
      close();
      toast(r ? L("You're in the ranking", "Você entrou no ranking") : L("Saved. You join the ranking when you're online.", "Salvo. Você entra no ranking quando estiver online."));
      after?.();
    };
  });
}
// Today: one line under the Start button (only when there is something to say).
async function fillRankMini(el) {
  if (!el) return;
  const draw = (j) => {
    const me = j?.me, on = me ? me.on : !!S.rank?.on;
    let t = "";
    if (on && me?.rank) t = L(`You're ${ordinal(me.rank)} this week`, `Você está em ${ordinal(me.rank)} lugar esta semana`);
    else if (!on && j) t = L("This week's ranking: join and see your place", "Ranking da semana: entre e veja sua posição");
    el.hidden = !t;
    el.innerHTML = t ? `<span class="rankico" aria-hidden="true">${I.chart}</span><span class="small" style="flex:1;font-weight:600">${t}</span><span class="chev" aria-hidden="true">›</span>` : "";
  };
  const c = rankCached("points"); if (c) draw(c);
  const j = await rankGet("points");
  if (el.isConnected && j) draw(j);
}

// Every day's recordings in Progress (owner's rule for the whole course): when a day has a First Take and a Hot Take they are
// shown side by side with what changed; otherwise the day's recordings are simply there to play. The Day 1 tab is the
// starting line: its two recordings (speaking freely, reading aloud), the copies kept for the online backup.
function takesDays() {
  return ALL.map((d) => {
    if (d.day === 1) {
      const rest = [[S.baseline.free, L("Speaking freely", "Fala livre"), "free"], [S.baseline.read, L("Reading aloud", "Leitura em voz alta"), "read"]]
        .filter(([r]) => r?.clipId).map(([r, label, k]) => ({ r, label, idx: d.steps.findIndex((x) => x.baseline === k) }));
      return rest.length ? { day: 1, week: d.week, title: T(d, "title"), pair: null, rest } : null;
    }
    const recs = Object.entries(S.days[d.day]?.steps || {}).map(([i, r]) => ({ r, st: d.steps[+i] || {}, idx: +i }))
      .filter(({ r, st }) => r?.clipId && r.metrics && !st.baseline).sort((x, y) => x.r.at - y.r.at);
    // the day's Leader Line: every kept try (the newest 3, kept since v26.1), each with its score (owner)
    const lts = d.boss ? [] : (S.twTries?.[`x0:${lineFor(d.day).replace(/\s*\[p\]\s*/g, " ")}`] || []).filter((x) => x.clip);
    const own = S.days[d.day]?.free;
    if (!recs.length && !lts.length && !own?.clipId) return null;
    const cold = recs.filter((x) => x.r.role === "cold").pop(), hot = recs.filter((x) => x.r.role === "hot").pop();
    const pair = cold && hot ? { cold: cold.r, hot: hot.r, coldIdx: cold.idx, hotIdx: hot.idx } : null;
    const rest = recs.filter((x) => !pair || (x !== cold && x !== hot)).map(({ r, st, idx }) => ({ r, idx, label: st.role === "cold" ? L("First Take", "Primeira tentativa") : stepLabel(st).replace(/\s*\([^)]*\)\s*$/, "") })); // short names (no bracketed note): fit a 390 px player
    if (own?.clipId) rest.push({ r: own, idx: d.steps.indexOf(hotStep(d)), label: FREE_NAME() });
    lts.forEach((x, k) => rest.push({ r: { clipId: x.clip, at: 0 }, idx: d.steps.length - 1, label: lts.length > 1 ? `Leader Line · ${L(`try ${k + 1}`, `${k + 1}ª`)}` : "Leader Line", score: x.match }));
    return { day: d.day, week: d.week, title: T(d, "title"), pair, rest };
  }).filter(Boolean);
}
let takesDay = null;
function drawTakes(box) {
  const list = takesDays(); if (!list.length) return;
  const t = list.find((x) => x.day === takesDay) || list[list.length - 1];
  // owner's design: a week stepper (‹ Week 1 · its name ›) over a progress track of its days (done ✓, the chosen one large),
  // then one box with everything about First Take vs. Hot Take: a summary (better on X of N, the best gains, one thing to
  // work on), their two rows and the full table; the day's other recordings come after it, under their own label (owner)
  const has = new Set(list.map((x) => x.day)), weeksWith = [...new Set(list.map((x) => x.week))].sort((a, b) => a - b);
  const inWeek = ALL.filter((d) => d.week === t.week);
  const prevW = weeksWith.filter((w) => w < t.week).pop(), nextW = weeksWith.find((w) => w > t.week);
  const lastDone = inWeek.reduce((m, d, i) => (has.has(d.day) ? i : m), -1);
  const rows = t.pair && !t.pair.cold.pending && !t.pair.hot.pending ? takeRows(t.pair.cold.metrics, t.pair.hot.metrics) : [];
  const ups = rows.filter((r) => r[3] === "up"), downs = rows.filter((r) => r[3] === "down");
  // clean white summary (owner): headline, one bar piece per measure (green = better), then a line per gain and one to work on
  const change = (r) => `${esc(String(r[1]).replace(/ (wpm|st|s)$/, ""))} → ${esc(r[2])}`;
  const summary = rows.length ? `<div class="tsum">
      <b class="tsumh">${ups.length ? L(`Better on ${ups.length} of ${rows.length}`, `Melhor em ${ups.length} de ${rows.length}`) : L("Holding steady", "Estável")}</b>
      ${ups.length ? `<div class="tsumbar" aria-hidden="true">${rows.map((_, i) => `<i${i < ups.length ? ' class="on"' : ""}></i>`).join("")}</div>` : ""}
      ${ups.slice(0, 3).map((r) => `<div class="tsumrow up"><span>${esc(r[0])}</span><b>${change(r)}</b></div>`).join("")}
      ${downs.length ? `<span class="tsumcap">${L("To work on", "Para trabalhar")}</span><div class="tsumrow work"><span>${esc(downs[0][0])}${/wpm/.test(downs[0][1]) ? `<small>${L("Aim for about 140.", "O ideal é cerca de 140.")}</small>` : ""}</span><b>${change(downs[0])}</b></div>` : `<span class="small muted">${L("Nothing went down. Keep it up!", "Nada piorou. Continue assim!")}</span>`}
    </div>` : `<p class="small muted tsumwait">${!t.pair ? "" : t.pair.cold.pending || t.pair.hot.pending ? L("The comparison appears once both takes are scored.", "A comparação aparece quando as duas gravações tiverem nota.")
      : `${L("One take couldn't be scored, so there is nothing to compare.", "Uma gravação não pôde ser avaliada, então não há o que comparar.")} <a href="#/day/${t.day}/${t.pair.cold.unscored ? t.pair.coldIdx : t.pair.hotIdx}">${L("Open it to try again", "Abrir para tentar de novo")} ›</a>`}</p>`;
  // each recording can open its score details (the same numbers as right after recording)
  const dets = [t.pair ? { r: t.pair.cold, label: L("First Take", "Primeira tentativa"), idx: t.pair.coldIdx } : null, t.pair ? { r: t.pair.hot, label: L("Hot Take", "Improviso"), idx: t.pair.hotIdx } : null, ...t.rest];
  const slim = (i) => { const x = dets[i]; if (!x?.r?.clipId) return ""; const canDet = x.r.metrics && !x.r.pending && !x.r.unscored && x.r.at;
    return playerHTML(x.r.clipId, x.label).replace('class="gplayer clip"', 'class="gplayer clip slim"').replace('<span class="small muted" data-pt></span>', `${x.score != null ? `<span class="trscore ${x.score >= 90 ? "good" : "fair"}">${x.score}%</span>` : ""}<span class="small muted" data-pt></span>${canDet ? `<button type="button" class="tdet" data-takedet="${i}">${L("Details", "Detalhes")} ›</button>` : ""}`); };
  const rest = t.rest.map((_, i) => slim(i + 2)).join("");
  const stepNum = (d) => (d.boss ? "★" : String(d.label || d.day).replace(/\D+/g, "") || d.day);
  box.innerHTML = `<span class="label">${L("Your recordings", "Suas gravações")}</span>
    <div class="wstep">
      <button type="button" class="warr" data-takeweek="${prevW || ""}" ${prevW ? "" : "disabled"} aria-label="${L("Previous week", "Semana anterior")}">‹</button>
      <div class="wmid"><b>${L("Week", "Semana")} ${t.week}</b><span>${esc(weekName(t.week))}</span></div>
      <button type="button" class="warr" data-takeweek="${nextW || ""}" ${nextW ? "" : "disabled"} aria-label="${L("Next week", "Próxima semana")}">›</button>
    </div>
    <div class="dtrack" style="--done:${lastDone < 0 ? 0 : (lastDone / Math.max(1, inWeek.length - 1)) * 100}%" role="group" aria-label="${L("Choose a day", "Escolha o dia")}">${inWeek.map((d) => {
      const on = d.day === t.day, ok = has.has(d.day);
      return `<button type="button" class="dst${on ? " on" : ok ? " ok" : " todo"}" data-takeday="${d.day}" ${ok ? "" : "disabled"} aria-pressed="${on}" aria-label="${esc(dayLabel(d))}"><b>${on ? stepNum(d) : ok ? "✓" : stepNum(d)}</b><span>${esc(dayLabel(d))}</span></button>`; }).join("")}</div>
    <b class="tdayh">${esc(dayWithTitle(dayDef(t.day)))}</b>
    ${t.pair ? `<section class="tpair" aria-labelledby="tpairh"><b class="tpairh" id="tpairh">${L("First Take vs. Hot Take", "Primeira tentativa vs. Improviso")}</b>
      ${summary}<div class="tslim">${slim(0) + slim(1)}</div>
      ${rows.length ? cmpTable(rows, L("First Take", "Primeira tentativa"), L("Hot Take", "Improviso")) : ""}</section>` : ""}
    ${t.pair && rest ? `<span class="label toth">${L("Other recordings from this day", "Outras gravações deste dia")}</span>` : ""}
    <div class="tslim">${rest}</div>`;
  wirePlayers(box);
  // a slim row opens into the full player (progress, −10s / +10s, speed) when it plays
  box.querySelectorAll(".gplayer.slim [data-pp]").forEach((b) => b.addEventListener("click", () => b.closest(".gplayer").classList.add("open")));
  box.querySelectorAll("[data-takedet]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const x = dets[+b.dataset.takedet]; if (x) takeDetails(t.day, x.r, x.label, x.idx); }));
  box.querySelectorAll("[data-takeweek]").forEach((b) => (b.onclick = () => { const w = +b.dataset.takeweek; if (!w) return; if (window.__sllPlaying) window.__sllPlaying.pause(); takesDay = list.filter((x) => x.week === w).pop().day; drawTakes(box); })); // a week opens on its latest day
  box.querySelectorAll("[data-takeday]").forEach((b) => (b.onclick = () => { if (window.__sllPlaying) window.__sllPlaying.pause(); takesDay = +b.dataset.takeday; drawTakes(box); }));
}

// Score details of one saved recording (Progress → Your recordings): the result, the coach's note, the words the
// machine missed and what it heard, with a link to the step itself (finished days open read only).
// Positions (whitespace words of `script`) the machine didn't catch, with today's scoring rules
function missedPositions(script, transcript, m = {}) {
  const re = script && transcript ? align(script, transcript) : null;
  const missed = new Set(re ? re.missed : m.missed || []), at = re ? new Set(re.missedAt) : m.missedAt ? new Set(m.missedAt) : null;
  const out = new Set(); let wi = -1, k = 0;
  for (const t of String(script || "").split(/\s+/).filter(Boolean)) { wi++; const w = words(t); if (at ? w.some((_, j) => at.has(k + j)) : missed.has(w[0])) out.add(wi); k += w.length; }
  return out;
}
function takeDetails(day, r, label, idx) {
  const D = dayDef(day), m = r.metrics || {}, vm = m.vm;
  const c = coach(D.focus, m, null);
  const headline = m.match != null ? L(`${m.match}% understood`, `${m.match}% entendido`) : L(`${Math.round(m.speakSeconds || 0)} s of speaking`, `${Math.round(m.speakSeconds || 0)} s de fala`);
  const st = idx >= 0 ? dayDef(day).steps[idx] : null, script = st?.mode === "read" && st.script ? scriptFor(st.script) : "";
  const { text: example, list: wrong } = slipsOf(day, st, r);
  const missed = script ? [] : [...new Set(m.missed || [])];
  const metric = (name, val, unit) => `<div class="metric"><span>${name}</span><b>${val}</b><span>${unit}</span></div>`;
  openSheet(`${label} · ${dayLabel(dayDef(day))}`, `
    <div><b style="font-family:var(--head);font-size:26px">${esc(headline)}</b>${r.at ? `<span class="small muted" style="display:block">${new Date(r.at).toLocaleDateString(L("en-GB", "pt-BR"), { day: "numeric", month: "long" })}</span>` : ""}</div>
    <div class="metrics">${metric(L("Pace", "Ritmo"), m.wpm || "–", L("words per minute", "palavras por minuto"))}${metric(L("Fillers", "Vícios de linguagem"), m.fillersPerMin != null ? num(m.fillersPerMin) : "–", L("per minute", "por minuto"))}${metric(L("Speaking", "Falando"), m.speakSeconds ? Math.round(m.speakSeconds) + " s" : "–", L("time", "tempo"))}</div>
    ${vm || m.power != null ? `<div class="metrics">${vm ? metric(L("Melody", "Melodia"), vm.melody, L("semitones", "semitons")) + metric(L("Pitch at the end", "Tom no final"), vm.falling + "%", L("of sentences went down", "das frases desceram")) : ""}${m.power != null ? metric(L("Power language", "Linguagem de poder"), m.power, L("score", "nota")) : ""}</div>` : ""}
    <div class="card outline"><p class="small" style="margin:0"><b>${L("Well done:", "Muito bem:")}</b> ${esc(c.strength)}</p><p class="small" style="margin:6px 0 0"><b>${L("One fix:", "Um ajuste:")}</b> ${esc(c.fix)}</p></div>
    ${playerHTML(r.clipId, L("Your recording", "Sua gravação"))}
    ${missed.length ? `<div class="card outline"><span class="label">${L("Words the machine missed", "Palavras que a máquina não entendeu")}</span><div class="chips">${missed.slice(0, 30).map((w) => `<span class="chip miss">${esc(w)}</span>`).join("")}</div></div>` : ""}
    ${script ? annotatedTranscript(script, m, { missed: missedPositions(script, r.transcript, m), label: L("Your text: what to work on", "Seu texto: o que trabalhar") }) : r.transcript ? annotatedTranscript(r.transcript, m, { slips: wrong, example }) : ""}
    ${idx >= 0 ? `<a class="btn ghost block" href="#/day/${day}/${idx}">${L("Open this step", "Abrir esta etapa")} ›</a>` : ""}`, (sh, close) => { wirePlayers(sh); if (script || example) wireWordSay(sh, script || example); sh.querySelector("a.btn")?.addEventListener("click", () => close()); });
}
function progress() {
  const rs = allResults();
  const b = S.baseline.read?.metrics;
  const reads = rs.filter((r) => r.metrics.match != null);
  const best = reads.length ? Math.max(...reads.map((r) => r.metrics.match)) : null;
  const doneDays = ALL.filter((d) => S.days[d.day]?.done).length;
  const wk = dayDef(currentDay()).week;
  const talkMin = S.talkSeconds / 60;
  const ring = (frac) => { const C = 2 * Math.PI * 26; return `<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="#E6E8EE" stroke-width="7"/><circle cx="32" cy="32" r="26" fill="none" stroke="var(--accent)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C * frac} ${C}" transform="rotate(-90 32 32)"/></svg>`; };
  const TAB_PT = { Overview: "Resumo", Clarity: "Clareza", Pace: "Ritmo", Time: "Tempo" };
  shell(`<div class="stack pagehead" style="gap:4px;padding-top:6px"><span class="label" style="color:var(--accent)">${L("Module 1 · 4 weeks", "Módulo 1 · 4 semanas")}</span><h1 style="font-size:28px">${L("Your progress", "Seu progresso")}</h1></div>
    ${rankSectionHTML()}
    <div class="seg2" role="tablist">${["Overview", "Clarity", "Pace", "Time"].map((t) => `<button class="${progTab === t ? "on" : ""}" data-ptab="${t}">${L(t, TAB_PT[t])}</button>`).join("")}</div>
    <div data-ptabbody="Overview">

    <div class="card accent" style="flex-direction:row;align-items:center;gap:16px">
      <div style="position:relative;width:64px;height:64px">${ring(doneDays / ALL.length)}<b style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--head);font-size:14px">${doneDays}/${ALL.length}</b></div>
      <div class="stack" style="gap:2px"><b style="font-family:var(--head);font-size:18px">${doneDays === ALL.length ? L("Course complete!", "Curso concluído!") : doneDays ? (() => { const n = ALL.filter((d) => d.week === wk && !S.days[d.day]?.done).length; return L(`Week ${wk}: ${n} ${n === 1 ? "session" : "sessions"} to the Boss`, `Semana ${wk}: ${n} ${n === 1 ? "sessão" : "sessões"} até o Boss`); })() : L("Your journey starts today", "Sua jornada começa hoje")}</b>
        <span class="small muted">${L("Rank", "Nível")}: ${esc(rankNow())}${rankNow() !== "Leader" ? ` · ${L("next", "próximo")}: ${RANKS[RANKS.indexOf(rankNow()) + 1]}` : ""}</span></div></div>

    <div class="metrics">
      <div class="metric"><span>${L("Speaking time", "Tempo de fala")}</span><b>${talkMin < 1 ? Math.round(S.talkSeconds) + " s" : talkMin.toFixed(1) + " min"}</b><span>${L("out loud", "em voz alta")}</span></div>
      <div class="metric"><span>${L("Points", "Pontos")}</span><b>${S.xp}</b><span>${L("since you started", "desde o início")}</span></div>
      <div class="metric"><span>${L("In a row", "Seguidos")}</span><b>${S.streak} ${I.flame}</b><span>${L("days", "dias")}</span></div>
    </div>

    <div class="card"><span class="label">${L(`Leader Line cards · ${S.cards.length} of 20`, `Cartões Leader Line · ${S.cards.length} de 20`)}</span>
      ${S.cards.length ? `<p class="small">${S.cards.slice(-3).map((c) => `“${esc(c)}”`).join(" · ")}</p><button class="btn small ghost" style="align-self:flex-start;background:#fff" data-allcards>${L("See all cards", "Ver todos os cartões")}</button>` : `<p class="muted small">${L("Collect one at the end of each day.", "Ganhe um no fim de cada dia.")}</p>`}</div>
    ${takesDays().length ? `<div class="card outline" data-takes></div>` : ""}
    </div>
    <div data-ptabbody="Clarity">
    <div class="card outline"><div class="row between"><span class="label">${L("Machine Match", "Entendimento da máquina")}</span>${best != null ? `<span class="pill" style="background:var(--good-soft);color:var(--good)">${L("Best", "Melhor")} ${best}%</span>` : ""}</div>
      <p class="small muted">${L("How much of a text the machine understood when you read it aloud.", "Quanto de um texto a máquina entendeu quando você o leu em voz alta.")}${b ? ` ${L("Day 1", "Dia 1")}: ${b.match}%.` : ""}</p>
      ${matchChart(rs)}</div></div><div data-ptabbody="Pace">

    <div class="card outline"><span class="label">${L("Pace · words per minute", "Ritmo · palavras por minuto")}</span>
      <p class="small muted">${L("How fast you speak. Leaders sound calm at <b>120–160 words per minute</b>; slower for key points.", "A velocidade da sua fala. Líderes soam calmos entre <b>120 e 160 palavras por minuto</b>, e mais devagar nos pontos-chave.")}</p>
      ${paceChart(rs)}</div></div><div data-ptabbody="Time">

    <div class="card outline"><span class="label">${L("Speaking time per day", "Tempo de fala por dia")}</span>
      <p class="small muted">${L("Every second out loud counts. The green line on a finished day is its goal: what its lesson offers.", "Cada segundo em voz alta conta. A linha verde em um dia concluído é a meta dele: o que a lição oferece.")}</p>
      <div class="seg2 wkseg" role="group" aria-label="${L("Choose week", "Escolha a semana")}">${[1, 2, 3, 4].map((w) => `<button class="${w === wk ? "on" : ""}" aria-pressed="${w === wk}" data-wk="${w}">${L("Week", "Sem.")} ${w}</button>`).join("")}</div>
      <div data-talk>${talkChart(rs, wk)}</div></div></div>
    <div class="tip" data-tipbox hidden></div>`, { tab: "progress" });
  const tk = app.querySelector("[data-takes]"); if (tk) drawTakes(tk);
  wirePlayers(app);
  wireRankSection(app.querySelector("[data-rank]"));
  const showTab = () => app.querySelectorAll("[data-ptabbody]").forEach((x) => (x.hidden = x.dataset.ptabbody !== progTab));
  app.querySelectorAll("[data-ptab]").forEach((b) => (b.onclick = () => { progTab = b.dataset.ptab; app.querySelectorAll("[data-ptab]").forEach((x) => x.classList.toggle("on", x === b)); showTab(); }));
  showTab();
  if (app.querySelector("[data-allcards]")) app.querySelector("[data-allcards]").onclick = () => openSheet(L("Your Leader Line cards", "Seus cartões Leader Line"), S.cards.map((c) => `<div class="card"><b style="font-family:var(--head);font-size:18px">“${esc(c)}”</b></div>`).join(""));
  app.querySelectorAll("[data-wk]").forEach((b) => (b.onclick = () => { app.querySelector("[data-talk]").innerHTML = talkChart(rs, +b.dataset.wk); app.querySelectorAll("[data-wk]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); wireTips(); }));
  wireTips();
  if (S.days[24]?.done) app.querySelector('[data-ptabbody="Overview"]').insertAdjacentHTML("beforeend", `<a class="btn primary block" href="#/certificate">${L("View your certificate", "Ver seu certificado")}</a>`);
  function wireTips() {
  // Tooltips: hover on desktop, tap on phone.
  const tip = app.querySelector("[data-tipbox]");
  const show = (el, ev) => { tip.textContent = el.dataset.tip; tip.hidden = false; const r = tip.getBoundingClientRect(); tip.style.left = Math.min(window.innerWidth - r.width - 8, Math.max(8, ev.clientX - r.width / 2)) + "px"; tip.style.top = ev.clientY - r.height - 14 + "px"; };
  // a tap on the same point hides it again (a phone sends pointerenter just before the click: only a second tap hides)
  app.querySelectorAll("[data-tip]").forEach((el) => {
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(el, e); }); // hover: mouse only
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") tip.hidden = true; });
    el.addEventListener("click", (e) => { if (e.pointerType !== "mouse" && !tip.hidden && tip.textContent === el.dataset.tip) tip.hidden = true; else show(el, e); });
  });
  // any tap elsewhere (another tab, the page), a scroll or a new screen hides it
  if (!window.__tipWired) {
    window.__tipWired = true;
    const hide = () => { const t = document.querySelector("[data-tipbox]"); if (t) t.hidden = true; };
    document.addEventListener("click", (e) => { if (!e.target.closest?.("[data-tip]")) hide(); }, true);
    window.addEventListener("scroll", hide, { passive: true });
    window.addEventListener("hashchange", hide);
  }
  }
}

// Group voices by accent so international English voices are easy to find.
const ACCENTS = [
  [/scot|gbsct/i, "Scottish"], [/en[-_]GB/i, "British"], [/en[-_]US/i, "American"], [/en[-_]AU/i, "Australian"],
  [/en[-_]IE/i, "Irish"], [/en[-_]IN/i, "Indian"], [/en[-_]ZA/i, "South African"], [/en[-_]NZ/i, "New Zealand"],
  [/en[-_]CA/i, "Canadian"], [/en[-_]SG/i, "Singaporean"], [/en[-_](PH|NG|KE|HK)/i, "International"]
];
const ACCENT_PT = { Scottish: "escocês", British: "britânico", American: "americano", Australian: "australiano", Irish: "irlandês", Indian: "indiano", "South African": "sul-africano", "New Zealand": "neozelandês", Canadian: "canadense", Singaporean: "de Singapura", International: "internacional", "Other English": "outro" };
const accentName = (g) => L(g, ACCENT_PT[g]);
function accentOf(v) { const hit = ACCENTS.find(([re]) => re.test(v.lang) || re.test(v.voiceURI || "")); return hit ? hit[1] : "Other English"; }
function voiceOptions(voices) {
  const groups = {};
  for (const v of voices) (groups[accentOf(v)] ||= []).push(v);
  const order = ["American", "British", "Canadian", "Australian", "New Zealand", "Irish", "Scottish", "South African", "Indian", "Singaporean", "International", "Other English"];
  return order.filter((g) => groups[g]).map((g) => `<optgroup label="${L(`${g} English`, g === "Other English" ? "Outras vozes em inglês" : `Inglês ${ACCENT_PT[g]}`)}">${groups[g].map((v) =>
    `<option value="${esc(v.name)}" ${v.name === S.profile.voice ? "selected" : ""}>${esc(v.name.replace(/\s*\(.*\)$/, ""))} · ${accentName(g)}</option>`).join("")}</optgroup>`).join("");
}

// ----- settings -----
// Help → Questions and answers (short, practical; the support email is at the end).
function faqSheet() {
  const qa = [
    [L("I lost my access code", "Perdi meu código de acesso"), L(`Look for the email "Your access code" from ${SELLER.email} (also in spam). Or tap "I forgot my code" on the unlock screen: we send it again to the email you used to buy.`, `Procure o e-mail "Seu acesso ao Speak Like a Leader" de ${SELLER.email} (veja também o spam). Ou toque em "Esqueci meu código" na tela de desbloqueio: enviamos de novo para o e-mail da compra.`)],
    [L("I changed phones (or my progress disappeared)", "Troquei de celular (ou meu progresso sumiu)"), L("Open the app on the new phone and type the same email on the welcome page: we email you a 6-digit code. Type it on the Today screen (or in Settings) and everything comes back. Or type your access code.", "Abra o app no celular novo e digite o mesmo e-mail na tela de boas-vindas: enviamos um código de 6 números por e-mail. Digite-o na tela Hoje (ou em Ajustes) e tudo volta. Ou digite seu código de acesso.")],
    [L("The microphone doesn't work", "O microfone não funciona"), L(`iPhone: Settings → Safari → Microphone → Allow (or tap "aA" in the address bar → Website Settings). Android: tap the lock next to the address → Permissions → Microphone. Then reopen the app.`, `iPhone: Ajustes → Safari → Microfone → Permitir (ou toque em "aA" na barra de endereço → Ajustes do Site). Android: toque no cadeado ao lado do endereço → Permissões → Microfone. Depois abra o app de novo.`)],
    [L("My score didn't appear", "Minha nota não apareceu"), L(`The speech model must be downloaded once (about ${modelMB()} MB, on Wi-Fi): Settings → Speech recognition → Download. After that it works offline.`, `O modelo de fala precisa ser baixado uma vez (cerca de ${modelMB()} MB, no Wi-Fi): Ajustes → Reconhecimento de fala → Baixar. Depois funciona offline.`)],
    [L("Can I use it on more than one device?", "Posso usar em mais de um aparelho?"), L("Yes, your own devices: use the same email or access code on each one. Your progress is kept in sync.", "Sim, nos seus próprios aparelhos: use o mesmo e-mail ou código em cada um. Seu progresso fica sincronizado.")],
    [L("How do I get a refund?", "Como peço reembolso?"), L(`Within ${GUARANTEE_DAYS} days of buying, ask through the checkout platform (Hotmart) or write to us. No questions asked.`, `Em até ${GUARANTEE_DAYS} dias da compra, peça pela plataforma de pagamento (Hotmart) ou escreva para nós. Sem perguntas.`)],
  ];
  openSheet(L("Questions and answers", "Perguntas frequentes"), `<div class="stack" style="gap:12px">${qa.map(([q, a]) => `<div class="card"><b>${esc(q)}</b><p class="small">${esc(a)}</p></div>`).join("")}
    <p class="small muted">${L("Still need help? Write to", "Ainda precisa de ajuda? Escreva para")} <a href="mailto:${esc(SELLER.email)}">${esc(SELLER.email)}</a>.</p></div>`);
}
function settings() {
  const voices = englishVoices();
  // Grouped list: a small label above each group, one card per group, one row per setting.
  const row = (title, sub = "", ctl = "", cls = "", attrs = "") => `<div class="srow ${cls}" ${attrs}><div class="stxt"><span class="st">${title}</span>${sub ? `<span class="ss">${sub}</span>` : ""}</div>${ctl ? `<div class="sctl">${ctl}</div>` : ""}</div>`;
  const group = (label, rows, foot = "") => `<section class="sgrp"><h2 class="sgh">${label}</h2><div class="slist">${rows}</div>${foot}</section>`;
  const field = (label, attr, value, ph) => `<label class="srow sfield"><span class="st">${label}</span><input type="text" ${attr} value="${esc(value || "")}" placeholder="${ph}" autocomplete="off"></label>`;
  const sw = (attr, on, label) => `<label class="switch"><input type="checkbox" role="switch" ${attr} ${on ? "checked" : ""} aria-label="${label}"><i></i></label>`;
  const unlocked = codeOk(S.license?.code);
  const COLOR_PT = { white: "Branco", blue: "Azul", green: "Verde", red: "Vermelho", black: "Preto", pink: "Rosa" };
  shell(`<h1 class="pagehead" style="font-size:28px;padding-top:6px">${L("Settings", "Ajustes")}</h1>
    ${group(L("App version", "Versão do app"), `
      ${row(L(`Version ${APP_VERSION}`, `Versão ${APP_VERSION}`), `<span data-updmsg>${L("Updates install by themselves", "As atualizações se instalam sozinhas")}</span>`, `<button class="btn small ghost" data-checkupd>${L("Check", "Verificar")}</button>`)}
    `)}
    ${group("Idioma · Language", `
      <label class="srow sfield"><span class="st">${L("App language", "Idioma do app")}</span><select data-lang aria-label="Idioma / Language"><option value="pt" lang="pt-BR" ${isPT() ? "selected" : ""}>Português (Brasil)</option><option value="en" lang="en" ${isPT() ? "" : "selected"}>English</option></select></label>`,
      `<p class="sfoot">${L("Lessons and audio stay in English: that's the course.", "As lições e os áudios continuam em inglês: esse é o curso.")}</p>`)}
    ${accountGroup(group, row, sw)}
    ${group(L("Profile", "Perfil"), `
      ${field(L("Your name", "Seu nome"), "data-name", S.profile.name, L("Your name", "Seu nome"))}
      <label class="srow sfield"><span class="st">${L("Industry", "Área")}</span><select data-industry>${INDUSTRY_ORDER.map((k) => `<option value="${k}" ${(S.profile[IND] || IND_DEFAULT) === k ? "selected" : ""}>${esc(indName(k))}</option>`).join("")}</select></label>`,
      `<p class="sfoot">${hasLessonProgress()
        ? L("Your industry changes the reading texts, examples, meetings and Director questions. Changing it now restarts the course at Day 1.", "Sua área muda os textos de leitura, os exemplos, as reuniões e as perguntas do Diretor. Mudar agora reinicia o curso no Dia 1.")
        : L("Your name is used in greetings and on your certificate. Your industry changes the reading texts, examples, meetings and Director questions.", "Seu nome aparece nas saudações e no certificado. Sua área muda os textos de leitura, os exemplos, as reuniões e as perguntas do Diretor.")}</p>`)}
    ${group(L("Course", "Curso"), COURSES.map((c) => `<label class="srow"><div class="stxt"><span class="st">${COURSE_NAMES[c]}</span><span class="ss">${c === "traveler" ? L("English for travel", "Inglês para viagem") : L("English at work", "Inglês para o trabalho")}</span></div><div class="sctl"><input type="radio" name="course" value="${c}" data-course ${c === COURSE ? "checked" : ""}></div></label>`).join(""),
      `<p class="sfoot">${L("One account for both courses. Each course keeps its own progress.", "Uma conta para os dois cursos. Cada curso guarda o seu próprio progresso.")}</p>`)}
    ${rankGroup(group, row, sw)}
    ${reminderGroup(group, row, sw)}
    ${group(L("Full course", "Curso completo"), unlocked
      ? row(`${I.check} ${L("Unlocked", "Liberado")}`, L(`Access code ${esc(formatCode(S.license.code))}. Keep it for a new phone.`, `Código de acesso ${esc(formatCode(S.license.code))}. Guarde-o para um celular novo.`))
      : `<div class="srow block"><div class="stxt"><span class="st">${L("Access code", "Código de acesso")}</span><span class="ss">${L(`Days 1–${FREE_DAYS} are free. Your code opens Days ${FREE_DAYS + 1}–${ALL.length}.`, `Os dias 1–${FREE_DAYS} são grátis. Seu código abre os dias ${FREE_DAYS + 1}–${ALL.length}.`)}</span></div>${codeForm()}</div>`)}
    ${group(L("Voice", "Voz"), `
      <label class="srow sfield"><span class="st">${L("Course voice", "Voz do curso")}</span><select data-coursevoice aria-label="${L("Course voice", "Voz do curso")}">
        <option value="el_adam" ${S.profile.kvoice !== "el_matilda" ? "selected" : ""}>${L("Adam · male", "Adam · masculina")}</option>
        <option value="el_matilda" ${S.profile.kvoice === "el_matilda" ? "selected" : ""}>${L("Matilda · female", "Matilda · feminina")}</option></select></label>
      ${row(L("Hear the course voice", "Ouvir a voz do curso"), `<span data-preinfo>${L("American English, studio recording", "Inglês americano, gravação de estúdio")}</span>`, `<button class="btn small ghost" type="button" data-ksample>${I.play} ${L("Sample", "Ouvir")}</button>`)}
      ${row(L("Lesson audio offline", "Áudio das lições offline"), L("Keep every lesson recording on this phone", "Guarde todos os áudios das lições neste celular"), `<button class="btn small ghost" data-saveaudio>${L("Save", "Salvar")}</button>`)}
      <label class="srow sfield"><span class="st">${L("Backup voice", "Voz reserva")}</span><select data-voice aria-label="${L("Backup device voice", "Voz reserva do aparelho")}">${voices.length ? voiceOptions(voices) : `<option value="">${L("None found", "Nenhuma encontrada")}</option>`}</select></label>
      <button class="srow sbtn" type="button" data-sample>${L("Hear the backup voice", "Ouvir a voz reserva")}</button>`,
      `<p class="sfoot status" data-kbox></p><p class="sfoot">${L("The backup voice is your phone's own voice, used only when a recording isn't available.", "A voz reserva é a voz do próprio celular, usada só quando um áudio não está disponível.")} <a href="#" data-accents>${L("More accents", "Mais sotaques")}</a></p>`)}
    ${group(L("Speech recognition", "Reconhecimento de fala"), `
      <label class="srow sfield"><span class="st">${L("Speech model", "Modelo de fala")}</span><select data-model aria-label="${L("Speech model", "Modelo de fala")}"><option value="tiny" ${S.profile.model === "tiny" ? "selected" : ""}>${L("Fast · 40 MB", "Rápido · 40 MB")}</option><option value="base" ${S.profile.model === "base" ? "selected" : ""}>${L("Accurate · 80 MB", "Preciso · 80 MB")}</option></select></label>
      <div data-dlrow>${S.profile.modelReady
        ? row(L("Use offline", "Usar offline"), L("Downloaded: works without internet", "Baixado: funciona sem internet"), `<span class="okchip">${I.check} ${L("Ready", "Pronto")}</span>`)
        : row(L("Use offline", "Usar offline"), L("Download the model once", "Baixe o modelo uma vez"), `<button class="btn small ghost" data-dl>${L("Download", "Baixar")}</button>`)}</div>`,
      `<p class="sfoot status" data-dlbox></p><p class="sfoot">${L("Turns your recordings into text on this phone.", "Transforma suas gravações em texto neste celular.")}</p>`)}
    ${group(L("Appearance", "Aparência"), `
      ${row(L("Sounds and celebrations", "Sons e comemorações"), "", sw("data-sounds", S.profile.sounds !== false, L("Sounds and celebrations", "Sons e comemorações")))}
      <div class="srow block"><span class="st">${L("App color", "Cor do app")}</span>
      <div class="swatches" role="radiogroup" aria-label="${L("App color", "Cor do app")}">${MENU_COLORS.map((c) => `<button role="radio" aria-checked="${(S.profile.menu || "white") === c.id}" class="swatch ${(S.profile.menu || "white") === c.id ? "on" : ""}" data-menu="${c.id}"><i style="background:${c.sw}"></i><span>${L(c.label, COLOR_PT[c.id])}</span></button>`).join("")}</div></div>`)}
    ${S.profile.tester ? group(L("Testing", "Testes"), `
      ${row(L("Unlock all days", "Liberar todos os dias"), L("Tester mode", "Modo de teste"), sw("data-unlock", S.profile.unlockAll, L("Unlock all days", "Liberar todos os dias")))}
      <button class="srow sbtn" type="button" data-report>${L("Download test report", "Baixar relatório de teste")}</button>`,
      `<p class="sfoot">${L("The report has your scores, transcripts and notes (no audio). Send it to the course designer.", "O relatório tem suas notas, transcrições e anotações (sem áudio). Envie para quem criou o curso.")}</p>`) : ""}
    ${group(L("Your data", "Seus dados"), `
      <button class="srow sbtn" type="button" data-recdl>${L("Download my recordings", "Baixar minhas gravações")}</button>
      <button class="srow sbtn" type="button" data-export>${L("Save a backup file", "Salvar um arquivo de backup")}</button>
      <label class="srow sbtn">${L("Restore from a backup file", "Restaurar de um arquivo de backup")}<input type="file" accept="application/json" data-import hidden></label>
      <button class="srow sbtn danger" type="button" data-reset>${L("Delete all my data", "Apagar todos os meus dados")}</button>`,
      `<p class="sfoot">${hasOnlineCopy() ? L("Delete removes your progress, recordings, access code and saved audio from this phone, and your online backup. Backup files you saved are in your Files.", "Apagar remove o progresso, as gravações, seu código de acesso e os áudios salvos deste celular, e também o backup online. Os arquivos de backup que você salvou ficam no app Arquivos.") : L("Delete removes progress, recordings, your access code and saved audio from this phone; backup files you saved are in your Files.", "Apagar remove o progresso, as gravações, seu código de acesso e os áudios salvos deste celular; os arquivos de backup que você salvou ficam no app Arquivos.")}</p>`)}
    ${group(L("Help", "Ajuda"), `
      <a class="srow slink" href="${TRV ? "traveler/" : "leader/"}${L("en/", "")}"><span class="st">${L("About the course", "Sobre o curso")}</span><span class="chev" aria-hidden="true">›</span></a>
      <button class="srow slink" type="button" data-faq><span class="st">${L("Questions and answers", "Perguntas frequentes")}</span><span class="chev" aria-hidden="true">›</span></button>
      <button class="srow slink" type="button" data-diag><span class="stxt"><span class="st">${L("Diagnostics for support", "Diagnóstico para o suporte")}</span><span class="ss">${L("If something went wrong, copy it and send it to us", "Se algo deu errado, copie e envie para nós")}</span></span><span class="chev" aria-hidden="true">›</span></button>
      <a class="srow slink" href="mailto:${esc(SELLER.email)}?subject=${encodeURIComponent("Speak Like a Leader")}"><span class="stxt"><span class="st">${L("Write to us", "Fale conosco")}</span><span class="ss">${esc(SELLER.email)}</span></span><span class="chev" aria-hidden="true">›</span></a>`,
      `<p class="sfoot">${L("We usually answer within one business day.", "Costumamos responder em até um dia útil.")}</p>`)}
    ${group(L("About", "Sobre"), `
      <a class="srow slink" href="#/privacy"><span class="st">${L("Privacy and AI voices", "Privacidade e vozes de IA")}</span><span class="chev" aria-hidden="true">›</span></a>
      <a class="srow slink" href="#/terms"><span class="st">${L("Terms of sale", "Termos de venda")}</span><span class="chev" aria-hidden="true">›</span></a>`)}`, { tab: "settings" });
  const q = (s) => app.querySelector(s);
  wireCodeForm(app);
  wireAccountGroup();
  q("[data-faq]").onclick = faqSheet;
  // interface language: saved, then a fresh start (day labels and other texts are set when the app loads)
  q("[data-lang]").onchange = (e) => { S.profile.lang = e.target.value; persist(); location.reload(); };
  app.querySelectorAll("[data-course]").forEach((r) => (r.onchange = () => { persist(); switchCourse(r.value); }));
  q("[data-name]").onchange = (e) => { S.profile.name = e.target.value.trim(); persist(); };
  if (q("[data-industry]")) q("[data-industry]").onchange = (e) => {
    const to = e.target.value;
    if (hasLessonProgress()) {
      const sel = e.target, keep = S.profile[IND] || IND_DEFAULT; sel.value = keep; // nothing changes until they confirm
      openSheet(L("Change your industry?", "Mudar sua área?"), `
        <p>${L(`Changing to <b>${esc(INDUSTRIES[to].name)}</b> restarts the course at Day 1 with the new texts, so your before and after can be compared.`, `Mudar para <b>${esc(indName(to))}</b> reinicia o curso no Dia 1 com os novos textos, para comparar o antes e o depois.`)}</p>
        <p class="small muted">${L("Your progress, points, speaking time and recordings start from zero, as on your first day. Your access code stays.", "Seu progresso, pontos, tempo de fala e gravações voltam a zero, como no primeiro dia. Seu código de acesso continua.")}</p>
        <div class="card accent" style="gap:8px"><b>${L("Keep your recordings first", "Guarde suas gravações antes")}</b><span class="small">${L("Save them to your phone to hear your progress later.", "Salve no celular para ouvir sua evolução depois.")}</span>
          <button class="btn ghost block" style="background:#fff" data-chdl><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg> ${L("Download my recordings", "Baixar minhas gravações")}</button></div>
        <button class="btn primary block danger" data-chgo>${L("Change and restart at Day 1", "Mudar e recomeçar no Dia 1")}</button>
        <button class="btn ghost block" data-chno>${L("Cancel", "Cancelar")}</button>`, (sh, close) => {
        sh.querySelector("[data-chdl]").onclick = (ev) => downloadRecordings(ev.currentTarget);
        sh.querySelector("[data-chno]").onclick = close;
        sh.querySelector("[data-chgo]").onclick = () => {
          close();
          // a fresh start: progress, points, time, streak, Leader Studio, practice and every recording (the backup follows: mergeProgress)
          Object.assign(S, { days: {}, baseline: {}, rating: {}, cards: [], sounds: [], xp: 0, talkSeconds: 0, streak: 0, lastDay: null, restartedAt: Date.now() });
          for (const k of ["studio", "twTries", "linesLater", "xpBy", "talkDay", "pendingTake", "pendingFree"]) delete S[k];
          listClips().then((ids) => ids.filter((id) => (CP ? String(id).startsWith(CP) : !/^traveler-/.test(id))).forEach(delClip));
          S.profile[IND] = to; persist(); toast(L("New industry: the course starts again at Day 1", "Nova área: o curso recomeça no Dia 1")); location.hash = "#/";
        };
      });
      return;
    }
    S.profile[IND] = to; persist(); toast(L(`Texts set to ${INDUSTRIES[e.target.value].name}`, `Textos ajustados para ${indName(e.target.value)}`)); };
  // Voices can load a moment after the page opens: redraw once they arrive.
  if (!voices.length && window.speechSynthesis?.addEventListener) speechSynthesis.addEventListener("voiceschanged", () => location.hash === "#/settings" && settings(), { once: true });
  const sel = q("[data-voice]");
  if (!S.profile.voice && voices[0]) sel.value = voices[0].name;
  sel.onchange = () => { S.profile.voice = sel.value; persist(); speak("Thanks for waiting, everyone. [p] Here's where we are.", { voiceName: sel.value }); };
  q("[data-sample]").onclick = () => speak("Thanks for waiting, everyone. [p] Here's where we are.", { voiceName: sel.value });
  app.querySelectorAll("[data-menu]").forEach((b) => (b.onclick = () => { S.profile.menu = b.dataset.menu; persist(); applyMenuColor(); app.querySelectorAll("[data-menu]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); }); }));
  app.querySelectorAll("[data-engine]").forEach((b) => (b.onclick = () => { S.profile.engine = b.dataset.engine; persist(); applyEngine(); settings(); }));
  if (q("[data-kvoice]")) q("[data-kvoice]").onchange = (e) => { S.profile.kvoice = e.target.value; persist(); applyEngine(); speak("Thanks for waiting, everyone. [p] Here's where we are."); };
  // changing the course voice updates the line under it in place (no redraw of Settings while the iPhone picker closes)
  if (q("[data-coursevoice]")) q("[data-coursevoice]").onchange = (e) => { S.profile.kvoice = e.target.value; persist(); applyEngine(); stopSpeech(); showPreinfo(); };
  if (q("[data-ksample]")) q("[data-ksample]").onclick = async () => {
    q("[data-kbox]").innerHTML = `<span class="spinner"></span> ${L("Preparing the sample…", "Preparando a amostra…")}`;
    await speak("Thanks for waiting, everyone. [p] Here's where we are.");
    q("[data-kbox]").textContent = "";
  };
  if (q("[data-kdl]")) q("[data-kdl]").onclick = async (e) => { const b = e.currentTarget; b.disabled = true; if (await downloadNatural(q("[data-kbox]"))) settings(); else { b.disabled = false; b.textContent = L("Try again", "Tentar de novo"); } };
  function showPreinfo() { const el = q("[data-preinfo]"); if (!el) return; el.textContent = L("American English, studio recording", "Inglês americano, gravação de estúdio"); prerecordedInfo().then((m) => {
    const v = COURSE_VOICES.includes(S.profile.kvoice) ? S.profile.kvoice : DEFAULT_VOICE, all = m[DEFAULT_VOICE] || 0, n = m[v] || 0;
    if (v !== DEFAULT_VOICE && n < all) q("[data-preinfo]").textContent = L(`Being recorded: ${Math.floor((100 * n) / all)}% ready. Until then, the rest plays in Adam's voice.`, `Em gravação: ${Math.floor((100 * n) / all)}% pronto. Até lá, o restante toca na voz do Adam.`);
    else if (!n) q("[data-preinfo]").textContent = L("Recordings are being prepared", "As gravações estão sendo preparadas");
  }); }
  showPreinfo();
  if (q("[data-saveaudio]")) q("[data-saveaudio]").onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true;
    const v = PRERECORDED_VOICES.includes(S.profile.kvoice || DEFAULT_VOICE) ? S.profile.kvoice || DEFAULT_VOICE : DEFAULT_VOICE;
    const n = await saveLessonAudioOffline(v, (d, t) => (q("[data-kbox]").innerHTML = `<span class="spinner"></span> ${L(`Saving lesson audio: ${d} of ${t}`, `Salvando o áudio das lições: ${d} de ${t}`)}`));
    q("[data-kbox]").textContent = n ? L(`Saved ${n} lesson recordings for offline use.`, `${n} áudios das lições salvos para uso offline.`) : L("Lesson audio isn't ready yet. Try again later.", "O áudio das lições ainda não está pronto. Tente mais tarde.");
    b.disabled = false;
  };
  q("[data-model]").onchange = (e) => { S.profile.model = e.target.value; S.profile.modelChosen = true; S.profile.modelReady = false; modelP = null; persist(); settings(); };
  // the model already on this phone: no Download button, just "Ready" (owner)
  if (q("[data-dl]")) q("[data-dl]").onclick = async () => { const box = q("[data-dlbox]"); box.innerHTML = `<span class="spinner"></span> <span data-dlprog>${L("Starting…", "Iniciando…")}</span>`; try { await warmUp(S.profile.model); S.profile.modelReady = true; persist(); box.textContent = ""; settings(); } catch (e) { box.textContent = L("Failed: ", "Falhou: ") + e.message; } };
  q("[data-sounds]").onchange = (e) => { S.profile.sounds = e.target.checked; persist(); if (e.target.checked) sfx("ding"); };
  if (q("[data-unlock]")) q("[data-unlock]").onchange = (e) => { S.profile.unlockAll = e.target.checked; persist(); };
  const download = (name, text, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); };
  const noKey = () => ({ ...S, account: undefined }); // the device key never goes into a file
  const diagText = () => { let a = []; try { a = JSON.parse(localStorage.getItem(DIAG) || "[]"); } catch {} return a.join("\n") || L("(empty)", "(vazio)"); };
  if (q("[data-report]")) q("[data-report]").onclick = () => download(`speak-leader-report-${new Date().toISOString().slice(0, 10)}.md`, exportReport(noKey()) + "\n\n## Diagnostics\n\n```\n" + diagText() + "\n```\n", "text/markdown");
  if (q("[data-diag]")) q("[data-diag]").onclick = () => openSheet(L("Diagnostics", "Diagnóstico"), `<p class="small muted">${L("What happened to recordings, scoring and sync on this phone. Copy it and send it to support.", "O que aconteceu com gravações, avaliação e sincronização neste celular. Copie e envie ao suporte.")}</p>
    <pre class="diaglog">${esc(diagText())}</pre><button class="btn primary block" type="button" data-diagcopy>${L("Copy", "Copiar")}</button>`, (sh) => {
    sh.querySelector("[data-diagcopy]").onclick = async () => { try { await navigator.clipboard.writeText(diagText()); toast(L("Copied", "Copiado")); } catch { toast(L("Couldn't copy: select the text instead", "Não deu para copiar: selecione o texto")); } };
  });
  q("[data-recdl]").onclick = (e) => downloadRecordings(e.currentTarget);
  q("[data-export]").onclick = () => download("speak-leader-backup.json", JSON.stringify(noKey()), "application/json");
  q("[data-import]").onchange = async (e) => { try { const { account, ...data } = JSON.parse(await e.target.files[0].text()); Object.assign(S, data); customerMode(); persist(); toast(L("Backup restored", "Backup restaurado")); settings(); } catch { toast(L("That file didn't work", "Esse arquivo não funcionou")); } };
  q("[data-checkupd]").onclick = () => checkForUpdate(q("[data-checkupd]"), q("[data-updmsg]"));
  updShow(); // a check still waiting from before
  q("[data-accents]").onclick = (e) => { e.preventDefault(); openSheet(L("More accents", "Mais sotaques"), `<p class="muted">${L("Your phone has free English voices from many countries (Irish, Australian, South African, Indian, Scottish…). Download them, Enhanced or Premium if offered, then reopen Settings.", "Seu celular tem vozes em inglês grátis de vários países (irlandesa, australiana, sul-africana, indiana, escocesa…). Baixe-as, na versão Melhorada ou Premium se houver, e depois abra os Ajustes de novo.")}</p>
    <div class="card"><b>iPhone</b><span class="small muted">${L("Settings → Accessibility → Spoken Content → Voices → English", "Ajustes → Acessibilidade → Conteúdo Falado → Vozes → Inglês")}</span></div>
    <div class="card"><b>Mac</b><span class="small muted">${L("System Settings → Accessibility → Spoken Content → System voice → Manage Voices → English", "Ajustes do Sistema → Acessibilidade → Conteúdo Falado → Voz do sistema → Gerenciar Vozes → Inglês")}</span></div>`); };
  q("[data-reset]").onclick = async (e) => {
    const wipe = async (btn) => {
      btn.disabled = true; btn.textContent = L("Deleting…", "Apagando…");
      window.__wiping = true; // nothing may save the old data back now
      await deleteEverything();
      location.replace(location.pathname + "?fresh=" + Date.now() + "#/"); // a real reload: start as a new learner
    };
    if (!hasOnlineCopy()) {
      if (!confirm(L("Delete all your data on this device? Progress, recordings and your access code are removed and can't be recovered. Keep your access code email to unlock the course again.", "Apagar todos os seus dados neste aparelho? O progresso, as gravações e seu código de acesso serão removidos e não podem ser recuperados. Guarde o e-mail com seu código de acesso para liberar o curso de novo."))) return;
      return wipe(e.target);
    }
    // With an online backup: delete both (needs a connection), or only this phone.
    const off = !navigator.onLine;
    openSheet(L("Delete all my data", "Apagar todos os meus dados"), `<p class="muted">${L(`Your progress, recordings and access code are deleted from this phone <b>and from the online backup</b> (${esc(S.account.email)}). This can't be undone. Keep your access code email to unlock the course again.`, `Seu progresso, suas gravações e seu código de acesso serão apagados deste celular <b>e do backup online</b> (${esc(S.account.email)}). Não dá para desfazer. Guarde o e-mail com seu código de acesso para liberar o curso de novo.`)}</p>
      ${off ? `<div class="howto">${I.info}<span>${L("You're offline. Connect to the internet to delete the online copy too.", "Você está offline. Conecte-se à internet para apagar também a cópia online.")}</span></div>` : ""}
      <button class="btn primary block danger" data-delall ${off ? "disabled" : ""}>${L("Delete from this phone and online", "Apagar deste celular e online")}</button>
      <button class="btn ghost block" data-delhere>${L("Delete only from this phone", "Apagar só deste celular")}</button>
      <p class="small muted" data-delmsg role="status">${L("“Only from this phone” keeps the online backup: you can get it back with your email.", "“Só deste celular” mantém o backup online: você pode recuperá-lo com seu e-mail.")}</p>`, (sh) => {
      sh.querySelector("[data-delhere]").onclick = (ev) => wipe(ev.currentTarget);
      sh.querySelector("[data-delall]").onclick = async (ev) => {
        const b = ev.currentTarget; b.disabled = true; b.innerHTML = `<span class="spinner"></span> ${L("Deleting…", "Apagando…")}`;
        if (await deleteAccount()) return wipe(b);
        b.disabled = false; b.textContent = L("Delete from this phone and online", "Apagar deste celular e online");
        const m = sh.querySelector("[data-delmsg]"); m.className = "small bad"; m.textContent = L("Couldn't reach the server. Nothing was deleted. Check your connection and try again.", "Não foi possível falar com o servidor. Nada foi apagado. Confira a conexão e tente de novo.");
      };
    });
  };
}


// Settings → Account and backup
function accountGroup(group, row, sw) {
  const st = syncStatus(), a = S.account;
  if (st.state === "off") return group(L("Account and backup", "Conta e backup"), row(L("Online backup", "Backup online"), L("Backup off (server not set up)", "Backup desligado (servidor não configurado)")),
    `<p class="sfoot">${L("Your progress is kept on this phone. Use “Save a backup file” below to keep a copy.", "Seu progresso fica neste celular. Use “Salvar um arquivo de backup” abaixo para guardar uma cópia.")}</p>`);
  if (st.state === "none" || a?.lost) return group(L("Account and backup", "Conta e backup"), `<form class="srow block" data-aform novalidate><div class="stxt"><span class="st">${L("Back up your progress", "Salve seu progresso na nuvem")}</span><span class="ss">${L("Your email keeps your progress safe and brings it back on any phone.", "Seu e-mail guarda seu progresso e o traz de volta em qualquer celular.")}</span></div>
      <div class="row" style="gap:8px"><input type="email" data-aemail autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="ana@email.com" value="${esc(a?.email || "")}" style="flex:1;min-width:0"><button class="btn primary" type="submit">${L("Turn on", "Ativar")}</button></div>
      <span class="small" data-amsg role="status">${a?.lost ? L("The online backup for this email was deleted. Turn it on again to start a new one.", "O backup online deste e-mail foi apagado. Ative de novo para começar um novo.") : st.state === "offline" ? L("Waiting for a connection", "Aguardando conexão") : ""}</span></form>`);
  return group(L("Account and backup", "Conta e backup"), `
    ${row(L("Email", "E-mail"), esc(a.email))}
    ${row(L("Backup", "Backup"), `<span data-syncline>${syncLine()}</span>`, a.waiting && !a.sk ? `<button class="btn small ghost" data-relink>${L("Send again", "Reenviar e-mail")}</button>` : `<button class="btn small ghost" data-syncnow>${L("Save now", "Salvar agora")}</button>`)}
    ${a.waiting && !a.sk ? codeClaimHTML() : ""}
    <button class="srow sbtn" type="button" data-otherphone>${L("Use on another phone", "Usar em outro celular")}</button>
    ${row(L("Weekly tips by email", "Dicas semanais por e-mail"), L("Optional. Stop any time.", "Opcional. Cancele quando quiser."), sw("data-amkt", !!a.marketing, L("Weekly tips by email", "Dicas semanais por e-mail")))}`,
    `<p class="sfoot" data-relinkmsg>${!a.waiting || a.sk ? L("Saved automatically: progress, scores, the text of what you said and your two Day 1 recordings.", "Salvo automaticamente: progresso, notas, o texto do que você falou e suas duas gravações do Dia 1.") : ""}</p>`);
}
// Settings → Weekly ranking: its own group, so the ranking nickname isn't confused with the learner's name.
function rankGroup(group, row, sw) {
  const st = syncStatus();
  if (st.state === "off" || st.state === "none" || S.account?.lost) return "";
  return group(L("Weekly ranking", "Ranking da semana"), `
    ${row(L("Show me in the ranking", "Aparecer no ranking"), L("Other learners see your nickname and points", "Outros alunos veem seu apelido e seus pontos"), sw("data-rankon", !!S.rank?.on, L("Show me in the ranking", "Aparecer no ranking")))}
    <label class="srow sfield" data-rankrow ${S.rank?.on ? "" : "hidden"}><span class="st">${L("Nickname", "Apelido")}</span><input type="text" data-rankname maxlength="24" value="${esc(S.rank?.name || defaultRankName(S.profile.name))}" placeholder="Ana S." autocomplete="off"></label>`,
    `<p class="sfoot bad" data-rankmsg hidden></p><p class="sfoot">${L("We never show your email or full name.", "Nunca mostramos seu e-mail nem seu nome completo.")}</p>`);
}
// ---------------- daily practice reminder ----------------
// S.reminder = {on, time, push, email, endpoint?, auto?}. Email is switched on for every learner with an online account
// (owner: new and current learners), with a one-time note on Today; a phone notification needs the learner's own tap
// (the phone asks for permission; on iPhone only in the Home Screen app). With both on, both are sent.
// The code service sends them at that time, only on days without practice (sendReminders in server/worker.js).
const pushCan = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const pushOK = () => pushCan() && !(isIOS() && !isInstalled()); // iPhone: only from the Home Screen app
const REM_TIMES = Array.from({ length: 34 }, (_, i) => { const m = 6 * 60 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${m % 60 ? "30" : "00"}`; }); // 06:00 … 22:30
const accountOK = () => !!S.account?.sk && !S.account?.lost && syncOn();
// earlier versions kept one channel ("push" or "email")
function remNow() {
  const r = { on: false, time: "19:00", push: false, email: true, ...(S.reminder || {}) };
  if (r.channel) { r.push = r.channel === "push"; r.email = r.channel === "email"; }
  delete r.channel;
  return r;
}
const remChannel = (r) => (r.push && r.email ? "both" : r.push ? "push" : "email");
// Email on by default, once per learner (sent to the server now, or at the next start if offline).
async function remEnsureDefault() {
  if (!accountOK()) return;
  if (!S.reminder) { S.reminder = { on: true, time: "19:00", push: false, email: true, auto: true, unsent: true }; persist(); }
  const r = S.reminder;
  if (!r.unsent || !navigator.onLine) return;
  const res = await reminderSave({ on: r.on, time: r.time, channel: remChannel(remNow()), lang: isPT() ? "pt" : "en" });
  if (res.ok) { delete r.unsent; persist(); }
}
// The one-time note on Today: email is on; one tap adds this phone.
function remNote() {
  const r = S.reminder;
  if (!r?.auto || S.remNoted || !accountOK() || !r.on) return "";
  return `<div class="card reminvite"><div class="remhead"><span class="remico">${I.bell}</span><div class="stack" style="gap:2px"><b>${L("Daily reminder is on", "Lembrete diário ligado")}</b>
    <span class="small muted"><span data-remnotetxt>${L(`We'll email you at ${r.time} on days you haven't practiced yet.`, `Enviamos um e-mail às ${r.time} nos dias em que você ainda não treinou.`)}</span> <a href="#/settings" data-remgo>${L("Change", "Mudar")}</a></span></div></div>
    <div class="row" style="gap:8px">${pushOK() && !r.push ? `<button class="btn primary small" type="button" data-remphone>${I.bell} ${L("Also on this phone", "Também neste celular")}</button>` : ""}
    <button class="btn ghost small" type="button" data-remok>OK</button></div></div>`;
}
function wireRemNote(root) {
  const card = root.querySelector(".reminvite"); if (!card) return;
  const done = () => { S.remNoted = Date.now(); persist(); };
  card.querySelector("[data-remgo]").onclick = () => { done(); window.__remScroll = true; };
  card.querySelector("[data-remok]").onclick = () => { done(); card.remove(); };
  const ph = card.querySelector("[data-remphone]");
  if (ph) ph.onclick = async () => {
    ph.disabled = true; ph.innerHTML = `<span class="spinner"></span> ${L("Turning on…", "Ligando…")}`;
    const r = await remSave({ ...remNow(), on: true, push: true });
    const t = card.querySelector("[data-remnotetxt]");
    if (r.ok) { done(); ph.remove(); t.textContent = L(`Done: a notification on this phone and an email at ${remNow().time}.`, `Pronto: uma notificação neste celular e um e-mail às ${remNow().time}.`); }
    else { ph.disabled = false; ph.innerHTML = `${I.bell} ${L("Also on this phone", "Também neste celular")}`; t.textContent = REM_ERR()[r.error] || REM_ERR().server; }
  };
}
const REM_ERR = () => ({ denied: L("Notifications are blocked for this app on this phone.", "As notificações estão bloqueadas para este app neste celular."),
  unsupported: L("This phone can't show notifications here.", "Este celular não mostra notificações aqui."),
  offline: L("No connection. Try again when you're online.", "Sem conexão. Tente de novo quando estiver online."),
  subscribe: L("Couldn't turn on notifications. Try again.", "Não foi possível ligar as notificações. Tente de novo."),
  account: L("Your online backup isn't ready yet.", "Seu backup online ainda não está pronto."), server: L("Something went wrong. Try again.", "Algo deu errado. Tente de novo.") });
// Save a choice (subscribing this phone first when the notification is on). → {ok, test?, detail?} or {error}
async function remSave(next, { test = false, fresh = false } = {}) {
  let sub = null;
  if (next.on && next.push) {
    const p = await pushSubscribe({ fresh }); // keeps this phone's subscription when it is still good (fresh: make a new one)
    if (p.error) return { error: p.error };
    sub = p.sub;
  }
  const r = await reminderSave({ on: next.on, time: next.time, channel: remChannel(next), sub, test, delay: test && next.push ? 10 : 0, lang: isPT() ? "pt" : "en" });
  if (r.error) return r;
  S.reminder = { ...(S.reminder || {}), on: next.on, time: next.time, push: !!next.push, email: !!next.email, endpoint: sub?.endpoint || (next.push ? S.reminder?.endpoint : null) || null, at: Date.now() };
  delete S.reminder.channel; delete S.reminder.unsent; persist();
  return { ok: true, ...r };
}
function reminderGroup(group, row, sw) {
  const st = syncStatus();
  if (st.state === "off" || st.state === "none" || S.account?.lost) return "";
  const r = remNow();
  const iosNoHome = isIOS() && !isInstalled();
  const pushSub = iosNoHome ? L("iPhone: add the app to your Home Screen first (Share → Add to Home Screen)", "iPhone: adicione o app à Tela de Início primeiro (Compartilhar → Adicionar à Tela de Início)")
    : !pushCan() ? L("This browser can't show notifications", "Este navegador não mostra notificações") : L("A notification at your time", "Uma notificação no seu horário");
  return `<span id="reminder"></span>` + group(L("Daily reminder", "Lembrete diário"), `
    ${row(L("Remind me to practice", "Me lembrar de treinar"), L("Only on days you haven't practiced yet", "Só nos dias em que você ainda não treinou"), sw("data-remon", r.on, L("Remind me to practice", "Me lembrar de treinar")))}
    <div data-remrows ${r.on ? "" : "hidden"}>
      <label class="srow sfield"><span class="stxt"><span class="st">${L("Time", "Horário")}</span><span class="ss">${esc(tzLabel())}</span></span><select data-remtime>${REM_TIMES.map((t) => `<option value="${t}" ${t === r.time ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      ${row(L("On this phone", "Neste celular"), pushSub, pushOK() ? sw("data-rempush", r.push, L("On this phone", "Neste celular")) : "")}
      ${row(L("By email", "Por e-mail"), esc(S.account?.email || ""), sw("data-rememail", r.email, L("By email", "Por e-mail")))}
      <button class="srow sbtn" type="button" data-remtest>${L("Send a test now", "Enviar um teste agora")}</button>
    </div>`,
    `<p class="sfoot status" data-remmsg role="status"></p><p class="sfoot">${L("At most one a day on each. Every email has a link to turn it off.", "No máximo um por dia em cada. Todo e-mail tem um link para desligar.")}</p>`);
}
const b64uToBytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
// Ask for permission (must run straight from the tap), then subscribe this phone. → {sub} or {error}
async function pushSubscribe({ fresh = false } = {}) {
  if (!pushCan()) return { error: "unsupported" };
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return { error: "denied" };
  const key = await pushKey();
  if (!key) return { error: "offline" };
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  // iPhone may not report the key a subscription was made with: then keep it (unsubscribing and subscribing again
  // straight away is unreliable there)
  const same = (x) => { try { return !x?.options?.applicationServerKey || btoa(String.fromCharCode(...new Uint8Array(x.options.applicationServerKey))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") === key; } catch { return false; } };
  if (sub && (fresh || !same(sub))) { try { await sub.unsubscribe(); } catch {} sub = null; }
  try { sub ||= await Promise.race([reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(key) }), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 15000))]); }
  catch { return { error: "subscribe" }; }
  return { sub: sub.toJSON() };
}
// "São Paulo time (GMT−3)": the reminder follows the phone's time zone
function tzLabel() {
  let zone = "", off = "";
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch {}
  try { off = new Intl.DateTimeFormat("en-US", { timeZoneName: "shortOffset" }).formatToParts(new Date()).find((x) => x.type === "timeZoneName")?.value || ""; } catch {}
  const city = ({ "Sao Paulo": "São Paulo", "Cuiaba": "Cuiabá", "Belem": "Belém", "Maceio": "Maceió", "Araguaina": "Araguaína", "Santarem": "Santarém", "Bogota": "Bogotá", "Mexico City": "Ciudad de México" })[zone.split("/").pop().replace(/_/g, " ")] || zone.split("/").pop().replace(/_/g, " ");
  const o = off.replace("-", "−");
  return city ? L(`${city} time${o ? ` (${o})` : ""}`, `Horário de ${city}${o ? ` (${o})` : ""}`) : o;
}
// The phone decides notification permission; a web app can't open the phone's Settings, so show the exact taps.
function notifHelp(retry) {
  const ios = isIOS(), android = /Android/i.test(navigator.userAgent);
  const steps = ios ? L(`<ol><li>Open the iPhone <b>Settings</b> app.</li><li>Tap <b>Notifications</b>, then <b>Speak Like a Leader</b>.</li><li>Turn on <b>Allow Notifications</b>.</li></ol><p class="small muted">Not in the list? The app must be on your Home Screen: remove it from the Home Screen, add it again (Share → Add to Home Screen), open it from there and turn the notification on again.</p>`, `<ol><li>Abra o app <b>Ajustes</b> do iPhone.</li><li>Toque em <b>Notificações</b> e depois em <b>Speak Like a Leader</b>.</li><li>Ative <b>Permitir Notificações</b>.</li></ol><p class="small muted">Não aparece na lista? O app precisa estar na Tela de Início: remova-o da Tela de Início, adicione de novo (Compartilhar → Adicionar à Tela de Início), abra por lá e ligue a notificação de novo.</p>`)
    : android ? L(`<ol><li>Press and hold the app's icon, then tap <b>App info</b> (or ⓘ).</li><li>Tap <b>Notifications</b> and turn them on.</li></ol><p class="small muted">Using it in Chrome instead? Tap ⋮ → <b>Settings</b> → <b>Site settings</b> → <b>Notifications</b> → this site → <b>Allow</b>.</p>`, `<ol><li>Toque e segure o ícone do app e depois em <b>Informações do app</b> (ou ⓘ).</li><li>Toque em <b>Notificações</b> e ative.</li></ol><p class="small muted">Usando no Chrome? Toque em ⋮ → <b>Configurações</b> → <b>Configurações do site</b> → <b>Notificações</b> → este site → <b>Permitir</b>.</p>`)
    : L(`<ol><li>Click the icon at the left of the address bar.</li><li>Set <b>Notifications</b> to <b>Allow</b>.</li></ol>`, `<ol><li>Clique no ícone à esquerda da barra de endereço.</li><li>Em <b>Notificações</b>, escolha <b>Permitir</b>.</li></ol>`);
  openSheet(L("Allow notifications", "Permitir notificações"), `<div class="card textcard notifhelp">${steps}</div>
    <button class="btn primary block" type="button" data-retry>${L("I've allowed them: try again", "Já permiti: tentar de novo")}</button>`, (sh, close) => { sh.querySelector("[data-retry]").onclick = () => { close(); retry(); }; });
}
function wireReminder(q) {
  const on = q("[data-remon]"); if (!on) return;
  const msg = q("[data-remmsg]"), rows = q("[data-remrows]"), time = q("[data-remtime]"), ps = q("[data-rempush]"), em = q("[data-rememail]");
  const say = (t, bad = false) => { msg.className = "sfoot status" + (bad ? " bad" : ""); msg.innerHTML = t || ""; };
  // notifications blocked: the message comes with a button that shows how to allow them, then tries again
  const blocked = () => { say(`${REM_ERR().denied} <button type="button" class="linkbtn" data-remhelp>${L("How to allow them", "Como permitir")} ›</button>`, true);
    msg.querySelector("[data-remhelp]").onclick = () => notifHelp(() => go({ ...remNow(), on: true, push: true })); };
  // blocked already when Settings opens (phone notification chosen, permission refused): say so right away
  if (remNow().on && remNow().push && "Notification" in window && Notification.permission === "denied") blocked();
  const sync = () => { const r = remNow(); on.checked = r.on; rows.hidden = !r.on; if (ps) ps.checked = !!r.push; em.checked = !!r.email; };
  async function go(next, okText) {
    if (!next.push && !next.email) next.on = false; // nothing left: the reminder is off
    say(`<span class="spinner"></span> ${L("Saving…", "Salvando…")}`);
    const r = await remSave(next);
    if (r.error) { if (r.error === "denied") blocked(); else say(REM_ERR()[r.error] || REM_ERR().server, true); sync(); return; }
    S.remNoted ||= Date.now();
    sync();
    say(next.on ? okText || L(`Reminder set for ${next.time}.`, `Lembrete marcado para ${next.time}.`) : L("Reminder off.", "Lembrete desligado."));
  }
  on.onchange = () => { const r = remNow(); go({ ...r, on: on.checked, email: on.checked && !r.push ? true : r.email }); };
  time.onchange = () => go({ ...remNow(), on: true, time: time.value });
  if (ps) ps.onchange = () => go({ ...remNow(), on: true, push: ps.checked });
  em.onchange = () => go({ ...remNow(), on: true, email: em.checked });
  // After a test: ask the server what Apple / Google answered, and say it plainly when the learner comes back
  let lastTest = 0;
  async function pushResult() {
    if (!lastTest || !msg.isConnected) return;
    const j = await reminderLast(); const p = j?.push;
    if (!p || Date.parse(p.at) < lastTest - 2000) return; // not sent yet
    lastTest = 0;
    const at = new Date(p.at).toLocaleTimeString(isPT() ? "pt-BR" : "en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    if (p.ok) return say(L(`Phone notification handed to ${/apple/.test(p.host || "") ? "Apple" : "the phone's push service"} at ${at}. Didn't see it? Check Notification Center (swipe down from the top) and that no Focus is on. Still nothing? <button type="button" class="linkbtn" data-remfresh>Set up this phone again ›</button>`, `Notificação entregue ${/apple/.test(p.host || "") ? "à Apple" : "ao serviço do celular"} às ${at}. Não viu? Confira a Central de Notificações (deslize do topo para baixo) e se não há um Foco ligado. Ainda nada? <button type="button" class="linkbtn" data-remfresh>Configurar este celular de novo ›</button>`)), wireFresh();
    say(L(`The phone notification was refused (${esc(String(p.status || ""))} ${esc(p.detail || "")}). <button type="button" class="linkbtn" data-remfresh>Set up this phone again ›</button>`, `A notificação foi recusada (${esc(String(p.status || ""))} ${esc(p.detail || "")}). <button type="button" class="linkbtn" data-remfresh>Configurar este celular de novo ›</button>`), true);
    wireFresh();
  }
  function wireFresh() {
    const b = msg.querySelector("[data-remfresh]"); if (!b) return;
    b.onclick = async () => {
      say(`<span class="spinner"></span> ${L("Setting up this phone again…", "Configurando este celular de novo…")}`);
      const r = await remSave({ ...remNow(), on: true, push: true }, { test: true, fresh: true });
      if (r.error === "denied") return blocked();
      if (r.error) return say(REM_ERR()[r.error] || REM_ERR().server, true);
      lastTest = Date.now(); sync();
      say(L("<b>Done. Leave the app now</b>: a new test notification arrives in about 10 seconds.", "<b>Pronto. Saia do app agora</b>: uma nova notificação de teste chega em cerca de 10 segundos."));
      setTimeout(pushResult, 16000);
    };
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(pushResult, 800); });
  q("[data-remtest]").onclick = async () => {
    const next = { ...remNow(), on: true };
    say(`<span class="spinner"></span> ${L("Sending…", "Enviando…")}`);
    const r = await remSave(next, { test: true });
    if (next.push && !r.error) { lastTest = Date.now(); setTimeout(pushResult, 16000); }
    if (r.error === "denied") return blocked();
    if (r.error || r.test === "failed") return say(`${REM_ERR()[r.error] || REM_ERR().server}${r.detail ? ` <span class="small">(${esc(r.detail)})</span>` : ""}`, true);
    const parts = [];
    if (next.email) parts.push(L("Email sent: check your inbox (and spam).", "E-mail enviado: confira sua caixa de entrada (e o spam)."));
    if (next.push) parts.push(L("<b>Leave the app now</b> (go to the Home Screen or lock the phone): the notification arrives in about 10 seconds.", "<b>Saia do app agora</b> (vá para a Tela de Início ou bloqueie o celular): a notificação chega em uns 10 segundos."));
    say(parts.join("<br>"));
  };
}
// The phone's subscription can change (browser update, reinstall): send the new one when the app opens.
async function refreshPush() {
  remEnsureDefault().catch(() => {});
  const r = remNow();
  if (!r.on || !r.push || !pushCan() || Notification.permission !== "granted") return;
  try {
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (sub && sub.endpoint === S.reminder?.endpoint) return;
    const p = sub ? { sub: sub.toJSON() } : await pushSubscribe();
    if (p.sub && (await reminderSave({ on: r.on, time: r.time, channel: remChannel(r), sub: p.sub, lang: isPT() ? "pt" : "en" })).ok) { S.reminder.endpoint = p.sub.endpoint; persist(); }
  } catch {}
}
// The 6-digit code from the "continue" email: one form, used on Today and in Settings.
const codeClaimHTML = (cls = "srow block", head = true) => `<form class="${cls}" data-codeclaim novalidate>${head ? `<div class="stxt"><span class="st">${L("Code from the email", "Código do e-mail")}</span><span class="ss">${L("Type the 6 digits we sent to your email.", "Digite os 6 números que enviamos para seu e-mail.")}</span></div>` : ""}
      <div class="row" style="gap:8px"><input type="text" data-codein6 inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="000 000" style="flex:1;min-width:0;letter-spacing:.12em"><button class="btn primary" type="submit">${L("Confirm", "Confirmar")}</button></div>
      <span class="small" data-codemsg6 role="status"></span></form>`;
function wireCodeClaim(cf, after) {
  if (cf) cf.onsubmit = async (e) => {
    e.preventDefault();
    const v = cf.querySelector("[data-codein6]").value.replace(/\D/g, ""), m = cf.querySelector("[data-codemsg6]");
    if (v.length !== 6) { m.className = "small bad"; m.textContent = L("Type the 6 digits from the email.", "Digite os 6 números do e-mail."); return; }
    m.className = "small"; m.innerHTML = `<span class="spinner"></span> ${L("Checking…", "Conferindo…")}`;
    const r = await claimCode(v);
    if (r.ok) { toast(L("Progress restored", "Progresso recuperado")); after(); return; }
    m.className = "small bad";
    m.textContent = r.error === "tries" ? L("Too many tries. Wait an hour, or ask for a new code.", "Tentativas demais. Espere uma hora ou peça um novo código.")
      : r.error === "expired" ? L("This code has expired. Ask for a new one.", "Este código expirou. Peça um novo.")
      : r.error === "net" ? L("No connection. Try again when you're online.", "Sem conexão. Tente de novo quando estiver online.")
      : L("That code doesn't work. Check the 6 digits, or ask for a new one.", "Esse código não funciona. Confira os 6 números ou peça um novo.");
  };
}
function syncLine() {
  const st = syncStatus();
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? L("just now", "agora mesmo") : m < 60 ? L(`${m} min ago`, `há ${m} min`) : m < 1440 ? L(`${Math.round(m / 60)} h ago`, `há ${Math.round(m / 60)} h`) : L(`${Math.round(m / 1440)} days ago`, `há ${Math.round(m / 1440)} dias`); };
  return ({
    saved: L(`Progress saved online · ${ago(st.at)}`, `Progresso salvo na nuvem · ${ago(st.at)}`),
    saving: L("Saving…", "Salvando…"),
    offline: L("Waiting for a connection", "Aguardando conexão"),
    pending: L("Saving…", "Salvando…"),
    error: L("Not saved yet. We'll try again.", "Ainda não salvo. Vamos tentar de novo.") + (st.why ? ` <span class="muted">(${esc(st.why === "big" ? L("too big", "grande demais") : st.why === "net" ? L("no connection", "sem conexão") : st.why)})</span>` : ""),
    waiting: L(`Type below the code we sent to ${esc(st.email)}`, `Digite abaixo o código que enviamos para ${esc(st.email)}`),
  })[st.state] || "";
}
function wireAccountGroup() {
  const q = (s) => app.querySelector(s);
  const f = q("[data-aform]");
  if (f) f.onsubmit = async (e) => {
    e.preventDefault();
    const v = q("[data-aemail]").value.trim(), msg = q("[data-amsg]");
    if (!validEmail(v)) { msg.className = "small bad"; msg.textContent = L("Check the email address.", "Confira o endereço de e-mail."); return; }
    setAccount(v, S.account?.marketing); persist();
    msg.className = "small muted"; msg.innerHTML = `<span class="spinner"></span> ${L("Turning on…", "Ativando…")}`;
    const r = await ensureAccount();
    if (location.hash !== "#/settings") return;
    if (!r) { msg.className = "small"; msg.textContent = L("Saved. The backup starts when you're online.", "Salvo. O backup começa quando você estiver online."); return; }
    settings();
  };
  if (q("[data-syncnow]")) q("[data-syncnow]").onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true; q("[data-syncline]").innerHTML = `<span class="spinner"></span> ${L("Saving…", "Salvando…")}`;
    await syncNow(); b.disabled = false;
    if (q("[data-syncline]")) q("[data-syncline]").innerHTML = syncLine();
  };
  wireCodeClaim(q("[data-codeclaim]"), () => settings());
  if (q("[data-relink]")) q("[data-relink]").onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true;
    const ok = await requestLink(S.account.email);
    q("[data-relinkmsg]").textContent = ok ? L("Sent. Check your inbox and spam folder. A new code can be sent once a minute.", "Enviado. Confira a caixa de entrada e o spam. Dá para enviar um novo código por minuto.") : L("No connection. Try again when you're online.", "Sem conexão. Tente de novo quando estiver online.");
    setTimeout(() => (b.disabled = false), 60000);
  };
  if (q("[data-amkt]")) q("[data-amkt]").onchange = (e) => setMarketing(e.target.checked);
  // weekly ranking: the switch and the display name (saved when valid; the server gets it now or after the next save)
  wireReminder(q);
  const rOn = q("[data-rankon]"), rName = q("[data-rankname]");
  if (rOn) {
    const rMsg = q("[data-rankmsg]");
    const say = (t) => { rMsg.hidden = !t; rMsg.textContent = t || ""; };
    const apply = async () => {
      const name = validRankName(rName.value);
      if (rOn.checked && !name) { say(L("Nickname: use 2 to 24 letters, numbers, spaces, dots or hyphens.", "Apelido: use de 2 a 24 letras, números, espaços, pontos ou hífens.")); return; }
      say("");
      const r = await rankSet(rOn.checked, name);
      if (r?.error === "name") say(L("Please choose another nickname.", "Escolha outro apelido, por favor."));
      else if (!r) toast(rOn.checked ? L("Saved. You join the ranking when you're online.", "Salvo. Você entra no ranking quando estiver online.") : L("Saved. You leave the ranking when you're online.", "Salvo. Você sai do ranking quando estiver online."));
      else toast(rOn.checked ? L("You're in the ranking", "Você está no ranking") : L("You left the ranking", "Você saiu do ranking"));
    };
    rOn.onchange = () => { q("[data-rankrow]").hidden = !rOn.checked; if (rOn.checked && !rName.value.trim()) rName.value = defaultRankName(S.profile.name); apply(); };
    rName.onchange = apply;
  }
  if (q("[data-otherphone]")) q("[data-otherphone]").onclick = () => openSheet(L("Use on another phone", "Usar em outro celular"), `
    <div class="card textcard"><b>${L("1. Use the same email", "1. Use o mesmo e-mail")}</b><span class="small muted">${L(`On the new phone, open the app and type ${esc(S.account.email)} on the welcome page. We email you a 6-digit code: type it on the Today screen (or in Settings) and your progress comes back.`, `No celular novo, abra o app e digite ${esc(S.account.email)} na tela de boas-vindas. Enviamos um código de 6 números por e-mail: digite-o na tela Hoje (ou em Ajustes) e seu progresso volta.`)}</span></div>
    <div class="card textcard"><b>${L("2. Or type your access code", "2. Ou digite seu código de acesso")}</b><span class="small muted">${L("If you bought the full course: on the new phone, tap “Unlock the full course” and type the code from your purchase email. Your progress comes with it.", "Se você comprou o curso completo: no celular novo, toque em “Liberar o curso completo” e digite o código do e-mail da compra. Seu progresso vem junto.")}</span></div>`,
    () => {});
  // the status line follows the backup while Settings is open
  const onSync = () => { const el = q("[data-syncline]"); if (!el || location.hash !== "#/settings") return window.removeEventListener("sll-sync", onSync); el.innerHTML = syncLine(); };
  window.addEventListener("sll-sync", onSync);
  if (window.__remScroll) { window.__remScroll = false; requestAnimationFrame(() => document.getElementById("reminder")?.scrollIntoView({ block: "start", behavior: "smooth" })); }
}

// =================== LISTEN MODE (quiet practice, works offline) ===================
// Each session becomes an audio episode: lesson, model lines to shadow in your head,
// ear games, silent articulation and the Leader Line. Speaking parts become "Speak Later".
const PAIRS = {
  TH: [["three", "tree"], ["thank", "tank"], ["think", "sink"], ["both", "boat"]],
  IY: [["live", "leave"], ["fill", "feel"], ["it", "eat"], ["ship", "sheep"]],
  R: [["real", "heal"], ["rate", "hate"], ["red", "head"], ["rise", "eyes"]],
  H: [["hold", "old"], ["hand", "and"], ["heat", "eat"], ["hire", "ire"]],
  AE: [["bad", "bed"], ["man", "men"], ["sat", "set"], ["had", "head"]],
  L: [["goal", "go"], ["file", "five"], ["deal", "dear"]],
  MN: [["team", "tea"], ["plan", "play"], ["time", "tie"]],
  TD: [["team", "cheap"], ["deal", "jail"], ["tip", "chip"]],
  EV: [["big", "bigger"], ["check", "checking"], ["job", "jobby"]],
  ES: [["state", "estate"], ["speak", "e-speak"], ["staff", "e-staff"]]
};
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const sentencesOf = (t) => (t.match(/[^.!?]+[.!?]+/g) || [t]).map((x) => x.trim());
const shadow = (text, slow = false) => ({ text, slow, shadow: true });

// Titles and summaries are written for the screen; read aloud, symbols become words.
const sayable = (t) => String(t || "").replace(/\s*→\s*/g, " to ").replace(/\s*=\s*/g, " equals ").replace(/\s*\+\s*/g, " and ")
  .replace(/\s*·\s*/g, ". ").replace(/[“”]/g, "").replace(/\s*…\s*/g, " ").replace(/\s*:\s*$/, "").replace(/([?!.])\s*$/, "$1").trim();
const sayEnd = (t) => { t = sayable(t); return /[.?!]$/.test(t) ? t : t + "."; };
function buildEpisode(D, all = false) {
  const seg = [];
  const intro = D.boss
    ? `Boss Preview. ${sayEnd(D.title.replace(/^(Final )?Boss: /, ""))} Boss Challenges are spoken, so today you'll hear the challenge and practice it quietly in your head. Speak it out loud next time.`
    : `Listen mode. ${D.label}: ${sayEnd(D.title)} ${sayEnd(D.summary)} Find a comfortable position. Nobody will hear you: you'll practice in your head and with silent mouth movements.`;
  seg.push({ kind: "audio", title: "Welcome", title_pt: "Boas-vindas", lines: [{ text: intro }] });
  const quiz = [];
  // an ear game always has something to hear: the sentence it shows, in the course voice (already recorded for the drills)
  const hear = (text) => [{ label: L("Play", "Tocar"), text }];
  for (const st of D.steps) {
    if (st.type === "learn") {
      seg.push({ kind: "audio", title: st.title || "Listen & Learn", title_pt: st.title_pt || "Ouça e aprenda", lines: [...st.cards.map((c) => ({ text: c })), ...(st.repeat?.length ? [{ text: "Now repeat after me, in your head." }, ...st.repeat.map((r) => shadow(typeof r === "string" ? r : r.text))] : [])] });
    } else if (st.type === "gym") {
      seg.push({ kind: "audio", title: "Silent Mouth Gym", title_pt: "Mouth Gym em silêncio", lines: [
        { text: "Silent Mouth Gym. Move your lips, jaw and tongue with big movements, but no voice." },
        ...MOUTH_GYM.slice(1).map((g) => ({ text: g.say.replace(/\[p\]|\[P\]/g, " "), gap: 2500 })),
        ...(st.twisters ? [{ text: "Tongue twisters. Mouth each one silently: slow and huge, then natural." }, ...TONGUE_TWISTERS.map((t) => shadow(t, true))] : [])
      ] });
    } else if (st.type === "repeat" || st.type === "drill") {
      const items = (st.items || []).map((it) => (typeof it === "string" ? it : { ...it, text: tok(it.text), cue: it.cue && tok(it.cue) }));
      const lines = [{ text: `${sayEnd(st.title)} Listen, then say each line in your head, copying the speed and the melody.` }];
      for (const it of items) {
        if (typeof it === "string") lines.push(shadow(it));
        else if (it.cue) lines.push({ text: `Instead of: ${it.cue.replace(/^[A-Z][a-z]+: /, "").replace(/[“”]/g, "")}` }, { text: TRV ? "A traveler would say:" : "A leader would say:" }, shadow(it.text));
        else if (!it.open) lines.push({ ...shadow(it.text.replace(/\s*\/\/?\s*/g, ", ")), ...(it.tone ? { tone: it.tone, tag: T(it, "tag") } : {}) });
      }
      seg.push({ kind: "audio", title: st.title || "Speak Drills", title_pt: st.title_pt || "Treino de fala", lines });
      // ear game: weak vs leader version
      const swaps = items.filter((it) => it?.cue && it.text);
      swaps.slice(0, 4).forEach((it) => {
        const opts = shuffle([{ t: it.text, ok: true }, { t: it.cue.replace(/^[A-Z][a-z]+: /, "").replace(/[“”]/g, ""), ok: false }]);
        quiz.push({ prompt: (TRV ? L("Which one sounds like a traveler?", "Qual soa como um viajante?") : L("Which one sounds like a leader?", "Qual soa como um líder?")), play: opts.map((o, i) => ({ label: i ? "B" : "A", text: o.t })), options: ["A", "B"], answer: opts.findIndex((o) => o.ok), explain: `${L("Leader version", "Versão de líder")}: “${it.text}”` });
      });
      items.filter((it) => it?.check?.type === "fall" || it?.check?.type === "rise").slice(0, 3).forEach((it) => {
        quiz.push({ prompt: L("Does this end down ↘ or up ↗?", "Esta frase termina descendo ↘ ou subindo ↗?"), show: it.text, play: hear(it.text.replace(/\s*\/\/?\s*/g, ", ")), options: [L("↘ Down", "↘ Desce"), L("↗ Up", "↗ Sobe")], answer: it.check.type === "fall" ? 0 : 1, explain: it.check.type === "fall" ? L("Statements, recommendations and wh-questions go down.", "Afirmações, recomendações e perguntas com what, when, why descem.") : L("Yes/no questions go up.", "Perguntas de sim ou não sobem.") });
      });
      if (D.focus === "emphasis") items.filter((it) => /[A-Z]{3,}/.test(it.text) && it.tag).slice(0, 4).forEach((it) => {
        const tag = T(it, "tag"), all = items.filter((x) => x.tag && /[A-Z]{3,}/.test(x.text)).map((x) => T(x, "tag"));
        const opts = shuffle([...new Set([tag, ...shuffle(all.filter((t) => t !== tag)).slice(0, 2)])]);
        quiz.push({ prompt: L("The word in capitals is the hero. What does the sentence mean?", "A palavra em maiúsculas é a heroína. O que a frase quer dizer?"), show: it.text, play: hear(it.text.replace(/\s*\/\/?\s*/g, ", ")), options: opts, answer: opts.indexOf(tag), explain: `“${it.text}” → ${tag}` });
      });
      if (D.focus === "pace") quiz.push({ prompt: L("Which version sounds like the key point?", "Qual versão soa como o ponto principal?"), play: [{ label: "A", text: "Sales grew by eighteen percent.", rate: "fast" }, { label: "B", text: "Sales grew by eighteen percent.", slow: true }], options: [L("A (faster)", "A (mais rápida)"), L("B (slower)", "B (mais lenta)")], answer: 1, explain: L("Slow says: listen, this matters.", "Devagar diz: preste atenção, isto importa.") });
      const PAUSE_Q = L("Hesitation pause or power pause?", "Pausa de hesitação ou pausa de poder?"), PAUSE_O = [L("Hesitation", "Hesitação"), L("Power pause", "Pausa de poder")];
      if (D.focus === "pause") quiz.push({ prompt: PAUSE_Q, show: "We need one thing. [pause] Speed.", play: hear("We need one thing. [P] Speed."), options: PAUSE_O, answer: 1, explain: L("A power pause comes on purpose, before or after the key word.", "A pausa de poder é feita de propósito, antes ou depois da palavra-chave.") },
        { prompt: PAUSE_Q, show: "We need to… uh… improve the… process.", play: hear("We need to… uh… improve the… process."), options: PAUSE_O, answer: 0, explain: L("A pause in the middle of a phrase, while searching for words, sounds unsure.", "Uma pausa no meio da frase, enquanto você procura as palavras, soa insegura.") });
    } else if (st.type === "record") {
      if (st.mode === "read") {
        const text = scriptFor(st.script);
        if (seg.some((x) => x.script === st.script)) continue;
        seg.push({ kind: "audio", script: st.script, title: "Shadow reading" + (st.title.includes("Daily Read") ? " · Daily Read" : ""), title_pt: "Shadowing" + (st.title.includes("Daily Read") ? " · Leitura do dia" : ""), lines: [{ text: "Listen to the text. After each sentence, repeat it in your head, at the same speed." }, ...sentencesOf(text).map((x) => shadow(x))] });
      } else if (st.role === "cold" && D.prompt?.examples?.length) {
        seg.push({ kind: "audio", title: "A model answer", title_pt: "Uma resposta modelo", lines: [{ text: `Today's speaking prompt. ${D.prompt.text} Here is one way to answer.` }, { text: exampleSpeech(D.prompt.examples[0]) }] });
      } else if (st.ask) {
        seg.push({ kind: "audio", title: st.title, title_pt: st.title_pt, lines: [{ text: `The Director asks. ${questionFor(D.day, st)}` }, { text: "Build your answer in your head: point, reason, example, point again.", gap: 9000 }] });
      }
    } else if (st.type === "listen" && st.lines) {
      seg.push({ kind: "audio", title: st.title, title_pt: st.title_pt, lines: linesOf(st).map((l) => ({ text: `${l.who}: ${l.text}` })).concat([{ text: "Now close it in your head: let's wrap up, the decisions, owners and dates.", gap: 8000 }]) });
    } else if (st.type === "sounds" || st.type === "duel") {
      if (st.type === "sounds") {
        const pats = (S.sounds.length ? S.sounds : ["TH", "IY"]).map((k) => SOUND_PATTERNS[k]).filter(Boolean);
        seg.push({ kind: "audio", title: "Your Signature Sounds", title_pt: "Seus sons-chave", lines: pats.flatMap((p) => [{ text: `${p.name.replace(/\(.*\)/, "")}. ${p.tip}` }, ...p.words.slice(0, 5).map((w) => shadow(w, true)), shadow(p.sentence)]) });
      }
    } else if (st.type === "stress") {
      seg.push({ kind: "audio", title: "Look-alike words", title_pt: "Palavras parecidas", lines: [{ text: "Tap your knee on the star syllable while you hear each word." }, ...COGNATES.map((c) => shadow(c.word, true))] });
    }
  }
  // day-specific ear games
  if (D.focus === "endings") [["launch", "launched"], ["ask", "asked"], ["finish", "finished"], ["change", "changed"], ["start", "started"], ["deliver", "delivered"]].forEach(([now, past]) => {
    const isPast = Math.random() < 0.5;
    quiz.push({ prompt: L("Past or present: which did you hear?", "Passado ou presente: o que você ouviu?"), play: [{ label: L("Play", "Tocar"), text: `We ${isPast ? past : now} the project every month.` }], options: [L("Present (a habit or plan)", "Presente (hábito ou plano)"), L("Past (done)", "Passado (já feito)")], answer: isPast ? 1 : 0, explain: isPast ? L(`“${past}”: the ending means it's done.`, `“${past}”: o final mostra que já foi feito.`) : L(`“${now}”: no -ed ending.`, `“${now}”: sem o final -ed.`) });
  });
  if (D.focus === "sounds") (S.sounds.length ? S.sounds : ["TH", "IY"]).forEach((k) => (PAIRS[k] || []).slice(0, 3).forEach((pr) => {
    const i = Math.random() < 0.5 ? 0 : 1;
    quiz.push({ prompt: L("Which word did you hear?", "Qual palavra você ouviu?"), play: [{ label: L("Play", "Tocar"), text: pr[i], slow: true }], options: pr, answer: i, explain: L(`It was “${pr[i]}”.`, `Era “${pr[i]}”.`) });
  }));
  if (D.focus === "stress") COGNATES.slice(0, 5).forEach((c) => {
    const syl = c.stress.split("-"), star = syl.findIndex((x) => x === x.toUpperCase());
    const wrong = syl.map((x, i) => (i === (star + 1) % syl.length ? x.toUpperCase() : x.toLowerCase())).join("-");
    const opts = shuffle([c.stress, wrong]);
    quiz.push({ prompt: L("Where's the star syllable?", "Onde está a sílaba-estrela?"), play: [{ label: L("Play", "Tocar"), text: c.word, slow: true }], options: opts, answer: opts.indexOf(c.stress), explain: `${c.stress}: ${T(c, "note")}` });
  });
  if (D.focus === "pitch") ["We should launch in March", "The budget is approved", "You can join on Friday"].forEach((t) => {
    const q = Math.random() < 0.5;
    quiz.push({ prompt: L("Statement or question? Listen to the end of the sentence.", "Afirmação ou pergunta? Ouça o final da frase."), play: [{ label: L("Play", "Tocar"), text: t + (q ? "?" : ".") }], options: [L("Statement ↘", "Afirmação ↘"), L("Question ↗", "Pergunta ↗")], answer: q ? 1 : 0, explain: q ? L("It went up: a yes/no question.", "Subiu: uma pergunta de sim ou não.") : L("It went down: a statement.", "Desceu: uma afirmação.") });
  });
  if (quiz.length) seg.splice(Math.min(seg.length, 3), 0, { kind: "quiz", title: "Ear games", title_pt: "Jogos de ouvido", questions: all ? quiz : shuffle(quiz).slice(0, 8) });
  const line = lineFor(D.day).replace(/\s*\[p\]\s*/g, " ");
  if (!D.boss) seg.push({ kind: "audio", title: "Leader Line flash", title_pt: "Leader Line rápida", lines: [{ text: "Your Leader Line." }, shadow(line), { text: "Once more: warm, clear, ending down." }, shadow(line)] });
  seg.push({ kind: "audio", title: "Wrap-up", title_pt: "Encerramento", lines: [{ text: D.boss ? "That's the preview. The Boss Challenge is waiting for you in Speak mode." : `That's today's episode. Your speaking parts are saved in Speak Later. Next time you can speak out loud, start with them.` }] });
  // every spoken line must be plain text (some lesson items are { cue, text } pairs)
  for (const x of seg) if (x.lines) x.lines = x.lines.filter((l) => l && l.text != null).map((l) => (typeof l.text === "string" ? l : { ...l, text: String(l.text.text ?? "") })).filter((l) => l.text.trim());
  return seg;
}
function episodeMinutes(D) {
  let seg; try { seg = buildEpisode(D); } catch { return 10; }
  let words = 0, gaps = 0;
  for (const s of seg) if (s.kind === "audio") for (const l of s.lines) { const w = l.text.split(/\s+/).length; words += w * (l.shadow ? 2 : 1); gaps += (l.gap || 600) / 1000; }
  const q = seg.find((s) => s.kind === "quiz")?.questions.length || 0;
  return Math.max(5, Math.round(words / 140 + gaps / 60 + q * 0.3));
}
function speakLaterCard() {
  const list = (S.speakLater || []).filter((d) => dayDef(d) && !S.days[d]?.done);
  const lines = (S.linesLater || []).filter((d) => dayDef(d));
  if ((!list.length && !lines.length) || S.profile.mode === "listen") return "";
  return `<div class="card warn"><b>${L("Speak Later", "Falar depois")}</b><p class="small">${list.length ? L("You listened on the go. Now let's hear you: your speaking parts are waiting.", "Você ouviu fora de casa. Agora é a sua vez de falar: suas partes faladas estão esperando.") : L("Leader Lines you collected without saying them. Say each one 3 times.", "Leader Lines que você ganhou sem falar. Diga cada uma 3 vezes.")}</p>
    <div class="row" style="flex-wrap:wrap">${list.map((d) => `<a class="btn small primary" href="#/day/${d}/0">${esc(dayWithTitle(dayDef(d)))}</a>`).join("")}
    ${lines.map((d) => `<a class="btn small ghost" style="background:#fff" href="#/day/${d}/${dayDef(d).steps.length - 1}/redo">${L("Say", "Diga")}: “${esc(lineFor(d).replace(/\s*\[p\]\s*/g, " "))}”</a>`).join("")}</div></div>`;
}

let epToken = 0;
function listenEpisode(day) {
  const D = dayDef(day);
  if (!D) return (location.hash = "#/");
  const segs = buildEpisode(D);
  // One set of controls, and nothing moves on by itself (owner, v27.10): each part ends on a "done" card and each ear game
  // waits for a tap. line: the line being played in part `cur`; held: paused in place; waiting: part `cur` is done.
  let cur = 0, line = 0, playing = false, held = false, waiting = false, score = 0, answered = 0;
  const units = (list) => list.reduce((a, s) => a + (s.kind === "audio" ? s.lines.length : s.questions.length), 0), total = units(segs);
  let doneUnits = 0;
  shell(`<div class="topbar"><a class="icon-btn" href="#/" aria-label="${L("Close episode", "Fechar o episódio")}">${I.close}</a>
      <div class="bar" style="flex:1"><i data-epbar style="width:0%"></i></div><span class="small muted" data-epn>1/${segs.length}</span></div>
    <span class="label" style="color:var(--accent)">${I.headphones} ${L("Listen mode", "Modo Ouvir")} · ${D.boss ? "Boss Preview" : esc(dayLabel(D))}</span>
    <h1 style="font-size:28px">${esc(T(D, "title"))}</h1>
    <p class="small muted">${L("Works offline. Keep the screen on. After each model line, say it <b>in your head</b>.", "Funciona offline. Mantenha a tela ligada. Depois de cada frase modelo, repita <b>em pensamento</b>.")}</p>
    <button class="btn small ghost" style="align-self:flex-start" data-parts>${L("All parts", "Todas as partes")} (${segs.length})</button>
    <div class="card" data-stage data-nopause style="min-height:120px"></div>
    <div class="row" style="justify-content:center;gap:18px">
      <button class="icon-btn" data-prev aria-label="${L("Previous part", "Parte anterior")}">${I.back}</button>
      <button class="recbtn" style="width:72px;height:72px" data-pp data-nopause data-selfui aria-label="${L("Play", "Tocar")}">${I.play.replace("<svg", '<svg style="color:#fff;width:26px;height:26px"')}</button>
      <button class="icon-btn" data-nextseg aria-label="${L("Next part", "Próxima parte")}" style="transform:rotate(180deg)">${I.back}</button></div>
    <div class="row" style="justify-content:center;gap:8px"><button class="gchip" type="button" data-pzjump="-10" data-epjump aria-label="${L("Back 10 seconds", "Voltar 10 segundos")}">−10s</button><button class="gchip" type="button" data-pzjump="10" data-epjump aria-label="${L("Forward 10 seconds", "Avançar 10 segundos")}">+10s</button><button class="gchip" type="button" data-pzspeed aria-label="${L("Listening speed", "Velocidade da voz")}">${S.profile.ttsSpeed || 1}×</button></div>`, { session: true });
  app.querySelector("[data-pzspeed]").onclick = (e) => nextSpeed(e.currentTarget);
  const stage = app.querySelector("[data-stage]"), pp = app.querySelector("[data-pp]");
  const setPP = (on) => { playing = on; pp.innerHTML = on ? '<svg viewBox="0 0 24 24" width="26" height="26" fill="#fff" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>' : I.play.replace("<svg", '<svg style="color:#fff;width:26px;height:26px"'); pp.setAttribute("aria-label", on ? L("Pause", "Pausar") : L("Play", "Tocar")); };
  const mark = () => {
    app.querySelector("[data-epn]").textContent = `${cur + 1}/${segs.length}`;
    app.querySelector("[data-epbar]").style.width = Math.min(100, (doneUnits / total) * 100) + "%";
  };
  // waits `ms`, not counting the time the episode is paused
  const wait = (ms, my) => new Promise((r) => { let t0 = Date.now(), seen = t0; const iv = setInterval(() => { const now = Date.now(); if (held) t0 += now - seen; seen = now; if (my !== epToken || (!held && now - t0 >= ms)) { clearInterval(iv); r(); } }, 100); });
  // the episode speaks by itself, not the button that was tapped last: no second player or playing mark on Next, Back, a part…
  const say = (go) => { clearSpk(); removePauseBar(); lastTap = spkOwner = null; return go(); };

  async function runAudio(s, my, from) {
    for (let i = from; i < s.lines.length; i++) {
      if (my !== epToken) return false;
      line = i;
      const l = s.lines[i];
      stage.innerHTML = `<span class="label">${esc(T(s, "title"))}</span><p class="${l.shadow ? "leaderline" : ""}" style="${l.shadow ? "font-size:22px" : ""}" data-stext>${esc(gymText(l.text))}</p>${l.tag ? `<p class="small" style="color:var(--accent);font-weight:600">${esc(l.tag)}</p>` : ""}`;
      await say(() => speakHL(stage.querySelector("[data-stext]"), l.text, { slow: !!l.slow, tone: l.tone, voiceName: S.profile.voice }));
      if (my !== epToken) return false;
      if (l.shadow) {
        const ms = Math.max(1800, l.text.split(/\s+/).length * 480);
        stage.insertAdjacentHTML("beforeend", `<p class="small" style="color:var(--accent);font-weight:600">${L("Your turn, in your head…", "Sua vez, em pensamento…")}</p><div class="bar"><i data-sh style="width:0%;transition:width ${ms}ms linear"></i></div>`);
        requestAnimationFrame(() => { const b = stage.querySelector("[data-sh]"); if (b) b.style.width = "100%"; });
        await wait(ms, my);
      } else await wait(l.gap || 600, my);
      doneUnits++; mark();
    }
    return true;
  }
  function runQuiz(s, my) {
    return new Promise((resolve) => {
      let qi = 0, right = 0, tries = 0; // this round; it replaces the score only when it is finished
      // the ear games wait for a tap: nothing to pause, or to skip back or forward in
      gameControls(true);
      const done = (v) => { if (my === epToken) gameControls(false); resolve(v); };
      const show = () => {
        if (my !== epToken) return done(false);
        if (qi >= s.questions.length) { score = right; answered = tries; return done(true); }
        const q = s.questions[qi], at = qi, last = qi === s.questions.length - 1;
        stage.innerHTML = `<span class="label">${L(`Ear game ${qi + 1} of ${s.questions.length}`, `Jogo de ouvido ${qi + 1} de ${s.questions.length}`)}</span><b style="font-size:18px">${esc(q.prompt)}</b>
          ${q.show ? `<p class="leaderline" style="font-size:20px">${esc(q.show)}</p>` : ""}
          ${q.play ? `<div class="row" style="flex-wrap:wrap">${q.play.map((p, i) => `<button class="btn small ghost" style="background:#fff" data-qp="${i}">${I.speaker} ${esc(p.label)}</button>`).join("")}</div>` : ""}
          <div class="stack">${q.options.map((o, i) => `<button class="btn ghost block" data-qa="${i}">${esc(o)}</button>`).join("")}</div><p class="small" data-qx></p>
          <button class="btn primary block" data-qnext hidden>${last ? L("See your result", "Ver o resultado") : L("Next ear game", "Próximo jogo")}</button>`;
        const playAll = async () => { for (const p of q.play || []) { if (my !== epToken || qi !== at) return; await say(() => speak(p.text, { slow: !!p.slow, voiceName: S.profile.voice })); await wait(400, my); } };
        stage.querySelector("[data-qnext]").onclick = () => { qi++; stopSpeech(); show(); };
        if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: "center" });
        stage.querySelectorAll("[data-qp]").forEach((b) => (b.onclick = () => { const p = q.play[+b.dataset.qp]; speak(p.text, { slow: !!p.slow, voiceName: S.profile.voice }); }));
        if (q.play) playAll();
        stage.querySelectorAll("[data-qa]").forEach((b) => (b.onclick = () => {
          if (b.classList.contains("locked")) return;
          const ok = +b.dataset.qa === q.answer; tries++; if (ok) right++;
          stage.querySelectorAll("[data-qa]").forEach((x) => { x.classList.add("locked"); if (+x.dataset.qa === q.answer) x.classList.add("right"); else if (x === b) x.classList.add("wrong"); });
          stage.querySelector("[data-qx]").innerHTML = `<b style="color:${ok ? "var(--good)" : "#B42318"}">${ok ? L("Correct.", "Certo.") : L("Not quite.", "Não exatamente.")}</b> ${esc(q.explain || "")}`;
          doneUnits++; mark();
          const next = stage.querySelector("[data-qnext]"); next.hidden = false;
          if (next.getBoundingClientRect().bottom > innerHeight - 110) next.scrollIntoView({ block: "center" }); // never under the menu on a short phone
        }));
      };
      show();
    });
  }
  const gameControls = (on) => { pp.style.visibility = on ? "hidden" : ""; app.querySelectorAll("[data-epjump]").forEach((x) => (x.hidden = on)); };
  async function playFrom(i, from = 0) {
    const my = ++epToken; stopSpeech(); held = waiting = false; gameControls(false); setPP(true);
    cur = i; line = from; doneUnits = units(segs.slice(0, i)) + from; mark();
    const s = segs[i], ok = s.kind === "quiz" ? await runQuiz(s, my) : await runAudio(s, my, from);
    if (!ok || my !== epToken) return;
    line = 0; setPP(false);
    if (i === segs.length - 1) return finish();
    waiting = true;
    stage.innerHTML = `<span class="label" style="color:var(--good)">${L(`Part ${i + 1} of ${segs.length} done`, `Parte ${i + 1} de ${segs.length} concluída`)}</span>
      ${s.kind === "quiz" ? `<p class="leaderline" style="font-size:24px">${score}/${answered} ${L("correct", "certas")}</p>` : ""}
      <b style="font-size:18px">${L("Next", "A seguir")}: ${esc(T(segs[i + 1], "title"))}</b>
      <p class="small muted">${L("Tap play when you're ready, or ‹ to repeat this part.", "Toque no play quando quiser continuar, ou em ‹ para repetir esta parte.")}</p>`;
  }
  function finish() {
    const ds = dayState(day);
    const first = !ds.listened;
    ds.listened = true; ds.listenedAt = Date.now();
    if (first) {
      addXP(25 + score * 2, "listen");
      const today = new Date().toDateString(), y = new Date(Date.now() - 864e5).toDateString();
      S.streak = S.lastDay === today ? S.streak : S.lastDay === y ? S.streak + 1 : 1; S.lastDay = today;
      if (!ds.done) { S.speakLater = [...new Set([...(S.speakLater || []), day])]; }
    }
    persist();
    stage.innerHTML = `<span class="label" style="color:var(--good)">${L("Episode complete", "Episódio concluído")}</span><p class="leaderline" style="font-size:24px">${I.flame} ${L(`${S.streak} day${S.streak === 1 ? "" : "s"} in a row`, `${S.streak} ${S.streak === 1 ? "dia seguido" : "dias seguidos"}`)}</p>
      <p class="small">${first ? L(`+${25 + score * 2} points (half: the other half comes when you speak). `, `+${25 + score * 2} pontos (metade: a outra metade vem quando você falar). `) : ""}${answered ? `${L("Ear games", "Jogos de ouvido")}: ${score}/${answered}. ` : ""}${ds.done ? "" : L("Your speaking parts are in <b>Speak Later</b> on the Today screen.", "Suas partes faladas estão em <b>Falar depois</b>, na tela Hoje.")}</p>
      <a class="btn primary block" href="#/">${L("Back to Today", "Voltar para Hoje")}</a>`;
    mark(); app.querySelector("[data-epbar]").style.width = "100%";
  }
  pp.onclick = () => {
    if (playing) { held = true; pauseSpeech(); setPP(false); }
    else if (held) { held = false; resumeSpeech(); setPP(true); }
    else if (waiting) playFrom(cur + 1);
    else playFrom(cur, line);
  };
  app.querySelector("[data-prev]").onclick = () => playFrom(waiting ? cur : Math.max(0, cur - 1));
  app.querySelector("[data-nextseg]").onclick = () => playFrom(Math.min(segs.length - 1, cur + 1));
  // opening the list stops the voice: the episode stops too (it went on to the next line behind the list), and play repeats that line
  const stopEpisode = () => { if ((playing || held) && segs[cur].kind === "audio") { epToken++; held = false; setPP(false); } };
  app.querySelector("[data-parts]").onclick = () => (stopEpisode(), openSheet)(L("Episode parts", "Partes do episódio"), `<div class="stack" style="gap:6px">${segs.map((x, i) => `<button class="seg ${i === cur ? "on" : ""}" data-seg="${i}"><span class="n">${i + 1}</span><span style="flex:1;text-align:left">${esc(T(x, "title"))}</span><span class="small muted">${x.kind === "quiz" ? L(`${x.questions.length} questions`, `${x.questions.length} perguntas`) : L(`${x.lines.length} part${x.lines.length > 1 ? "s" : ""}`, `${x.lines.length} ${x.lines.length > 1 ? "partes" : "parte"}`)}</span></button>`).join("")}</div>`,
    (sh, close) => sh.querySelectorAll("[data-seg]").forEach((b) => (b.onclick = () => { close(); playFrom(+b.dataset.seg); })));
  stage.innerHTML = `<span class="label">${L("Ready", "Pronto")}</span><p>${L(`Tap play to start. About ${episodeMinutes(D)} minutes. You can jump to any part.`, `Toque no play para começar. Cerca de ${episodeMinutes(D)} minutos. Você pode pular para qualquer parte.`)}</p>`;
  mark();
}

// ---------- router ----------
function route() {
  stopSpeech(); epToken++; curDay = null; // session() sets it again
  const h = location.hash.slice(1) || "/";
  let m;
  if (h === "/start") { try { localStorage.setItem("sll.landed", "1"); } catch {} history.replaceState(null, "", location.pathname + "#/"); return route(); } // from the landing page
  if (!S.profile.onboarded && /^\/(day|listen|done|hello)\b/.test(h)) { history.replaceState(null, "", "#/"); return onboarding(); } // the welcome form comes first
  if ((m = h.match(/^\/(?:day|listen)\/(\d+)/)) && needsCode(+m[1])) return unlockScreen(+m[1]);
  if (h === "/unlock") return unlockScreen();
  if ((m = h.match(/^\/restore\/([\w-]+)$/))) return restoreScreen(m[1]);
  if ((m = h.match(/^\/unlock\/([\w-]+)$/))) return unlockWith(decodeURIComponent(m[1]));
  if ((m = h.match(/^\/day\/(\d+)\/(\d+)(\/redo)?$/))) return session(+m[1], +m[2], !!m[3]);
  if ((m = h.match(/^\/done\/(\d+)$/))) return done(+m[1]);
  if (h === "/hello") return hello();
  if (h === "/twisters") return twisters();
  if (h === "/studio") return studio();
  if ((m = h.match(/^\/studio\/s\/([\w-]+)$/))) return studioLocked("s", m[1]) ? unlockScreen("Leader Studio") : studioSpeech(m[1]);
  if ((m = h.match(/^\/studio\/t\/([\w-]+)(?:\?from=([\w-]+))?$/))) return studioLocked("t", m[1]) ? unlockScreen("Leader Studio") : studioTechnique(m[1], m[2]);
  if (h === "/progress") return progress();
  if (h === "/settings") return settings();
  if (h === "/privacy") return infoPage("privacy");
  if (h === "/terms") return infoPage("terms");
  if (h === "/calendar") return calendar("month");
  if (h === "/course") return calendar("course");
  if (h === "/certificate") return certificate();
  if ((m = h.match(/^\/listen\/(\d+)$/))) return listenEpisode(+m[1]);
  return home();
}
window.addEventListener("hashchange", route);
window.addEventListener("hashchange", () => setTimeout(updMaybeOpen, 0));
setTimeout(resumeUpdWait, 1500); // a check that was waiting when the app was closed
updVerify(); // a version that was opened but didn't arrive: repair once // a version installed while away opens on Today / Settings
refreshRevoked(); window.addEventListener("online", refreshRevoked);
// Online backup: pull + merge on start and when back online, push a few seconds after each change.
initSync(S, {
  onChange: (why) => { diag(`sync: ${why}`); if (why === "restored" || why === "revoked" || /^#?\/?(course|progress)?$/.test(location.hash.replace(/^#/, ""))) route(); },
  onNotice: (what) => { if (what === "exists") toast(L("This email already has saved progress. We emailed you a 6-digit code: type it on the Today screen to continue where you stopped.", "Este e-mail já tem progresso salvo. Enviamos um código de 6 números por e-mail: digite-o na tela Hoje para continuar de onde parou."), 7000); },
});
// first screen only after the backup module knows the account (otherwise Settings shows "turn on backup" after a reload)
route();
setTimeout(refreshPush, 4000);
window.addEventListener("sll-sync", () => { if (!S.reminder && accountOK()) remEnsureDefault().catch(() => {}); }); // a new account: email reminder on

// (Updates and the "Update ready" banner are handled in index.html, so they work even if this file fails to start.)
window.__appStarted = true;
// recordings waiting for a score from an earlier visit
if (S.profile.modelReady && ALL.some((d) => [...Object.values(S.days[d.day]?.steps || {}), S.days[d.day]?.free].some((r) => r?.pending))) setTimeout(ensureModel, 1500);
// Takes lost by the sync bug (≤ v25.9): the audio was saved (clips "d<day>s<step>") but its result went into a detached
// object. Rebuild the result from the audio and score it again (rescorePending), once, after the first sync.
async function recoverLostTakes() {
  let ids = []; try { ids = await listClips(); } catch { return; }
  let n = 0;
  for (const id of ids) {
    const m = new RegExp(`^${CP}d(\\d+)s(\\d+)$`).exec(String(id)); if (!m) continue; // this course's own clips only
    const day = +m[1], idx = +m[2], st = dayDef(day)?.steps?.[idx];
    if (!st || st.type !== "record" || st.baseline || S.days[day]?.steps?.[idx]) continue;
    if (!S.days[day]?.done && !(S.days[day]?.at > idx)) continue; // only steps the learner already went past
    diag(`recovered take ${id} (result was missing)`);
    dayState(day).steps[idx] = { role: st.role, clipId: id, at: (S.days[day]?.completedAt || Date.now()) - (30 - idx) * 60e3, metrics: { speakSeconds: 0 }, pending: true, recovered: true };
    n++;
  }
  // Leader Line tries (saved as clips "try:x0:<line>:<k>", never listed before v26.1): list them again and score them
  const lines = [];
  for (const d of ALL) {
    if (!S.days[d.day]?.done || d.boss) continue;
    const line = lineFor(d.day).replace(/\s*\[p\]\s*/g, " "), tk = `x0:${line}`;
    if (S.twTries?.[tk]?.length) continue;
    const found = [1, 2, 0].map((k) => `try:${tk}:${k}`).filter((c) => ids.includes(c));
    if (found.length) lines.push({ line, tk, found });
  }
  if (n) persist();
  if (n || lines.length) diag(`recovery: ${n} takes, ${lines.length} Leader Lines to restore`);
  if (!n && !lines.length) return;
  const ok = await ensureModel().catch((e) => { diag(`recovery: speech model failed (${e?.message || e})`); return false; });
  if (ok === false) return;
  if (n) await rescorePending().catch(() => {});
  for (const { line, tk, found } of lines) {
    const tries = [];
    for (const [j, clip] of found.entries()) {
      let match = null, text = "";
      try { const blob = await getClip(clip); const r = blob ? await processBlob(blob, null) : null; if (r?.text) { text = r.text; match = align(line, r.text).match; } else diag(`line try ${clip.slice(-2)}: ${blob ? r?.error || "no text" : "no audio"}`); } catch (e) { diag(`line try error: ${e?.message || e}`); }
      tries.push({ n: j + 1, clip, ...(match != null ? { match, text } : { msg: L("Saved", "Salvo") }), pts: 0 });
    }
    S.twTries ||= {}; S.twTries[tk] = tries; persist();
    diag(`recovered ${tries.length} Leader Line tries: "${line.slice(0, 30)}"`);
  }
}
setTimeout(() => recoverLostTakes().catch(() => {}), 4000);
// Every text Listen mode can speak (all days, one industry); tools/episode-sentences.mjs uses it to make sure all of it is recorded.
// the texts of every ear game, one list per game (tests/voice.test.mjs checks that all of them are recorded)
window.__epGames = () => { const keep = S.sounds; S.sounds = Object.keys(SOUND_PATTERNS); const out = ALL.flatMap((D) => buildEpisode(D, true).filter((x) => x.kind === "quiz").flatMap((x) => x.questions.map((q) => (q.play || []).map((y) => y.text)))); S.sounds = keep; return out; };
window.__epTexts = (ind) => { if (ind) S.profile[IND] = ind; const keep = S.sounds; S.sounds = Object.keys(SOUND_PATTERNS); const out = []; for (const D of ALL) { const ep = buildEpisode(D, true); // every ear game, not a draw of 8
    const walk = (x) => { if (!x) return; if (Array.isArray(x)) return x.forEach(walk); if (typeof x === "object") { if (typeof x.text === "string") out.push(x.text); for (const k of ["seg", "lines", "play", "quiz", "segments", "questions"]) if (x[k]) walk(x[k]); } }; walk(ep); } S.sounds = keep; return out; };
