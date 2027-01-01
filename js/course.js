// Which course of the "Speak Like a…" series this phone is showing: one app, one account, one
// install, progress kept per course (store.js `activate`).
//   leader   = Speak Like a Leader (English at work), the first course
//   traveler = Speak Like a Traveler (English for travel)
// The choice is kept on the phone ("sll.course"). A link with ?course=traveler (from the course's
// landing page) chooses it. Switching course reloads the app (Settings → Course).
export const COURSES = ["leader", "traveler"];
export const COURSE_NAMES = { leader: "Speak Like a Leader", traveler: "Speak Like a Traveler" };

function pick() {
  let c = "";
  try { c = new URLSearchParams(location.search).get("course") || ""; } catch {}
  if (COURSES.includes(c)) { try { localStorage.setItem("sll.course", c); } catch {} return c; }
  try { c = localStorage.getItem("sll.course") || ""; } catch {}
  return COURSES.includes(c) ? c : "leader";
}
export const COURSE = typeof location === "undefined" ? "leader" : pick();
export const isTraveler = COURSE === "traveler";
export function switchCourse(c) {
  if (!COURSES.includes(c) || c === COURSE) return;
  try { localStorage.setItem("sll.course", c); } catch {}
  const u = new URL(location.href); u.searchParams.delete("course"); u.hash = "#/";
  history.replaceState(null, "", u.href); location.reload(); // a fresh start: the app loads the other course's content
}
