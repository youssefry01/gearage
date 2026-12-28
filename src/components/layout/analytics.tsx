"use client";

import Script from "next/script";
import { useSyncExternalStore } from "react";
import { CONSENT_CHANGE_EVENT, readConsent } from "@/lib/consent";

const subscribe = (changed: () => void) => {
  window.addEventListener(CONSENT_CHANGE_EVENT, changed);
  return () => window.removeEventListener(CONSENT_CHANGE_EVENT, changed);
};

/**
 * Vercel Web Analytics (cookie-free, served from this site), only when the store turned it on AND the visitor allowed
 * statistics. Refusing later stops it at the next page load.
 */
export function Analytics() {
  const allowed = useSyncExternalStore(
    subscribe,
    () => readConsent(document.cookie)?.analytics === true,
    () => false,
  );
  if (process.env.NEXT_PUBLIC_ANALYTICS !== "vercel" || !allowed) return null;
  return <Script src="/_vercel/insights/script.js" strategy="lazyOnload" />;
}
