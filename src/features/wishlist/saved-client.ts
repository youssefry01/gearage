"use client";

import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { EMPTY_SAVED, parseSavedState, type SavedState } from "@/domain/wishlist";
import { useAccountStateStore } from "@/features/account/account-state-store";

/**
 * What the signed-in person has saved, as product ids (M8a-2b, ADR 0042). The product and listing pages are static and
 * cached for everyone, so hearts and alert buttons are marked here, after load, from /api/account/saved: one request per
 * page however many cards it shows (TanStack Query shares it). A guest never asks.
 */
export const savedKeys = { all: ["saved"] as const };

export async function fetchSaved(): Promise<SavedState> {
  const res = await fetch("/api/account/saved", { cache: "no-store", credentials: "same-origin" });
  if (!res.ok) throw new Error("saved_failed");
  // The API wraps every answer as { ok, data } (src/lib/api-response.ts).
  const body = (await res.json()) as { data?: unknown };
  const state = parseSavedState(body.data);
  if (!state) throw new Error("saved_bad_shape");
  return state;
}

/** The ids now (from the cache or one request), for a click handler that must not act on a stale guess. */
export function ensureSaved(queryClient: QueryClient): Promise<SavedState> {
  return queryClient.ensureQueryData({
    queryKey: savedKeys.all,
    queryFn: fetchSaved,
    revalidateIfStale: false,
  });
}

export function useSaved(): {
  signedIn: boolean;
  wishlist: ReadonlySet<string>;
  alerts: ReadonlySet<string>;
} {
  const status = useAccountStateStore((s) => s.status);
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: savedKeys.all,
    queryFn: fetchSaved,
    enabled: status === "signed-in",
    staleTime: 5 * 60_000,
    retry: 1,
  });
  // Signing out (or finding out the session ended) must not leave one person's list where the next person can see it.
  useEffect(() => {
    if (status === "signed-out") queryClient.removeQueries({ queryKey: savedKeys.all });
  }, [status, queryClient]);
  const state = status === "signed-in" && data ? data : EMPTY_SAVED;
  return {
    signedIn: status === "signed-in",
    wishlist: new Set(state.wishlist),
    alerts: new Set(state.alerts),
  };
}

/** Marks one product saved or not in the cache, immediately (the caller reverts it if the server refuses). */
export function patchSaved(
  queryClient: QueryClient,
  list: "wishlist" | "alerts",
  productId: string,
  on: boolean,
): void {
  queryClient.setQueryData<SavedState>(savedKeys.all, (old) => {
    const base = old ?? { ...EMPTY_SAVED, signedIn: true };
    const rest = base[list].filter((id) => id !== productId);
    return { ...base, [list]: on ? [productId, ...rest] : rest };
  });
}
