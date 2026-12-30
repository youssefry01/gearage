import { columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { PageLinks } from "@/components/layout/page-links";
import { productHref } from "@/domain/catalog";
import { ReviewButton } from "@/features/admin/store/forms";
import { pageHref, ViewTabs } from "@/features/admin/ui/filters";
import { Badge, EmptyState, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { Stars } from "@/features/reviews/stars";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format-datetime";
import type { RawQuery } from "@/server/services/admin-order.service";
import { listReviews } from "@/server/services/admin-people.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

export default async function ReviewsPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "reviews", adminRoutes.reviews);
  const { rows, total, page, pages, status } = await listReviews(await searchParams);
  const t = await getTranslations({ locale, namespace: "Admin.reviews" });
  const c = await getTranslations({ locale, namespace: "Admin.common" });
  return (
    <>
      <PageHeader
        title={t("title")}
        description={c("results", { count: total })}
        actions={
          <ViewTabs
            label={t("title")}
            items={[
              { href: adminRoutes.reviews, label: c("all"), active: !status },
              {
                href: `${adminRoutes.reviews}?status=HIDDEN`,
                label: c("hidden"),
                active: status === "HIDDEN",
              },
            ]}
          />
        }
      />
      {rows.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <li
              key={r.id}
              className="border-border bg-card rounded-panel flex flex-wrap items-start gap-4 border p-4"
              data-testid="admin-review"
            >
              <div className="flex min-w-0 flex-1 basis-72 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Stars value={r.rating} />
                  <span className="sr-only">{t("stars", { count: r.rating })}</span>
                  {r.status === "HIDDEN" ? <Badge tone="warn">{c("hidden")}</Badge> : null}
                </div>
                {r.title ? (
                  <p className="font-semibold" dir="auto">
                    {r.title}
                  </p>
                ) : null}
                <p className="whitespace-pre-wrap" dir="auto">
                  {r.body}
                </p>
                <p className="text-small text-muted-foreground">
                  <Link href={adminRoutes.customer(r.user.id)} className={rowLink}>
                    <bdi>
                      {r.user.firstName} {r.user.lastName}
                    </bdi>
                  </Link>{" "}
                  · {formatDate(r.createdAt, locale)} ·{" "}
                  <Link href={productHref(r.product.slug)} className={rowLink}>
                    <bdi>{columnIn(r.product, "title", locale)}</bdi>
                  </Link>
                </p>
              </div>
              <ReviewButton id={r.id} hidden={r.status === "HIDDEN"} />
            </li>
          ))}
        </ul>
      )}
      <PageLinks
        page={page}
        pages={pages}
        href={pageHref(adminRoutes.reviews, { status })}
        nofollow
      />
    </>
  );
}
