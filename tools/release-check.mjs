// Run before every release: node tools/release-check.mjs
// 1) every js/*.js file parses as an ES module (node --check on a .js file is too lenient here);
// 2) no code hides after a "//" comment on the same line (v26.5: a comment swallowed `tries = …; drawTries();`, so
//    every repeat/twister/Leader Line try was scored but never shown).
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
console.log(bad ? `${bad} problem(s): fix before releasing.` : "release check: OK");
process.exit(bad ? 1 : 0);
