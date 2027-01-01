"use client";

import { Copy, Download } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { brand } from "@/config/brand";
import { StatusLine } from "../ui/controls";

function saveAsFile(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Revoking at once can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** New recovery codes, shown this one time. */
export function RecoveryCodes({ codes, onDone }: { codes: readonly string[]; onDone: () => void }) {
  const t = useTranslations("Admin.twoStep");
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setMessage({ tone: "good", text: t("copied") });
    } catch {
      setMessage({ tone: "bad", text: t("copyFailed") });
    }
  };
  return (
    <div className="flex max-w-md flex-col gap-4" data-testid="staff-recovery">
      <h2 className="text-lg font-bold">{t("recoveryTitle")}</h2>
      <p className="text-small text-muted-foreground">{t("recoveryBody")}</p>
      <ul
        dir="ltr"
        translate="no"
        className="bg-muted rounded-control grid gap-1 p-4 font-mono sm:grid-cols-2"
      >
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t("copy")}
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            saveAsFile(`${brand.name.en.toLowerCase()}-recovery-codes.txt`, codes.join("\r\n"))
          }
        >
          <Download aria-hidden className="size-4" />
          {t("download")}
        </Button>
      </div>
      <StatusLine message={message} />
      <Button onClick={onDone}>{t("recoveryDone")}</Button>
    </div>
  );
}
