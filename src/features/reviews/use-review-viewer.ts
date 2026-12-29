"use client";

import { useQuery } from "@tanstack/react-query";
import { REVIEW_GUEST, type ReviewViewer } from "@/domain/review";
import { useAccountStateStore } from "@/features/account/account-state-store";

export const reviewViewerKey = (productId: string) => ["review-viewer", productId] as const;

/**
 * Who is looking at the reviews of this product; undefined until that is known. Nobody signed in: no request. Otherwise
 * one, shared by the panel and every "helpful" button. When it fails, the person is treated as signed out: reading
 * always works.
 */
export function useReviewViewer(productId: string): ReviewViewer | undefined {
  const status = useAccountStateStore((s) => s.status);
  const { data, isError } = useQuery({
    queryKey: [...reviewViewerKey(productId), status],
    enabled: status === "signed-in",
    queryFn: async (): Promise<ReviewViewer> => {
      const res = await fetch(`/api/reviews/viewer?product=${productId}`, { cache: "no-store" });
      const body = (await res.json()) as { ok: boolean; data?: ReviewViewer };
      if (!body.ok || !body.data) throw new Error("no answer");
      return body.data;
    },
  });
  return status === "signed-out" || isError ? REVIEW_GUEST : data;
}
