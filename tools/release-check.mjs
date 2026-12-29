// Run before every release: node tools/release-check.mjs
// 1) every js/*.js file parses as an ES module (node --check on a .js file is too lenient here);
// 2) no code hides after a "//" comment on the same line (v26.5: a comment swallowed `tries = …; drawTries();`, so
//    every repeat/twister/Leader Line try was scored but never shown);
// 3) no British spelling, words or dates in what learners read or hear (owner's rule: American English, v27.7).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
const dir = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "js");
let bad = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".js"))) {
  const src = fs.readFileSync(path.join(dir, f), "utf8");
  const tmp = path.join(os.tmpdir(), `rc-${f.replace(/\.js$/, "")}.mjs`);
  fs.writeFileSync(tmp, src);
  try { execFileSync(process.execPath, ["--check", tmp], { stdio: "pipe" }); }
  catch (e) { bad++; console.log(`SYNTAX ${f}: ${String(e.stderr).split("\n").slice(0, 4).join(" ")}`); }
  src.split("\n").forEach((line, i) => {
    const m = /(?<![:"'`\\/])\/\/(?!\/)(.*)$/.exec(line); if (!m) return;
    const tail = m[1];
    if (/https?:/.test(tail)) return;
    // code after the comment: the line ends in a call statement, like "… tries = x.slice(-3); drawTries();"
    if (/[A-Za-z_$][\w$.]*\([^()]*\);\s*$/.test(tail)) {
      bad++; console.log(`CODE AFTER COMMENT ${f}:${i + 1}: ${line.trim().slice(0, 160)}`);
    }
  });
}
// Text only: lesson content, spoken sentences, on-screen English (the first text of L()) and the English course page.
// Code names (analyse) and comments don't count.
const BRITISH = new RegExp("\\b(" + ["(?:colo|favo|hono|labo|neighbo|humo|flavo|behavio)ur\\w*", "(?:cent|theat|fib)res?", "programmes?", "practis\\w+", "licences?", "defence",
  "(?:analy|paraly)s(?:e|ed|ing)", "(?:organ|reorgan|real|recogn|memor|minim|maxim|summar|priorit|apolog|emphas|personal|final|util|optim|custom|special)is(?:e|ed|es|er|ing|ation)",
  "(?:travel|cancel|label|model)l(?:ed|ing|er)", "enrolment", "fulfil", "skilful", "cheques?", "whilst", "amongst", "learnt", "spelt", "fortnight", "kick-off", "full stops?",
  "CVs?", "rotas?", "payslips?", "board packs?", "set-up", "agree the"].join("|") + ")\\b", "i");
const texts = [];
const walk = (v, k = "") => { // Portuguese fields end in _pt
  if (/_pt$/.test(k)) return;
  if (typeof v === "string") texts.push(v); else if (v && typeof v === "object") for (const q of Object.keys(v)) walk(v[q], Array.isArray(v) ? k : q);
};
const root = new URL("../", import.meta.url);
for (const f of ["content", "content2", "studio", "industries", "examples"]) walk({ ...(await import(new URL(`js/${f}.js`, root))) });
texts.push(...(await import("./sentences.mjs")).allSentences());
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".js"))) for (const m of fs.readFileSync(path.join(dir, f), "utf8").matchAll(/\bL\(\s*("(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)/g)) texts.push(m[1].slice(1, -1).replace(/\\(["'`\\])/g, "$1")); // the text as shown: no quotes around it, no escapes
texts.push(...fs.readFileSync(new URL("leader/en/index.html", root), "utf8").replace(/<(style|script)[\s\S]*?<\/\1>/g, " ").split(/<[^>]*>/));
// A justified exception (owner), such as a lesson that teaches how a 12-hour time sounds: the exact text and the reason, in the JSON file.
const EXCEPTIONS = JSON.parse(fs.readFileSync(new URL("tools/language-exceptions.json", root), "utf8"));
for (const x of EXCEPTIONS) if (!x.text?.trim() || !x.reason?.trim()) { bad++; console.log(`LANGUAGE EXCEPTION without a text or a reason: ${JSON.stringify(x)}`); }
const okTexts = new Set(EXCEPTIONS.filter((x) => x.reason?.trim()).map((x) => x.text?.trim()));
const allowed = (t) => okTexts.has(t.trim());
for (const t of new Set(texts)) { const m = !allowed(t) && BRITISH.exec(t); if (m) { bad++; console.log(`BRITISH ENGLISH "${m[0]}": ${t.trim().slice(0, 120)}`); } }
// Dates go day first ("29 December 2026"), times use 24 hours ("19:00") and units are metric (owner); "by March" or "May 2026" are fine.
const DATES = /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|(?:Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\.?) \d{1,2}(?:st|nd|rd|th)?\b(?!:)|\b\d+ ?(?:lbs?|pounds|miles|mph|inches|ounces|gallons)\b|°F\b|\b20\d\d-\d\d-\d\d\b|\b\d{1,2}(?::\d{2})? ?(?:[AP]M|[ap]m|[ap]\.m\.)/;
for (const t of new Set(texts)) { const m = !allowed(t) && DATES.exec(t); if (m) { bad++; console.log(`DATE, TIME OR UNIT "${m[0]}" (day first, 24-hour, metric): ${t.trim().slice(0, 120)}`); } }
for (const f of ["js/app.js", "leads/index.html"]) if (/toLocale(?:Date|Time)String\([^{)]*"en-US"/.test(fs.readFileSync(new URL(f, root), "utf8"))) { bad++; console.log(`AMERICAN DATES OR TIMES: ${f} formats them as en-US`); }
console.log(bad ? `${bad} problem(s): fix before releasing.` : "release check: OK");
process.exit(bad ? 1 : 0);
