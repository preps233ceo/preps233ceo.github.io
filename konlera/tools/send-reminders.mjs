// Sends KONLERA dues reminders by SMS (Arkesel) to every member who has not paid in full.
// Runs from GitHub Actions (.github/workflows/konlera-reminders.yml). Phone numbers never leave the
// encrypted private.js except in memory; logs show only counts and masked numbers.
//
// Env: KONLERA_PASSPHRASE (required), ARKESEL_API_KEY (needed unless MODE=preview),
//      MODE = preview | sandbox | send   (preview: no API call; sandbox: Arkesel test, nothing delivered)
//      SENDER (default KONLERA), INCLUDE_INTERNATIONAL = "true" to also text non-Ghana numbers,
//      FORCE = "true" to send even before the dues start year.
import { readFileSync } from "node:fs";
import { webcrypto as crypto } from "node:crypto";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(readFileSync(path.join(dir, "data.js"), "utf8") + "\n;this.D={ASSOCIATION,MEMBERS};", ctx);
vm.runInContext(readFileSync(path.join(dir, "private.js"), "utf8") + "\n;this.P=PRIVATE_ENC;", ctx);
const { ASSOCIATION: A, MEMBERS } = ctx.D;

const MODE = (process.env.MODE || "preview").toLowerCase();
const pass = process.env.KONLERA_PASSPHRASE;
if (!pass) { console.log("KONLERA_PASSPHRASE is not set. Nothing to do."); process.exit(0); }
const key = process.env.ARKESEL_API_KEY;
if (MODE !== "preview" && !key) { console.log("ARKESEL_API_KEY is not set yet, so no SMS were sent."); process.exit(0); }

const unb64 = (t) => Uint8Array.from(Buffer.from(t, "base64"));
const E = ctx.P, enc = new TextEncoder();
const base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
const k = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: unb64(E.salt), iterations: E.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
const priv = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(E.iv) }, k, unb64(E.data))));
const config = priv.find((r) => r.config) || {};
const byKey = Object.fromEntries(priv.filter((r) => !r.config).map((r) => [r.pid ? "pid:" + r.pid : "name:" + r.name, r]));

const year = new Date().getUTCFullYear();
if (year < A.duesStartYear && process.env.FORCE !== "true") {
  console.log(`Dues start in ${A.duesStartYear}; it is ${year}. No reminders sent. (Set FORCE=true to override.)`);
  process.exit(0);
}
if (process.env.SCHEDULED === "true") {
  // Scheduled runs fire every Monday; send only every second week (even ISO week numbers).
  const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const week = Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
  if (week % 2 === 1) { console.log(`Week ${week}: off week (reminders go every 2 weeks). Nothing sent.`); process.exit(0); }
}
const y = Math.max(year, A.duesStartYear), DUES = A.duesAmount;
const paidIn = (m) => Number((m.paid || {})[y] || 0);
const fmt = (n) => Number(n).toLocaleString("en-GH");
const payTo = config.payTo || "the Treasurer";

const recipients = {}, skipped = { paid: 0, noNumber: 0, international: 0 };
for (const m of MEMBERS) {
  const paid = paidIn(m);
  if (paid >= DUES) { skipped.paid++; continue; }
  const r = byKey[m.pid ? "pid:" + m.pid : "name:" + m.name];
  const digits = String((r && r.phone) || "").replace(/\D/g, "");
  if (!digits) { skipped.noNumber++; continue; }
  if (!digits.startsWith("233") && process.env.INCLUDE_INTERNATIONAL !== "true") { skipped.international++; continue; }
  const hello = m.pid ? "Hello neighbour" : `Hello ${m.name}`;
  const line = paid > 0
    ? `You have paid GHS ${fmt(paid)} of your ${y} annual dues, so GHS ${fmt(DUES - paid)} is still unpaid.`
    : `Your ${y} annual dues of GHS ${fmt(DUES)} are still unpaid.`;
  recipients[digits] = { msg: `${hello}, this is a friendly reminder from ${A.short} (${A.name}). ${line} You can pay part or full to ${payTo}. Dues list: https://preps233.com/konlera/#finance. Thank you!` };
}
const n = Object.keys(recipients).length;
const mask = (d) => d.slice(0, 5) + "****" + d.slice(-2);
console.log(`Year ${y}: ${n} reminder(s) to send. Skipped: ${skipped.paid} paid, ${skipped.noNumber} with no number, ${skipped.international} outside Ghana.`);
const sample = Object.entries(recipients)[0];
if (sample) console.log(`Example (${mask(sample[0])}): ${sample[1].msg.replace(/^Hello [^,]+/, "Hello <name>")}`);
if (MODE === "preview" || n === 0) process.exit(0);

const res = await fetch("https://sms.arkesel.com/api/v2/sms/template/send", {
  method: "POST",
  headers: { "api-key": key, "Content-Type": "application/json" },
  body: JSON.stringify({ sender: process.env.SENDER || "KONLERA", message: "<%msg%>", recipients, sandbox: MODE !== "send" }),
});
const body = await res.json().catch(() => ({}));
const sent = Array.isArray(body.data) ? body.data.filter((d) => d.recipient).length : 0;
console.log(`Arkesel (${MODE}): HTTP ${res.status}, status=${body.status || "?"}, accepted=${sent}${body.message ? ", message=" + body.message : ""}`);
if (!res.ok || body.status !== "success") process.exit(1);
