import { getTranslations } from "next-intl/server";
import { PageLinks } from "@/components/layout/page-links";
import { adminRoutes } from "@/config/admin-routes";
import { productHref } from "@/domain/catalog";
import { AnswerForm } from "@/features/admin/questions/answer-form";
import { requireStaff } from "@/features/admin/require-staff";
import { pageHref, ViewTabs } from "@/features/admin/ui/filters";
import { Badge, EmptyState, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { columnIn } from "@/i18n/text";
import { formatDate } from "@/lib/format-datetime";
import type { RawQuery } from "@/server/services/admin-order.service";
import { listQuestions } from "@/server/services/question.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

/** Shoppers' questions about products, the oldest one without an answer first (ADR 0061). */
export default async function QuestionsPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "messages", adminRoutes.questions);
  const { rows, total, page, pages, waiting } = await listQuestions(await searchParams);
  const [t, c] = await Promise.all([
    getTranslations({ locale, namespace: "Admin.questions" }),
    getTranslations({ locale, namespace: "Admin.common" }),
  ]);
  return (
    <>
      <PageHeader
        title={t("title")}
        description={c("results", { count: total })}
        actions={
          <ViewTabs
            label={t("title")}
            items={[
              { href: adminRoutes.questions, label: t("waiting"), active: waiting },
              { href: `${adminRoutes.questions}?view=all`, label: c("all"), active: !waiting },
            ]}
          />
        }
      />
      {rows.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((q) => (
            <li
              key={q.id}
              className="border-border bg-card rounded-panel flex flex-col gap-3 border p-4 sm:p-5"
              data-testid="admin-question"
            >
              <div className="flex flex-col gap-1">
                <p className="font-semibold" dir="auto">
                  {q.question}
                </p>
                <p className="text-small text-muted-foreground">
                  <Link href={adminRoutes.customer(q.user.id)} className={rowLink}>
                    <bdi>
                      {q.user.firstName} {q.user.lastName}
                    </bdi>
                  </Link>{" "}
                  · {formatDate(q.createdAt, locale)} ·{" "}
                  <Link href={productHref(q.product.slug)} className={rowLink}>
                    <bdi>{columnIn(q.product, "title", locale)}</bdi>
                  </Link>{" "}
                  {q.hidden ? <Badge tone="warn">{c("hidden")}</Badge> : null}
                </p>
              </div>
              <AnswerForm
                key={`${q.answer}${q.hidden}`}
                id={q.id}
                answer={q.answer}
                hidden={q.hidden}
              />
            </li>
          ))}
        </ul>
      )}
      <PageLinks
        page={page}
        pages={pages}
        href={pageHref(adminRoutes.questions, { view: waiting ? undefined : "all" })}
        nofollow
      />
    </>
  );
}
