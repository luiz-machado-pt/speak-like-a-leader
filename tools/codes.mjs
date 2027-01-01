// Make access codes for buyers (Days 4 onward).
//   node tools/codes.mjs 20          → 20 new codes, one per line
//   node tools/codes.mjs --check SLL-ABCD-EFGH
//   add --traveler for Speak Like a Traveler codes (SLT-XXXX-XXXX)
import crypto from "node:crypto";
const args = process.argv.slice(2).filter((a) => a !== "--traveler");
if (process.argv.includes("--traveler")) { globalThis.location = { search: "?course=traveler" }; globalThis.localStorage = { getItem: () => null, setItem() {} }; }
const { makeCode, isValidCode, formatCode } = await import("../js/access.js");

if (args[0] === "--check") {
  for (const c of args.slice(1)) console.log(formatCode(c), isValidCode(c) ? "valid" : "NOT valid");
} else {
  const n = Math.min(1000, Number(args[0]) || 10);
  const rand = () => crypto.randomInt(0, 1 << 30) / (1 << 30);
  const seen = new Set();
  while (seen.size < n) seen.add(makeCode(rand));
  console.log([...seen].join("\n"));
}
