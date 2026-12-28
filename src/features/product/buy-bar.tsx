"use client";

import { ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type RefObject } from "react";
import { buttonStyles } from "@/components/ui/button";
import { useCompareStore } from "@/features/compare/store";

/**
 * On phones and tablets: price and button stay at the bottom while the real button is off the screen (on a small phone it
 * starts below the picture), and leave at the footer. The compare tray uses the same place and comes first. While shown, its height is kept free when the browser
 * scrolls to a focused element, so the bar never hides what the keyboard is on.
 */
export function BuyBar({
  watch,
  title,
  price,
  busy,
  onAdd,
}: {
  watch: RefObject<HTMLElement | null>;
  title: string;
  price: string;
  busy: boolean;
  onAdd: () => void;
}) {
  const t = useTranslations("Product");
  const comparing = useCompareStore((s) => s.items.length > 0);
  const [away, setAway] = useState(false);
  const [atFooter, setAtFooter] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const shown = away && !atFooter && !comparing;

  useEffect(() => {
    const button = watch.current;
    const footer = document.querySelector("footer");
    if (!button) return;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.target === button) setAway(!e.isIntersecting);
          else setAtFooter(e.isIntersecting);
        }
      },
      { rootMargin: "-100px 0px -72px 0px" },
    );
    seen.observe(button);
    if (footer) seen.observe(footer);
    return () => seen.disconnect();
  }, [watch]);
  useEffect(() => {
    if (!shown || !bar.current) return;
    const root = document.documentElement;
    root.style.scrollPaddingBottom = `${bar.current.offsetHeight}px`;
    return () => {
      root.style.removeProperty("scroll-padding-bottom");
    };
  }, [shown]);

  if (!shown) return null;
  return (
    <div
      ref={bar}
      data-testid="buy-bar"
      className="border-border bg-card animate-fade-in fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] shadow-xl motion-reduce:animate-none lg:hidden"
    >
      <div className="px-gutter flex items-center gap-3 py-2">
        <div className="min-w-0 flex-1">
          <p className="text-small text-muted-foreground truncate">
            <bdi>{title}</bdi>
          </p>
          <p className="font-bold">
            <bdi>{price}</bdi>
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          aria-busy={busy} // not `disabled`: that would drop the keyboard focus
          className={buttonStyles()}
          data-testid="buy-bar-add"
        >
          <ShoppingCart aria-hidden className="size-5" />
          {t("addToCart")}
        </button>
      </div>
    </div>
  );
}
