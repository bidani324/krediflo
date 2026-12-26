/**
 * Passwords that were published (old project notes) and must never be accepted.
 * Stored as SHA-256 digests so the plaintext is not repeated in source.
 */
import crypto from "node:crypto";

const BLOCKED_SHA256 = new Set([
  "05472549f580ef73fe830053d06dd31b36cf97ccc1bad349e12987d88e848404",
]);

export function isCompromisedPassword(password: string): boolean {
  return BLOCKED_SHA256.has(crypto.createHash("sha256").update(password).digest("hex"));
}
