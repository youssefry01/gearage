import { describe, expect, it } from "vitest";
import {
  codeHint,
  codeIdentity,
  paidPerCode,
  parseUpload,
  reportProblemSchema,
  UPLOAD_MAX,
} from "./gift-codes";

describe("uploading codes", () => {
  it("reads a code per line, with or without a reference", () => {
    expect(parseUpload("AAAA-BBBB, INV-7\r\n\r\nCCCC-DDDD\nEEEE\tbox 3;x", "March")).toEqual({
      ok: true,
      lines: [
        { line: 1, code: "AAAA-BBBB", reference: "INV-7" },
        { line: 3, code: "CCCC-DDDD", reference: "March-2" },
        { line: 4, code: "EEEE", reference: "box 3;x" },
      ],
    });
  });
  it("names the lines that are wrong", () => {
    expect(parseUpload("AAAA-BBBB,1\nAAAABBBB,2\nabc,3\nDDDDD,1", "m")).toEqual({
      ok: false,
      issue: "lines",
      problems: [
        { line: 2, issue: "duplicate_code" },
        { line: 3, issue: "code_length" },
        { line: 4, issue: "duplicate_reference" },
      ],
    });
  });
  it("refuses nothing and too much", () => {
    expect(parseUpload(" \n ", "m")).toEqual({ ok: false, issue: "empty" });
    const many = Array.from({ length: UPLOAD_MAX + 1 }, (_, i) => `CODE-${i}`).join("\n");
    expect(parseUpload(many, "m")).toEqual({ ok: false, issue: "too_many" });
  });
  it("keeps case, and shows too little of a code to use it", () => {
    expect(codeIdentity("ab-CD 12")).toBe("abCD12");
    expect(codeHint("AAAA-BBBB-CCCC-7F3K")).toBe("7F3K");
    expect(codeHint("1234567890")).toBe("90");
  });
});

describe("problems", () => {
  const report = {
    codeId: "0198c1f2-0000-7000-8000-000000000000",
    reason: "INVALID",
    details: "It says the code is not valid.",
  };
  it("takes an https link to the recording, or none", () => {
    const link = (videoUrl: string) => reportProblemSchema.safeParse({ ...report, videoUrl });
    expect(link("").data?.videoUrl).toBeNull();
    expect(link("https://youtu.be/abc").success).toBe(true);
    for (const bad of ["http://x.example/v", "javascript:alert(1)", "https://a b"])
      expect(link(bad).success, bad).toBe(false);
  });
  it("never gives back more than the line cost", () => {
    const parts = [0, 1, 2].map((i) => paidPerCode(1000, 3, i));
    expect(parts).toEqual([334, 333, 333]);
  });
});
