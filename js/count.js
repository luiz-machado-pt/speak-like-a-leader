// Launch numbers: anonymous counters in the code service (server/worker.js, /ev): daily totals, no ID, nothing personal.
// Used by the app (through sync.js) and by the course pages (/leader/, /leader/en/).
import { CODES_URL } from "./access.js";

// Dev override for testing only: localStorage["sll.devserver"] = "http://localhost:8787"
export function serverURL() {
  let dev = ""; try { dev = localStorage.getItem("sll.devserver") || ""; } catch {}
  return (dev || CODES_URL || "").replace(/\/+$/, "");
}

// Which link brought someone: our links end in ?from=linkedin. Only these labels exist, and anything else counts as "other",
// so a link can never carry a name or an email into the numbers. Keep the list in launch/LINKS.md the same.
export const SOURCES = ["linkedin", "message", "whatsapp", "instagram", "facebook", "ads", "community", "nagringa", "gringanews", "tips", "schools", "other"];
const FROM_KEY = "sll.from"; // stays on this phone: never in the backup, and "Delete all my data" removes it
export const labelOf = (search) => { const v = new URLSearchParams(search).get("from"); return v === null ? "" : SOURCES.includes(v.toLowerCase()) ? v.toLowerCase() : "other"; };
// The first link wins. Someone who already started the course keeps what they had (no label, if they came before labels existed).
export function keepSource(search = location.search) {
  const label = labelOf(search); if (!label) return;
  try {
    if (localStorage.getItem(FROM_KEY)) return;
    if (JSON.parse(localStorage.getItem("sll.progress.v1") || "{}").profile?.onboarded) return;
    localStorage.setItem(FROM_KEY, label);
  } catch {}
}
function source() { try { const v = localStorage.getItem(FROM_KEY); return SOURCES.includes(v) ? v : ""; } catch { return ""; } }

// The steps also counted per source, as "<step>_from_<label>", sent without anything that links one step to another.
export const SOURCE_STEPS = ["page_visit", "page_buy", "day1_start", "day3_done", "buy_click", "code_ok"];

const send = (e) => fetch(serverURL() + "/ev", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ e }), keepalive: true }).catch(() => {});
// `once` events are counted once per phone.
export function track(e, once = false) {
  try {
    if (!serverURL() || localStorage.getItem("sll.notrack")) return;
    if (once) { const k = "sll.ev." + e; if (localStorage.getItem(k)) return; localStorage.setItem(k, "1"); }
    send(e);
    const from = SOURCE_STEPS.includes(e) ? source() : "";
    if (from) send(`${e}_from_${from}`);
  } catch {}
}

// The course pages: one visit per browser tab (switching PT | EN or reloading isn't a new one), and each tap on Buy.
export function countPage() {
  keepSource();
  try { if (!sessionStorage.getItem("sll.visit")) { sessionStorage.setItem("sll.visit", "1"); track("page_visit"); } } catch {}
  document.getElementById("buynow")?.addEventListener("click", () => track("page_buy"));
}
