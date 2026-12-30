import { Check } from "lucide-react";
import { textBlocks } from "@/domain/text-blocks";

/** The long description: paragraphs, small headings and lists of features. */
export function Description({ text }: { text: string }) {
  return (
    // A long address may break anywhere, or it would widen a phone's page.
    <div className="flex max-w-3xl flex-col gap-4 wrap-anywhere">
      {textBlocks(text).map((block, i) =>
        block.kind === "heading" ? (
          <h3 key={i} className="text-heading mt-2 font-semibold">
            {block.text}
          </h3>
        ) : block.kind === "list" ? (
          <ul key={i} className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
            {block.items.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check
                  aria-hidden="true"
                  className="text-muted-foreground mt-1 size-4 shrink-0"
                  strokeWidth={2}
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={i} className="text-pretty whitespace-pre-line">
            {block.text}
          </p>
        ),
      )}
    </div>
  );
}
