import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { locales } from "@/i18n/locales";
import { errorCopy, localeFromPath } from "./error-copy";

describe("the copy of the global error page", () => {
  it("is identical to the message files in every language", () => {
    for (const locale of locales) {
      const m = JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")) as {
        Error: { title: string; body: string };
        Common: { tryAgain: string };
      };
      expect(errorCopy[locale]).toEqual({
        title: m.Error.title,
        body: m.Error.body,
        tryAgain: m.Common.tryAgain,
      });
    }
  });

  it("takes the language from the address, and the default when there is none", () => {
    expect(localeFromPath("/ar/account/orders")).toBe("ar");
    expect(localeFromPath("/en")).toBe("en");
    expect(localeFromPath("/")).toBe("en");
    expect(localeFromPath("/arabic")).toBe("en");
  });
});
