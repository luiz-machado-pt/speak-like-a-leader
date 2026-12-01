import { WEEK1, BASELINE_PASSAGE, BOSS_PASSAGE, DAY2_READ, DAY3_READ, MOUTH_GYM, TONGUE_TWISTERS, SOUND_PATTERNS, COGNATES, LEADER_LINES, buildSignatureParagraph } from "./content.js";
import { load, save, reset, putClip, getClip, exportReport } from "./store.js";
import { speak, stop as stopSpeech, englishVoices } from "./tts.js";
import { Recorder, decodeTo16k, analyse } from "./audio.js";
import { transcribe, warmUp, onProgress } from "./asr.js";
import { readMetrics, freeMetrics, heardWord, align, words } from "./score.js";
import { coach, xpFor } from "./coach.js";

export const APP_VERSION = "2.1 (1 Dec)";
const S = load();
const app = document.getElementById("app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const persist = () => save(S);
const dayDef = (n) => WEEK1.find((d) => d.day === n);

const I = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  flame: '<svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path d="M7 1c1 3 5 4.5 5 9a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 .8 1.2 1.6 1.6 2.3 1.6C6 4.5 6.3 2.7 7 1Z" fill="#F2994A"/></svg>',
  star: (on) => `<svg class="star" viewBox="0 0 24 24" fill="${on ? "#FFC83D" : "none"}" stroke="${on ? "#E0A400" : "#9AA1B2"}" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z"/></svg>`,
  note: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>'
};

// ---------- helpers ----------
function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2400); }
function dayState(n) { return (S.days[n] ||= { done: false, steps: {} }); }
function scriptFor(key) {
  if (key === "BASELINE") return BASELINE_PASSAGE;
  if (key === "BOSS") return BOSS_PASSAGE;
  if (key === "DAY2") return DAY2_READ;
  if (key === "DAY3") return DAY3_READ;
  if (key === "SIGNATURE") return buildSignatureParagraph(S.sounds);
  return "";
}
function currentDay() { for (const d of WEEK1) if (!S.days[d.day]?.done) return d.day; return 6; }
function unlocked(n) { return S.profile.unlockAll || n === 1 || S.days[n - 1]?.done; }
function fmtTime(s) { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
function addXP(n) { S.xp += n; persist(); }
// Speaking time, in total and per day (every recording counts: takes, reads, drills, duels).
let curDay = null;
function addTalk(secs) { S.talkSeconds += secs; if (curDay) { const d = dayState(curDay); d.talk = (d.talk || 0) + secs; } persist(); }
function audioURL(blob) { return blob ? URL.createObjectURL(blob) : null; }

let player = null;
async function playClip(id) {
  const blob = await getClip(id);
  if (!blob) return toast("Recording not found on this device");
  stopSpeech();
  if (player) player.pause();
  player = new Audio(audioURL(blob));
  player.play().catch(() => toast("Tap again to play"));
}

// model download progress (shown wherever #dl exists)
const dlFiles = {};
onProgress((m) => {
  dlFiles[m.file] = m;
  const total = Object.values(dlFiles).reduce((a, f) => a + f.total, 0);
  const loaded = Object.values(dlFiles).reduce((a, f) => a + f.loaded, 0);
  document.querySelectorAll("[data-dl]").forEach((el) => {
    el.innerHTML = `<span class="spinner"></span> Downloading the speech model (one time): ${Math.round(loaded / 1048576)} of ${Math.round(total / 1048576)} MB`;
  });
});

// Decode → analyse → transcribe. Returns { sound, text, error }
async function processBlob(blob, statusEl) {
  const set = (h) => statusEl && (statusEl.innerHTML = h);
  set('<span class="spinner"></span> Analysing your voice…');
  let samples, sound;
  try { samples = await decodeTo16k(blob); sound = analyse(samples); }
  catch (e) { return { error: "Could not read the recording on this browser. Try Chrome or Safari." }; }
  set('<span class="spinner"></span> <span data-dl>Listening to what you said… (first time can take a minute)</span>');
  try {
    const text = await transcribe(samples, S.profile.model);
    return { sound, text };
  } catch (e) {
    return { sound, text: "", error: "The speech model isn't available right now (are you offline on first use?). Your recording is saved; scores use sound only." };
  }
}


// Audio player for your recordings: play/pause, back/forward 10 s, speed.
const SPEEDS = [1, 0.75, 1.25];
function playerHTML(clipId, label) {
  return `<div class="player" data-player="${esc(clipId)}">
    <button class="icon-btn accent" data-pp aria-label="Play ${esc(label)}">${I.play.replace("<svg", '<svg style="color:#fff"')}</button>
    <div class="stack" style="flex:1;gap:6px;min-width:0">
      <div class="row between"><b class="small">${esc(label)}</b><span class="small muted" data-pt>0:00</span></div>
      <input type="range" min="0" max="100" step="0.1" value="0" data-seek aria-label="Position in ${esc(label)}">
      <div class="row" style="gap:6px"><button class="btn small ghost" data-jump="-10">−10s</button><button class="btn small ghost" data-jump="10">+10s</button><button class="btn small ghost" data-speed>1×</button></div>
    </div></div>`;
}
function wirePlayers(root) {
  root.querySelectorAll("[data-player]").forEach((el) => {
    let audio = null, si = 0;
    const pp = el.querySelector("[data-pp]"), seek = el.querySelector("[data-seek]"), pt = el.querySelector("[data-pt]");
    const icon = (playing) => (pp.innerHTML = playing ? '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>' : I.play.replace("<svg", '<svg style="color:#fff"'));
    async function ensure() {
      if (audio) return audio;
      const blob = await getClip(el.dataset.player);
      if (!blob) { toast("Recording not found on this device"); return null; }
      audio = new Audio(URL.createObjectURL(blob));
      audio.playbackRate = SPEEDS[si];
      audio.ontimeupdate = () => { const d = audio.duration || 0; pt.textContent = `${fmtTime(audio.currentTime)} / ${isFinite(d) ? fmtTime(d) : "–"}`; if (isFinite(d) && d) seek.value = (audio.currentTime / d) * 100; };
      audio.onended = () => icon(false);
      return audio;
    }
    pp.onclick = async () => {
      const a = await ensure(); if (!a) return;
      if (a.paused) { stopSpeech(); if (window.__sllPlaying && window.__sllPlaying !== a) window.__sllPlaying.pause(); window.__sllPlaying = a; a.play().then(() => icon(true)).catch(() => toast("Tap again to play")); a.onpause = () => icon(false); }
      else a.pause();
    };
    el.querySelectorAll("[data-jump]").forEach((b) => (b.onclick = async () => { const a = await ensure(); if (!a) return; a.currentTime = Math.max(0, Math.min((a.duration || 1e9) - 0.05, a.currentTime + +b.dataset.jump)); }));
    el.querySelector("[data-speed]").onclick = async (e) => { si = (si + 1) % SPEEDS.length; e.target.textContent = SPEEDS[si] + "×"; const a = await ensure(); if (a) a.playbackRate = SPEEDS[si]; };
    seek.oninput = async () => { const a = await ensure(); if (a && isFinite(a.duration)) a.currentTime = (seek.value / 100) * a.duration; };
  });
}

// ---------- recorder widget ----------
function mountRecorder(el, { max = 60, target = 0, label = "Tap to record", onBlob }) {
  el.innerHTML = `
    <div class="stack" style="align-items:center;gap:14px">
      <span class="small muted" data-state>${esc(label)}</span>
      <div class="timer" data-timer>0:00</div>
      <div class="wave grey" data-wave>${"<i></i>".repeat(36)}</div>
      <button class="recbtn" data-rec aria-label="Start recording">${I.mic.replace('stroke="currentColor"', 'stroke="#fff"')}</button>
      ${target ? `<div class="stack" style="width:100%;max-width:280px;gap:6px"><div class="bar"><i data-goal style="width:0%"></i></div>
        <span class="small muted" data-goaltxt style="text-align:center">Goal: speak for ${fmtTime(target)} · max ${fmtTime(max)}</span></div>` : `<span class="small muted">Max ${fmtTime(max)}</span>`}
    </div>`;
  const btn = el.querySelector("[data-rec]"), timer = el.querySelector("[data-timer]"), wave = el.querySelector("[data-wave]"), st = el.querySelector("[data-state]");
  const bars = [...wave.children];
  let rec = null, raf = 0, hist = new Array(36).fill(0);
  async function begin() {
    stopSpeech();
    rec = new Recorder();
    try { await rec.start(); } catch (e) { rec = null; st.innerHTML = "<b>Microphone blocked.</b> Allow microphone access for this site in your browser settings, then try again."; return; }
    btn.innerHTML = '<span class="sq"></span>'; btn.setAttribute("aria-label", "Stop recording");
    wave.classList.remove("grey");
    st.className = "recdot"; st.textContent = "Recording";
    const loop = () => {
      const t = rec.elapsed();
      timer.textContent = fmtTime(t);
      if (target) { const g = el.querySelector("[data-goal]"), gt = el.querySelector("[data-goaltxt]"); g.style.width = Math.min(100, (t / target) * 100) + "%";
        if (t >= target && !g.dataset.hit) { g.dataset.hit = 1; g.style.background = "var(--good)"; gt.textContent = "Goal reached. Keep going or tap stop."; gt.style.color = "var(--good)"; } }
      hist.push(rec.level()); hist = hist.slice(-36);
      bars.forEach((b, i) => (b.style.height = 3 + hist[i] * 58 + "px"));
      if (t >= max) return end();
      raf = requestAnimationFrame(loop);
    };
    loop();
  }
  async function end() {
    cancelAnimationFrame(raf);
    if (!rec) return;
    const secs = rec.elapsed();
    const blob = await rec.stop(); rec = null;
    btn.innerHTML = I.mic.replace('stroke="currentColor"', 'stroke="#fff"'); btn.setAttribute("aria-label", "Record again");
    st.className = "small muted"; st.textContent = "Tap to record again";
    wave.classList.add("grey");
    if (secs < 1) return toast("Too short — hold on a bit longer");
    onBlob(blob, secs);
  }
  btn.onclick = () => (rec ? end() : begin());
  return { cancel: () => { cancelAnimationFrame(raf); rec?.cancel(); rec = null; } };
}

// small inline recorder for repeat items (button toggles)
function inlineRecord(button, { max = 15, onBlob }) {
  let rec = null, timer = 0;
  button.onclick = async () => {
    if (rec) { clearTimeout(timer); const b = await rec.stop(); rec = null; button.innerHTML = `${I.mic} Say it`; return onBlob(b); }
    stopSpeech();
    rec = new Recorder();
    try { await rec.start(); } catch { rec = null; return toast("Allow microphone access for this site"); }
    button.innerHTML = '<span class="recdot">Stop</span>';
    timer = setTimeout(() => button.click(), max * 1000);
  };
}

// ---------- layout ----------
function shell(inner, { tab = "", session = false } = {}) {
  app.innerHTML = `<main>${inner}</main>
    ${session ? "" : `<nav class="tabs" aria-label="Main"><div class="inner">
      <a href="#/" class="${tab === "home" ? "on" : ""}">${I.home}Today</a>
      <a href="#/progress" class="${tab === "progress" ? "on" : ""}">${I.chart}Progress</a>
      <a href="#/settings" class="${tab === "settings" ? "on" : ""}">${I.gear}Settings</a></div></nav>`}
    <button class="fb ${session ? "session" : ""}" data-fb>${I.note} Note an improvement</button>
    <span class="ver ${session ? "session" : ""}" aria-label="App version ${APP_VERSION}">v${APP_VERSION}</span>`;
  app.querySelector("[data-fb]").onclick = openFeedback;
  window.scrollTo(0, 0);
}

function openFeedback() {
  const d = document.createElement("dialog");
  const where = location.hash || "#/";
  const m = where.match(/day\/(\d+)\/(\d+)/);
  d.innerHTML = `<form method="dialog" class="stack">
      <h2>Note an improvement</h2>
      <p class="muted small">What was confusing, boring, broken, or could be better here? Notes are saved on this device and included in your test report.</p>
      <textarea rows="5" required placeholder="e.g. The prompt was unclear, I didn't know what to say…"></textarea>
      <div class="row" style="justify-content:flex-end"><button class="btn small ghost" value="cancel">Cancel</button><button class="btn small primary" value="save">Save note</button></div>
    </form>`;
  document.body.appendChild(d);
  d.showModal();
  d.addEventListener("close", () => {
    const text = d.querySelector("textarea").value.trim();
    if (d.returnValue === "save" && text) {
      S.feedback.push({ at: new Date().toISOString(), day: m ? +m[1] : null, where: m ? `step ${+m[2] + 1}` : where.replace("#/", "") || "home", text });
      persist(); toast("Note saved");
    }
    d.remove();
  });
}

// ---------- screens ----------
function home() {
  if (!S.profile.onboarded) return onboarding();
  const n = currentDay(), D = dayDef(n);
  const stepNames = D.steps.map(stepLabel);
  shell(`
    <div class="row between" style="padding-top:8px">
      <div class="row"><div class="icon-btn" style="background:var(--accent-soft);color:var(--accent);font-weight:700">${esc((S.profile.name || "You")[0].toUpperCase())}</div>
        <div class="stack" style="gap:0"><span class="small muted">${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</span><b>Hello${S.profile.name ? ", " + esc(S.profile.name) : ""}</b></div></div>
      <span class="pill">${I.flame} ${S.streak} day${S.streak === 1 ? "" : "s"}</span>
    </div>
    <div class="stack" style="gap:8px">
      <div class="row between"><span class="small muted" style="font-weight:600">${D.boss ? "Saturday" : "Day " + n} · Week 1, Clear Mouth</span><span class="small" style="font-weight:600;color:var(--accent)">${S.xp} XP</span></div>
      <div class="days">${WEEK1.map((d) => `<span class="${S.days[d.day]?.done ? "done" : d.day === n ? "now" : ""}"></span>`).join("")}</div>
    </div>
    <div class="stack" style="gap:8px"><h1>${esc(D.title)}</h1><p class="muted">${esc(D.summary)}</p></div>
    <ol class="steps">${stepNames.map((s, i) => `<li class="${i === 0 ? "first" : ""}"><span class="n">${i + 1}</span><span style="flex:1">${esc(s)}</span></li>`).join("")}</ol>
    <a class="btn primary block" href="#/day/${n}/0">${I.mic.replace('stroke="currentColor"', 'stroke="#fff"').replace("<svg", '<svg width="18" height="18"')} Start · ${D.minutes} min</a>
    <div class="card"><div class="row"><button class="icon-btn" style="background:#fff" data-line aria-label="Play Leader Line">${I.play}</button>
      <div class="stack" style="gap:2px"><span class="small muted">Leader Line of the day</span><b style="font-family:var(--head);font-size:17px">“${esc(LEADER_LINES[n] || "Here's what matters.")}”</b></div></div></div>
    <div class="stack daylist"><span class="label">All days</span>
      ${WEEK1.map((d) => `<a href="${unlocked(d.day) ? `#/day/${d.day}/0` : "#/"}" ${unlocked(d.day) ? "" : 'aria-disabled="true" style="opacity:.5"'}>
        <b style="width:72px;font-size:13px;color:var(--muted)">${d.boss ? "Saturday" : "Day " + d.day}</b><span>${esc(d.title)}</span>
        <span class="tag ${S.days[d.day]?.done ? "done" : ""}">${S.days[d.day]?.done ? "Done" : unlocked(d.day) ? d.minutes + " min" : "Locked"}</span></a>`).join("")}
    </div>`, { tab: "home" });
  app.querySelector("[data-line]").onclick = () => speak(LEADER_LINES[n] || "Here's what matters.");
}

function stepLabel(s) {
  return ({ record: s.role === "cold" ? "Cold Take" : s.role === "hot" ? "Hot Take" : s.title?.split("—")[0].trim() || "Record", gym: s.title || "Mouth Gym", learn: "Listen & Learn", repeat: "Speak Drills", line: "Leader Line", rate: "Rate yourself", pick: "Choose your sounds", sounds: "Sound practice", duel: "Machine Duel", stress: "Stress drills", boss: "Your stars" })[s.type] || s.type;
}

function onboarding() {
  shell(`
    <div class="stack" style="gap:8px;padding-top:24px"><span class="label" style="color:var(--accent)">Speak Like a Leader · Test version</span>
      <h1>Sound clear. Be seen as a leader.</h1>
      <p class="muted">15–20 minutes a day of speaking out loud. You record, you listen, you compare. Everything stays on this device.</p></div>
    <label>Your first name <input type="text" data-name autocomplete="given-name" placeholder="Ana" value="${esc(S.profile.name)}"></label>
    <label>Your job role (optional) <input type="text" data-role placeholder="Project manager" value="${esc(S.profile.role)}"></label>
    <label>Your company (optional) <input type="text" data-company placeholder="Acme" value="${esc(S.profile.company)}"></label>
    <p class="small muted">Used to fill in example texts. It stays on this device.</p>
    <div class="card"><b>1. Allow the microphone</b><p class="small muted">You'll speak in every session.</p><button class="btn small ghost" data-mic>Test microphone</button><span class="small" data-micres></span></div>
    <div class="card"><b>2. Download the speech model (once)</b><p class="small muted">About 40 MB. Use Wi-Fi. After this, it works offline and your voice never leaves your phone.</p><button class="btn small ghost" data-model>Download now</button><span class="status" data-dlbox></span></div>
    <div class="card warn"><p class="small"><b>iPhone tip:</b> in Safari tap Share → <b>Add to Home Screen</b>. It opens like an app and keeps your progress safer.</p></div>
    <button class="btn primary block" data-go>Start Day 1</button>`, { session: true });
  const q = (s) => app.querySelector(s);
  q("[data-mic]").onclick = async () => {
    try { const r = new Recorder(); await r.start(); setTimeout(() => r.cancel(), 400); q("[data-micres]").textContent = "Microphone works."; }
    catch { q("[data-micres]").textContent = "Blocked. Allow the microphone in your browser settings."; }
  };
  q("[data-model]").onclick = async () => {
    const box = q("[data-dlbox]"); box.innerHTML = '<span class="spinner"></span> <span data-dl>Starting download…</span>';
    try { await warmUp(S.profile.model); box.textContent = "Ready. Works offline from now on."; S.profile.modelReady = true; persist(); }
    catch (e) { box.textContent = "Download failed: " + e.message + ". You can try again later in Settings."; }
  };
  q("[data-go]").onclick = () => {
    S.profile.name = q("[data-name]").value.trim(); S.profile.role = q("[data-role]").value.trim(); S.profile.company = q("[data-company]").value.trim();
    S.profile.onboarded = true; persist(); location.hash = "#/day/1/0";
  };
}

function sessionHeader(day, idx) {
  const D = dayDef(day);
  return `<div class="topbar">
      <a class="icon-btn" href="#/" aria-label="Close session">${I.close}</a>
      <div class="dots" style="grid-template-columns:repeat(${D.steps.length},1fr)">${D.steps.map((_, i) => `<span class="${i < idx ? "done" : i === idx ? "now" : ""}"></span>`).join("")}</div>
      <span class="small muted" style="white-space:nowrap">${idx + 1}/${D.steps.length}</span>
    </div>
    <span class="label">${D.boss ? "Boss Challenge" : "Day " + day} · ${esc(stepLabel(D.steps[idx]))}</span>`;
}
const next = (day, idx) => {
  stopSpeech();
  const D = dayDef(day);
  location.hash = idx + 1 < D.steps.length ? `#/day/${day}/${idx + 1}` : `#/done/${day}`;
};
const continueBtn = (label = "Continue") => `<button class="btn primary block" data-next>${label}</button>`;

function session(day, idx) {
  curDay = day;
  const D = dayDef(day);
  if (!D || !D.steps[idx]) return (location.hash = "#/");
  const step = D.steps[idx];
  const fn = { record: stepRecord, gym: stepGym, learn: stepLearn, repeat: stepRepeat, rate: stepRate, line: stepLine, pick: stepPick, sounds: stepSounds, duel: stepDuel, stress: stepStress, boss: stepBoss }[step.type];
  fn(day, idx, step);
  const nb = app.querySelector("[data-next]");
  if (nb && !nb.onclick) nb.onclick = () => next(day, idx);
}

// ----- record step (Cold / Hot / read) -----
// Fill an example: {name}/{role}/{company} from the profile, [hints] become blanks to say out loud.
function exampleHTML(t) {
  const prof = { name: S.profile.name, role: S.profile.role, company: S.profile.company };
  return t.split(/(\{name\}|\{role\}|\{company\}|\[[^\]]+\])/).map((part) => {
    const k = part.match(/^\{(\w+)\}$/);
    if (k) return prof[k[1]] ? `<b>${esc(prof[k[1]])}</b>` : `<mark class="blank">your ${k[1]}</mark>`;
    const h = part.match(/^\[(.+)\]$/);
    if (h) return `<mark class="blank">${esc(h[1])}</mark>`;
    return esc(part);
  }).join("");
}
function exampleSpeech(t) {
  const prof = { name: S.profile.name, role: S.profile.role, company: S.profile.company };
  return t.replace(/\{(\w+)\}/g, (_, k) => prof[k] || "[p]").replace(/\[[^\]]+\]/g, "[p]");
}
function neverStuck(P) {
  if (!P.frame?.length) return "";
  const ex = P.examples || [];
  return `<details class="card outline"><summary style="font-weight:600;cursor:pointer">Stuck? Ready-to-use examples</summary>
    <div class="stack" style="margin-top:10px">
      <span class="label">Follow the frame</span><div class="frame">${P.frame.map((f) => `<div>${esc(f)}</div>`).join("")}</div>
      ${P.wordBank ? `<span class="label">Word bank</span><div class="chips">${P.wordBank.map((w) => `<span class="chip">${esc(w)}</span>`).join("")}</div>` : ""}
      <span class="label">Pick an example, then say it your way</span>
      <div class="stack">${P.suggestions.map((sug, i) => `
        <button class="pattern" type="button" data-ex="${i}" aria-expanded="false"><span class="row between"><b>${esc(sug)}</b><svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></span><span class="small muted">Tap to see or hide a ready-to-use text</span></button>
        <div class="card accent" data-exbox="${i}" hidden>
          <p class="example">${ex[i] ? exampleHTML(ex[i]) : ""}</p>
          <p class="small muted">Say the <mark class="blank">highlighted parts</mark> with your own details. Out loud, not perfect: it's practice.</p>
          <div class="row"><button class="btn small ghost" type="button" style="background:#fff" data-exlisten="${i}">${I.speaker} Listen</button><button class="btn small primary" type="button" data-exuse="${i}">Use as my guide</button></div>
        </div>`).join("")}</div>
      <button class="btn small ghost" type="button" data-surprise>Surprise me</button>
      <label>Or your own topic <input type="text" data-own placeholder="e.g. tomorrow's meeting with the client"></label>
    </div></details>
    <div class="card good" data-guide hidden></div>`;
}
function wireNeverStuck(P) {
  const ex = P.examples || [];
  // Tap an idea to open its example; tap it again to close it. Only one is open at a time.
  const open = (i, toggle = false) => {
    const target = app.querySelector(`[data-exbox="${i}"]`);
    const show = toggle ? target.hidden : true;
    app.querySelectorAll("[data-exbox]").forEach((b) => (b.hidden = true));
    app.querySelectorAll("[data-ex]").forEach((b) => b.setAttribute("aria-expanded", "false"));
    target.hidden = !show;
    app.querySelector(`[data-ex="${i}"]`).setAttribute("aria-expanded", String(show));
  };
  app.querySelectorAll("[data-ex]").forEach((b) => (b.onclick = () => open(+b.dataset.ex, true)));
  app.querySelectorAll("[data-exlisten]").forEach((b) => (b.onclick = () => ex[+b.dataset.exlisten] && speak(exampleSpeech(ex[+b.dataset.exlisten]), { voiceName: S.profile.voice })));
  app.querySelectorAll("[data-exuse]").forEach((b) => (b.onclick = () => {
    const g = app.querySelector("[data-guide]");
    g.innerHTML = `<span class="label">Your guide</span><p class="example">${exampleHTML(ex[+b.dataset.exuse])}</p>`;
    g.hidden = false;
    app.querySelector("details").open = false;
    g.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  const sp = app.querySelector("[data-surprise]");
  if (sp) sp.onclick = () => open(Math.floor(Math.random() * P.suggestions.length));
}

function stepRecord(day, idx, step) {
  const D = dayDef(day), P = D.prompt;
  const script = step.mode === "read" ? scriptFor(step.script) : "";
  const coldIdx = D.steps.findIndex((s) => s.role === "cold");
  const isHot = step.role === "hot";
  shell(`${sessionHeader(day, idx)}
    <h2>${esc(step.title)}</h2>
    ${step.mode === "read"
      ? `<div class="card"><div class="row between"><span class="label">Read aloud</span><label class="toggle small"><input type="checkbox" data-slowmodel> Slow</label></div>
        <p class="script" data-script>${(script.match(/[^.!?]+[.!?]+/g) || [script]).map((t, i) => `<span class="sent" role="button" tabindex="0" data-sent="${i}">${esc(t.trim())}</span>`).join(" ")}</p>
        <p class="small muted">Tap any sentence to hear only that part.</p>
        <button class="btn small ghost" style="align-self:flex-start;background:#fff" data-model>${I.speaker} Hear the whole text</button></div>`
      : `<div class="card"><span class="label">Your prompt</span><h3 style="font-size:20px;line-height:1.3" data-prompt>${esc(P.text)}</h3>${P.starter ? `<p class="small muted">Starter: “${esc(P.starter)}”</p>` : ""}</div>${neverStuck(P)}`}
    ${isHot ? `<div class="card accent small"><p class="small">Same prompt as your Cold Take. Use today's skill: <b>${esc(D.summary)}</b></p></div>` : ""}
    <div data-recbox></div><div class="status" data-status></div><div class="stack" data-out style="gap:14px"></div>`, { session: true });
  const q = (s) => app.querySelector(s);
  const slowModel = () => !!q("[data-slowmodel]")?.checked;
  q("[data-model]") && (q("[data-model]").onclick = () => speak(script, { slow: slowModel(), voiceName: S.profile.voice }));
  const sents = script.match(/[^.!?]+[.!?]+/g) || [script];
  app.querySelectorAll("[data-sent]").forEach((el) => {
    const go = () => { app.querySelectorAll(".sent.on").forEach((x) => x.classList.remove("on")); el.classList.add("on"); speak(sents[+el.dataset.sent], { slow: slowModel(), voiceName: S.profile.voice }); };
    el.onclick = go; el.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go());
  });
  wireNeverStuck(P);
  if (q("[data-own]")) q("[data-own]").onchange = (e) => { if (e.target.value.trim()) q("[data-prompt]").textContent = "Talk about: " + e.target.value.trim(); };

  const prev = dayState(day).steps[idx];
  if (prev?.metrics) showResult(prev, true);

  mountRecorder(q("[data-recbox]"), {
    max: step.seconds, target: step.target || 0, label: step.mode === "read" ? "Tap and read the text aloud" : "Tap and speak",
    onBlob: async (blob, secs) => {
      q("[data-out]").innerHTML = "";
      const r = await processBlob(blob, q("[data-status]"));
      q("[data-status]").innerHTML = r.error ? `<span>${esc(r.error)}</span>` : "";
      if (!r.sound) return;
      const metrics = step.mode === "read" ? readMetrics(script, r.text, r.sound) : freeMetrics(r.text, r.sound);
      if (r.error) { delete metrics.match; }
      const clipId = `d${day}s${idx}`;
      await putClip(clipId, blob);
      const result = { role: step.role, transcript: r.text, metrics, peaks: r.sound.peaks, at: Date.now(), clipId };
      dayState(day).steps[idx] = result;
      if (step.baseline && !S.baseline[step.baseline]) S.baseline[step.baseline] = { ...result };
      addTalk(r.sound.speakSeconds);
      addXP(xpFor(result));
      persist();
      showResult(result, false);
    }
  });

  function showResult(res, old) {
    const m = res.metrics;
    const cold = isHot ? dayState(day).steps[coldIdx] : null;
    const base = step.compareBaseline ? S.baseline.read : null;
    const ref = cold || base;
    const c = coach(D.focus, m, ref?.metrics);
    const missed = new Set(m.missed || []);
    const words_ = script ? script.split(/(\s+)/).map((t) => (missed.has(words(t)[0]) ? `<span class="miss">${esc(t)}</span>` : esc(t))).join("") : "";
    q("[data-out]").innerHTML = `
      ${old ? '<span class="label">Your last attempt</span>' : ""}
      ${m.match != null ? `<div class="row" style="align-items:flex-end;gap:14px"><span class="bigscore">${m.match}<span style="font-size:32px">%</span></span>
          <span class="small muted" style="padding-bottom:6px">Machine Match<br>how much was understood</span></div>` : ""}
      <div class="metrics">
        <div class="metric"><span>Pace</span><b>${m.wpm || "–"}</b><span>words per minute</span></div>
        <div class="metric"><span>Fillers</span><b>${m.fillersPerMin ?? "–"}</b><span>per minute</span></div>
        ${D.focus === "endings" ? `<div class="metric"><span>Past verbs</span><b>${m.pastVerbs?.length ?? 0}</b><span>heard</span></div>` : `<div class="metric"><span>Talk time</span><b>${Math.round(m.speakSeconds)}s</b><span>speaking</span></div>`}
      </div>
      ${ref ? `<div class="card outline"><span class="label">${cold ? "Cold Take → Hot Take" : "Day 1 → today"}</span><div class="cmp">
          ${ref.metrics.match != null && m.match != null ? `<div><span>Machine Match</span><span><s>${ref.metrics.match}%</s><b>${m.match}%</b></span></div>` : ""}
          <div><span>Pace</span><span><s>${ref.metrics.wpm} wpm</s><b>${m.wpm} wpm</b></span></div>
          <div><span>Fillers per minute</span><span><s>${ref.metrics.fillersPerMin}</s><b>${m.fillersPerMin}</b></span></div></div>
          ${cold ? playerHTML(cold.clipId, "Cold Take") : ""}${playerHTML(res.clipId, cold ? "Hot Take" : "Today")}</div>`
        : playerHTML(res.clipId, "Your recording")}
      <p class="small muted"><b>Ear review:</b> play it with your phone face down. Would you follow this speaker?</p>
      ${script ? `<div class="card outline"><span class="label">What the machine missed</span><p class="script" style="font-size:16px">${words_}</p></div>`
        : res.transcript ? `<div class="card outline"><span class="label">What the machine heard</span><p>“${esc(res.transcript)}”</p></div>` : ""}
      <div class="card"><span class="label">Your coach</span><p><b>Well done:</b> ${esc(c.strength)}</p><p><b>One fix:</b> ${esc(c.fix)}</p>
        <div class="row"><span class="small muted">Was this helpful?</span><button class="btn small ghost" data-vote="up">Yes</button><button class="btn small ghost" data-vote="down">No</button></div></div>
      ${continueBtn()}`;
    wirePlayers(q("[data-out]"));
    app.querySelectorAll("[data-vote]").forEach((b) => (b.onclick = () => { res.coachVote = b.dataset.vote; persist(); toast("Thanks — noted"); }));
    q("[data-next]").onclick = () => next(day, idx);
  }
}

// ----- mouth gym -----
function stepGym(day, idx, step) {
  shell(`${sessionHeader(day, idx)}
    <h2>${esc(step.title || "Mouth Gym")}</h2><p class="muted">Out loud, with big movements. Tap each line to hear it.</p>
    <div class="stack">${MOUTH_GYM.map((g, i) => `<button class="card outline" style="text-align:left;cursor:pointer" data-g="${i}"><div class="row between"><b>${esc(g.action)}</b>${I.speaker.replace("<svg", '<svg width="18" height="18"')}</div></button>`).join("")}</div>
    <button class="btn ghost" data-all>Play the whole routine</button>
    ${step.twisters ? `<span class="label">Tongue twisters · 3 speeds: slow & huge, medium, natural</span>
      <div>${repeatItems(TONGUE_TWISTERS, "t")}</div>` : ""}
    ${continueBtn()}`, { session: true });
  app.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => speak(MOUTH_GYM[+b.dataset.g].say, { voiceName: S.profile.voice })));
  app.querySelector("[data-all]").onclick = async () => { for (const g of MOUTH_GYM) { await speak(g.say, { voiceName: S.profile.voice }); await new Promise((r) => setTimeout(r, g.secs * 1000)); } };
  if (step.twisters) wireRepeat(TONGUE_TWISTERS, "t");
}

// ----- repeat items (listen → say → scored) -----
function repeatItems(items, key) {
  return items.map((t, i) => `<div class="item"><span class="text">${esc(t)}</span>
    <div class="row"><button class="btn small ghost" data-slow="${key}${i}">Slow</button><button class="btn small ghost" data-nat="${key}${i}">Natural</button><button class="btn small primary" data-say="${key}${i}">${I.mic} Say it · 0/3</button></div>
    <span class="result-line" data-res="${key}${i}"></span></div>`).join("");
}
function wireRepeat(items, key, onScore, reps = 3) {
  items.forEach((t, i) => {
    let n = 0;
    const id = key + i;
    app.querySelector(`[data-slow="${id}"]`).onclick = () => speak(t, { slow: true, voiceName: S.profile.voice });
    app.querySelector(`[data-nat="${id}"]`).onclick = () => speak(t, { voiceName: S.profile.voice });
    const res = app.querySelector(`[data-res="${id}"]`);
    inlineRecord(app.querySelector(`[data-say="${id}"]`), {
      onBlob: async (blob) => {
        n++;
        const sayBtn = app.querySelector(`[data-say="${id}"]`);
        if (reps > 1) sayBtn.innerHTML = n >= reps ? `${I.mic} Done ${reps}/${reps}` : `${I.mic} Say it · ${n}/${reps}`;
        if (reps > 1 && n >= reps) sayBtn.classList.replace("primary", "ghost");
        const r = await processBlob(blob, res);
        if (!r.sound) return (res.textContent = r.error);
        addTalk(r.sound.speakSeconds); addXP(3);
        if (r.error) return (res.textContent = "Saved. (Score unavailable offline on first use.)");
        const a = align(t, r.text);
        res.innerHTML = `<span class="chip ${a.match >= 90 ? "on" : "miss"}">${a.match}% understood</span> <span class="muted">Heard: “${esc(r.text)}”</span>`;
        onScore && onScore(i, a.match);
      }
    });
  });
}
function stepRepeat(day, idx, step) {
  shell(`${sessionHeader(day, idx)}<h2>${esc(step.title)}</h2><p class="muted">Say each line <b>3 times</b>: slow and big, then medium, then natural. Aim for a green score.</p>
    <div>${repeatItems(step.items, "r")}</div>${continueBtn()}`, { session: true });
  wireRepeat(step.items, "r");
}

function stepLearn(day, idx, step) {
  shell(`${sessionHeader(day, idx)}<h2>${esc(step.title)}</h2>
    <div class="stack">${step.cards.map((c, i) => `<div class="card"><p>${esc(c)}</p><button class="btn small ghost" style="align-self:flex-start" data-c="${i}">${I.speaker.replace("<svg", '<svg width="16" height="16"')} Listen</button></div>`).join("")}</div>
    ${step.repeat?.length ? `<span class="label">Your turn: repeat after the model</span><div>${repeatItems(step.repeat, "l")}</div>` : ""}
    ${continueBtn()}`, { session: true });
  app.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => speak(step.cards[+b.dataset.c], { voiceName: S.profile.voice })));
  if (step.repeat?.length) wireRepeat(step.repeat, "l");
}

function stepRate(day, idx) {
  const dims = ["Clarity", "Pace", "Volume", "Melody", "Pauses", "Power language"];
  dims.forEach((d) => (S.rating[d] ??= 3)); persist();
  shell(`${sessionHeader(day, idx)}<h2>Rate yourself</h2><p class="muted">From 1 to 5. Be honest — only you see this. You'll rate again at the end of the course.</p>
    ${dims.map((d) => `<label>${d} <input type="range" min="1" max="5" step="1" value="${S.rating[d] || 3}" data-dim="${d}"><span class="small muted" data-v="${d}">${S.rating[d] || 3}</span></label>`).join("")}
    ${continueBtn()}`, { session: true });
  app.querySelectorAll("[data-dim]").forEach((r) => (r.oninput = () => { S.rating[r.dataset.dim] = +r.value; app.querySelector(`[data-v="${r.dataset.dim}"]`).textContent = r.value; persist(); }));
}

function stepLine(day) {
  const idx = dayDef(day).steps.length - 1;
  const line = LEADER_LINES[day] || "Here's what matters.";
  shell(`${sessionHeader(day, idx)}
    <div class="card accent" style="padding:24px"><span class="label">Leader Line #${day}</span><p class="leaderline">“${esc(line)}”</p>
      <button class="btn small ghost" style="align-self:flex-start;background:#fff" data-l>${I.speaker.replace("<svg", '<svg width="16" height="16"')} Listen</button></div>
    <p class="muted">Say it three times: warm, clear, ending down. The card is yours when you say it.</p>
    <div>${repeatItems([line], "x")}</div>
    <button class="btn primary block" data-collect disabled>Collect card</button>`, { session: true });
  app.querySelector("[data-l]").onclick = () => speak(line, { voiceName: S.profile.voice });
  wireRepeat([line], "x", () => (app.querySelector("[data-collect]").disabled = false));
  app.querySelector("[data-collect]").onclick = () => { if (!S.cards.includes(line)) S.cards.push(line); persist(); location.hash = `#/done/${day}`; };
}

// ----- Day 4 -----
function stepPick(day, idx) {
  const missed = new Set([...(S.baseline.read?.metrics?.missed || []), ...(S.baseline.free?.metrics?.missed || [])]);
  const rec = Object.entries(SOUND_PATTERNS).filter(([, p]) => p.watch.some((w) => missed.has(w))).map(([k]) => k);
  if (!S.sounds.length) S.sounds = rec.slice(0, 2);
  const render = () => {
    shell(`${sessionHeader(day, idx)}<h2>Choose your 2 Signature Sounds</h2>
      <p class="muted">${rec.length ? "Marked ones are suggested from your Day 1 reading." : "Pick the two that feel hardest for you."}</p>
      <div class="stack">${Object.entries(SOUND_PATTERNS).map(([k, p]) => `<button class="pattern ${S.sounds.includes(k) ? "on" : ""}" data-p="${k}">
        ${rec.includes(k) ? '<span class="rec">Suggested for you</span>' : ""}<b>${esc(p.name)}</b><span class="small muted">Typical slip: ${esc(p.slip)}</span></button>`).join("")}</div>
      ${continueBtn(S.sounds.length ? `Continue with ${S.sounds.length} sound${S.sounds.length > 1 ? "s" : ""}` : "Choose at least one")}`, { session: true });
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
  shell(`${sessionHeader(day, idx)}<h2>Practise your two sounds</h2>
    ${pats.map((p, j) => `<div class="card outline"><b>${esc(p.name)}</b><p class="small">${esc(p.tip)}</p>
      <div class="chips">${p.words.map((w) => `<button class="chip" style="border:none;cursor:pointer" data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div>
      <div>${repeatItems([p.sentence], "s" + j + "_")}</div></div>`).join("")}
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
      addXP(points * 2);
      shell(`${sessionHeader(day, idx)}<h2>Machine Duel</h2><div class="card good"><span class="bigscore">${points}/${rounds.length}</span><p>The machine heard ${points} of your ${rounds.length} words correctly.</p></div>${continueBtn()}`, { session: true });
      app.querySelector("[data-next]").onclick = () => next(day, idx);
      return;
    }
    shell(`${sessionHeader(day, idx)}<h2>Machine Duel</h2><p class="muted">Say the word. If the machine hears it, you score. Round ${r + 1} of ${rounds.length} · ${points} points</p>
      <div class="card" style="align-items:center;padding:32px"><span class="leaderline" style="font-size:40px">${esc(rounds[r])}</span>
        <button class="btn small ghost" style="background:#fff" data-hear>${I.speaker.replace("<svg", '<svg width="16" height="16"')} Hear it</button></div>
      <button class="btn primary block" data-duel>${I.mic} Say it</button><div class="status" data-st></div>
      <button class="btn ghost block" data-skip>Skip</button>`, { session: true });
    app.querySelector("[data-hear]").onclick = () => speak(rounds[r], { slow: true, voiceName: S.profile.voice });
    app.querySelector("[data-skip]").onclick = () => { r++; render(); };
    inlineRecord(app.querySelector("[data-duel]"), {
      max: 4,
      onBlob: async (blob) => {
        const st = app.querySelector("[data-st]");
        const res = await processBlob(blob, st);
        if (res.sound) addTalk(res.sound.speakSeconds);
        const ok = !res.error && heardWord(rounds[r], res.text);
        if (ok) points++;
        st.innerHTML = ok ? `<span class="chip on">Point! Heard “${esc(res.text)}”</span>` : `<span class="chip miss">Heard “${esc(res.text || "…")}”. Listen and try the next one.</span>`;
        setTimeout(() => { r++; render(); }, 1400);
      }
    });
  };
  render();
}
function stepStress(day, idx) {
  shell(`${sessionHeader(day, idx)}<h2>Cognate traps</h2><p class="muted">These look like Portuguese, but the star is somewhere else. Tap your knee on the star.</p>
    <div>${COGNATES.map((c, i) => `<div class="item"><div class="row between"><span class="text">${esc(c.word)}</span><b style="color:var(--accent)">${esc(c.stress)}</b></div><span class="small muted">${esc(c.note)}</span>
      <div class="row"><button class="btn small ghost" data-slow="c${i}">Slow</button><button class="btn small ghost" data-nat="c${i}">Natural</button><button class="btn small primary" data-say="c${i}">${I.mic} Say it</button></div><span class="result-line" data-res="c${i}"></span></div>`).join("")}</div>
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
  shell(`${sessionHeader(day, idx)}<div class="hero-dark"><span class="label">Boss Challenge</span><h1>The Clean Read</h1><p>Your best attempt counts. Every improvement over Day 1 is a win.</p></div>
    <div class="card outline"><div class="row">${I.star(s1)}<p>Machine Match 95%+ or 5 points above Day 1 <b>${read?.match ?? "–"}% vs ${base?.match ?? "–"}%</b></p></div>
      <div class="row">${I.star(s2)}<p>Pace 110–170 wpm with 5+ past verbs <b>${free?.wpm ?? "–"} wpm · ${free?.pastVerbs?.length ?? 0} verbs</b></p></div>
      <div class="row">${I.star(false).replace("class=\"star\"", 'class="star" data-s3')}<label class="toggle"><input type="checkbox" data-ear> Ear review: I would follow this speaker</label></div></div>
    <p class="small muted">Want another star? Go back and record a round again — your best one counts.</p>
    <div class="row"><a class="btn small ghost" href="#/day/${day}/1">Redo Round 2</a><a class="btn small ghost" href="#/day/${day}/2">Redo Round 3</a></div>
    ${continueBtn("Finish Week 1")}`, { session: true });
  app.querySelector("[data-ear]").onchange = (e) => { app.querySelector("[data-s3]").outerHTML = I.star(e.target.checked).replace('class="star"', 'class="star" data-s3'); };
  app.querySelector("[data-next]").onclick = () => { dayState(day).stars = (s1 ? 1 : 0) + (s2 ? 1 : 0) + (app.querySelector("[data-ear]").checked ? 1 : 0); persist(); next(day, idx); };
}

// ----- day complete -----
function done(day) {
  const ds = dayState(day);
  if (!ds.done) {
    ds.done = true; ds.completedAt = Date.now(); addXP(50);
    const today = new Date().toDateString(), y = new Date(Date.now() - 864e5).toDateString();
    S.streak = S.lastDay === today ? S.streak : S.lastDay === y ? S.streak + 1 : 1;
    S.lastDay = today; persist();
  }
  const nextDay = dayDef(day + 1);
  shell(`<div class="stack" style="padding-top:32px;gap:10px"><span class="label" style="color:var(--good)">${dayDef(day).boss ? "Week 1 complete" : "Day " + day + " complete"}</span>
      <h1>${dayDef(day).boss ? "You finished Week 1." : "Nice work."}</h1><p class="muted">You spoke for ${Math.round(S.talkSeconds / 60)} minutes in total so far. That's how clarity grows.</p></div>
    <div class="metrics"><div class="metric"><span>XP</span><b>${S.xp}</b></div><div class="metric"><span>Streak</span><b>${S.streak}</b></div><div class="metric"><span>Cards</span><b>${S.cards.length}</b></div></div>
    <div class="card"><b>How was today? (helps improve the course)</b>
      <div class="row">${[1, 2, 3, 4, 5].map((n) => `<button class="btn small ghost" data-r="${n}">${n}</button>`).join("")}</div>
      <textarea rows="3" placeholder="What would you change about today's session?" data-dnote></textarea>
      <button class="btn small ghost" data-savenote style="align-self:flex-start">Save feedback</button></div>
    ${nextDay ? `<a class="btn primary block" href="#/">Back to Today · next: ${esc(nextDay.title)}</a>` : `<a class="btn primary block" href="#/progress">See your progress</a>`}`, { session: true });
  let rating = null;
  app.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => { rating = +b.dataset.r; app.querySelectorAll("[data-r]").forEach((x) => x.classList.toggle("primary", x === b)); }));
  app.querySelector("[data-savenote]").onclick = () => {
    const t = app.querySelector("[data-dnote]").value.trim();
    S.feedback.push({ at: new Date().toISOString(), day, where: "end of day", text: `Rating ${rating ?? "–"}/5. ${t}` });
    persist(); toast("Feedback saved");
  };
}

// ----- progress -----
// Everything recorded, oldest first: [{day, boss, idx, role, metrics, at}]
function allResults() {
  const out = [];
  for (const d of WEEK1) for (const [i, r] of Object.entries(S.days[d.day]?.steps || {})) if (r?.metrics) out.push({ day: d.day, boss: !!d.boss, idx: +i, ...r });
  return out.sort((a, b) => a.at - b.at);
}
const dayName = (r) => (r.boss ? "Boss" : "Day " + r.day);
const roleName = (r) => ({ cold: "Cold", hot: "Hot", read: "Read", "boss-read": "Read", "boss-free": "Story" })[r.role] || "";

// Line chart: Machine Match over every reading, with the 95% goal line.
function matchChart(rs) {
  const pts = rs.filter((r) => r.metrics.match != null);
  if (!pts.length) return `<p class="small muted">Read a text aloud (Day 1, 4, 5 or the Boss) to start this chart.</p>`;
  const W = 340, H = 200, L = 34, R = 14, T = 22, B = 40, hi = 100;
  const lo = Math.max(0, Math.min(80, Math.floor((Math.min(...pts.map((p) => p.metrics.match)) - 5) / 10) * 10));
  const x = (i) => (pts.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (pts.length - 1));
  const y = (v) => T + ((hi - Math.max(lo, v)) * (H - T - B)) / (hi - lo);
  const grid = [lo, (lo + hi) / 2, hi].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#EEF0F3"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="#5B6070">${v}%</text>`).join("");
  const goal = `<line x1="${L}" x2="${W - R}" y1="${y(95)}" y2="${y(95)}" stroke="#0B7A4B" stroke-width="1.5" stroke-dasharray="4 4"/><text x="${L + 4}" y="${y(95) + 13}" font-size="10" font-weight="600" fill="#0B7A4B">Goal 95%</text>`;
  const area = pts.length > 1 ? `<path d="M${x(0)},${y(lo)} ${pts.map((p, i) => `L${x(i)},${y(p.metrics.match)}`).join(" ")} L${x(pts.length - 1)},${y(lo)} Z" fill="url(#mm)" />` : "";
  const line = pts.length > 1 ? `<polyline points="${pts.map((p, i) => `${x(i)},${y(p.metrics.match)}`).join(" ")}" fill="none" stroke="#2F5BFF" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : "";
  const dots = pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.metrics.match)}" r="5" fill="#2F5BFF" stroke="#fff" stroke-width="2"/>
    <circle cx="${x(i)}" cy="${y(p.metrics.match)}" r="16" fill="transparent" data-tip="${dayName(p)} · ${roleName(p)}: ${p.metrics.match}% understood"/>
    <text x="${x(i)}" y="${H - 22}" text-anchor="middle" font-size="10" font-weight="600" fill="#3B4150">${p.boss ? "Boss" : "D" + p.day}</text><text x="${x(i)}" y="${H - 9}" text-anchor="middle" font-size="9" fill="#5B6070">${roleName(p).toLowerCase()}</text>`).join("");
  const last = pts[pts.length - 1];
  const lastLbl = `<text x="${x(pts.length - 1)}" y="${y(last.metrics.match) - 12}" text-anchor="${pts.length > 1 ? "end" : "middle"}" font-size="12" font-weight="700" fill="#0F1222">${last.metrics.match}%</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Machine Match for each reading: ${pts.map((p) => `${dayName(p)} ${p.metrics.match}%`).join(", ")}">
    <defs><linearGradient id="mm" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2F5BFF" stop-opacity=".18"/><stop offset="1" stop-color="#2F5BFF" stop-opacity="0"/></linearGradient></defs>
    ${grid}${goal}${area}${line}${dots}${lastLbl}</svg>`;
}

// Dot plot: pace of every recording against the 120–160 "leader zone".
function paceChart(rs) {
  const pts = rs.filter((r) => r.metrics.wpm > 0 && r.metrics.words > 5);
  if (!pts.length) return `<p class="small muted">Record your first Cold Take to see your pace.</p>`;
  const W = 340, rowH = 30, L = 74, R = 14, T = 26, lo = 60, hi = 220;
  const rows = pts.slice(-8);
  const H = T + rows.length * rowH + 22;
  const x = (v) => L + ((Math.min(hi, Math.max(lo, v)) - lo) * (W - L - R)) / (hi - lo);
  const zone = `<rect x="${x(120)}" y="${T - 8}" width="${x(160) - x(120)}" height="${rows.length * rowH + 4}" rx="6" fill="#E7F6EF"/>
    <text x="${(x(120) + x(160)) / 2}" y="${T - 12}" text-anchor="middle" font-size="10" font-weight="600" fill="#0B7A4B">Leader zone 120–160</text>`;
  const axis = [60, 100, 140, 180, 220].map((v) => `<text x="${x(v)}" y="${H - 4}" text-anchor="middle" font-size="10" fill="#5B6070">${v}</text>`).join("");
  const marks = rows.map((p, i) => {
    const cy = T + i * rowH + rowH / 2 - 6, inZone = p.metrics.wpm >= 120 && p.metrics.wpm <= 160;
    return `<text x="0" y="${cy + 4}" font-size="11" fill="#3B4150">${dayName(p)} · ${roleName(p)}</text>
      <line x1="${L}" x2="${W - R}" y1="${cy}" y2="${cy}" stroke="#EEF0F3"/>
      <circle cx="${x(p.metrics.wpm)}" cy="${cy}" r="6" fill="${inZone ? "#0B7A4B" : "#2F5BFF"}" stroke="#fff" stroke-width="2"/>
      <circle cx="${x(p.metrics.wpm)}" cy="${cy}" r="15" fill="transparent" data-tip="${dayName(p)} · ${roleName(p)}: ${p.metrics.wpm} words per minute${inZone ? " (in the zone)" : p.metrics.wpm > 160 ? " (a bit fast)" : " (a bit slow)"}"/>`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Pace of each recording in words per minute: ${rows.map((p) => `${dayName(p)} ${roleName(p)} ${p.metrics.wpm}`).join(", ")}">${zone}${marks}${axis}</svg>
    <div class="row small muted" style="gap:14px"><span class="row" style="gap:6px"><i class="dot" style="background:#0B7A4B"></i>In the zone</span><span class="row" style="gap:6px"><i class="dot" style="background:#2F5BFF"></i>Outside the zone</span></div>`;
}

// Bars: speaking minutes per day.
function talkChart(rs) {
  const per = WEEK1.map((d) => ({ d, min: (S.days[d.day]?.talk ?? rs.filter((r) => r.day === d.day).reduce((a, r) => a + (r.metrics.speakSeconds || 0), 0)) / 60 }));
  const max = Math.max(10, ...per.map((p) => p.min));
  const W = 340, H = 170, L = 8, R = 8, T = 28, B = 24, bw = (W - L - R) / per.length;
  const bars = per.map((p, i) => {
    const h = (p.min / max) * (H - T - B), bx = L + i * bw + 8, w = bw - 16, by = H - B - h;
    return `${p.min > 0 ? `<path d="M${bx},${H - B} V${by + 4} a4,4 0 0 1 4,-4 h${w - 8} a4,4 0 0 1 4,4 V${H - B} Z" fill="#2F5BFF"/>
      <text x="${bx + w / 2}" y="${by - 6}" text-anchor="middle" font-size="11" font-weight="600" fill="#0F1222">${p.min < 1 ? Math.round(p.min * 60) + "s" : p.min.toFixed(1) + "m"}</text>` : `<rect x="${bx}" y="${H - B - 3}" width="${w}" height="3" rx="1.5" fill="#E6E8EE"/>`}
      <rect x="${L + i * bw}" y="${T}" width="${bw}" height="${H - T}" fill="transparent" data-tip="${p.d.boss ? "Boss" : "Day " + p.d.day}: ${Math.round(p.min * 60)} seconds of speaking"/>
      <text x="${bx + w / 2}" y="${H - 6}" text-anchor="middle" font-size="10" fill="#5B6070">${p.d.boss ? "Boss" : "D" + p.d.day}</text>`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Speaking time per day, goal 10 minutes: ${per.map((p) => `${p.d.boss ? "Boss" : "Day " + p.d.day} ${Math.round(p.min * 60)} seconds`).join(", ")}"><line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="#E6E8EE"/>
    <line x1="${L}" x2="${W - R}" y1="${H - B - (10 / max) * (H - T - B)}" y2="${H - B - (10 / max) * (H - T - B)}" stroke="#0B7A4B" stroke-width="1.5" stroke-dasharray="4 4"/>
    <text x="${W - R}" y="${H - B - (10 / max) * (H - T - B) - 5}" text-anchor="end" font-size="10" font-weight="600" fill="#0B7A4B">Goal 10 min</text>${bars}</svg>`;
}

function progress() {
  const rs = allResults();
  const b = S.baseline.read?.metrics;
  const reads = rs.filter((r) => r.metrics.match != null);
  const best = reads.length ? Math.max(...reads.map((r) => r.metrics.match)) : null;
  const doneDays = WEEK1.filter((d) => S.days[d.day]?.done).length;
  const talkMin = S.talkSeconds / 60;
  const ring = (frac) => { const C = 2 * Math.PI * 26; return `<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="#E6E8EE" stroke-width="7"/><circle cx="32" cy="32" r="26" fill="none" stroke="#2F5BFF" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C * frac} ${C}" transform="rotate(-90 32 32)"/></svg>`; };
  shell(`<div class="stack" style="gap:4px;padding-top:12px"><span class="label" style="color:var(--accent)">Week 1 · Clear Mouth</span><h1>Your progress</h1></div>

    <div class="card accent" style="flex-direction:row;align-items:center;gap:16px">
      <div style="position:relative;width:64px;height:64px">${ring(doneDays / WEEK1.length)}<b style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--head)">${doneDays}/${WEEK1.length}</b></div>
      <div class="stack" style="gap:2px"><b style="font-family:var(--head);font-size:18px">${doneDays === WEEK1.length ? "Week 1 complete!" : doneDays ? `${WEEK1.length - doneDays} sessions to the Boss` : "Your journey starts today"}</b>
        <span class="small muted">Rank: Contributor · beat the Week 1 Boss to become a Voice</span></div></div>

    <div class="metrics">
      <div class="metric"><span>Speaking time</span><b>${talkMin < 1 ? Math.round(S.talkSeconds) + " s" : talkMin.toFixed(1) + " min"}</b><span>out loud</span></div>
      <div class="metric"><span>XP</span><b>${S.xp}</b><span>points</span></div>
      <div class="metric"><span>Streak</span><b>${S.streak} ${I.flame}</b><span>days in a row</span></div>
    </div>

    <div class="card outline"><div class="row between"><span class="label">Machine Match</span>${best != null ? `<span class="pill" style="background:var(--good-soft);color:var(--good)">Best ${best}%</span>` : ""}</div>
      <p class="small muted">How much of a text the machine understood when you read it aloud.${b ? ` Day 1: ${b.match}%.` : ""}</p>
      ${matchChart(rs)}</div>

    <div class="card outline"><span class="label">Pace · words per minute</span>
      <p class="small muted">How fast you speak. Leaders sound calm at <b>120–160 words per minute</b>; slower for key points.</p>
      ${paceChart(rs)}</div>

    <div class="card outline"><span class="label">Speaking time per day</span>
      <p class="small muted">Every second out loud counts. Goal: 10 minutes a day.</p>
      ${talkChart(rs)}</div>

    <div class="card"><span class="label">Leader Line cards · ${S.cards.length} of 5</span>
      ${S.cards.length ? S.cards.map((c) => `<p style="font-family:var(--head);font-weight:600">“${esc(c)}”</p>`).join("") : '<p class="muted small">Collect one at the end of each day.</p>'}</div>

    ${S.baseline.free ? `<div class="card outline"><span class="label">Your starting line · Day 1</span><p class="small muted">Listen to how you sounded on Day 1.</p>${playerHTML(S.baseline.free.clipId, "Day 1")}</div>` : ""}
    <div class="tip" data-tipbox hidden></div>`, { tab: "progress" });
  wirePlayers(app);
  // Tooltips: hover on desktop, tap on phone.
  const tip = app.querySelector("[data-tipbox]");
  const show = (el, ev) => { tip.textContent = el.dataset.tip; tip.hidden = false; const r = tip.getBoundingClientRect(); tip.style.left = Math.min(window.innerWidth - r.width - 8, Math.max(8, ev.clientX - r.width / 2)) + "px"; tip.style.top = ev.clientY - r.height - 14 + "px"; };
  app.querySelectorAll("[data-tip]").forEach((el) => { el.addEventListener("pointerenter", (e) => show(el, e)); el.addEventListener("click", (e) => show(el, e)); el.addEventListener("pointerleave", () => (tip.hidden = true)); });
}

// Group voices by accent so international English voices are easy to find.
const ACCENTS = [
  [/scot|gbsct/i, "Scottish"], [/en[-_]GB/i, "British"], [/en[-_]US/i, "American"], [/en[-_]AU/i, "Australian"],
  [/en[-_]IE/i, "Irish"], [/en[-_]IN/i, "Indian"], [/en[-_]ZA/i, "South African"], [/en[-_]NZ/i, "New Zealand"],
  [/en[-_]CA/i, "Canadian"], [/en[-_]SG/i, "Singaporean"], [/en[-_](PH|NG|KE|HK)/i, "International"]
];
function accentOf(v) { const hit = ACCENTS.find(([re]) => re.test(v.lang) || re.test(v.voiceURI || "")); return hit ? hit[1] : "Other English"; }
function voiceOptions(voices) {
  const groups = {};
  for (const v of voices) (groups[accentOf(v)] ||= []).push(v);
  const order = ["American", "British", "Canadian", "Australian", "New Zealand", "Irish", "Scottish", "South African", "Indian", "Singaporean", "International", "Other English"];
  return order.filter((g) => groups[g]).map((g) => `<optgroup label="${g} English">${groups[g].map((v) =>
    `<option value="${esc(v.name)}" ${v.name === S.profile.voice ? "selected" : ""}>${esc(v.name.replace(/\s*\(.*\)$/, ""))} · ${g}</option>`).join("")}</optgroup>`).join("");
}

// ----- settings -----
function settings() {
  const voices = englishVoices();
  shell(`<h1 style="padding-top:12px">Settings</h1>
    <label>Name <input type="text" data-name value="${esc(S.profile.name)}"></label>
    <label>Job role <input type="text" data-role value="${esc(S.profile.role)}"></label>
    <label>Company <input type="text" data-company value="${esc(S.profile.company)}"></label>
    <label>Model voice
      <div class="row"><select data-voice style="flex:1">${voices.length ? voiceOptions(voices) : '<option value="">No English voices found</option>'}</select>
      <button class="btn small ghost" type="button" data-sample aria-label="Hear a sample of the selected voice">${I.play} Sample</button></div></label>
    <p class="small muted">Want more accents? Your device includes free English voices from many countries (for example Irish, Australian, South African, Indian or Scottish English). Download them, Enhanced or Premium if offered, in iPhone Settings → Accessibility → Spoken Content → Voices → English, or Mac System Settings → Accessibility → Spoken Content → System voice → Manage Voices → English. Then reopen this screen.</p>
    <label>Speech model <select data-model><option value="tiny" ${S.profile.model === "tiny" ? "selected" : ""}>Fast (≈40 MB)</option><option value="base" ${S.profile.model === "base" ? "selected" : ""}>More accurate (≈80 MB)</option></select></label>
    <button class="btn small ghost" data-dl style="align-self:flex-start">Download model for offline use</button><span class="status" data-dlbox></span>
    <label class="toggle"><input type="checkbox" data-unlock ${S.profile.unlockAll ? "checked" : ""}> Tester mode: unlock all days</label>
    <div class="card"><b>Send your test results</b><p class="small muted">Downloads a report with your scores, transcripts and notes (no audio). Send it to your course designer.</p>
      <button class="btn small primary" data-report style="align-self:flex-start">Download test report</button></div>
    <div class="card outline"><b>Backup</b><p class="small muted">Your progress lives only on this device. Save a backup file now and then.</p>
      <div class="row"><button class="btn small ghost" data-export>Save backup</button><label class="btn small ghost" style="flex-direction:row">Restore<input type="file" accept="application/json" data-import hidden></label></div></div>
    <button class="btn small ghost" data-reset style="align-self:flex-start;color:#B42318">Reset everything</button>
    <p class="small muted">App version ${APP_VERSION}</p>`, { tab: "settings" });
  const q = (s) => app.querySelector(s);
  q("[data-name]").onchange = (e) => { S.profile.name = e.target.value.trim(); persist(); };
  q("[data-role]").onchange = (e) => { S.profile.role = e.target.value.trim(); persist(); };
  q("[data-company]").onchange = (e) => { S.profile.company = e.target.value.trim(); persist(); };
  // Voices can load a moment after the page opens: redraw once they arrive.
  if (!voices.length && window.speechSynthesis?.addEventListener) speechSynthesis.addEventListener("voiceschanged", () => location.hash === "#/settings" && settings(), { once: true });
  const sel = q("[data-voice]");
  if (!S.profile.voice && voices[0]) sel.value = voices[0].name;
  sel.onchange = () => { S.profile.voice = sel.value; persist(); speak("Thanks for waiting, everyone. [p] Here's where we are.", { voiceName: sel.value }); };
  q("[data-sample]").onclick = () => speak("Thanks for waiting, everyone. [p] Here's where we are.", { voiceName: sel.value });
  q("[data-model]").onchange = (e) => { S.profile.model = e.target.value; persist(); };
  q("[data-dl]").onclick = async () => { const box = q("[data-dlbox]"); box.innerHTML = '<span class="spinner"></span> <span data-dl>Starting…</span>'; try { await warmUp(S.profile.model); box.textContent = "Ready for offline use."; } catch (e) { box.textContent = "Failed: " + e.message; } };
  q("[data-unlock]").onchange = (e) => { S.profile.unlockAll = e.target.checked; persist(); };
  const download = (name, text, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); };
  q("[data-report]").onclick = () => download(`speak-leader-report-${new Date().toISOString().slice(0, 10)}.md`, exportReport(S), "text/markdown");
  q("[data-export]").onclick = () => download("speak-leader-backup.json", JSON.stringify(S), "application/json");
  q("[data-import]").onchange = async (e) => { try { Object.assign(S, JSON.parse(await e.target.files[0].text())); persist(); toast("Backup restored"); settings(); } catch { toast("That file didn't work"); } };
  q("[data-reset]").onclick = () => { if (confirm("Delete all progress on this device?")) { reset(); location.hash = "#/"; location.reload(); } };
}

// ---------- router ----------
function route() {
  stopSpeech();
  const h = location.hash.slice(1) || "/";
  let m;
  if ((m = h.match(/^\/day\/(\d+)\/(\d+)$/))) return session(+m[1], +m[2]);
  if ((m = h.match(/^\/done\/(\d+)$/))) return done(+m[1]);
  if (h === "/progress") return progress();
  if (h === "/settings") return settings();
  return home();
}
window.addEventListener("hashchange", route);
route();

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((r) => r.update()).catch(() => {});
