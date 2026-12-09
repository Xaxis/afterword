/**
 * Encryption at rest and the small primitives around it (docs/product/security-model.md).
 *
 * Envelope encryption, three layers:
 * - the master key (AFTERWORD_MASTER_KEY, only in the server's settings) wraps each plan's key;
 * - each plan has its own 32-byte key, kept wrapped in `plans.data_key`, which seals every title,
 *   field, name and note in the plan, bound to the row it belongs to (AAD);
 * - each file has its own key, sealed under the plan's key, that encrypts its bytes.
 *
 * Erasing a plan deletes its wrapped key, so every copy of its sealed values outside the database
 * (a log, a file in storage) can no longer be opened. A daily database backup still holds the
 * wrapped key beside them until it is replaced. Sealed form: `v1.<iv>.<tag>.<data>` in base64url, so a later key can
 * come in as `v2` while `v1` still opens.
 */
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { env } from "./env";

const b64 = (b: Buffer) => b.toString("base64url");
const unb64 = (s: string) => Buffer.from(s, "base64url");

function masterKey(): Buffer {
  return Buffer.from(env().AFTERWORD_MASTER_KEY, "base64");
}

function sealWith(key: Buffer, value: string | Buffer, aad: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(aad, "utf8"));
  const data = Buffer.concat([
    cipher.update(typeof value === "string" ? Buffer.from(value, "utf8") : value),
    cipher.final(),
  ]);
  return ["v1", b64(iv), b64(cipher.getAuthTag()), b64(data)].join(".");
}

function openWith(key: Buffer, sealed: string, aad: string): Buffer {
  const [v, iv, tag, data] = sealed.split(".");
  if (v !== "v1" || !iv || !tag || data === undefined) throw new Error("Unrecognised sealed value");
  const decipher = createDecipheriv("aes-256-gcm", key, unb64(iv));
  decipher.setAAD(Buffer.from(aad, "utf8"));
  decipher.setAuthTag(unb64(tag));
  return Buffer.concat([decipher.update(unb64(data)), decipher.final()]);
}

/** Seals a server-held secret (a person's own AI key) with the master key, bound to its owner. */
export function sealSecret(value: string, aad: string): string {
  return sealWith(masterKey(), value, aad);
}
export function openSecret(sealed: string, aad: string): string {
  return openWith(masterKey(), sealed, aad).toString("utf8");
}

/** A new plan key, and its wrapped form for `plans.data_key`. */
export function newPlanKey(planId: string): { key: Buffer; wrapped: string } {
  const key = randomBytes(32);
  return { key, wrapped: sealWith(masterKey(), key, `plan:${planId}`) };
}

/** A plan's key, opened from its wrapped form. */
export function openPlanKey(planId: string, wrapped: string): Buffer {
  return openWith(masterKey(), wrapped, `plan:${planId}`);
}

/** Seals text with a plan's key, bound to where it belongs (`item:i_…:data`, say). */
export function seal(key: Buffer, value: string, aad: string): string {
  return sealWith(key, value, aad);
}

export function unseal(key: Buffer, sealed: string, aad: string): string {
  return openWith(key, sealed, aad).toString("utf8");
}

export function sealJson(key: Buffer, value: unknown, aad: string): string {
  return seal(key, JSON.stringify(value), aad);
}

export function unsealJson<T>(key: Buffer, sealed: string, aad: string): T {
  return JSON.parse(unseal(key, sealed, aad)) as T;
}

/** A file's own key, sealed under the plan's. */
export function newFileKey(planKey: Buffer, fileId: string): { key: Buffer; sealed: string } {
  const key = randomBytes(32);
  return { key, sealed: sealWith(planKey, key, `file:${fileId}`) };
}

export function openFileKey(planKey: Buffer, fileId: string, sealed: string): Buffer {
  return openWith(planKey, sealed, `file:${fileId}`);
}

/** A whole file's bytes: 12-byte nonce, ciphertext, 16-byte tag; the AAD names the file. */
export function encryptBytes(key: Buffer, fileId: string, plain: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(`bytes:${fileId}`, "utf8"));
  const data = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([iv, data, cipher.getAuthTag()]);
}

export function decryptBytes(key: Buffer, fileId: string, box: Buffer): Buffer {
  if (box.length < 28) throw new Error("Encrypted file too short");
  const iv = box.subarray(0, 12);
  const tag = box.subarray(box.length - 16);
  const data = box.subarray(12, box.length - 16);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(Buffer.from(`bytes:${fileId}`, "utf8"));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]);
}

// ---------------------------------------------------------------------------------------------
// Ids, tokens, hashes.

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/** Random base62: ids and token secrets. */
export function randomId(length: number): string {
  const out: string[] = [];
  while (out.length < length) {
    for (const b of randomBytes(length * 2)) {
      // 248 = 4 x 62: rejecting the rest keeps every character equally likely.
      if (b < 248 && out.length < length) out.push(ALPHABET[b % 62]!);
    }
  }
  return out.join("");
}

/** A new id with its kind's prefix: `newId("i")` is `i_` and 14 random characters. */
export function newId(prefix: string): string {
  return `${prefix}_${randomId(14)}`;
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

export function hmac(secret: string | Buffer, value: string): string {
  return createHmac("sha256", secret).update(value).digest("hex");
}

/** Compares two strings in constant time (for their length). */
export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
