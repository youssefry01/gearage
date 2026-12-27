/**
 * Invoices and credit notes (M8b-3, ADR 0045). Pure: no I/O, no framework. Money is integer piastres.
 *
 * The invoice is the sale as it was made and never changes. Each received return gets a credit note. Where the order
 * stands now is the invoice total minus the credit notes, and is shown beside the invoice, never written into it.
 */
export type DocumentKind = "INV" | "CN";

export const documentNumber = (kind: DocumentKind, n: number): string =>
  `${kind}-${String(n).padStart(6, "0")}`;

/** What the order stored for one part: what was paid for all its units and the VAT contained in that. */
export type BilledPart = { componentId: string; paidTotal: number; vat: number };

export type CreditSource = {
  items: readonly { componentId: string; quantity: number; amount: number }[];
  shippingRefund: number;
};

export type CreditAmounts = {
  lines: { componentId: string; quantity: number; amount: number; vat: number }[];
  shipping: number;
  total: number;
  /** VAT contained in the returned goods; the delivery fee carries no VAT figure. */
  vat: number;
};

const shareOfVat = (part: BilledPart, amount: number): number =>
  part.paidTotal === 0
    ? 0
    : Number(
        (BigInt(part.vat) * BigInt(Math.min(amount, part.paidTotal))) / BigInt(part.paidTotal),
      );

/**
 * The money on every credit note of ONE order, given in the order the notes were ISSUED. A part's VAT is split
 * cumulatively (like its refund), so however it comes back the credited VAT never exceeds what was invoiced and reaches
 * it exactly when the whole price has been credited. An earlier note's figures never depend on a later one.
 */
export function creditAmounts(
  parts: readonly BilledPart[],
  notes: readonly CreditSource[],
): CreditAmounts[] {
  const byId = new Map(parts.map((p) => [p.componentId, p]));
  const credited = new Map<string, number>();
  return notes.map((note) => {
    const lines = note.items.map((item) => {
      const part = byId.get(item.componentId);
      if (!part) throw new Error(`Credit note item ${item.componentId} is not on the invoice`);
      const before = credited.get(item.componentId) ?? 0;
      const after = before + item.amount;
      credited.set(item.componentId, after);
      return { ...item, vat: shareOfVat(part, after) - shareOfVat(part, before) };
    });
    return {
      lines,
      shipping: note.shippingRefund,
      total: lines.reduce((n, l) => n + l.amount, 0) + note.shippingRefund,
      vat: lines.reduce((n, l) => n + l.vat, 0),
    };
  });
}
