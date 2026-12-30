import { z } from "zod";

/** Questions about a product, answered by the store (ADR 0061). */
export const QUESTION_LENGTH = { min: 10, max: 500 } as const;
export const ANSWER_MAX = 2000;
/** Shown on a product page, newest answer first. More than a page can hold belongs in its description. */
export const QUESTIONS_SHOWN = 20;
/** Questions without an answer one person can have waiting. */
export const WAITING_MAX = 5;

/** One paragraph: a question is short, and line breaks would only stretch the page. */
const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

export const askSchema = z.strictObject({
  productId: z.uuid(),
  question: z
    .string()
    .max(2000)
    .transform(oneLine)
    .pipe(z.string().min(QUESTION_LENGTH.min, "too_short").max(QUESTION_LENGTH.max, "too_long")),
});
export type AskInput = z.input<typeof askSchema>;

export type PublicQuestion = {
  id: string;
  question: string;
  answer: string;
  /** "Mona H.", never the full name. */
  asker: string;
  /** ISO time: these values are kept as JSON (ADR 0058). */
  answeredAt: string;
};
