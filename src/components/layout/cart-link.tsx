"use client";

import { ShoppingBag } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { checkoutRoutes, routes } from "@/config/routes";
import { useAddedPanel } from "@/features/cart/added-panel";
import { useCartBadgeCount } from "@/features/cart/cart-client";
import { CartPreview } from "@/features/cart/cart-preview";
import { useCartStore } from "@/features/cart/store";
import { Link, usePathname } from "@/i18n/navigation";
import { headerIconLink } from "./header-styles";

const MAX_BADGE = 99;
const OPEN_DELAY_MS = 120;
const CLOSE_DELAY_MS = 240;

/**
 * Cart link with a live count badge. The count is read after hydration so server and client markup match. With a mouse,
 * resting on it shows what is in the cart; it stays open while the pointer is inside and closes with Escape.
 */
export function CartLink() {
  const t = useTranslations("Nav");
  const cart = useTranslations("Cart");
  const locale = useLocale();
  const path = usePathname();
  const [hydrated, setHydrated] = useState(false);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const badgeCount = useCartBadgeCount();
  const count = hydrated ? badgeCount : 0;

  // Leaving the page closes it (adjusted during render, not in an effect).
  const [seenPath, setSeenPath] = useState(path);
  if (path !== seenPath) {
    setSeenPath(path);
    setOpen(false);
  }

  useEffect(() => {
    void Promise.resolve(useCartStore.persist.rehydrate()).then(() => setHydrated(true));
    // Keep several open tabs in sync.
    const onStorage = (e: StorageEvent) => {
      if (e.key === "cart") void useCartStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // The cart and checkout pages already show it.
  const hoverable = path !== routes.cart && !path.startsWith(checkoutRoutes.checkout);
  const later = (next: boolean) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => {
        if (next) useAddedPanel.getState().hide();
        setOpen(next);
      },
      next ? OPEN_DELAY_MS : CLOSE_DELAY_MS,
    );
  };

  const wrap = useRef<HTMLDivElement>(null);
  const inside = useRef(false);
  /** Someone typing a quantity keeps it open, even if the pointer drifts away. */
  const typing = () =>
    document.activeElement instanceof HTMLInputElement &&
    wrap.current?.contains(document.activeElement);

  const badge = new Intl.NumberFormat(locale, { numberingSystem: "latn" }).format(
    Math.min(count, MAX_BADGE),
  );

  return (
    <div
      ref={wrap}
      className="relative"
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse" || !hoverable) return;
        inside.current = true;
        later(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        inside.current = false;
        if (!typing()) later(false);
      }}
      onBlur={(e) => {
        if (open && !inside.current && !e.currentTarget.contains(e.relatedTarget)) later(false);
      }}
    >
      <Link href={routes.cart} className={`${headerIconLink} inline-flex`}>
        {/* The accessible name is real (screen-reader only) text, not aria-label: the visible badge is aria-hidden, and
            an aria-label that differs from visible text trips axe's label-in-name rule. */}
        <span className="sr-only">{t("cartCount", { count })}</span>
        <span className="relative inline-flex">
          <ShoppingBag aria-hidden="true" className="size-5.5" strokeWidth={1.75} />
          {count > 0 ? (
            <span
              aria-hidden="true"
              data-testid="cart-badge"
              className="bg-brand text-brand-foreground absolute -end-2 -top-1.5 grid h-4.5 min-w-4.5 place-items-center rounded-full px-1 text-[0.6875rem] leading-none font-bold tabular-nums"
            >
              {count > MAX_BADGE ? `${badge}+` : badge}
            </span>
          ) : null}
        </span>
      </Link>
      {open && hoverable ? (
        <section
          aria-label={cart("title")}
          data-testid="cart-preview"
          // The padding bridges the gap to the icon, so the pointer never leaves on its way down.
          className="motion-safe:animate-mega-in absolute end-0 top-full z-50 w-[22rem] pt-2"
        >
          <div className="border-border bg-popover text-popover-foreground rounded-panel overflow-hidden border shadow-2xl">
            <CartPreview />
          </div>
        </section>
      ) : null}
    </div>
  );
}
