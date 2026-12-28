import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { routes } from "@/config/routes";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { connection } from "next/server";
import { governorateName } from "@/domain/egypt-governorates";
import { DAYS, isOpenAt } from "@/domain/store-content";
import { BranchMap } from "@/features/content/branch-map";
import { serializeJsonLd } from "@/lib/json-ld";
import { storeName } from "@/config/brand";
import { listPublicBranches } from "@/server/services/content.service";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Branches" });
  return pageMetadata(locale, {
    path: routes.branches,
    title: t("title"),
    description: t("intro"),
  });
}

const SCHEMA_DAY = {
  sat: "Saturday",
  sun: "Sunday",
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
} as const;

export default async function BranchesPage({ params }: Props) {
  await connection(); // "open now" is true only at the moment it is asked
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const list = await listPublicBranches();
  const now = new Date();
  const t = await getTranslations({ locale, namespace: "Branches" });
  const crumbs = await getTranslations({ locale, namespace: "Breadcrumb" });
  const time = new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    numberingSystem: "latn",
    timeZone: "UTC",
  });
  const clock = (x: string) => time.format(new Date(`2000-01-01T${x}:00Z`));
  const name = (b: (typeof list)[number]) => (locale === "ar" ? b.nameAr : b.nameEn);
  const address = (b: (typeof list)[number]) => (locale === "ar" ? b.addressAr : b.addressEn);
  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-8 py-8 sm:py-12"
    >
      <Breadcrumbs
        items={[{ label: crumbs("home"), href: "/" }, { label: t("title") }]}
        currentPath={routes.branches}
      />
      <header className="flex max-w-prose flex-col gap-2">
        <h1 className="text-title font-bold text-balance">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
      </header>
      {list.length === 0 ? (
        <p className="border-border rounded-panel border border-dashed p-8 text-center">
          {t("none")}
        </p>
      ) : (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: serializeJsonLd(
                list.map((b) => ({
                  "@context": "https://schema.org",
                  "@type": "ComputerStore",
                  name: `${storeName(locale)} – ${name(b)}`,
                  address: {
                    "@type": "PostalAddress",
                    streetAddress: address(b),
                    addressRegion: governorateName(b.governorate, locale),
                    addressCountry: "EG",
                  },
                  geo: { "@type": "GeoCoordinates", latitude: b.latitude, longitude: b.longitude },
                  ...(b.phone ? { telephone: b.phone } : {}),
                  openingHoursSpecification: b.hours.flatMap((h, i) =>
                    h
                      ? [
                          {
                            "@type": "OpeningHoursSpecification",
                            dayOfWeek: SCHEMA_DAY[DAYS[i]!],
                            opens: h.open,
                            closes: h.close,
                          },
                        ]
                      : [],
                  ),
                })),
              ),
            }}
          />
          <div className="grid gap-6 lg:grid-cols-2">
            <ul className="flex flex-col gap-4">
              {list.map((b) => {
                const open = isOpenAt(b.hours, now);
                return (
                  <li
                    key={b.id}
                    className="border-border bg-card rounded-panel flex flex-col gap-3 border p-5"
                    data-testid="branch"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-bold">{name(b)}</h2>
                      <span
                        className={`text-small rounded-full border px-2.5 py-0.5 font-semibold ${open ? "border-success text-success" : "border-input text-muted-foreground"}`}
                      >
                        {t(open ? "open" : "closedNow")}
                      </span>
                    </div>
                    <p>{address(b)}</p>
                    <div className="flex flex-wrap gap-x-5">
                      {b.phone ? (
                        <a
                          href={`tel:${b.phone.replace(/[^+\d]/g, "")}`}
                          className="text-link hover:text-link-hover inline-flex min-h-11 items-center font-semibold"
                        >
                          <bdi dir="ltr">{b.phone}</bdi>
                        </a>
                      ) : null}
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}`}
                        rel="noopener noreferrer"
                        className="text-link hover:text-link-hover inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
                      >
                        {t("directions")}
                        <span className="sr-only">: {name(b)}</span>
                      </a>
                    </div>
                    <details>
                      <summary className="hover:text-link min-h-11 content-center font-semibold">
                        {t("hours")}
                      </summary>
                      <dl className="text-small grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">
                        {DAYS.map((d, i) => {
                          const h = b.hours[i];
                          return (
                            <div key={d} className="contents">
                              <dt>{t(`days.${d}`)}</dt>
                              <dd className="text-muted-foreground">
                                {h ? `${clock(h.open)} – ${clock(h.close)}` : t("closed")}
                              </dd>
                            </div>
                          );
                        })}
                      </dl>
                    </details>
                  </li>
                );
              })}
            </ul>
            <BranchMap
              places={list.map((b) => ({
                id: b.id,
                name: name(b),
                lat: b.latitude,
                lng: b.longitude,
              }))}
            />
          </div>
        </>
      )}
    </main>
  );
}
