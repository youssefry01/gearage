import { describe, expect, it } from "vitest";
import { livePath, publicPath } from "./live-pages";

const live = (address: string) => {
  const url = new URL(address, "https://shop.example");
  return livePath(url.pathname, url.searchParams);
};

describe("cached and live pages", () => {
  it("answers from the cache without a query, or with one that only says where someone came from", () => {
    for (const a of [
      "/en/c/components/cpus",
      "/ar/p/rtx-4060",
      "/en/c/monitors?utm_source=mail&fbclid=x",
      "/en/p/rtx-4060?anything=1",
      "/en/search?q=x",
      "/en/c",
    ])
      expect(live(a), a).toBeNull();
  });
  it("answers filters, sorts and review pages live, in every language", () => {
    expect(live("/en/c/components/cpus?spec.socket=AM5")).toBe("/en/live/c/components/cpus");
    expect(live("/pt-br/c/monitors?page=2&utm_source=x")).toBe("/pt-br/live/c/monitors");
    expect(live("/ar/p/rtx-4060?rsort=newest")).toBe("/ar/live/p/rtx-4060");
  });
  it("knows the inner address, to send people to the real one", () => {
    expect(publicPath("/en/live/c/monitors")).toBe("/en/c/monitors");
    expect(publicPath("/en/c/live/monitors")).toBeNull();
    expect(publicPath("/en/live")).toBeNull();
  });
});
