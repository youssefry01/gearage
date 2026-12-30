"use server";

import { locales } from "@/i18n/locales";
import { z } from "zod";
import { policies } from "@/domain/rate-limit";
import { contactSchema } from "@/domain/store-content";
import { authedAction, publicAction } from "@/server/actions/client";
import * as contact from "@/server/services/contact.service";
import { recordAcceptance } from "@/server/services/legal.service";

export const sendContactAction = publicAction
  .metadata({ policy: policies.contactIp.name })
  .inputSchema(contactSchema)
  .action(({ parsedInput }) => contact.sendContactMessage(parsedInput));

export const subscribeAction = publicAction
  .metadata({ policy: policies.newsletterIp.name })
  .inputSchema(
    z.object({
      email: z.string().trim().max(254, "email").pipe(z.email("email")),
      locale: z.enum(locales),
    }),
  )
  .action(async ({ parsedInput: i }) => {
    await contact.subscribe(i.email, i.locale);
    return { ok: true };
  });

export const newsletterTokenAction = publicAction
  .metadata({ policy: policies.newsletterIp.name })
  .inputSchema(
    z.object({ token: z.string().min(10).max(100), action: z.enum(["confirm", "unsubscribe"]) }),
  )
  .action(async ({ parsedInput: i }) => {
    await contact.useNewsletterToken(i.token, i.action);
    return { ok: true };
  });

export const acceptTermsAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(z.object({ accepted: z.literal(true) }))
  .action(async ({ ctx }) => {
    await recordAcceptance(ctx.session.user.id, "PROMPT");
    return { ok: true };
  });
