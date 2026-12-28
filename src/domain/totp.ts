/**
 * Time-based one-time codes (RFC 6238: SHA-1, 6 digits, 30-second steps), the kind every authenticator app speaks.
 * Pure: the HMAC is passed in, so this file has no I/O and the RFC's own test vectors prove it.
 */
export const TOTP_STEP_SECONDS = 30;
export const TOTP_DIGITS = 6;
/** Codes from one step before or after are accepted: phones and servers disagree by a few seconds. */
export const TOTP_WINDOW = 1;

export type HmacSha1 = (key: Uint8Array, message: Uint8Array) => Uint8Array;

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
    value &= (1 << bits) - 1;
  }
  return bits > 0 ? out + ALPHABET[(value << (5 - bits)) & 31] : out;
}

export const stepAt = (now: Date): number => Math.floor(now.getTime() / 1000 / TOTP_STEP_SECONDS);

export function codeForStep(secret: Uint8Array, step: number, hmac: HmacSha1): string {
  const message = new Uint8Array(8);
  new DataView(message.buffer).setBigUint64(0, BigInt(step));
  const digest = hmac(secret, message);
  const offset = digest[digest.length - 1]! & 0x0f;
  const binary = new DataView(digest.buffer, digest.byteOffset, digest.byteLength).getUint32(
    offset,
  );
  return String((binary & 0x7fffffff) % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0");
}

/**
 * The step a code belongs to, or null. A step at or before `lastUsedStep` never matches, so a code that was seen over
 * someone's shoulder cannot be used a second time.
 */
export function matchingStep(input: {
  secret: Uint8Array;
  code: string;
  now: Date;
  lastUsedStep: number | null;
  hmac: HmacSha1;
}): number | null {
  if (!/^\d{6}$/.test(input.code)) return null;
  const current = stepAt(input.now);
  let match: number | null = null;
  // Every candidate is computed whether or not an earlier one matched.
  for (let step = current - TOTP_WINDOW; step <= current + TOTP_WINDOW; step++) {
    const same = codeForStep(input.secret, step, input.hmac) === input.code;
    if (same && step > (input.lastUsedStep ?? -1)) match = step;
  }
  return match;
}

/** What the QR code holds. */
export function otpauthUri(input: { secret: string; account: string; issuer: string }): string {
  const label = `${encodeURIComponent(input.issuer)}:${encodeURIComponent(input.account)}`;
  return `otpauth://totp/${label}?secret=${input.secret}&issuer=${encodeURIComponent(input.issuer)}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_STEP_SECONDS}`;
}

export const RECOVERY_CODE_COUNT = 8;
/** "abcd-efgh" and "ABCD EFGH" are the same code. */
export const normalizeRecoveryCode = (input: string): string =>
  input.toUpperCase().replace(/[^A-Z2-7]/g, "");
