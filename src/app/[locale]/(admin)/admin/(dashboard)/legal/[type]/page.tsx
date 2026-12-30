import { directionOf } from "@/i18n/locales";
import { columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { notFound } from "next/navigation";
import { diffLines } from "@/domain/markdown";
import { LEGAL_TYPES, MATERIAL_NOTICE_DAYS, utcToCairo } from "@/domain/store-content";
import { LegalEditor } from "@/features/admin/store/forms";
import { Badge, Card, PageHeader } from "@/features/admin/ui/kit";
import { Markdown } from "@/features/content/markdown";
import { formatDate } from "@/lib/format-datetime";
import { fillLegal, getLegalAdmin } from "@/server/services/legal.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; type: string }> };

export default async function LegalDocumentPage({ params }: Props) {
  const { locale: raw, type: slug } = await params;
  const { locale } = await requireStaff(raw, "legal", adminRoutes.legalDocument(slug));
  const type = LEGAL_TYPES.find((x) => x.toLowerCase() === slug);
  if (!type) notFound();
  const now = new Date();
  const { draft, published, live, start } = await getLegalAdmin(type, now);
  const t = await getTranslations({ locale, namespace: "Admin.legal" });
  const changes =
    draft && published[0]
      ? {
          en: diffLines(published[0].bodyEn, draft.bodyEn),
          ar: diffLines(published[0].bodyAr, draft.bodyAr),
        }
      : null;
  return (
    <>
      <PageHeader
        title={t(`types.${type}`)}
        description={
          live
            ? t("liveSince", {
                version: live.version!,
                date: formatDate(live.effectiveAt!, locale),
              })
            : t("notPublished")
        }
      />
      <Card title={t("edit")}>
        <LegalEditor
          key={draft?.updatedAt.toISOString() ?? "start"}
          type={type}
          hasDraft={!!draft}
          first={published.length === 0}
          minDate={utcToCairo(
            new Date(
              now.getTime() + (draft?.material ? MATERIAL_NOTICE_DAYS * 86_400_000 + 3_600_000 : 0),
            ),
          )}
          value={{
            bodyEn: start.bodyEn,
            bodyAr: start.bodyAr,
            summaryEn: draft?.summaryEn ?? "",
            summaryAr: draft?.summaryAr ?? "",
            material: draft?.material ?? false,
          }}
        />
      </Card>
      {changes ? (
        <Card title={t("changes")}>
          {(["en", "ar"] as const).map((l) => (
            <div
              key={l}
              dir={directionOf(l)}
              lang={l}
              className="bg-muted rounded-control text-small max-h-96 overflow-auto p-3"
              tabIndex={0}
              role="region"
              aria-label={`${t("changes")} ${l}`}
            >
              {changes[l]
                .filter((x) => x.kind !== "same" || x.text.startsWith("#"))
                .map((x, i) => (
                  <p
                    key={i}
                    className={
                      x.kind === "added"
                        ? "text-success"
                        : x.kind === "removed"
                          ? "text-danger line-through"
                          : "text-muted-foreground"
                    }
                  >
                    {x.kind === "added" ? "+ " : x.kind === "removed" ? "\u2212 " : ""}
                    {x.text || "\u00a0"}
                  </p>
                ))}
            </div>
          ))}
        </Card>
      ) : null}
      {draft ? (
        <Card title={t("preview")}>
          <Markdown source={fillLegal(columnIn(draft, "body", locale), locale)} />
        </Card>
      ) : null}
      {published.length > 0 ? (
        <Card title={t("versions")}>
          <ul className="divide-border divide-y">
            {published.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="font-semibold">{t("version", { version: v.version! })}</span>
                {v.id === live?.id ? <Badge tone="good">{t("inForce")}</Badge> : null}
                {v.material ? <Badge>{t("materialShort")}</Badge> : null}
                <span className="text-small text-muted-foreground flex-1">
                  {formatDate(v.effectiveAt!, locale)} ·{" "}
                  <bdi>{v.publishedBy?.replace(/ <.*$/, "")}</bdi> ·{" "}
                  {t("accepted", { count: v._count.acceptances })}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </>
  );
}
