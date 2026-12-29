"use client";

import { useLocale } from "next-intl";
import { Tabs } from "radix-ui";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { directionOf, type Locale } from "@/i18n/locales";

export type ProductTab = {
  /** Also the part after # in an address that opens it. */
  value: string;
  label: string;
  /** A number beside the label, such as how many reviews there are. */
  count?: string | undefined;
  content: ReactNode;
};

// The keyboard's mark is a pill around the word, clear of the line under the chosen one.
const trigger =
  "text-muted-foreground hover:text-foreground data-[state=active]:text-foreground data-[state=active]:border-foreground duration-fast inline-flex min-h-12 shrink-0 items-center gap-1.5 border-b-2 border-transparent font-medium whitespace-nowrap transition-colors px-1 outline-none relative before:pointer-events-none before:absolute before:-inset-x-2 before:inset-y-2 before:rounded-full focus-visible:before:ring-2 focus-visible:before:ring-ring in-data-pointer:before:ring-0!";

/**
 * The parts of a product page, one at a time. All of them are in the document (search engines read them, and nothing loads
 * later). The bar stays under the header while a long part scrolls. A link to `#reviews` anywhere on the page opens that tab.
 */
export function ProductTabs({ label, tabs }: { label: string; tabs: readonly ProductTab[] }) {
  const [value, setValue] = useState(tabs[0]?.value ?? "");
  const dir = directionOf(useLocale() as Locale);
  const top = useRef<HTMLDivElement>(null);
  const known = tabs.map((tab) => tab.value).join(" ");

  useEffect(() => {
    const values = known.split(" ");
    const open = (hash: string) => {
      const wanted = hash.replace(/^#/, "");
      if (!values.includes(wanted)) return;
      // Drawn at once, so the browser finds the part it is about to scroll to.
      flushSync(() => setValue(wanted));
      top.current?.scrollIntoView();
    };
    const onHash = () => open(window.location.hash);
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a[href^='#']") : null;
      if (link) open(link.getAttribute("href") ?? "");
    };
    const first = requestAnimationFrame(onHash);
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, [known]);

  const choose = (next: string) => {
    setValue(next);
    // Deep in a long part, the next one would open in the middle.
    const bar = top.current;
    if (bar && bar.getBoundingClientRect().top < 0) bar.scrollIntoView();
  };

  return (
    <Tabs.Root dir={dir} value={value} onValueChange={choose} className="flex flex-col">
      <div ref={top} className="scroll-mt-(--header-sticky-h)" />
      <div className="bg-background/90 border-border max-sm:-mx-gutter max-sm:px-gutter sticky top-(--header-sticky-h) z-20 border-b backdrop-blur-xl [@media(max-height:32rem)]:static">
        <Tabs.List
          aria-label={label}
          // Browsers mark a pressed tab as if it had been reached with the keyboard. The mark is for keyboards only.
          onPointerDownCapture={(e) => (e.currentTarget.dataset.pointer = "")}
          onKeyDownCapture={(e) => delete e.currentTarget.dataset.pointer}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) delete e.currentTarget.dataset.pointer;
          }}
          className="-mx-4 -mb-px flex [scrollbar-width:none] gap-6 overflow-x-auto px-3 sm:gap-6 [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((tab) => (
            <Tabs.Trigger key={tab.value} value={tab.value} className={trigger}>
              {tab.label}
              {tab.count ? (
                <span className="text-muted-foreground text-small font-normal">({tab.count})</span>
              ) : null}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </div>
      {tabs.map((tab) => (
        <Tabs.Content
          key={tab.value}
          value={tab.value}
          forceMount
          className="pt-8 focus-visible:outline-offset-8 data-[state=inactive]:hidden lg:pt-10"
        >
          {tab.content}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
