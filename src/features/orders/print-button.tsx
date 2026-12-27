"use client";

import { Printer } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

/** The browser's own print dialog, which also saves as PDF and shapes Arabic correctly (ADR 0045). */
export function PrintButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={buttonStyles({ variant: "primary" })}
      data-testid="document-print"
    >
      <Printer aria-hidden="true" className="size-4" />
      {label}
    </button>
  );
}
