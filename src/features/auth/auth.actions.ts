"use server";

import { headers } from "next/headers";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyCodeSchema,
} from "@/domain/auth";
import { deviceFromUserAgent } from "@/domain/device";
import { cancelTokenSchema, revertTokenSchema } from "@/domain/email-change";
import { policies } from "@/domain/rate-limit";
import { locales } from "@/i18n/locales";
import { authedAction, publicAction } from "@/server/actions/client";
import { clearPendingEmail, getPendingEmail, setPendingEmail } from "@/server/auth/pending";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { isHuman } from "@/server/security/human-check";
import * as auth from "@/server/services/auth.service";
import * as emailChange from "@/server/services/email-change.service";
import { z } from "zod";

/**
 * The page language travels as an input (validated against the supported locales): `getLocale()` from next-intl reads
 * route params, which a Server Action does not have. It only picks the language of the emails.
 */
const localeSchema = z.enum(locales);

/**
 * The coarse device label of this request ("chrome/windows"), derived here so the raw User-Agent never reaches the
 * service layer or Better Auth, let alone the database (ADR 0025).
 */
async function requestDevice(): Promise<string | null> {
  return deviceFromUserAgent((await headers()).get("user-agent"));
}

export const registerAction = publicAction
  .metadata({ policy: policies.registerIp.name })
  .inputSchema(
    registerSchema.extend({
      locale: localeSchema,
      website: z.string().max(200).optional(),
      human: z.string().max(4096).optional(),
    }),
  )
  .action(async ({ parsedInput: { website, human, ...parsedInput } }) => {
    if (website) {
      // The same answer as always, so a robot learns nothing.
      logger.info("register_robot_dropped");
      await setPendingEmail(parsedInput.email);
      return { status: "check-email" as const };
    }
    if (!(await isHuman(human)))
      throw new AppError("FORBIDDEN", "The bot check failed", { details: { issue: "bot_check" } });
    const result = await auth.register(parsedInput, parsedInput.locale);
    // Same cookie whether or not the address already has an account (no enumeration); see server/auth/pending.ts.
    await setPendingEmail(parsedInput.email);
    return result;
  });

/** The address comes from the signed pending-verification cookie, never from the client (ADR 0024). */
async function pendingEmailOrFail(): Promise<string> {
  const email = await getPendingEmail();
  if (!email) {
    throw new AppError("BAD_REQUEST", "No verification in progress", {
      details: { issue: "verification_expired" },
    });
  }
  return email;
}

export const verifyEmailAction = publicAction
  .metadata({ policy: policies.codeVerifyIp.name })
  .inputSchema(verifyCodeSchema)
  .action(async ({ parsedInput }) => {
    const result = await auth.verifyEmail(await pendingEmailOrFail(), parsedInput.code, {
      device: await requestDevice(),
    });
    await clearPendingEmail();
    return result;
  });

export const resendCodeAction = publicAction
  .metadata({ policy: policies.codeSendIp.name })
  .inputSchema(z.object({ locale: localeSchema }))
  .action(async ({ parsedInput }) =>
    auth.resendCode(await pendingEmailOrFail(), parsedInput.locale),
  );

export const loginAction = publicAction
  .metadata({ policy: policies.loginIp.name })
  .inputSchema(loginSchema.extend({ locale: localeSchema }))
  .action(async ({ parsedInput }) => {
    const result = await auth.login(parsedInput.email, parsedInput.password, parsedInput.locale, {
      device: await requestDevice(),
    });
    // A correct password on an unverified account sends the person to the verify page, which needs the address.
    if (result.status === "unverified") await setPendingEmail(parsedInput.email);
    return result;
  });

export const logoutAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(z.object({}))
  .action(async () => {
    await auth.logout(await headers());
    return { status: "signed-out" as const };
  });

export const forgotPasswordAction = publicAction
  .metadata({ policy: policies.resetRequestIp.name })
  .inputSchema(forgotPasswordSchema.extend({ locale: localeSchema }))
  .action(async ({ parsedInput }) =>
    auth.requestPasswordReset(parsedInput.email, parsedInput.locale),
  );

export const resetPasswordAction = publicAction
  .metadata({ policy: policies.resetConfirmIp.name })
  .inputSchema(resetPasswordSchema.extend({ locale: localeSchema }))
  .action(async ({ parsedInput }) =>
    auth.resetPassword(parsedInput.token, parsedInput.password, {
      locale: parsedInput.locale,
      device: await requestDevice(),
    }),
  );

/**
 * The "cancel" button on the page the notice to the CURRENT address links to. Public on purpose (the mailbox owner may
 * be on another device); the 256-bit token is the credential, and the per-IP policy bounds guessing (ADR 0026).
 */
export const cancelEmailChangeAction = publicAction
  .metadata({ policy: policies.emailChangeCancelIp.name })
  .inputSchema(z.object({ token: cancelTokenSchema }))
  .action(async ({ parsedInput }) => emailChange.cancelEmailChangeByToken(parsedInput.token));

/**
 * The "undo the change" button on the page the notice to the OLD address links to (ADR 0027). Public on purpose (the
 * mailbox owner has no session, and every session of the account is ended by it); gated by the link's token, which is
 * 256 random bits, and by its own per-IP policy.
 */
export const revertEmailChangeAction = publicAction
  .metadata({ policy: policies.emailChangeRevertIp.name })
  .inputSchema(z.object({ token: revertTokenSchema }))
  .action(async ({ parsedInput }) => emailChange.revertEmailChangeByToken(parsedInput.token));
