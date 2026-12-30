"use server";

import { z } from "zod";
import { requiredText } from "@/domain/admin-input";
import { ANSWER_MAX } from "@/domain/questions";
import { staffAction } from "@/server/actions/client";
import { dispatchAfterResponse } from "@/server/services/after-response";
import { answerQuestion, hideQuestion } from "@/server/services/question.service";
import { refreshProduct } from "@/server/services/revalidate";

/** Answers to shoppers' questions (ADR 0061), by whoever answers their messages. */
export const answerQuestionAction = staffAction("messages")
  .inputSchema(z.object({ id: z.uuid(), answer: requiredText(ANSWER_MAX) }))
  .action(async ({ parsedInput, ctx }) => {
    const done = await answerQuestion(parsedInput.id, parsedInput.answer, ctx.staff.actor);
    dispatchAfterResponse(done.emailIds);
    refreshProduct(done.slug);
    return { ok: true };
  });

export const hideQuestionAction = staffAction("messages")
  .inputSchema(z.object({ id: z.uuid(), hidden: z.boolean() }))
  .action(async ({ parsedInput, ctx }) => {
    const { slug } = await hideQuestion(parsedInput.id, parsedInput.hidden, ctx.staff.actor);
    refreshProduct(slug);
    return { ok: true };
  });
