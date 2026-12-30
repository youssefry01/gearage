"use client";

import { textIn } from "@/i18n/text";
import { ChevronLeft, ChevronRight, ImageOff, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { Dialog } from "radix-ui";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { useScrollEdges } from "@/components/ui/use-scroll-edges";
import type { Locale } from "@/i18n/locales";
import { directionOf } from "@/i18n/locales";
import type { ImageCredit, PageImage } from "@/server/services/product.service";
import { usePictureRow } from "./use-picture-row";

const round =
  "bg-popover/90 text-popover-foreground border-border hover:bg-accent hover:text-accent-foreground duration-fast inline-flex items-center justify-center rounded-full border shadow-lg backdrop-blur transition-colors";

const creditLink = "inline-link hover:text-foreground underline underline-offset-4";

/** Names the photographer, the source and the licence, as open licences ask. The store always makes photos smaller. */
function PhotoCredit({ credit }: { credit: ImageCredit }) {
  const t = useTranslations("Product");
  const link = (text: string, href: string | null) => {
    const name = (
      <bdi translate="no" lang="en">
        {text}
      </bdi>
    );
    return href ? (
      <a href={href} rel="noopener noreferrer" className={creditLink}>
        {name}
      </a>
    ) : (
      name
    );
  };
  return (
    <p className="text-small text-muted-foreground" data-testid="photo-credit">
      {t("photoCredit")} {link(credit.name, credit.sourceUrl)}
      {credit.license ? <> · {link(credit.license, credit.licenseUrl)}</> : null} ·{" "}
      {t("photoResized")}
    </p>
  );
}

/** How a picture sits in its frame: a studio picture with space around it, a scene from edge to edge. */
const fit = (image: PageImage, space: string) =>
  image.scene === "cover"
    ? "object-cover"
    : image.scene === "wide"
      ? "object-contain"
      : `product-picture object-contain ${space}`;

const row =
  "relative flex data-dragging:cursor-grabbing data-dragging:select-none data-dragging:*:pointer-events-none snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";
const slide = "relative w-full shrink-0 snap-start snap-always";

/** The strip of small pictures. Arrows appear while there are more on that side; the chosen one is kept in view. */
function Thumbs({
  images,
  index,
  onPick,
  className = "",
}: {
  images: readonly PageImage[];
  index: number;
  onPick: (index: number) => void;
  className?: string;
}) {
  const t = useTranslations("Product");
  const { list, edge, measure, page } = useScrollEdges<HTMLUListElement>();
  useEffect(() => {
    const strip = list.current;
    const chosen = strip?.children[index];
    if (!strip || !(chosen instanceof HTMLElement)) return;
    // Only the strip scrolls; `scrollIntoView` would move the page too.
    const box = strip.getBoundingClientRect();
    const own = chosen.getBoundingClientRect();
    const past = Math.max(0, own.right - box.right + 56) - Math.max(0, box.left - own.left + 56);
    if (own.right > box.right - 8 || own.left < box.left + 8) strip.scrollBy({ left: past });
  }, [index, list]);
  return (
    <div className={`relative ${className}`}>
      <ul
        ref={list}
        onScroll={measure}
        aria-label={t("galleryLabel")}
        className="flex [scrollbar-width:none] gap-2.5 overflow-x-auto [&::-webkit-scrollbar]:hidden"
      >
        {images.map((image, i) => (
          <li key={image.url} className="shrink-0">
            <button
              type="button"
              onClick={() => onPick(i)}
              aria-label={t("showImage", { number: i + 1, total: images.length })}
              aria-current={i === index ? "true" : undefined}
              className="bg-muted rounded-control border-border hover:border-input aria-current:border-foreground relative block size-16 overflow-hidden border-2 transition-colors sm:size-19"
            >
              <Image
                src={image.url}
                alt=""
                fill
                sizes="80px"
                unoptimized={image.isSvg}
                className={fit(image, "p-1")}
              />
            </button>
          </li>
        ))}
      </ul>
      {(["start", "end"] as const).map((side) =>
        edge[side] ? null : (
          <button
            key={side}
            type="button"
            // The pictures are reached with the keyboard one by one, and each scrolls into view.
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => page(side === "end" ? 1 : -1)}
            className={`${round} absolute top-1/2 size-9 -translate-y-1/2 ${side === "end" ? "-end-2" : "-start-2"}`}
          >
            {side === "end" ? (
              <ChevronRight className="size-4.5 rtl:-scale-x-100" />
            ) : (
              <ChevronLeft className="size-4.5 rtl:-scale-x-100" />
            )}
          </button>
        ),
      )}
    </div>
  );
}

/** The large view: the picture as big as the screen allows, the same strip under it, arrows, arrow keys and swiping. */
function Viewer({
  images,
  title,
  start,
  onIndex,
  onClosed,
}: {
  images: readonly PageImage[];
  title: string;
  start: number;
  onIndex: (index: number) => void;
  onClosed: (e: Event) => void;
}) {
  const t = useTranslations("Product");
  const rtl = directionOf(useLocale() as Locale) === "rtl";
  const locale = useLocale() as Locale;
  const pictures = usePictureRow(images.length, start);
  const { index, goTo, turn } = pictures;
  const total = images.length;
  const current = images[index]!;
  useEffect(() => onIndex(index), [index, onIndex]);
  const onKey = (e: KeyboardEvent) => {
    if (total < 2 || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    e.preventDefault();
    // Arrow keys follow what is on screen: in right-to-left pages the next picture is on the left.
    turn((e.key === "ArrowRight") === rtl ? -1 : 1);
  };
  return (
    <Dialog.Content
      onKeyDown={onKey}
      onCloseAutoFocus={onClosed}
      className="bg-background text-foreground data-[state=open]:animate-fade-in fixed inset-0 z-50 flex flex-col focus:outline-none"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <Dialog.Title className="text-small min-w-0 truncate font-medium">{title}</Dialog.Title>
        <Dialog.Close
          aria-label={t("close")}
          className="hover:bg-accent inline-flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <X aria-hidden="true" className="size-5.5" />
        </Dialog.Close>
      </div>
      <Dialog.Description className="sr-only">{t("viewerDescription")}</Dialog.Description>
      <div className="group relative min-h-0 flex-1 bg-white">
        <div
          {...pictures.row}
          // It scrolls, so the keyboard must be able to reach it; the arrow keys then turn the pictures.
          tabIndex={0}
          role="group"
          aria-label={t("galleryLabel")}
          className={`${row} h-full -outline-offset-4 ${total > 1 ? "cursor-grab" : ""}`}
        >
          {pictures.slides.map(({ image: at, current, order }, i) => {
            const image = images[at]!;
            return (
              <div key={i} inert={!current} style={{ order }} className={`${slide} h-full`}>
                <Image
                  src={image.url}
                  alt={textIn(image.alt, locale)}
                  fill
                  sizes="100vw"
                  unoptimized={image.isSvg}
                  className="object-contain sm:p-4"
                />
              </div>
            );
          })}
        </div>
        {total > 1 ? (
          <>
            <button
              type="button"
              onClick={() => turn(-1)}
              aria-label={t("previous")}
              className={`${round} absolute start-3 top-1/2 size-11 -translate-y-1/2 sm:start-6`}
            >
              <ChevronLeft aria-hidden="true" className="size-5.5 rtl:-scale-x-100" />
            </button>
            <button
              type="button"
              onClick={() => turn(1)}
              aria-label={t("next")}
              className={`${round} absolute end-3 top-1/2 size-11 -translate-y-1/2 sm:end-6`}
            >
              <ChevronRight aria-hidden="true" className="size-5.5 rtl:-scale-x-100" />
            </button>
          </>
        ) : null}
      </div>
      <div className="flex flex-col items-center gap-2 px-4 py-3 text-center">
        {total > 1 ? (
          <Thumbs images={images} index={index} onPick={goTo} className="max-w-full" />
        ) : null}
        <p role="status" className="text-muted-foreground text-xs">
          {t("imageCounter", { current: index + 1, total })}
        </p>
        {current.credit ? <PhotoCredit credit={current.credit} /> : null}
      </div>
    </Dialog.Content>
  );
}

/**
 * Product pictures: one large one that can be swiped round and round, a strip of small ones, and a large view that opens by pressing the
 * picture (Radix Dialog: focus trap, Escape). The first picture is server-rendered, so the page is complete without
 * JavaScript and the largest picture does not wait for hydration.
 */
export function ProductGallery({ images, title }: { images: readonly PageImage[]; title: string }) {
  const t = useTranslations("Product");
  const empty = useTranslations("ProductCard");
  const locale = useLocale() as Locale;
  const pictures = usePictureRow(images.length);
  const { index, goTo, turn } = pictures;
  const [open, setOpen] = useState(false);
  /** Where the large view was left; the page follows when it closes. */
  const left = useRef(0);
  const remember = useCallback((i: number) => {
    left.current = i;
  }, []);
  const frame = useRef<HTMLDivElement>(null);
  const onClosed = (e: Event) => {
    e.preventDefault();
    flushSync(() => pictures.jump(left.current));
    frame.current
      ?.querySelector<HTMLElement>("[data-picture]:not([inert])")
      ?.focus({ preventScroll: true });
  };
  const total = images.length;
  const current = images[index];

  if (!current) {
    return (
      <div
        role="img"
        aria-label={empty("noImage")}
        className="bg-muted text-muted-foreground rounded-panel flex aspect-square w-full items-center justify-center"
      >
        <ImageOff aria-hidden="true" className="size-12" />
      </div>
    );
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <div role="group" aria-label={t("galleryLabel")} className="flex min-w-0 flex-col gap-3">
        <div
          ref={frame}
          className="group bg-card rounded-panel picture-frame relative overflow-hidden sm:rounded-3xl"
        >
          <div {...pictures.row} className={row}>
            {pictures.slides.map(({ image: at, current: inView, order }, i) => {
              const image = images[at]!;
              return (
                <button
                  key={i}
                  type="button"
                  inert={!inView}
                  data-picture
                  onClick={() => setOpen(true)}
                  aria-label={t("enlarge")}
                  aria-haspopup="dialog"
                  style={{ order }}
                  className={`${slide} aspect-square cursor-pointer transition-opacity hover:opacity-95 ${image.scene === "wide" ? "bg-tag" : "bg-white"} -outline-offset-4`}
                >
                  <Image
                    src={image.url}
                    alt={textIn(image.alt, locale)}
                    fill
                    sizes="(min-width: 1024px) 33rem, 100vw"
                    priority={i === 0}
                    unoptimized={image.isSvg}
                    className={fit(image, "p-6 sm:p-10")}
                    data-testid={inView ? "gallery-main" : undefined}
                  />
                </button>
              );
            })}
          </div>
          {total > 1
            ? ([-1, 1] as const).map((by) => (
                <button
                  key={by}
                  type="button"
                  onClick={() => turn(by)}
                  aria-label={t(by === 1 ? "next" : "previous")}
                  className={`${round} absolute top-1/2 z-10 size-11 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 max-lg:hidden pointer-coarse:hidden ${by === 1 ? "end-3" : "start-3"}`}
                >
                  {by === 1 ? (
                    <ChevronRight aria-hidden="true" className="size-5 rtl:-scale-x-100" />
                  ) : (
                    <ChevronLeft aria-hidden="true" className="size-5 rtl:-scale-x-100" />
                  )}
                </button>
              ))
            : null}
        </div>

        {total > 1 ? <Thumbs images={images} index={index} onPick={goTo} /> : null}
        {current.credit ? <PhotoCredit credit={current.credit} /> : null}

        <Dialog.Portal>
          <Viewer
            images={images}
            title={title}
            start={index}
            onIndex={remember}
            onClosed={onClosed}
          />
        </Dialog.Portal>
      </div>
    </Dialog.Root>
  );
}
