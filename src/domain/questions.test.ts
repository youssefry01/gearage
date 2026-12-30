import { describe, expect, it } from "vitest";
import { askSchema, QUESTION_LENGTH } from "./questions";

const ask = (question: string) =>
  askSchema.safeParse({ productId: "0198c1f2-0000-7000-8000-000000000000", question });

describe("asking about a product", () => {
  it("makes one tidy line of what was typed", () => {
    expect(ask("  Does it fit\n\n my   case? ").data?.question).toBe("Does it fit my case?");
  });
  it("needs a real question of a reasonable length", () => {
    expect(ask("fits?     ").success).toBe(false);
    expect(ask("x".repeat(QUESTION_LENGTH.max)).success).toBe(true);
    expect(ask("x".repeat(QUESTION_LENGTH.max + 1)).success).toBe(false);
  });
});
