/** Reads and writes CSV (RFC 4180). Pure. */

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ""));
}

/**
 * One file with a header row. A text that a spreadsheet would run as a formula gets a leading apostrophe, so a product
 * name or a customer's note can never execute on the computer of whoever opens the file. The BOM makes Excel read Arabic.
 */
export function toCsv(
  header: readonly string[],
  rows: readonly (readonly (string | number | null)[])[],
): string {
  const cell = (v: string | number | null): string => {
    if (v === null) return "";
    if (typeof v === "number") return String(v);
    const safe = /^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v) ? `'${v}` : v;
    return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  return `\uFEFF${[header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}

/** Rows as objects by header name (case and spaces ignored). */
export function csvRecords(text: string): { header: string[]; records: Record<string, string>[] } {
  const [first = [], ...rest] = parseCsv(text);
  const header = first.map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  return {
    header,
    records: rest.map((r) =>
      Object.fromEntries(
        header.map((h, i) => [h, (r[i] ?? "").trim().replace(/^'(?=[=+\-@])/, "")]),
      ),
    ),
  };
}
