"use server";

import { z } from "zod";
import { askSchema } from "@/domain/questions";
import { policies } from "@/domain/rate-limit";
import { locales } from "@/i18n/locales";
import { authedAction } from "@/server/actions/client";
import { dispatchAfterResponse } from "@/server/services/after-response";
import { askQuestion } from "@/server/services/question.service";

/** Asks the store about a product (ADR 0061). The asker is the session's account; the page's language is the answer's. */
export const askQuestionAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(askSchema.extend({ locale: z.enum(locales) }))
  .action(async ({ parsedInput, ctx }) => {
    const { id, emailVerified } = ctx.session.user;
    const { locale, ...question } = parsedInput;
    const done = await askQuestion({ id, emailVerified }, question, locale);
    dispatchAfterResponse(done.emailIds);
    return { asked: true };
  });
