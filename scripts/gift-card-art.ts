/**
 * Draws the pictures of the sample gift cards into prisma/seed/gift-cards/pictures: our own simple design with the brand's mark
 * (docs/ASSETS.md), the amount and the region. Run it after adding a card to prisma/seed/gift-cards/data.ts:
 *
 *   npm run giftcards:art            (PW_CHROMIUM_PATH points to another Chromium when needed)
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { BRAND_LOGOS } from "@/config/brand-logos";
import { giftCards, giftPicture, type GiftCard } from "../prisma/seed/gift-cards/data";

const OUT = resolve("prisma/seed/gift-cards/pictures");
const SIZE = 1000;

/** Two shades for the card and one accent, close to what people know the brand by. */
const LOOK: Record<string, { from: string; to: string; mark: string; accent: string }> = {
  valorant: { from: "#17242f", to: "#0b131a", mark: "#ff4655", accent: "#ff4655" },
  "league-of-legends": { from: "#0c2036", to: "#050d18", mark: "#d6a94a", accent: "#d6a94a" },
  "riot-games": { from: "#e01f34", to: "#9c0b1d", mark: "#ffffff", accent: "#ffd9de" },
  steam: { from: "#28415a", to: "#101a26", mark: "#ffffff", accent: "#7cc4f4" },
  roblox: { from: "#34373c", to: "#16181b", mark: "#ffffff", accent: "#cfd3da" },
  playstation: { from: "#1273d4", to: "#003a86", mark: "#ffffff", accent: "#bfe0ff" },
};

const mark = (brand: string, color: string, style: string) =>
  `<svg viewBox="0 0 24 24" fill="${color}" style="${style}"><path d="${BRAND_LOGOS[brand]}"/></svg>`;

function cardHtml(card: GiftCard): string {
  const look = LOOK[card.brand]!;
  return `
  <div class="card" style="background:linear-gradient(135deg,${look.from},${look.to})">
    ${mark(card.brand, look.mark, "position:absolute;inset-inline-end:-70px;top:-30px;width:560px;opacity:.10")}
    <div class="top">
      ${mark(card.brand, look.mark, "width:68px;height:68px")}
      <span class="name">${card.brandName}</span>
    </div>
    <div class="bottom">
      <div><p class="kind" style="color:${look.accent}">Gift Card</p><p class="amount" style="font-size:${card.label.length > 5 ? 100 : 124}px">${card.label}</p>${card.printed ? `<p class="points">${card.printed}</p>` : ""}</div>
      <p class="region">${card.regionName.en}</p>
    </div>
  </div>`;
}

async function main(): Promise<void> {
  const fonts = await Promise.all(
    [500, 700].map(async (weight) => {
      const file = join(
        "node_modules/@fontsource/ibm-plex-sans/files",
        `ibm-plex-sans-latin-${weight}-normal.woff2`,
      );
      return `@font-face{font-family:Plex;font-weight:${weight};src:url(data:font/woff2;base64,${(await readFile(file)).toString("base64")})}`;
    }),
  );
  const css = `${fonts.join("")}
    *{margin:0;box-sizing:border-box} body{font-family:Plex;color:#fff}
    .stage{width:${SIZE}px;height:${SIZE}px;display:grid;place-items:center;background:#fff}
    .card{position:relative;overflow:hidden;width:920px;height:580px;border-radius:44px;padding:52px 56px;display:flex;
      flex-direction:column;justify-content:space-between;box-shadow:0 2px 6px rgba(10,16,24,.18),0 40px 60px -26px rgba(10,16,24,.42)}
    .card::after{content:"";position:absolute;inset:0;border-radius:44px;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.14)}
    .top{display:flex;align-items:center;gap:22px} .name{font-size:46px;font-weight:700;letter-spacing:-.01em}
    .bottom{display:flex;align-items:flex-end;justify-content:space-between;gap:24px}
    .kind{font-size:32px;font-weight:500} .amount{font-size:124px;font-weight:700;line-height:1.02;letter-spacing:-.03em;white-space:nowrap}
    .points{font-size:38px;font-weight:500;padding-top:10px}
    .region{font-size:32px;font-weight:500;padding-bottom:16px;text-align:right;max-width:330px}`;
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH });
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
  for (const card of giftCards) {
    await page.setContent(`<style>${css}</style><div class="stage">${cardHtml(card)}</div>`);
    await page.evaluate(() => document.fonts.ready);
    const png = await page.screenshot();
    await writeFile(
      join(OUT, giftPicture(card)),
      await sharp(png).webp({ quality: 88 }).toBuffer(),
    );
  }
  await browser.close();
  console.log(`${giftCards.length} pictures in ${OUT}`);
}

main().then(
  () => process.exit(0),
  (err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  },
);
