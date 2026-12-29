import { describe, expect, it } from "vitest";
import {
  aggregateRatingForJsonLd,
  averageRating,
  averageTenths,
  meetsMinRating,
  ratingSortScore,
  RATING_FILTER_OPTIONS,
  voteState,
  REVIEW_GUEST,
  detectReviewLanguage,
  distributionPercents,
  parseReviewSort,
  reviewerName,
  reviewFieldsSchema,
  tidyBody,
} from "./review";

const ok = { rating: 5, title: "Great", body: "Runs cool and quiet under load." };

describe("reviewFieldsSchema", () => {
  it("accepts a normal review and tidies it", () => {
    const r = reviewFieldsSchema.parse({
      rating: "4",
      title: "  Nice   card ",
      body: "  Works  well.\r\n\r\n\r\n\r\nSilent.  ",
    });
    expect(r).toEqual({ rating: 4, title: "Nice card", body: "Works well.\n\nSilent." });
  });
  it("makes an empty or missing title null", () => {
    expect(reviewFieldsSchema.parse({ ...ok, title: "   " }).title).toBeNull();
    expect(reviewFieldsSchema.parse({ rating: 3, body: ok.body }).title).toBeNull();
  });
  it.each([0, 6, 2.5, "x", null, undefined, ""])("refuses the rating %p", (rating) => {
    const res = reviewFieldsSchema.safeParse({ ...ok, rating });
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.issues[0]?.message).toBe("rating_required");
  });
  it("enforces body length after tidying", () => {
    const code = (body: string) => {
      const r = reviewFieldsSchema.safeParse({ ...ok, body });
      return r.success ? "ok" : r.error.issues[0]?.message;
    };
    expect(code("short")).toBe("body_too_short");
    expect(code("   \n  ")).toBe("body_required");
    expect(code("x".repeat(2001))).toBe("body_too_long");
    expect(code("x".repeat(2000))).toBe("ok");
    expect(code("ten chars!")).toBe("ok");
  });
  it("refuses a title over 100 characters and control characters", () => {
    expect(reviewFieldsSchema.safeParse({ ...ok, title: "t".repeat(101) }).success).toBe(false);
    expect(reviewFieldsSchema.safeParse({ ...ok, body: "bad\u0000 text here" }).success).toBe(
      false,
    );
    expect(reviewFieldsSchema.safeParse({ ...ok, title: "a\nb" }).success).toBe(true);
  });
  it("counts Arabic text by characters, not bytes", () => {
    expect(reviewFieldsSchema.safeParse({ ...ok, body: "ممتاز جدا" }).success).toBe(false); // 9 characters
    expect(reviewFieldsSchema.safeParse({ ...ok, body: "ممتاز جدا!" }).success).toBe(true);
  });
});

describe("tidyBody", () => {
  it("keeps single and double line breaks, collapses the rest", () => {
    expect(tidyBody("a  b\n \n\n\n c")).toBe("a b\n\nc");
  });
});

describe("detectReviewLanguage", () => {
  it("detects Arabic, English and mixed text", () => {
    expect(detectReviewLanguage("كارت ممتاز وهادي")).toBe("ar");
    expect(detectReviewLanguage("Great card")).toBe("en");
    expect(detectReviewLanguage("RTX 4060 كارت ممتاز جدا")).toBe("ar");
    expect(detectReviewLanguage("12345 !!!")).toBe("en");
  });
});

describe("reviewerName", () => {
  it("shows the first name and the initial of the last", () => {
    expect(reviewerName("Mona", "Ahmed")).toBe("Mona A.");
    expect(reviewerName("منى", "أحمد")).toBe("منى أ.");
    expect(reviewerName("Mona", "")).toBe("Mona");
    expect(reviewerName(" Mona  ", " ahmed ")).toBe("Mona a.");
  });
});

describe("rating maths", () => {
  it("averages to one decimal and is null with no ratings", () => {
    expect(averageRating(0, 0)).toBeNull();
    expect(averageRating(3, 13)).toBe(4.3);
    expect(averageRating(2, 9)).toBe(4.5);
  });
  it("percentages always add up to 100", () => {
    for (const d of [
      { 1: 1, 2: 1, 3: 1, 4: 0, 5: 0 },
      { 1: 0, 2: 0, 3: 0, 4: 0, 5: 7 },
      { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 },
      { 1: 13, 2: 0, 3: 29, 4: 41, 5: 17 },
    ] as const) {
      const p = distributionPercents(d);
      expect(p[1] + p[2] + p[3] + p[4] + p[5]).toBe(100);
    }
    expect(distributionPercents({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 })).toEqual({
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    });
  });
  it("emits JSON-LD rating only when there are ratings", () => {
    expect(aggregateRatingForJsonLd(0, 0)).toBeNull();
    expect(aggregateRatingForJsonLd(2, 9)).toEqual({ ratingValue: 4.5, reviewCount: 2 });
  });
});

describe("helpers", () => {
  it("falls back to the default sort", () => {
    expect(parseReviewSort("newest")).toBe("newest");
    expect(parseReviewSort("nope")).toBe("helpful");
    expect(parseReviewSort(undefined)).toBe("helpful");
  });
  it("lets a verified person vote on every review but their own", () => {
    const own = { id: "mine", rating: 5, title: null, body: "x", hidden: false };
    expect(voteState(REVIEW_GUEST, "a")).toBe("guest");
    expect(voteState({ kind: "unverified", own: null, helpful: [] }, "a")).toBe("guest");
    expect(voteState({ kind: "visitor", own: null, helpful: [] }, "a")).toBe("member");
    expect(voteState({ kind: "buyer", own, helpful: [] }, "a")).toBe("member");
    expect(voteState({ kind: "buyer", own, helpful: [] }, "mine")).toBe("own");
  });
});

describe("rating in listings", () => {
  it("rounds the average half up in integers, so exact halves never go the wrong way", () => {
    expect(averageTenths(20, 87)).toBe(44); // 4.35 -> 4.4
    expect(averageTenths(20, 79)).toBe(40); // 3.95 -> 4.0
    expect(averageTenths(20, 78)).toBe(39); // 3.90
    expect(averageTenths(0, 0)).toBeNull();
    expect(averageRating(20, 87)).toBe(4.4);
  });

  it("'4 stars and up' is exactly 'the displayed average is at least 4.0'", () => {
    expect(meetsMinRating(20, 79, 4)).toBe(true); // shows 4.0
    expect(meetsMinRating(20, 78, 4)).toBe(false); // shows 3.9
    expect(meetsMinRating(1, 5, 4)).toBe(true);
    expect(meetsMinRating(1, 3, 4)).toBe(false);
    expect(meetsMinRating(0, 0, 4)).toBe(false);
    // Every count and sum a product can have: the filter and the displayed number never disagree.
    for (const min of RATING_FILTER_OPTIONS)
      for (let count = 1; count <= 80; count++)
        for (let sum = count; sum <= 5 * count; sum++)
          expect(meetsMinRating(count, sum, min), `${sum}/${count}`).toBe(
            (averageRating(count, sum) ?? 0) >= min,
          );
  });

  it("scores for the sort: a long record beats a single 5-star review, unrated is not scored", () => {
    const one = ratingSortScore(1, 5) ?? 0;
    const many = ratingSortScore(200, 960) ?? 0; // 4.8 over 200
    expect(many).toBeGreaterThan(one);
    expect(ratingSortScore(0, 0)).toBeNull();
    expect(ratingSortScore(10, 50) ?? 0).toBeGreaterThan(ratingSortScore(10, 45) ?? 0);
    expect(RATING_FILTER_OPTIONS).toEqual([4]);
  });
});
