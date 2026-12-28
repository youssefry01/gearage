"use client";

import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button";
import { accountRoutes } from "@/config/routes";
import { useAccountStateStore } from "@/features/account/account-state-store";
import { Link, usePathname } from "@/i18n/navigation";

/** On every store page while a new version of the terms or the privacy policy waits for the signed-in person's agreement. */
export function TermsNotice() {
  const t = useTranslations("Legal");
  const waiting = useAccountStateStore((s) => s.terms);
  const path = usePathname();
  if (!waiting || path === accountRoutes.termsUpdate) return null;
  return (
    <section
      aria-label={t("updateTitle")}
      className="border-border bg-card border-b"
      data-testid="terms-notice"
    >
      <div className="max-w-page px-gutter mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <p className="min-w-0 flex-1 basis-60">{t("notice")}</p>
        <Link href={accountRoutes.termsUpdate} className={buttonStyles()}>
          {t("noticeAction")}
        </Link>
      </div>
    </section>
  );
}
