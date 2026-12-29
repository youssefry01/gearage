"use client";

import { CircleCheck, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { buttonStyles } from "@/components/ui/button";
import { checkoutRoutes, routes } from "@/config/routes";
import { formatPrice } from "@/domain/money";
import type { Locale } from "@/i18n/locales";
import { Link, usePathname } from "@/i18n/navigation";
import { useCartBadgeCount } from "./cart-client";

export type AddedItem = { title: string; image: string | null; price: number; quantity: number };

type AddedState = {
  item: AddedItem | null;
  at: number;
  show: (item: AddedItem) => void;
  hide: () => void;
};
export const useAddedPanel = create<AddedState>()((set) => ({
  item: null,
  at: 0,
  show: (item) => set((s) => ({ item, at: s.at + 1 })),
  hide: () => set({ item: null }),
}));

const STAYS_MS = 8000;

/**
 * What was just added, under the cart icon, with the two ways on. It never takes the focus or blocks the page, so adding
 * several parts in a row needs no closing. It leaves by itself, but not while someone is pointing at it or inside it.
 * The button that added the product announces it to screen readers.
 */
export function AddedPanel() {
  const { item, at, hide } = useAddedPanel();
  const path = usePathname();
  // Leaving the page closes it (adjusted during render, not in an effect).
  const [seenPath, setSeenPath] = useState(path);
  if (path !== seenPath) {
    setSeenPath(path);
    if (item) queueMicrotask(hide);
  }
  return item && path !== routes.cart ? <Panel key={at} item={item} onClose={hide} /> : null;
}

function Panel({ item, onClose }: { item: AddedItem; onClose: () => void }) {
  const t = useTranslations("Cart");
  const locale = useLocale() as Locale;
  const count = useCartBadgeCount();
  const box = useRef<HTMLElement>(null);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    // Directly under the header, wherever it is now: at the top of a page it is taller than when it sticks.
    const bottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    if (box.current) box.current.style.top = `${Math.max(bottom, 0) + 8}px`;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  useEffect(() => {
    if (held) return;
    const timer = setTimeout(onClose, STAYS_MS);
    return () => clearTimeout(timer);
  }, [held, onClose]);

  return (
    <section
      ref={box}
      aria-label={t("panelTitle")}
      data-testid="added-panel"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="border-border bg-popover text-popover-foreground rounded-panel animate-mega-in fixed end-(--panel-end) z-40 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-4 border p-4 shadow-xl [--panel-end:max(var(--spacing-gutter),calc((100vw-var(--container-page))/2+var(--spacing-gutter)))] motion-reduce:animate-none"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-success flex items-center gap-2 font-semibold">
          <CircleCheck aria-hidden className="size-5 shrink-0" />
          {t("panelTitle")}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("panelClose")}
          className="rounded-control hover:bg-accent hover:text-accent-foreground -me-2 -mt-2 inline-flex size-11 items-center justify-center"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <div className="flex items-center gap-3">
        {item.image ? (
          <Image
            src={item.image}
            alt=""
            width={64}
            height={64}
            unoptimized={item.image.endsWith(".svg")}
            className="bg-muted rounded-control product-picture size-16 shrink-0 object-contain p-1"
          />
        ) : null}
        <div className="min-w-0">
          <p className="line-clamp-2 font-medium">
            <bdi>{item.title}</bdi>
          </p>
          <p className="text-small text-muted-foreground">
            {item.quantity} × <bdi>{formatPrice(item.price, locale)}</bdi>
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Link
          href={routes.cart}
          className={`${buttonStyles({ variant: "secondary" })} max-sm:text-small px-2 whitespace-nowrap`}
        >
          {t("panelCart", { count })}
        </Link>
        <Link
          href={checkoutRoutes.checkout}
          className={`${buttonStyles()} max-sm:text-small px-2 whitespace-nowrap`}
        >
          {t("panelCheckout")}
        </Link>
      </div>
    </section>
  );
}
