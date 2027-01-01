"use client";

import { useTranslations } from "next-intl";

/** What a code app needs: a square to scan, or the key to type. */
export function SetupCode({ secret, qr }: { secret: string; qr: string }) {
  const t = useTranslations("Admin.twoStep");
  return (
    <>
      {/* A generated data: image of the setup address; it never leaves this page. White behind it so every phone can read it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qr}
        alt={t("qrAlt")}
        width={208}
        height={208}
        className="rounded-control self-center bg-white p-2"
      />
      <details className="text-small">
        <summary className="text-link hover:text-link-hover min-h-11 content-center font-semibold">
          {t("manual")}
        </summary>
        <p
          dir="ltr"
          translate="no"
          className="bg-muted rounded-control p-3 font-mono break-all"
          data-testid="staff-secret"
        >
          {secret}
        </p>
      </details>
    </>
  );
}
