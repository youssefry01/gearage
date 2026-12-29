"use client";

import { useEffect, useRef } from "react";
import { useAccountStateStore } from "@/features/account/account-state-store";
import { usePathname } from "@/i18n/navigation";

/** The name of the site that sent the visitor here, if it says so and is not this one. */
function cameFrom(): string | null {
  try {
    const { host } = new URL(document.referrer);
    return host === window.location.host ? null : host;
  } catch {
    return null;
  }
}

/**
 * Says that a page was opened (ADR 0057): the path and, on arrival, the name of the site before. No cookie, nothing kept
 * on the device. It waits until the header knows who is here, because the owner looking at the store is not a visitor.
 */
export function VisitBeacon() {
  const path = usePathname();
  const status = useAccountStateStore((s) => s.status);
  const admin = useAccountStateStore((s) => s.admin);
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (status === "unknown" || last.current === path) return;
    const arrival = last.current === null;
    last.current = path;
    if (admin) return;
    void fetch("/api/visit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path, referrer: arrival ? cameFrom() : null }),
      keepalive: true,
    }).catch(() => undefined);
  }, [path, status, admin]);
  return null;
}
