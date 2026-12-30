import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { codeKeyReady } from "@/server/security/code-box";
import { codeCounts, listCodes } from "@/server/services/gift-code-staff.service";
import { Card, Facts, rowLink } from "../ui/kit";
import { UploadForm } from "./code-forms";
import { CodeTable } from "./code-table";

const SHOWN = 10;

/** The codes of one gift card, on its product page: how many are left, more of them, and the newest ones. */
export async function CodesCard({ productId, locale }: { productId: string; locale: Locale }) {
  const [[counts], list, t] = await Promise.all([
    codeCounts(productId),
    listCodes({}, productId),
    getTranslations({ locale, namespace: "Admin.codes" }),
  ]);
  return (
    <div id="codes" className="flex scroll-mt-24 flex-col gap-6">
      <Card title={t("upload")} data-testid="codes-card">
        <Facts
          rows={[
            {
              key: "f",
              label: t("statuses.AVAILABLE"),
              value: <span data-testid="codes-free">{counts?.free ?? 0}</span>,
              strong: true,
            },
            { key: "s", label: t("statuses.SOLD"), value: counts?.sold ?? 0 },
            { key: "w", label: t("statuses.WITHDRAWN"), value: counts?.withdrawn ?? 0 },
          ]}
        />
        {codeKeyReady() ? (
          <UploadForm productId={productId} today={new Date().toISOString().slice(0, 10)} />
        ) : (
          <p role="status" className="border-warning text-warning rounded-control border p-3">
            {t("keyMissing")}
          </p>
        )}
      </Card>
      {list.rows.length > 0 ? (
        <>
          <CodeTable rows={list.rows.slice(0, SHOWN)} locale={locale} withProduct={false} />
          <Link href={`${adminRoutes.codes}?product=${productId}`} className={rowLink}>
            {t("all")}
          </Link>
        </>
      ) : null}
    </div>
  );
}
