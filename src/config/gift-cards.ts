/** Where the codes of a brand are redeemed, by brand slug: the official pages. A brand that is not listed shows no link. */
export const REDEEM_PAGES: Readonly<Record<string, string>> = {
  valorant: "https://shop.riotgames.com/redeem",
  "league-of-legends": "https://shop.riotgames.com/redeem",
  "riot-games": "https://shop.riotgames.com/redeem",
  steam: "https://store.steampowered.com/account/redeemwalletcode",
  roblox: "https://www.roblox.com/redeem",
  playstation: "https://www.playstation.com/redeem",
};

/** The page for a brand by its name, as an order keeps it. Null for no brand and for one that is not listed. */
export const redeemPage = (brandName: string | null): string | null =>
  REDEEM_PAGES[(brandName ?? "").trim().toLowerCase().replace(/\s+/g, "-")] ?? null;
