"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The scrolling row of a rail. Touch and trackpads swipe it, the keyboard moves it by tabbing through the cards, and from
 * `lg` up two buttons page through it. A button is there only while there is something on its side.
 */
export function RailScroller({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useTranslations("Home");
  const list = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = list.current;
    if (!el) return;
    // In right-to-left pages scrollLeft counts down from zero, so its size is what matters.
    const at = Math.abs(el.scrollLeft);
    setEdge({ start: at < 8, end: at + el.clientWidth > el.scrollWidth - 8 });
  }, []);
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [measure]);

  const page = (direction: 1 | -1) => {
    const el = list.current;
    if (!el) return;
    const toward = getComputedStyle(el).direction === "rtl" ? -direction : direction;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: toward * el.clientWidth, behavior: calm ? "auto" : "smooth" });
  };
  const button =
    "bg-popover text-popover-foreground border-input absolute top-1/3 z-10 hidden size-12 items-center justify-center rounded-full border shadow-lg transition-colors lg:flex";
  return (
    <div className="relative">
      <ul
        ref={list}
        onScroll={measure}
        data-testid="product-rail"
        className="-mx-gutter px-gutter scroll-ps-gutter flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto pb-2 lg:mx-0 lg:scroll-ps-0 lg:gap-4 lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
      {edge.start ? null : (
        <button
          type="button"
          onClick={() => page(-1)}
          aria-label={t("railBack", { title })}
          className={`${button} hover:border-primary -start-4`}
          data-testid="rail-back"
        >
          <ChevronLeft aria-hidden className="size-6 rtl:-scale-x-100" />
        </button>
      )}
      {edge.end ? null : (
        <button
          type="button"
          onClick={() => page(1)}
          aria-label={t("railNext", { title })}
          className={`${button} hover:border-primary -end-4`}
          data-testid="rail-next"
        >
          <ChevronRight aria-hidden className="size-6 rtl:-scale-x-100" />
        </button>
      )}
    </div>
  );
}
