import { describe, expect, it } from "vitest";
import { plainText, textBlocks } from "./text-blocks";

describe("textBlocks", () => {
  it("reads paragraphs, a heading and a list", () => {
    expect(textBlocks("One\nstill one\n\nTwo\n\n# Features\n- First\n- Second\n\nEnd")).toEqual([
      { kind: "paragraph", text: "One\nstill one" },
      { kind: "paragraph", text: "Two" },
      { kind: "heading", text: "Features" },
      { kind: "list", items: ["First", "Second"] },
      { kind: "paragraph", text: "End" },
    ]);
  });

  it("starts a list right after a line, and a new one after a gap", () => {
    expect(textBlocks("In the box:\r\n• Cable\r\n\r\n- Stand")).toEqual([
      { kind: "paragraph", text: "In the box:" },
      { kind: "list", items: ["Cable"] },
      { kind: "list", items: ["Stand"] },
    ]);
  });

  it("keeps markup as plain text and an empty text empty", () => {
    expect(textBlocks("<b>x</b> - y")).toEqual([{ kind: "paragraph", text: "<b>x</b> - y" }]);
    expect(textBlocks(" \n\n ")).toEqual([]);
  });
});

describe("plainText", () => {
  it("keeps the words and drops the marks", () => {
    expect(plainText("Quiet and small.\n\n# In the box\n- Cable\n- Stand\n\nEnjoy")).toBe(
      "Quiet and small. In the box. Cable, Stand. Enjoy.",
    );
    expect(plainText("")).toBe("");
  });
});
