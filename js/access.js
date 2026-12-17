// Access codes for the paid course (Days 4 onward).
// A code is SLL-XXXX-XXXX: 6 random characters + 2 check characters. The app checks a code on the
// phone, with no server, so it also works offline. Each Hotmart buyer gets their own code by email
// from the code service (server/worker.js). Refunded codes are listed at CODES_URL + "/revoked":
// the app downloads that list when online and blocks those codes.
// Make codes by hand with: node tools/codes.mjs 20

export const FREE_DAYS = 3;

// Sales page / checkout. Empty until the Kiwify (or Hotmart) product exists: the Buy button is then hidden.
export const CHECKOUT_URL = "https://pay.hotmart.com/V109005425X?off=ebghzgm7"; // Regular (parcelado), R$ 497
// Hotmart offer link with the founding price (R$ 397). Used while launch places are left; then CHECKOUT_URL.
export const CHECKOUT_URL_PROMO = "https://pay.hotmart.com/V109005425X?off=x9pjl1mo"; // Lançamento (50 vagas), R$ 397
// The same two offers priced in euros (Hotmart, same product): used when the app is in English.
export const CHECKOUT_URL_EUR = "https://pay.hotmart.com/V109005425X?off=c1zs7e9w"; // Regular EUR, €149
export const CHECKOUT_URL_PROMO_EUR = "https://pay.hotmart.com/V109005425X?off=kpz2wv5b"; // Launch EUR (50 places), €119
// Who sells the course, shown on the Terms and Privacy pages. Fill in before the launch.
export const SELLER = { name: "Sharp Answers LDA", email: "support@sharp-answers.com", country: "Portugal" };
export const GUARANTEE_DAYS = 15;
// The code service (Cloudflare Worker). Empty until it is deployed: then no refund check.
export const CODES_URL = "https://sll-codes.luiz-machado.workers.dev";
// true for the customer launch: removes the tester tools (note button, "How was today?", unlock all days,
// five taps on the version line) for everyone, including people who tested earlier versions.
export const CUSTOMER_RELEASE = false;
export const PRICE_EUR = { regular: "€149", promo: "€119" }; // VAT included
export const PRICE = { regular: "R$ 497", promo: "R$ 397", promoLimit: 50, promoLabel: "Founding price for the first 50 buyers", promoLabel_pt: "Preço de fundador para os 50 primeiros" };

const ALPHA = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O, 1/I
const SALT = "sll-access-2026:";

function fnv(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
function check(body) { const h = fnv(SALT + body); return ALPHA[h % 32] + ALPHA[(h >>> 5) % 32]; }

// Accepts "sll-ab2c-d3ef", "AB2C D3EF", with or without the prefix, any case, spaces or dashes.
export function normalize(input) {
  let s = String(input || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (s.length === 11 && s.startsWith("SLL")) s = s.slice(3);
  return s;
}
export function isValidCode(input) {
  const s = normalize(input);
  if (s.length !== 8 || [...s].some((c) => !ALPHA.includes(c))) return false;
  return check(s.slice(0, 6)) === s.slice(6);
}
export function formatCode(input) { const s = normalize(input); return `SLL-${s.slice(0, 4)}-${s.slice(4, 8)}`; }

export function makeCode(rand = Math.random) {
  let body = "";
  for (let i = 0; i < 6; i++) body += ALPHA[Math.floor(rand() * 32)];
  return formatCode(body + check(body));
}

// Launch price for the first PRICE.promoLimit buyers. `left` comes from the code service (GET /promo);
// unknown (offline, no server yet) → the launch price is shown.
export const promoOn = (left = null) => left == null || left > 0;
