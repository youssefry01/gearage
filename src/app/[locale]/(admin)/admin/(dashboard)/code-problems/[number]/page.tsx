import { columnIn } from "@/i18n/text";
import { ExternalLink } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/ui/button";
import { adminRoutes } from "@/config/admin-routes";
import { formatPrice } from "@/domain/money";
import { can } from "@/domain/staff";
import { CodeActions, ProblemActions } from "@/features/admin/codes/code-forms";
import { requireStaff } from "@/features/admin/require-staff";
import { PROBLEM_TONE } from "@/features/admin/tones";
import { Badge, Card, Facts, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/lib/format-datetime";
import { getProblem } from "@/server/services/gift-code-staff.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; number: string }> };

/** One report with everything a fair decision needs: what was sold, when it was opened, and the recording. */
export default async function CodeProblemPage({ params }: Props) {
  const { locale: raw, number } = await params;
  const { locale, role } = await requireStaff(
    raw,
    "problems",
    adminRoutes.problem(Number(number) || 0),
  );
  const p = await getProblem(Number(number));
  if (!p) notFound();
  const [t, g] = await Promise.all([
    getTranslations({ locale, namespace: "Admin.problems" }),
    getTranslations({ locale, namespace: "GiftCards" }),
  ]);
  const time = (d: Date | null) => (d ? formatDateTime(d, locale) : t("never"));
  const paid = formatPrice(p.paid, locale);
  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {t("report", { number: p.number })}{" "}
            <Badge tone={PROBLEM_TONE[p.status]}>{t(`statuses.${p.status}`)}</Badge>
          </span>
        }
        description={time(p.createdAt)}
        actions={
          <a
            href={`mailto:${p.order.customerEmail}?subject=${encodeURIComponent(g("problem.mailSubject", { number: p.number }))}`}
            className={buttonStyles({ variant: "secondary" })}
          >
            {t("write")}
          </a>
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card title={g(`reasons.${p.reason}`)}>
            <p className="whitespace-pre-wrap" dir="auto">
              {p.details}
            </p>
            {p.videoUrl ? (
              <div className="flex flex-col items-start gap-1">
                <a
                  href={p.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className={buttonStyles({ variant: "secondary" })}
                >
                  {t("watch")}
                  <ExternalLink aria-hidden className="size-4" />
                </a>
                <p className="text-small text-muted-foreground">
                  {t("linkNote")}{" "}
                  <bdi dir="ltr" className="break-all">
                    {p.videoUrl}
                  </bdi>
                </p>
              </div>
            ) : (
              <p className="text-small text-warning font-medium">{t("noVideo")}</p>
            )}
          </Card>
          <Card title={t("facts")}>
            <Facts
              rows={[
                {
                  key: "p",
                  label: t("card"),
                  value: (
                    <Link href={adminRoutes.product(p.code.product.id)} className={rowLink}>
                      <bdi>{columnIn(p.code.product, "title", locale)}</bdi>
                    </Link>
                  ),
                },
                { key: "r", label: t("reference"), value: <bdi>{p.code.reference}</bdi> },
                { key: "m", label: t("paid"), value: paid },
                { key: "s", label: t("soldOn"), value: time(p.code.soldAt) },
                { key: "f", label: t("openedOn"), value: time(p.code.firstViewedAt) },
                { key: "v", label: t("views"), value: p.code.viewCount },
                ...(p.replacement
                  ? [
                      {
                        key: "x",
                        label: t("replacedBy"),
                        value: <bdi>{p.replacement.reference}</bdi>,
                      },
                    ]
                  : []),
              ]}
            />
            {can(role, "codes") ? (
              <CodeActions id={p.code.id} reference={p.code.reference} free={false} />
            ) : null}
          </Card>
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <Card title={t("decide")}>
            {p.open ? (
              <ProblemActions
                key={p.status}
                number={p.number}
                freeCodes={p.freeCodes}
                refund={paid}
                canRefund={can(role, "refunds")}
              />
            ) : (
              <p className="text-small text-muted-foreground">
                {t("closedOn", { date: time(p.closedAt) })}
              </p>
            )}
            {p.reply ? (
              <blockquote className="border-border text-small border-s-2 ps-3">
                <p className="text-muted-foreground">{t("lastReply")}</p>
                <p className="whitespace-pre-wrap" dir="auto">
                  {p.reply}
                </p>
              </blockquote>
            ) : null}
          </Card>
          <Card title={t("buyer")}>
            <div className="text-small flex flex-col gap-1">
              <p className="text-base font-semibold">
                <bdi>{p.order.customerName}</bdi>
              </p>
              <bdi dir="ltr" className="break-all">
                {p.order.customerEmail}
              </bdi>
              <Link href={adminRoutes.order(p.order.number)} className={rowLink}>
                {t("openOrder", { number: p.order.number })}
              </Link>
              {p.order.userId ? (
                <Link href={adminRoutes.customer(p.order.userId)} className={rowLink}>
                  {t("openCustomer")}
                </Link>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
