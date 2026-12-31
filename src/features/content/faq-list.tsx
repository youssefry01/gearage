import { ChevronDown } from "lucide-react";
import { Markdown } from "./markdown";

/** Questions that open one by one, on the questions page and on product pages. */
export function FaqList({
  items,
}: {
  items: readonly { id: string; question: string; answer: string }[];
}) {
  return (
    <div className="border-border divide-border divide-y border-y">
      {items.map((f) => (
        <details key={f.id} className="group">
          <summary className="hover:text-link flex min-h-14 list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
            {f.question}
            <ChevronDown
              aria-hidden
              className="text-muted-foreground duration-base size-5 shrink-0 transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="text-muted-foreground max-w-prose pb-5">
            <Markdown source={f.answer} />
          </div>
        </details>
      ))}
    </div>
  );
}
