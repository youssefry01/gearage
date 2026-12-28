"use server";

import { z } from "zod";
import { policies } from "@/domain/rate-limit";
import { authedAction } from "@/server/actions/client";
import * as staff from "@/server/services/staff.service";

// The two steps before the admin area opens. They need a session and a staff role (checked in the service), but not a
// verified second step: that is what they provide.
const code = z.object({ code: z.string().trim().min(6, "wrong_code").max(40, "wrong_code") });

export const confirmAuthenticatorAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(code)
  .action(({ parsedInput, ctx }) => staff.confirmEnrollment(ctx.session, parsedInput.code));

export const verifyStaffCodeAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(code)
  .action(({ parsedInput, ctx }) => staff.verifyStaffCode(ctx.session, parsedInput.code));
