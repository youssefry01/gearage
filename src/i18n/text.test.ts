import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Locale } from "./locales";
import { columnIn, firstIn, textIn } from "./text";

/** A language the store does not have yet: what would happen on the day it is added. */
const unknown = "xx" as Locale;

describe("texts of the store's owner", () => {
  it("are shown in the language asked for", () => {
    expect(textIn({ en: "Monitor", ar: "شاشة" }, "ar")).toBe("شاشة");
    expect(columnIn({ titleEn: "Monitor", titleAr: "شاشة" }, "title", "ar")).toBe("شاشة");
    expect(columnIn({ titleEn: "Monitor", titleAr: "شاشة" }, "title", "en")).toBe("Monitor");
  });
  it("fall back to English when a translation is missing, empty or in a new language", () => {
    expect(textIn({ en: "Monitor" }, "ar")).toBe("Monitor");
    expect(textIn({ en: "Monitor", ar: " " }, "ar")).toBe("Monitor");
    expect(textIn({ en: "Monitor", ar: "شاشة" }, unknown)).toBe("Monitor");
    expect(columnIn({ titleEn: "Monitor", titleAr: null }, "title", "ar")).toBe("Monitor");
    expect(columnIn({ titleEn: "Monitor", titleAr: "شاشة" }, "title", unknown)).toBe("Monitor");
  });
  it("prefer another text in the reader's language over the first one in English", () => {
    const [seo, plain] = [{ en: "Buy monitors" }, { en: "Monitors", ar: "شاشات" }];
    expect(firstIn([seo, plain], "ar")).toBe("شاشات");
    expect(firstIn([seo, plain], "en")).toBe("Buy monitors");
    expect(firstIn([null, undefined, { en: null }], "ar")).toBe("");
  });
});

describe("the code", () => {
  // Egyptian documents carry Arabic next to the reader's language, so the invoice may ask which one comes first.
  const MAY_ASK = ["src/features/orders/invoice-document.tsx"];
  it("never decides between English and Arabic by hand: a new language would be left out", () => {
    const asking = globSync("src/**/*.{ts,tsx}")
      .map((f) => f.replaceAll("\\", "/"))
      .filter((f) => !f.includes("/generated/") && !f.includes(".test.") && !MAY_ASK.includes(f))
      .filter((f) => /[!=]== "ar"|enum\(\["en", "ar"\]\)/.test(readFileSync(f, "utf8")));
    expect(asking).toEqual([]);
  });
});
