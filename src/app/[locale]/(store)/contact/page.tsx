import { textIn } from "@/i18n/text";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { routes } from "@/config/routes";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { ContactForm } from "@/features/content/forms";
import { CONTACT_TOPICS } from "@/domain/store-content";
import { getSession } from "@/server/auth/session";
import { getContactSettings } from "@/server/services/store-settings.service";

export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Contact" });
  return pageMetadata(locale, { path: routes.contact, title: t("title"), description: t("intro") });
}

export default async function ContactPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const [session, contact, query, t] = await Promise.all([
    getSession(),
    getContactSettings(),
    searchParams,
    getTranslations({ locale, namespace: "Contact" }),
  ]);
  const crumbs = await getTranslations({ locale, namespace: "Breadcrumb" });
  const address = textIn(contact.address, locale);
  const reachable = contact.phone || contact.whatsapp || contact.email || address;
  const row = "flex min-h-11 flex-col justify-center";
  const link =
    "text-link hover:text-link-hover inline-flex min-h-11 min-w-11 items-center font-semibold underline underline-offset-4";
  const order =
    typeof query.order === "string" && /^\d{1,10}$/.test(query.order) ? query.order : "";
  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-6 py-8 sm:py-12"
    >
      <Breadcrumbs
        items={[{ label: crumbs("home"), href: "/" }, { label: t("title") }]}
        currentPath={routes.contact}
      />
      <header className="flex max-w-prose flex-col gap-2">
        <h1 className="text-title font-semibold text-balance">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
      </header>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <ContactForm
          initial={{
            name: session ? `${session.user.firstName} ${session.user.lastName}`.trim() : "",
            email: session?.user.email ?? "",
            order,
            topic: CONTACT_TOPICS.find((x) => x === query.topic) ?? (order ? "ORDER" : ""),
          }}
        />
        {reachable ? (
          <aside className="border-border bg-card rounded-panel flex flex-col gap-4 border p-5">
            <h2 className="font-semibold">{t("other")}</h2>
            <dl className="flex flex-col gap-3">
              {contact.phone ? (
                <div className={row}>
                  <dt className="text-small text-muted-foreground">{t("phone")}</dt>
                  <dd>
                    <a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`} className={link}>
                      <bdi dir="ltr">{contact.phone}</bdi>
                    </a>
                  </dd>
                </div>
              ) : null}
              {contact.whatsapp ? (
                <div className={row}>
                  <dt className="text-small text-muted-foreground">{t("whatsapp")}</dt>
                  <dd>
                    <a
                      href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`}
                      rel="noopener noreferrer"
                      className={link}
                    >
                      <bdi dir="ltr">{contact.whatsapp}</bdi>
                    </a>
                  </dd>
                </div>
              ) : null}
              {contact.email ? (
                <div className={row}>
                  <dt className="text-small text-muted-foreground">{t("email")}</dt>
                  <dd>
                    <a href={`mailto:${contact.email}`} className={`${link} break-all`}>
                      <bdi dir="ltr">{contact.email}</bdi>
                    </a>
                  </dd>
                </div>
              ) : null}
              {address ? (
                <div className={row}>
                  <dt className="text-small text-muted-foreground">{t("address")}</dt>
                  <dd>{address}</dd>
                </div>
              ) : null}
            </dl>
          </aside>
        ) : null}
      </div>
    </main>
  );
}
