import { Landmark, MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button";

/** Where to send the money for an order paid by transfer, until when, and a chat to send the proof to (ADR 0059). */
export function TransferBox({
  number,
  total,
  note,
  until,
  whatsapp,
}: {
  number: number;
  /** Ready to show. */
  total: string;
  note: string;
  until: string | null;
  /** The store's number as typed in the settings. */
  whatsapp: string | null;
}) {
  const t = useTranslations("Transfer");
  const chat = whatsapp?.replace(/\D/g, "");
  return (
    <section
      aria-labelledby="transfer-heading"
      className="border-warning bg-card rounded-panel flex flex-col items-start gap-3 border p-4 sm:p-6"
      data-testid="transfer-box"
    >
      <h2 id="transfer-heading" className="text-heading flex items-center gap-2 font-semibold">
        <Landmark aria-hidden className="size-5 shrink-0" />
        {t("title", { amount: total })}
      </h2>
      <p className="whitespace-pre-line" dir="auto">
        {note}
      </p>
      <p>{t("reference", { number })}</p>
      {until ? (
        <p className="text-small text-muted-foreground">{t("until", { date: until })}</p>
      ) : null}
      {chat ? (
        <a
          href={`https://wa.me/${chat}?text=${encodeURIComponent(t("message", { number, amount: total }))}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonStyles()}
        >
          <MessageCircle aria-hidden className="size-4" />
          {t("chat")}
        </a>
      ) : null}
    </section>
  );
}
