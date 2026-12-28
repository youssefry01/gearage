// @vitest-environment node
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  base32Encode,
  codeForStep,
  matchingStep,
  normalizeRecoveryCode,
  otpauthUri,
  stepAt,
} from "./totp";

const hmac = (key: Uint8Array, message: Uint8Array) =>
  new Uint8Array(createHmac("sha1", key).update(message).digest());
const secret = new TextEncoder().encode("12345678901234567890");
const at = (seconds: number) => new Date(seconds * 1000);

describe("one-time codes", () => {
  it.each([
    [59, "287082"],
    [1111111109, "081804"],
    [1111111111, "050471"],
    [1234567890, "005924"],
    [2000000000, "279037"],
    [20000000000, "353130"],
  ])("matches the RFC 6238 vector at %i", (seconds, code) => {
    expect(codeForStep(secret, stepAt(at(seconds)), hmac)).toBe(code);
  });

  it("accepts the neighbouring step, refuses older ones and refuses a code twice", () => {
    const step = stepAt(at(1111111111));
    const base = { secret, code: "050471", hmac, lastUsedStep: null };
    expect(matchingStep({ ...base, now: at(1111111111 + 30) })).toBe(step);
    expect(matchingStep({ ...base, now: at(1111111111 + 90) })).toBeNull();
    expect(matchingStep({ ...base, now: at(1111111111), lastUsedStep: step })).toBeNull();
    expect(matchingStep({ ...base, now: at(1111111111), code: "05047" })).toBeNull();
  });

  it("encodes base32 and builds the address an authenticator app reads", () => {
    expect(base32Encode(secret)).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    expect(otpauthUri({ secret: "ABC", account: "a@b.c", issuer: "My Shop" })).toBe(
      "otpauth://totp/My%20Shop:a%40b.c?secret=ABC&issuer=My%20Shop&algorithm=SHA1&digits=6&period=30",
    );
    expect(normalizeRecoveryCode("abcd-efgh 2345")).toBe("ABCDEFGH2345");
  });
});
