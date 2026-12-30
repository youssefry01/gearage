import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { codeIdentity } from "@/domain/gift-codes";
import { getEnv, isTestMode, loadCodeKeys } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { deriveKey } from "./keys";

/**
 * Locks gift card codes away (ADR 0059): AES-256-GCM under a key of their own, GIFT_CODE_KEY. It is not AUTH_SECRET on purpose:
 * that one may be changed at any time to sign everyone out, and codes that were paid for must survive it. A copy of the
 * database alone reveals no code. `context` is the row's id, so a value moved to another row does not open.
 *
 * To change the key, add GIFT_CODE_KEY_V2 and set GIFT_CODE_KEY_CURRENT_VERSION=2: new codes use it, old ones still open with the
 * one named in their prefix. Version 0 is development only, derived from AUTH_SECRET.
 */
function keys(): { current: number; all: Map<number, string> } {
  const env = getEnv();
  const all = loadCodeKeys(process.env);
  if (all.has(env.GIFT_CODE_KEY_CURRENT_VERSION))
    return { current: env.GIFT_CODE_KEY_CURRENT_VERSION, all };
  if (env.NODE_ENV === "production" && !isTestMode(env))
    throw new AppError("CONFLICT", "GIFT_CODE_KEY is not set", {
      details: { issue: "code_key_missing" },
    });
  return { current: 0, all: new Map([...all, [0, env.AUTH_SECRET]]) };
}

/** Whether codes can be stored here. The back office says so before anyone pastes a list. */
export function codeKeyReady(): boolean {
  try {
    keys();
    return true;
  } catch {
    return false;
  }
}

export function sealCode(code: string, context: string): string {
  const { current, all } = keys();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", deriveKey("gift-code", "", all.get(current)!), iv);
  cipher.setAAD(Buffer.from(context));
  const body = Buffer.concat([cipher.update(code, "utf8"), cipher.final()]);
  return `v${current}.${Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url")}`;
}

export function openCode(sealed: string, context: string): string {
  const [, version, body] = /^v(\d+)\.(.+)$/.exec(sealed) ?? [];
  const secret = version === undefined ? undefined : keys().all.get(Number(version));
  if (!secret || !body) throw new Error(`No key for a code sealed with version ${version}`);
  const raw = Buffer.from(body, "base64url");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    deriveKey("gift-code", "", secret),
    raw.subarray(0, 12),
  );
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}

/** The same for the same code, so it cannot be uploaded twice, and useless without the key. Always made with the first key. */
export function codeFingerprint(code: string): string {
  const { all } = keys();
  const first = all.get(Math.min(...all.keys()))!;
  return createHmac("sha256", deriveKey("gift-code-fingerprint", "", first))
    .update(codeIdentity(code))
    .digest("hex");
}
