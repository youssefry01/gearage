import { z } from "zod";

/** "1,250.50" or "1250" pounds as whole piastres, by text, never through a float. Null when it is not an amount. */
export function parsePounds(text: string): number | null {
  const clean = text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[,\s\u066c]/g, "")
    .replace("\u066b", ".");
  const m = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(clean);
  return m ? Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0")) : null;
}
/** Piastres as the text an amount field starts with: 125050 is "1250.5", 125000 is "1250". */
export const poundsText = (piastres: number | null | undefined): string =>
  piastres === null || piastres === undefined
    ? ""
    : `${Math.trunc(piastres / 100)}${piastres % 100 ? `.${String(piastres % 100).padStart(2, "0")}` : ""}`;

/** A required amount typed in pounds. */
export const pounds = z.string().transform((v, ctx) => {
  const n = parsePounds(v);
  if (n === null) {
    ctx.addIssue({ code: "custom", message: "amount" });
    return z.NEVER;
  }
  return n;
});
/** The same, where an empty field means "none". */
export const optionalPounds = z
  .string()
  .nullish()
  .transform((v, ctx) => {
    if (!v?.trim()) return null;
    const n = parsePounds(v);
    if (n === null) {
      ctx.addIssue({ code: "custom", message: "amount" });
      return z.NEVER;
    }
    return n;
  });
/** Trimmed text; empty becomes null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, "too_long")
    .nullish()
    .transform((v) => v || null);
export const requiredText = (max: number) =>
  z.string({ error: "required" }).trim().min(1, "required").max(max, "too_long");
