"use server";

import { z } from "zod";
import { policies } from "@/domain/rate-limit";
import { reviewIdSchema, saveReviewSchema } from "@/domain/review";
import { authedAction } from "@/server/actions/client";
import { refreshProduct } from "@/server/services/revalidate";
import * as reviews from "@/server/services/review.service";

/**
 * Review Server Actions (ADR 0039). Each is an `authedAction`: the session is proved before any work, the author
 * is the session's account (never a client value), and each declares its rate-limit policy.
 */

const viewerOf = (ctx: { session: { user: { id: string; emailVerified: boolean } } }) => ({
  id: ctx.session.user.id,
  emailVerified: ctx.session.user.emailVerified,
});

export const saveReviewAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(saveReviewSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { productId, ...fields } = parsedInput;
    const saved = await reviews.saveReview(viewerOf(ctx), productId, fields);
    refreshProduct(saved.slug);
    return saved;
  });

export const deleteReviewAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(reviewIdSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { slug } = await reviews.deleteOwnReview(viewerOf(ctx), parsedInput.reviewId);
    refreshProduct(slug);
    return { deleted: true };
  });

export const setHelpfulAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(reviewIdSchema.extend({ on: z.boolean() }))
  .action(async ({ parsedInput, ctx }) =>
    reviews.setHelpful(viewerOf(ctx), parsedInput.reviewId, parsedInput.on),
  );
