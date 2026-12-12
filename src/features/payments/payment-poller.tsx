"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";

const EVERY_MS = 3_000;
/** About two minutes of gentle checking; after that the page says it is taking longer and stops. */
const MAX_CHECKS = 40;

/**
 * Re-reads the order while the payment-return page waits for the gateway's verified callback (M7a-2, ADR 0037).
 * `router.refresh()` re-runs the server page, which re-reads the order from the database: the browser never decides
 * that a payment happened. It checks only while the tab is visible, stops after about two minutes, and announces in a
 * polite live region, so a screen-reader user hears "still checking" once rather than every three seconds.
 */
export function PaymentPoller() {
  const t = useTranslations("Payment.return");
  const router = useRouter();
  const checks = useRef(0);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      checks.current += 1;
      if (checks.current > MAX_CHECKS) {
        window.clearInterval(id);
        setSlow(true);
        return;
      }
      router.refresh();
    }, EVERY_MS);
    return () => window.clearInterval(id);
  }, [router]);

  return (
    <p
      role="status"
      aria-live="polite"
      className="text-small text-muted-foreground"
      data-testid="payment-poller"
    >
      {slow ? t("slow") : t("checking")}
    </p>
  );
}
