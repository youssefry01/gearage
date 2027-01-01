"use server";

import { z } from "zod";
import { policies } from "@/domain/rate-limit";
import { authedAction } from "@/server/actions/client";
import * as staff from "@/server/services/staff.service";

// The two steps before the admin area opens. They need a session and a staff role (checked in the service), but not a
// verified second step: that is what they provide. The last two ask for a fresh code themselves.
const typed = z.string().trim().min(6, "wrong_code").max(40, "wrong_code");
const code = z.object({ code: typed });

export const confirmAuthenticatorAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(code)
  .action(({ parsedInput, ctx }) => staff.confirmEnrollment(ctx.session, parsedInput.code));

export const verifyStaffCodeAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(code)
  .action(({ parsedInput, ctx }) => staff.verifyStaffCode(ctx.session, parsedInput.code));

export const renewRecoveryCodesAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(code)
  .action(({ parsedInput, ctx }) => staff.renewRecoveryCodes(ctx.session, parsedInput.code));

export const replaceAuthenticatorAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(
    z.object({
      code: typed,
      newCode: z
        .string()
        .trim()
        .regex(/^\d{6}$/, "wrong_new_code"),
      sealed: z.string().max(300),
    }),
  )
  .action(({ parsedInput, ctx }) => staff.replaceAuthenticator(ctx.session, parsedInput));
