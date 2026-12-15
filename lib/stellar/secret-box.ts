import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Wallet secrets are stored encrypted (AES-256-GCM). The key lives in env
// (WALLET_ENCRYPTION_KEY, 32 bytes base64), so a leaked database alone gives
// no keys. GCM also detects tampering: a changed byte fails to decrypt.
//
// Format: base64url(iv[12] | tag[16] | ciphertext)

function key(b64: string): Buffer {
  const k = Buffer.from(b64, "base64");
  if (k.length !== 32) throw new Error("WALLET_ENCRYPTION_KEY must be 32 bytes, base64");
  return k;
}

export function seal(plain: string, keyB64: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(keyB64), iv);
  const body = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}

export function open(sealed: string, keyB64: string): string {
  const raw = Buffer.from(sealed, "base64url");
  const d = createDecipheriv("aes-256-gcm", key(keyB64), raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
}
