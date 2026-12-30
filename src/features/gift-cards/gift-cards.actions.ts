"use server";

import { z } from "zod";
import { reportProblemSchema } from "@/domain/gift-codes";
import { policies } from "@/domain/rate-limit";
import { authedAction } from "@/server/actions/client";
import { reportProblem, revealCode } from "@/server/services/gift-code.service";

/**
 * What a buyer does with the codes of their order (ADR 0059). Each is an `authedAction`: the buyer is the session's account, never
 * a value from the browser, so another person's code is "not found" like one that does not exist.
 */
export const revealCodeAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(z.strictObject({ codeId: z.uuid() }))
  .action(async ({ parsedInput, ctx }) => revealCode(ctx.session.user.id, parsedInput.codeId));

export const reportProblemAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(reportProblemSchema)
  .action(async ({ parsedInput, ctx }) => reportProblem(ctx.session.user.id, parsedInput));
