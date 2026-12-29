export type TextBlock =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] };

/**
 * A long description as staff type it: an empty line starts a new paragraph, lines that start with "- " are a list, and a
 * line that starts with "# " is a small heading. Nothing else is special, so no markup can get in.
 */
export function textBlocks(text: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  let open = false;
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    const last = blocks.at(-1);
    if (!line) open = false;
    else if (line.startsWith("# ")) {
      blocks.push({ kind: "heading", text: line.slice(2).trim() });
      open = false;
    } else if (/^[-•] /.test(line)) {
      const item = line.slice(2).trim();
      if (last?.kind === "list" && open) last.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
      open = true;
    } else {
      if (last?.kind === "paragraph" && open) last.text += `\n${line}`;
      else blocks.push({ kind: "paragraph", text: line });
      open = true;
    }
  }
  return blocks;
}
