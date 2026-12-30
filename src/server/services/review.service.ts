import type { LocalText } from "@/i18n/text";
import { localeOr } from "@/i18n/locales";
import {
  REVIEWS_PAGE_SIZE,
  REVIEW_GUEST,
  detectReviewLanguage,
  reviewerName,
  type RatingDistribution,
  type ReviewFields,
  type ReviewSort,
  type ReviewView,
  type ReviewViewer,
} from "@/domain/review";
import { policies } from "@/domain/rate-limit";
import { AppError } from "@/lib/errors";
import { sharedByProduct } from "@/server/cache/shared";
import * as repo from "@/server/repositories/review.repository";
import { enforceLimit } from "@/server/services/enforce-limit";

/**
 * Reviews (ADR 0039 and 0054). Rules:
 *  - Only a signed-in account with a verified email writes or votes; the author is always the session's account.
 *  - One review per product per account (database unique index). Saving again EDITS it (and says "edited").
 *  - A first review needs a DELIVERED order with the product in it, alone or in a bundle. Someone who already wrote one may
 *    always edit or delete it, also after sending the product back; only the "verified purchase" mark goes.
 *  - A moderator-hidden review stays hidden after its author edits it.
 *  - A vote is one per account per review, never on one's own or a hidden review; voting again is a no-op.
 *  - Every write counts against a per-account budget BEFORE any work. Nothing here logs review text.
 */

type Deps = { now?: () => Date };
const clock = (deps: Deps): Date => (deps.now ?? (() => new Date()))();

export type Viewer = { id: string; emailVerified: boolean } | null;

const productGone = () =>
  new AppError("NOT_FOUND", "Product not found", { details: { issue: "product_not_found" } });
const reviewGone = () =>
  new AppError("NOT_FOUND", "Review not found", { details: { issue: "review_not_found" } });

function requireVerified(viewer: Viewer): asserts viewer is { id: string; emailVerified: true } {
  if (!viewer) throw new AppError("UNAUTHENTICATED", "Please sign in.");
  if (!viewer.emailVerified)
    throw new AppError("FORBIDDEN", "Verify your email first.", {
      details: { issue: "email_unverified" },
    });
}

export type ReviewsPage = {
  reviews: ReviewView[];
  total: number;
  page: number;
  pageCount: number;
  distribution: RatingDistribution;
};

/** The first pages of a product's reviews, as everyone sees them, from the shared cache (ADR 0058). */
export async function getPublicReviews(input: {
  slug: string;
  productId: string;
  sort: ReviewSort;
  page: number;
}): Promise<ReviewsPage> {
  if (input.page > SHARED_PAGES) return getReviewsPage(input);
  const kept = await sharedReviews(input.slug, input.productId, input.sort, input.page);
  // Kept as JSON, which has no dates.
  return {
    ...kept,
    reviews: kept.reviews.map((r) => ({ ...r, createdAt: new Date(r.createdAt) })),
  };
}
const SHARED_PAGES = 5;
const sharedReviews = sharedByProduct(
  "reviews",
  (_slug, productId: string, sort: string, page: number) =>
    getReviewsPage({ productId, sort: sort as ReviewSort, page }),
);

export async function getReviewsPage(input: {
  productId: string;
  sort: ReviewSort;
  page: number;
}): Promise<ReviewsPage> {
  const page = Math.max(1, Math.floor(input.page) || 1);
  const [rows, distribution] = await Promise.all([
    repo.listPublished({
      productId: input.productId,
      sort: input.sort,
      limit: REVIEWS_PAGE_SIZE,
      offset: (page - 1) * REVIEWS_PAGE_SIZE,
    }),
    repo.distribution(input.productId),
  ]);
  const total =
    distribution[1] + distribution[2] + distribution[3] + distribution[4] + distribution[5];
  return {
    reviews: rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      language: localeOr(r.language),
      reviewer: reviewerName(r.firstName, r.lastName),
      verifiedPurchase: r.verifiedPurchase,
      helpfulCount: r.helpfulCount,
      createdAt: r.createdAt,
      edited: r.editedAt !== null,
      status: "PUBLISHED",
    })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / REVIEWS_PAGE_SIZE)),
    distribution,
  };
}

/** Whether this person may write a first review: the product was delivered to them. */
export const mayReview = (productId: string, userId: string) => repo.hasReceived(productId, userId);

/** Everything the reviews of a product show differently for this person. */
export async function getReviewViewer(productId: string, viewer: Viewer): Promise<ReviewViewer> {
  if (!viewer) return REVIEW_GUEST;
  const [own, helpful, received] = await Promise.all([
    repo.findOwn(productId, viewer.id),
    repo.votedReviewIds(productId, viewer.id),
    mayReview(productId, viewer.id),
  ]);
  return {
    kind: !viewer.emailVerified ? "unverified" : own || received ? "buyer" : "visitor",
    own: own && {
      id: own.id,
      rating: own.rating,
      title: own.title,
      body: own.body,
      hidden: own.status === "HIDDEN",
    },
    helpful,
  };
}

/** Creates the viewer's review of the product, or edits it when one exists. */
export async function saveReview(
  viewer: Viewer,
  productId: string,
  fields: ReviewFields,
  deps: Deps = {},
): Promise<{ id: string; created: boolean; slug: string }> {
  requireVerified(viewer);
  await enforceLimit(policies.reviewWriteUser, viewer.id);
  const now = clock(deps);
  const product = await repo.findReviewableProduct(productId);
  if (!product) throw productGone();
  const language = detectReviewLanguage(`${fields.title ?? ""} ${fields.body}`);
  const existing = await repo.findOwn(productId, viewer.id);
  if (existing) {
    await repo.update(existing.id, viewer.id, { ...fields, language, now });
    return { id: existing.id, created: false, slug: product.slug };
  }
  if (!(await repo.hasReceived(productId, viewer.id)))
    throw new AppError("FORBIDDEN", "Only customers who received the product review it.", {
      details: { issue: "purchase_required" },
    });
  try {
    const row = await repo.create({ productId, userId: viewer.id, ...fields, language, now });
    return { id: row.id, created: true, slug: product.slug };
  } catch (err) {
    // A second tab saved at the same moment: the unique index refused the twin. Treat it as an edit.
    if ((err as { code?: string }).code === "P2002") {
      const again = await repo.findOwn(productId, viewer.id);
      if (again) {
        await repo.update(again.id, viewer.id, { ...fields, language, now });
        return { id: again.id, created: false, slug: product.slug };
      }
    }
    throw err;
  }
}

/** Deletes the viewer's own review. Another account's id behaves exactly like a missing one. */
export async function deleteOwnReview(
  viewer: Viewer,
  reviewId: string,
): Promise<{ deleted: true; slug: string }> {
  if (!viewer) throw new AppError("UNAUTHENTICATED", "Please sign in.");
  await enforceLimit(policies.reviewWriteUser, viewer.id);
  const slug = await repo.removeOwn(reviewId, viewer.id);
  if (slug === null) throw reviewGone();
  return { deleted: true, slug };
}

/** Marks a review helpful (`on`) or takes the mark back. Returns the review's new helpful count. */
export async function setHelpful(
  viewer: Viewer,
  reviewId: string,
  on: boolean,
  deps: Deps = {},
): Promise<{ helpfulCount: number; votedHelpful: boolean }> {
  requireVerified(viewer);
  await enforceLimit(policies.reviewVoteUser, viewer.id);
  const review = await repo.findForVote(reviewId);
  if (!review || review.status !== "PUBLISHED") throw reviewGone();
  if (review.userId === viewer.id)
    throw new AppError("FORBIDDEN", "You cannot vote on your own review.", {
      details: { issue: "own_review" },
    });
  if (on) await repo.addVote(reviewId, viewer.id, clock(deps));
  else await repo.removeVote(reviewId, viewer.id);
  return { helpfulCount: await repo.countVotes(reviewId), votedHelpful: on };
}

export type MyReview = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  status: "PUBLISHED" | "HIDDEN";
  createdAt: Date;
  edited: boolean;
  product: { slug: string; title: LocalText; available: boolean };
};

export async function listMyReviews(
  userId: string,
  page: number,
): Promise<{ items: MyReview[]; total: number; pageCount: number; page: number }> {
  const p = Math.max(1, Math.floor(page) || 1);
  const [rows, total] = await Promise.all([
    repo.listByUser(userId, REVIEWS_PAGE_SIZE, (p - 1) * REVIEWS_PAGE_SIZE),
    repo.countByUser(userId),
  ]);
  return {
    items: rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      status: r.status,
      createdAt: r.createdAt,
      edited: r.editedAt !== null,
      product: {
        slug: r.product.slug,
        title: { en: r.product.titleEn, ar: r.product.titleAr },
        available: r.product.status === "ACTIVE" && r.product.deletedAt === null,
      },
    })),
    total,
    page: p,
    pageCount: Math.max(1, Math.ceil(total / REVIEWS_PAGE_SIZE)),
  };
}
