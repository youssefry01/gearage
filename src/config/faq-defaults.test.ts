import { describe, expect, it } from "vitest";
import { FAQ_TOPICS, faqForProduct } from "@/domain/store-content";
import { defaultFaq } from "./faq-defaults";

const keys = (isGiftCard: boolean) => faqForProduct(defaultFaq, isGiftCard).map((f) => f.seedKey);

describe("the store's own questions", () => {
  it("have a key of their own, a known topic and words in both languages", () => {
    expect(new Set(defaultFaq.map((f) => f.seedKey)).size).toBe(defaultFaq.length);
    for (const f of defaultFaq) {
      expect(FAQ_TOPICS).toContain(f.topic);
      for (const text of [f.questionEn, f.questionAr, f.answerEn, f.answerAr])
        expect(text.trim(), f.seedKey).not.toBe("");
    }
  });

  it("differ between gift cards and everything else, and leave out what is not ticked", () => {
    expect(keys(false)).toEqual([
      "delivery-cost",
      "payment-methods",
      "return-how",
      "product-warranty",
    ]);
    expect(keys(true)).toEqual(["gift-when", "gift-region", "gift-return", "gift-problem"]);
  });
});
