// Make access codes for buyers (Days 4 onward).
//   node tools/codes.mjs 20          → 20 new codes, one per line
//   node tools/codes.mjs --check SLL-ABCD-EFGH
import crypto from "node:crypto";
import { makeCode, isValidCode, formatCode } from "../js/access.js";

const args = process.argv.slice(2);
if (args[0] === "--check") {
  for (const c of args.slice(1)) console.log(formatCode(c), isValidCode(c) ? "valid" : "NOT valid");
} else {
  const n = Math.min(1000, Number(args[0]) || 10);
  const rand = () => crypto.randomInt(0, 1 << 30) / (1 << 30);
  const seen = new Set();
  while (seen.size < n) seen.add(makeCode(rand));
  console.log([...seen].join("\n"));
}
