"use client";

import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { productHref } from "@/domain/catalog";
import type { AlertLocale } from "@/domain/wishlist";
import { patchSaved } from "./saved-client";
import { setStockAlertAction } from "./wishlist.actions";

export type AlertListItem = {
  productId: string;
  slug: string;
  title: string;
  /** "Emailed 12 Dec 2026" for a finished alert; empty while it waits. */
  sentLabel: string | null;
};

/**
 * The person's stock alerts on the notifications page (M8a-2b, ADR 0042): waiting ones with a Cancel button, finished
 * ones as a plain dated line. Cancelling is announced in this list's own live region, which stays on the page while the
 * row disappears.
 */
export function AlertsList({ items }: { items: AlertListItem[] }) {
  const t = useTranslations("Account.notifications");
  const locale = useLocale() as AlertLocale;
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const cancel = async (productId: string) => {
    if (busyId) return;
    setBusyId(productId);
    setMessage("");
    try {
      const res = await setStockAlertAction({ productId, on: false, locale });
      if (res?.data) {
        patchSaved(queryClient, "alerts", productId, false);
        setMessage(t("alertCancelled"));
        router.refresh();
      } else setMessage(t("alertError"));
    } catch {
      setMessage(t("alertError"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {items.length === 0 ? (
        <p data-testid="alerts-empty">{t("alertsEmpty")}</p>
      ) : (
        <ul
          aria-label={t("alertsListLabel")}
          className="divide-border divide-y"
          data-testid="alerts-list"
        >
          {items.map((item) => (
            <li
              key={item.productId}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              data-testid="alert-item"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <Link
                  href={productHref(item.slug)}
                  className="text-link flex min-h-11 items-center font-medium break-words underline underline-offset-4"
                >
                  {item.title}
                </Link>
                <span className="text-small text-muted-foreground">
                  {item.sentLabel === null
                    ? t("alertWaiting")
                    : t("alertSent", { date: item.sentLabel })}
                </span>
              </div>
              {item.sentLabel === null ? (
                <button
                  type="button"
                  onClick={() => void cancel(item.productId)}
                  disabled={busyId !== null}
                  aria-label={t("alertCancelLabel", { title: item.title })}
                  data-testid="alert-cancel"
                  className={buttonStyles({ variant: "secondary" })}
                >
                  {t("alertCancel")}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="text-small text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
