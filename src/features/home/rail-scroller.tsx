"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useScrollEdges } from "@/components/ui/use-scroll-edges";

const button =
  "bg-popover text-popover-foreground border-border hover:bg-accent absolute top-[30%] z-10 hidden size-11 items-center justify-center rounded-full border shadow-xl transition-colors lg:flex";

/**
 * The scrolling row of a rail. Touch and trackpads swipe it, the keyboard moves it by tabbing through the cards, and from
 * `lg` up two buttons page through it. A button is there only while there is something on its side.
 */
export function RailScroller({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useTranslations("Home");
  const { list, edge, measure, page } = useScrollEdges<HTMLUListElement>();
  return (
    <div className="relative">
      <ul
        ref={list}
        onScroll={measure}
        data-testid="product-rail"
        className="-mx-(--panel-pad) flex snap-x snap-mandatory scroll-ps-(--panel-pad) [scrollbar-width:none] gap-3 overflow-x-auto px-(--panel-pad) pb-2 lg:mx-0 lg:scroll-ps-0 lg:gap-5 lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
      {edge.start ? null : (
        <button
          type="button"
          onClick={() => page(-1)}
          aria-label={t("railBack", { title })}
          className={`${button} -start-5`}
          data-testid="rail-back"
        >
          <ChevronLeft aria-hidden className="size-5 rtl:-scale-x-100" />
        </button>
      )}
      {edge.end ? null : (
        <button
          type="button"
          onClick={() => page(1)}
          aria-label={t("railNext", { title })}
          className={`${button} -end-5`}
          data-testid="rail-next"
        >
          <ChevronRight aria-hidden className="size-5 rtl:-scale-x-100" />
        </button>
      )}
    </div>
  );
}
