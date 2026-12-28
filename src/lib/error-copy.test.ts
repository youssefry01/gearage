import { describe, expect, it } from "vitest";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import { locales } from "@/i18n/locales";
import { errorCopy, localeFromPath } from "./error-copy";

describe("the copy of the global error page", () => {
  it("is identical to the message files in every language", () => {
    const messages = { en, ar };
    for (const locale of locales) {
      const m = messages[locale];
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
