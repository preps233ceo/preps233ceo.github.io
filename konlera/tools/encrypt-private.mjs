// Encrypts the admin-only contact list into konlera/private.js.
// Usage: node encrypt-private.mjs <private-contacts.json> <passphrase> <output private.js>
// The JSON file holds phone numbers and must NEVER be committed to this public repository.
import { readFileSync, writeFileSync } from "node:fs";
import { webcrypto as crypto } from "node:crypto";

const [src, pass, out] = process.argv.slice(2);
if (!src || !pass || !out) { console.error("Usage: node encrypt-private.mjs <json> <passphrase> <out.js>"); process.exit(1); }
const plain = JSON.stringify(JSON.parse(readFileSync(src, "utf8")));
const iter = 600000, enc = new TextEncoder();
const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(plain)));
const b64 = (u) => Buffer.from(u).toString("base64");
writeFileSync(out, `// Encrypted admin-only contacts (AES-GCM, PBKDF2-SHA256). Made by tools/encrypt-private.mjs. Do not edit by hand.\nconst PRIVATE_ENC = ${JSON.stringify({ v: 1, iter, salt: b64(salt), iv: b64(iv), data: b64(data) })};\n`);
console.log("wrote", out);
