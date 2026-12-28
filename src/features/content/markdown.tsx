import { parseMarkdown, type Inline } from "@/domain/markdown";
import { Link } from "@/i18n/navigation";

const linkClass = "inline-link text-link hover:text-link-hover underline underline-offset-4";

function Text({ parts }: { parts: readonly Inline[] }) {
  return parts.map((p, i) =>
    p.kind === "bold" ? (
      <strong key={i}>{p.text}</strong>
    ) : p.kind === "link" ? (
      p.href.startsWith("/") ? (
        <Link key={i} href={p.href} className={linkClass}>
          {p.text}
        </Link>
      ) : (
        <a key={i} href={p.href} rel="noopener noreferrer" className={linkClass}>
          {p.text}
        </a>
      )
    ) : (
      <span key={i}>{p.text}</span>
    ),
  );
}

/** Renders the small Markdown of legal texts and answers. It builds elements from data, so typed HTML stays text. */
export function Markdown({ source }: { source: string }) {
  return (
    <div className="flex flex-col gap-4 leading-relaxed">
      {parseMarkdown(source).map((b, i) =>
        b.kind === "heading" ? (
          b.level === 2 ? (
            <h2 key={i} id={b.id} className="text-heading pt-4 font-bold">
              {b.text}
            </h2>
          ) : (
            <h3 key={i} id={b.id} className="pt-2 text-lg font-semibold">
              {b.text}
            </h3>
          )
        ) : b.kind === "paragraph" ? (
          <p key={i}>
            <Text parts={b.content} />
          </p>
        ) : b.ordered ? (
          <ol key={i} className="flex list-decimal flex-col gap-2 ps-6">
            {b.items.map((x, n) => (
              <li key={n}>
                <Text parts={x} />
              </li>
            ))}
          </ol>
        ) : (
          <ul key={i} className="marker:text-link flex list-disc flex-col gap-2 ps-6">
            {b.items.map((x, n) => (
              <li key={n}>
                <Text parts={x} />
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
