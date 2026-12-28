import { describe, expect, it } from "vitest";
import { diffLines, parseInline, parseMarkdown } from "./markdown";

describe("markdown", () => {
  it("reads headings, paragraphs and both kinds of list", () => {
    expect(
      parseMarkdown("## One\nfirst\nline\n\n- a\n- **b**\n1. x\n\nend").map((b) => b.kind),
    ).toEqual(["heading", "paragraph", "list", "list", "paragraph"]);
  });
  it("keeps only safe links; markup is always text", () => {
    expect(parseInline("see [us](/contact) and [bad](javascript:alert(1)) <script>")).toEqual([
      { kind: "text", text: "see " },
      { kind: "link", text: "us", href: "/contact" },
      { kind: "text", text: " and " },
      { kind: "text", text: "bad" },
      { kind: "text", text: ") <script>" },
    ]);
    expect(parseInline("[x](//evil.test)")).toEqual([{ kind: "text", text: "x" }]);
  });
  it("shows what a new version adds and removes", () => {
    expect(diffLines("a\nb\nc", "a\nc\nd").map((l) => `${l.kind}:${l.text}`)).toEqual([
      "same:a",
      "removed:b",
      "same:c",
      "added:d",
    ]);
  });
});
