// Sends KONLERA dues reminders on WhatsApp (WhatsApp Business Platform / Cloud API) to every member
// who has not paid in full. Runs from GitHub Actions (.github/workflows/konlera-whatsapp-reminders.yml).
// Phone numbers stay in the encrypted private.js and are decrypted only in memory; logs show only
// counts and masked numbers.
//
// Env: KONLERA_PASSPHRASE (required), WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID (needed unless MODE=preview)
//      MODE = preview | test | send | check   (preview: no API call; test: only to TEST_TO; send: everyone who owes;
//             check: print the sender number's status from Meta, sends nothing)
//      TEMPLATE (default konlera_dues_reminder), TEMPLATE_LANG (default en), GRAPH_VERSION (default v23.0)
//      SCHEDULED = "true" for the timed run (sends only on even ISO weeks = every 2 weeks)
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
const token = process.env.WHATSAPP_TOKEN, phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
if (MODE !== "preview" && (!token || !phoneId)) { console.log("WHATSAPP_TOKEN or WHATSAPP_PHONE_NUMBER_ID is not set yet, so no messages were sent."); process.exit(0); }

const GRAPH = `https://graph.facebook.com/${process.env.GRAPH_VERSION || "v23.0"}`;
if (MODE === "check") {
  // Diagnostics only: shows why Meta might accept messages but not deliver them. Prints no secrets or member numbers.
  const get = async (p) => { const r = await fetch(`${GRAPH}/${p}`, { headers: { Authorization: `Bearer ${token}` } }); return r.json().catch(() => ({})); };
  const num = await get(`${phoneId}?fields=display_phone_number,verified_name,status,name_status,new_name_status,platform_type,account_mode,code_verification_status,quality_rating,messaging_limit_tier,is_official_business_account`);
  console.log("Sender number:", JSON.stringify(num, null, 2));
  console.log("If platform_type is not CLOUD_API, or status is not CONNECTED, or name_status is not APPROVED, that is the reason messages are not delivered.");
  process.exit(0);
}

const unb64 = (t) => Uint8Array.from(Buffer.from(t, "base64"));
const E = ctx.P, enc = new TextEncoder();
const base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
const k = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: unb64(E.salt), iterations: E.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
const priv = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(E.iv) }, k, unb64(E.data))));
const config = priv.find((r) => r.config) || {};
const byKey = Object.fromEntries(priv.filter((r) => !r.config).map((r) => [r.pid ? "pid:" + r.pid : "name:" + r.name, r]));

const year = new Date().getUTCFullYear();
if (year < A.duesStartYear && process.env.FORCE !== "true" && MODE !== "test") {
  console.log(`Dues start in ${A.duesStartYear}; it is ${year}. No reminders sent. (Set FORCE=true to override.)`);
  process.exit(0);
}
if (process.env.SCHEDULED === "true") {
  const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const week = Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
  if (week % 2 === 1) { console.log(`Week ${week}: off week (reminders go every 2 weeks). Nothing sent.`); process.exit(0); }
}
const y = Math.max(year, A.duesStartYear), DUES = A.duesAmount;
const paidIn = (m) => Number((m.paid || {})[y] || 0);
const fmt = (n) => Number(n).toLocaleString("en-GH");
// KONLERA_PAY_TO (a repository secret) overrides ASSOCIATION.payTo in data.js and the payee in private.js. One line only: WhatsApp template values cannot contain line breaks.
const payTo = (process.env.KONLERA_PAY_TO || "").replace(/\s+/g, " ").trim() || A.payTo || config.payTo || "the Treasurer";

// Template body ({{1}} name, {{2}} dues line, {{3}} who to pay) must match the one approved in Meta.
const messages = [], skipped = { paid: 0, noNumber: 0 };
for (const m of MEMBERS) {
  const paid = paidIn(m);
  if (paid >= DUES) { skipped.paid++; continue; }
  const r = byKey[m.pid ? "pid:" + m.pid : "name:" + m.name];
  const to = String((r && r.phone) || "").replace(/\D/g, "");
  if (!to) { skipped.noNumber++; continue; }
  const name = m.pid ? "neighbour" : m.name;
  const line = paid > 0
    ? `You have paid GH₵ ${fmt(paid)} of your ${y} annual dues, so GH₵ ${fmt(DUES - paid)} is still unpaid.`
    : `Your ${y} annual dues of GH₵ ${fmt(DUES)} are still unpaid.`;
  messages.push({ to, params: [name, line, payTo] });
}
const mask = (d) => d.slice(0, 5) + "****" + d.slice(-2);
console.log(`Year ${y}: ${messages.length} member(s) owe and have a number. Skipped: ${skipped.paid} paid, ${skipped.noNumber} with no number.`);

let targets = messages;
if (MODE === "test") {
  const t = String(process.env.TEST_TO || "").replace(/\D/g, "");
  if (!t) { console.log("Test mode needs a test number (your own WhatsApp number)."); process.exit(1); }
  targets = [{ to: t, params: ["John", messages[0] ? messages[0].params[1] : `Your ${y} annual dues of GH₵ ${fmt(DUES)} are still unpaid.`, payTo] }];
}
if (MODE === "preview") {
  if (messages[0]) console.log(`Example to ${mask(messages[0].to)}: Hello <name>, this is a friendly reminder from ${A.short} (${A.name}). ${messages[0].params[1]} You can pay part or full to ${payTo}. ...`);
  process.exit(0);
}

const url = `${GRAPH}/${phoneId}/messages`;
let ok = 0, failed = 0;
for (const msg of targets) {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", to: msg.to, type: "template",
      template: {
        name: process.env.TEMPLATE || "konlera_dues_reminder",
        language: { code: process.env.TEMPLATE_LANG || "en" },
        components: [{ type: "body", parameters: msg.params.map((text) => ({ type: "text", text })) }],
      },
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (res.ok && body.messages) { ok++; console.log(`Accepted for ${mask(msg.to)}: id ${body.messages[0].id}${body.messages[0].message_status ? ", status " + body.messages[0].message_status : ""}${body.contacts && body.contacts[0] && body.contacts[0].wa_id !== msg.to ? " (WhatsApp ID differs from number given)" : ""}`); }
  else { failed++; console.log(`Failed for ${mask(msg.to)}: HTTP ${res.status} ${body.error ? body.error.message : ""}`); }
  await new Promise((r) => setTimeout(r, 300));
}
console.log(`WhatsApp (${MODE}): ${ok} accepted, ${failed} failed.`);
if (failed && !ok) process.exit(1);
