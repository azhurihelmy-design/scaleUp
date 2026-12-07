import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

/**
 * Hash & verifikasi password menggunakan scrypt (built-in Node crypto).
 * Format tersimpan: "salt:hash" (keduanya hex).
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = (stored || "").split(":");
  if (!salt || !hash) return false;
  try {
    const test = scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, "hex");
    return expected.length === test.length && timingSafeEqual(expected, test);
  } catch {
    return false;
  }
}
