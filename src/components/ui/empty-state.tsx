import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** "There is nothing here yet" and "that did not work": one icon, one sentence, one way on. Always centred. */
export function EmptyState({
  icon: Icon,
  title,
  body,
  children,
  role,
  testId,
}: {
  icon: LucideIcon;
  title: string;
  body?: string;
  children?: ReactNode;
  role?: "status";
  testId?: string;
}) {
  return (
    <div
      role={role}
      data-testid={testId}
      className="bg-card rounded-panel flex w-full flex-col items-center gap-3 px-6 py-14 text-center sm:rounded-3xl sm:py-20"
    >
      <span className="bg-secondary text-muted-foreground mb-1 inline-flex size-14 items-center justify-center rounded-full">
        <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
      </span>
      <h2 className="text-heading max-w-prose font-semibold text-balance break-words">{title}</h2>
      {body ? <p className="text-muted-foreground max-w-md text-balance">{body}</p> : null}
      {children ? <div className="mt-2 flex flex-col items-center gap-4">{children}</div> : null}
    </div>
  );
}
