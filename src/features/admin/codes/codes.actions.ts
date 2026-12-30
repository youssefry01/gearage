"use server";

import { z } from "zod";
import { optionalText, requiredText } from "@/domain/admin-input";
import { staffAction } from "@/server/actions/client";
import { dispatchAfterResponse } from "@/server/services/after-response";
import * as codes from "@/server/services/gift-code-staff.service";
import { refreshCatalog } from "@/server/services/revalidate";

/** Gift card codes and reports about them (ADR 0059). The service writes every one of these down in the activity log. */
export const uploadCodesAction = staffAction("codes")
  .inputSchema(
    z.object({
      productId: z.uuid(),
      batch: requiredText(60),
      text: z.string().min(1, "required").max(200_000, "too_long"),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const done = await codes.uploadCodes(parsedInput, ctx.staff.actor);
    if (done.ok) refreshCatalog();
    return done;
  });

export const showCodeAction = staffAction("codes")
  .inputSchema(z.object({ codeId: z.uuid() }))
  .action(async ({ parsedInput, ctx }) =>
    codes.revealForStaff(parsedInput.codeId, ctx.staff.actor),
  );

export const withdrawCodeAction = staffAction("codes")
  .inputSchema(z.object({ codeId: z.uuid(), reason: requiredText(200) }))
  .action(async ({ parsedInput, ctx }) => {
    await codes.withdrawCode(parsedInput.codeId, parsedInput.reason, ctx.staff.actor);
    refreshCatalog();
    return { ok: true };
  });

const reply = optionalText(1000);
const number = z.number().int().positive();

export const answerProblemAction = staffAction("problems")
  .inputSchema(
    z.discriminatedUnion("action", [
      z.object({ number, action: z.literal("ask_video"), reply }),
      z.object({ number, action: z.literal("replace"), reply }),
      z.object({ number, action: z.literal("reject"), reply: requiredText(1000) }),
    ]),
  )
  .action(async ({ parsedInput: { number: n, ...decision }, ctx }) => {
    const done = await codes.decideProblem(n, decision, ctx.staff.actor);
    dispatchAfterResponse(done.emailIds);
    if (decision.action === "replace") refreshCatalog();
    return { ok: true };
  });

/** Promising money back is a decision for whoever may record refunds. */
export const refundProblemAction = staffAction("refunds")
  .inputSchema(z.object({ number, reply }))
  .action(async ({ parsedInput, ctx }) => {
    const done = await codes.decideProblem(
      parsedInput.number,
      { action: "refund", reply: parsedInput.reply },
      ctx.staff.actor,
    );
    dispatchAfterResponse(done.emailIds);
    return { ok: true };
  });
