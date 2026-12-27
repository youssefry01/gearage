"use client";

import { useEffect, useRef } from "react";

/**
 * A result message that arrives with a page. A live region that is already filled when it appears is often not
 * announced, so focus moves to the message instead.
 */
export function FocusedNotice({ children, testId }: { children: string; testId: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <p
      ref={ref}
      tabIndex={-1}
      role="status"
      className="border-success text-success rounded-control border px-3 py-2"
      data-testid={testId}
    >
      {children}
    </p>
  );
}
