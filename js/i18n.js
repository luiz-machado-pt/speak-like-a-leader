// Interface language: Portuguese or English (default: the phone's language; see app.js).
// Only the app's own words change. Everything the learner reads aloud or hears (texts, lines,
// examples, meetings, questions) stays in English: that is the course, and it's pre-recorded.
//
//   L("Start Day 1", "Começar o Dia 1")      → the text in the current language
//   T(obj, "title")                          → obj.title_pt in Portuguese (if present), else obj.title
let LANG = "pt";
export function setLang(l) {
  LANG = l === "en" ? "en" : "pt";
  try { document.documentElement.lang = LANG === "pt" ? "pt-BR" : "en"; } catch {}
}
export const lang = () => LANG;
export const isPT = () => LANG === "pt";
export const L = (en, pt) => (LANG === "pt" && pt != null ? pt : en);
export const T = (obj, key) => (obj ? (LANG === "pt" && obj[key + "_pt"] != null ? obj[key + "_pt"] : obj[key]) : "");
