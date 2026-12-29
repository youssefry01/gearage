import { GLYPHS, type GlyphKind } from "./glyphs";

/**
 * Drawn on white like the makers' own product photos, so a shelf with both looks like one shelf. Quiet greys only: a
 * drawing should not draw more attention than a photo.
 */
const PAPER = "#FFFFFF";
const PANEL = "#F3F5F6";
const LINE = "#2A3239";
const SOFT = "#8A959E";
const TEXT = "#0D1114";
const MUTED = "#5B6770";
const FONT = "'IBM Plex Sans', 'Segoe UI', system-ui, -apple-system, Arial, sans-serif";

const escapeXml = (s: string): string =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/** Greedy word wrap into at most `maxLines` lines of about `maxChars`; the last line is cut with an ellipsis. */
export function wrap(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if (line && `${line} ${w}`.length > maxChars) {
      lines.push(line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  const last = kept[maxLines - 1] as string;
  kept[maxLines - 1] = `${last.slice(0, Math.max(maxChars - 1, 1)).trimEnd()}\u2026`;
  return kept;
}

const frame = (w: number, h: number, label: string, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escapeXml(label)}">` +
  `<rect width="${w}" height="${h}" fill="${PAPER}"/>${body}</svg>\n`;

/** The glyphs live in a 400 x 400 box; the stroke keeps its width whatever the scale. */
const glyph = (kind: GlyphKind, x: number, y: number, scale: number): string =>
  `<g transform="translate(${x} ${y}) scale(${scale})" stroke-width="${(9 / scale).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">` +
  `${GLYPHS[kind]({ a: LINE, f: SOFT })}</g>`;

const centred = (text: string, x: number, y: number, size: number, fill: string, weight = 400) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}">${escapeXml(text)}</text>`;

const NOTE = "Illustration";

/** Product image 1: the glyph alone. The card and the page already say what it is. 800 x 800. */
export function productMain(input: { brand: string; model: string; kind: GlyphKind }): string {
  return frame(
    800,
    800,
    `${input.brand} ${input.model} (illustrative placeholder)`,
    glyph(input.kind, 160, 130, 1.2) + centred(NOTE, 400, 740, 24, MUTED),
  );
}

/** Product image 2: a smaller glyph over up to three spec chips. 800 x 800. */
export function productDetail(input: {
  brand: string;
  model: string;
  kind: GlyphKind;
  chips: string[];
}): string {
  const chips = input.chips.slice(0, 3);
  return frame(
    800,
    800,
    `${input.brand} ${input.model} key specs (illustrative placeholder)`,
    glyph(input.kind, 220, 60, 0.9) +
      chips
        .map(
          (chip, i) =>
            `<rect x="150" y="${480 + i * 76}" width="500" height="60" rx="30" fill="${PANEL}"/>` +
            centred(chip, 400, 518 + i * 76, 24, TEXT, 500),
        )
        .join("") +
      centred(NOTE, 400, 760, 24, MUTED),
  );
}

/** Showcase block image. 1200 x 675. */
export function showcaseImage(input: { kind: GlyphKind; title: string; index: number }): string {
  const flip = input.index % 2 === 0;
  const x = flip ? 330 : 870;
  return frame(
    1200,
    675,
    `${input.title} (illustrative placeholder)`,
    glyph(input.kind, flip ? 660 : 120, 118, 1.1) +
      wrap(input.title, 22, 2)
        .map((line, i) => centred(line, x, 320 + i * 54, 42, TEXT, 600))
        .join("") +
      centred(NOTE, x, 440, 22, MUTED),
  );
}

/** Category tile. 800 x 600. */
export function categoryTile(input: { name: string; kind: GlyphKind }): string {
  return frame(
    800,
    600,
    `${input.name} (illustrative placeholder)`,
    glyph(input.kind, 200, 40, 1) +
      centred(wrap(input.name, 30, 1)[0] ?? "", 400, 530, 40, TEXT, 600),
  );
}

/** Brand wordmark tile (text only: never a reproduction of a real logo). 480 x 200. */
export function brandTile(name: string): string {
  return frame(
    480,
    200,
    `${name} (placeholder wordmark)`,
    centred(name, 240, 116, name.length > 12 ? 38 : 52, TEXT, 700),
  );
}
