"use client";

import { useCallback } from "react";
import { routes } from "@/config/routes";
import { usePathname, useRouter } from "@/i18n/navigation";

/** Sends a signed-out visitor to sign in and back to the page they were on (path and query, locale-less). */
export function useSignInRedirect(): () => void {
  const router = useRouter();
  const pathname = usePathname();
  return useCallback(() => {
    const here = `${pathname}${window.location.search}`;
    router.push(`${routes.login}?next=${encodeURIComponent(here)}`);
  }, [router, pathname]);
}
