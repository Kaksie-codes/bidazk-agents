import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Passwords are stored as "scrypt$<salt hex>$<hash hex>".
// scrypt is slow on purpose, so a leaked table can't be brute-forced cheaply.
const KEY_LENGTH = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_LENGTH);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  // Constant-time comparison, so timing doesn't leak how much matched.
  return timingSafeEqual(actual, expected);
}
