import { describe, expect, it } from "vitest";
import { csvRecords, parseCsv, toCsv } from "./csv";

describe("csv", () => {
  it("reads quotes, commas, line breaks, CRLF and a BOM", () => {
    expect(parseCsv('\uFEFFa,"b, c","d ""e"""\r\n1,"x\ny",\n\n')).toEqual([
      ["a", "b, c", 'd "e"'],
      ["1", "x\ny", ""],
    ]);
  });
  it("writes what it can read back, Arabic included", () => {
    const rows = [["كارت شاشة", 'He said "hi", twice', "a\nb"]];
    expect(parseCsv(toCsv(["x", "y", "z"], rows)).slice(1)).toEqual(rows);
  });
  it("never lets a cell run as a formula, and leaves numbers alone", () => {
    expect(toCsv(["a"], [["=HYPERLINK(1)"], ["@x"], ["-5"], [-5]])).toBe(
      "\uFEFFa\r\n'=HYPERLINK(1)\r\n'@x\r\n-5\r\n-5\r\n",
    );
    expect(csvRecords("SKU,Title EN\nA1,'=x").records).toEqual([{ sku: "A1", title_en: "=x" }]);
  });
});
