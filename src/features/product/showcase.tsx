import { textIn } from "@/i18n/text";
import { useLocale, useTranslations } from "next-intl";
import { openSection } from "@/components/ui/section-panel";
import Image from "next/image";
import type { Locale } from "@/i18n/locales";
import type { PageImage, ShowcaseView } from "@/server/services/product.service";
import { VideoEmbedPlayer } from "./video-embed";

function BlockImage({ image, priority = false }: { image: PageImage; priority?: boolean }) {
  const locale = useLocale() as Locale;
  return (
    <div className="bg-muted rounded-panel picture-frame relative aspect-video w-full overflow-hidden">
      <Image
        src={image.url}
        alt={textIn(image.alt, locale)}
        fill
        sizes="(min-width: 1024px) 45vw, 100vw"
        priority={priority}
        loading={priority ? undefined : "lazy"}
        unoptimized={image.isSvg}
        className="object-contain"
      />
    </div>
  );
}

function Credit({ credit }: { credit: string | null }) {
  const t = useTranslations("Product");
  return credit ? (
    <span className="text-small text-muted-foreground block">
      {t("showcaseSource", { credit })}
    </span>
  ) : null;
}

/**
 * "From the manufacturer": the admin-ordered content blocks. Images are our own stored copies (never hotlinked) with
 * alt text; videos load only on request; a video whose URL is not on the allow-list is silently not rendered.
 * The credit line is shown; the internal license note is not (it lives in the admin, ASSETS.md).
 */
export function Showcase({ blocks, title }: { blocks: readonly ShowcaseView[]; title: string }) {
  const t = useTranslations("Product");
  const locale = useLocale() as Locale;
  const visible = blocks.filter((b) => b.type !== "VIDEO" || b.embed !== null);
  if (visible.length === 0) return null;
  // Several short features stand side by side; a single one takes the width.
  const features = visible.filter((b) => b.type === "FEATURE").length;
  return (
    <section
      aria-labelledby="showcase-heading"
      className={`${openSection} flex flex-col gap-6`}
      data-testid="showcase"
    >
      <h2 id="showcase-heading" className="sr-only">
        {t("showcaseTitle")}
      </h2>
      <div className="grid gap-8 *:col-span-full md:grid-cols-3">
        {visible.map((b, i) => {
          switch (b.type) {
            case "IMAGE":
              return (
                <figure key={b.id} className="flex flex-col gap-2">
                  {b.image ? <BlockImage image={b.image} /> : null}
                  {b.caption || b.credit ? (
                    <figcaption className="text-muted-foreground">
                      {b.caption ? textIn(b.caption, locale) : null}
                      <Credit credit={b.credit} />
                    </figcaption>
                  ) : null}
                </figure>
              );
            case "IMAGE_TEXT": {
              const before = visible[i - 1]?.type === "IMAGE_TEXT";
              const after = visible[i + 1]?.type === "IMAGE_TEXT";
              return (
                // Neighbours touch, so several of them read as one sheet, like a maker's own product page.
                <div
                  key={b.id}
                  className={`bg-tag text-tag-foreground grid items-center overflow-hidden md:grid-cols-2 ${before ? "-mt-8" : "rounded-t-panel sm:rounded-t-3xl"} ${after ? "" : "rounded-b-panel sm:rounded-b-3xl"}`}
                >
                  <div
                    className={`relative aspect-[3/2] w-full ${i % 2 === 1 ? "md:order-last" : ""}`}
                  >
                    {b.image ? (
                      <Image
                        src={b.image.url}
                        alt={textIn(b.image.alt, locale)}
                        fill
                        sizes="(min-width: 1024px) 40rem, 100vw"
                        loading="lazy"
                        unoptimized={b.image.isSvg}
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-3 px-6 py-8 sm:p-10 lg:p-14">
                    {b.title ? (
                      <h3 className="text-section font-semibold text-balance">
                        {textIn(b.title, locale)}
                      </h3>
                    ) : null}
                    {b.body ? (
                      <p className="max-w-prose opacity-80">{textIn(b.body, locale)}</p>
                    ) : null}
                    {b.caption || b.credit ? (
                      <p className="text-xs opacity-70">
                        {b.caption ? textIn(b.caption, locale) : null}
                        {b.credit ? (
                          <span className="block">{t("showcaseSource", { credit: b.credit })}</span>
                        ) : null}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            }
            case "FEATURE":
              return (
                <div
                  key={b.id}
                  className={`bg-card rounded-panel flex flex-col gap-2 p-6 ${features > 1 ? "md:col-span-1!" : ""}`}
                >
                  {b.title ? (
                    <h3 className="text-heading font-semibold">{textIn(b.title, locale)}</h3>
                  ) : null}
                  {b.body ? (
                    <p className="text-muted-foreground max-w-prose">{textIn(b.body, locale)}</p>
                  ) : null}
                </div>
              );
            case "VIDEO":
              return (
                <figure key={b.id} className="flex flex-col gap-2">
                  {b.embed ? (
                    <VideoEmbedPlayer
                      embed={b.embed}
                      title={b.caption ? textIn(b.caption, locale) : `${t("videoTitle")}: ${title}`}
                    />
                  ) : null}
                  {b.caption || b.credit ? (
                    <figcaption className="text-muted-foreground">
                      {b.caption ? textIn(b.caption, locale) : null}
                      <Credit credit={b.credit} />
                    </figcaption>
                  ) : null}
                </figure>
              );
          }
        })}
      </div>
    </section>
  );
}
