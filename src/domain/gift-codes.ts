/**
 * Gift card codes (ADR 0059). Pure. Staff upload codes with a reference each; a paid order gets the oldest free ones.
 */
import { z } from "zod";

export const GIFT_CODE_STATUSES = ["AVAILABLE", "SOLD", "WITHDRAWN"] as const;
export type GiftCodeStatus = (typeof GIFT_CODE_STATUSES)[number];

export const CODE_LENGTH = { min: 4, max: 200 } as const;
export const REFERENCE_MAX = 80;
/** One upload. More than anyone pastes by hand, few enough for one quick transaction. */
export const UPLOAD_MAX = 500;

export type UploadLine = { line: number; code: string; reference: string };
export type UploadProblem = {
  line: number;
  issue: "code_length" | "reference_length" | "duplicate_code" | "duplicate_reference";
};
export type ParsedUpload =
  | { ok: true; lines: UploadLine[] }
  | { ok: false; issue: "empty" | "too_many" }
  | { ok: false; issue: "lines"; problems: UploadProblem[] };

/** The same code typed with other spacing or dashes is the same code. Upper and lower case can differ in some codes. */
export const codeIdentity = (code: string): string => code.replace(/[\s-]/g, "");

/** What staff see in lists: enough to recognize a code, never enough to use it. */
export const codeHint = (code: string): string => {
  const c = codeIdentity(code);
  return c.length >= 12 ? c.slice(-4) : c.slice(-2);
};

/**
 * One code per line, with its own reference after a comma, semicolon or tab when it has one. Lines without a reference
 * get the batch's name and a number.
 */
export function parseUpload(text: string, batch: string): ParsedUpload {
  const rows = text
    .split(/\r?\n/)
    .map((raw, i) => ({ raw: raw.trim(), line: i + 1 }))
    .filter((r) => r.raw !== "");
  if (rows.length === 0) return { ok: false, issue: "empty" };
  if (rows.length > UPLOAD_MAX) return { ok: false, issue: "too_many" };

  const problems: UploadProblem[] = [];
  const codes = new Set<string>();
  const references = new Set<string>();
  const lines = rows.map(({ raw, line }, i): UploadLine => {
    const cut = raw.search(/[,;\t]/);
    const code = (cut < 0 ? raw : raw.slice(0, cut)).trim();
    const own = cut < 0 ? "" : raw.slice(cut + 1).trim();
    const reference = own || `${batch.trim()}-${i + 1}`;
    const bad = (issue: UploadProblem["issue"]) => problems.push({ line, issue });
    if (code.length < CODE_LENGTH.min || code.length > CODE_LENGTH.max) bad("code_length");
    if (reference.length > REFERENCE_MAX) bad("reference_length");
    if (codes.has(codeIdentity(code))) bad("duplicate_code");
    if (references.has(reference.toLowerCase())) bad("duplicate_reference");
    codes.add(codeIdentity(code));
    references.add(reference.toLowerCase());
    return { line, code, reference };
  });
  return problems.length > 0 ? { ok: false, issue: "lines", problems } : { ok: true, lines };
}

// --- Problems with a code ------------------------------------------------------------------------------------------

export const PROBLEM_REASONS = [
  "ALREADY_USED",
  "INVALID",
  "WRONG_REGION",
  "WRONG_VALUE",
  "OTHER",
] as const;
export type ProblemReason = (typeof PROBLEM_REASONS)[number];

export const PROBLEM_STATUSES = ["OPEN", "WAITING", "REPLACED", "REFUNDED", "REJECTED"] as const;
export type ProblemStatus = (typeof PROBLEM_STATUSES)[number];
export const isOpenProblem = (s: ProblemStatus): boolean => s === "OPEN" || s === "WAITING";

/** A link to a recording: https only, so nothing else can ever end up behind it. */
const videoLink = z
  .string()
  .trim()
  .max(500)
  .transform((v) => v || null)
  .refine((v) => v === null || (/^https:\/\/[^\s"<>]+$/.test(v) && URL.canParse(v)), "https");

export const reportProblemSchema = z.strictObject({
  codeId: z.uuid(),
  reason: z.enum(PROBLEM_REASONS),
  details: z.string().trim().min(10, "too_short").max(2000),
  videoUrl: videoLink,
});
export type ReportProblemInput = z.input<typeof reportProblemSchema>;

/**
 * What one code of a line cost its buyer, so a refund never exceeds what was paid. The line's total rarely divides evenly:
 * the first codes carry the remainder.
 */
export function paidPerCode(lineTotal: number, quantity: number, index: number): number {
  const base = Math.floor(lineTotal / quantity);
  return base + (index < lineTotal - base * quantity ? 1 : 0);
}
