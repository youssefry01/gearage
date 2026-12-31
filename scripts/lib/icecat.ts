import { z } from "zod";

/**
 * Official product pictures from Open Icecat, the free part of a catalogue shops take manufacturer data from
 * (docs/ASSETS.md). Only this list is in the repository: the pictures go straight into the store's own storage.
 * Each entry was matched by the maker's part number and its picture was looked at before it was added.
 */
export const ICECAT_PRODUCTS: Readonly<Record<string, readonly [brand: string, code: string]>> = {
  "GPU-ASUS-PROART-RTX4060-O8G": ["ASUS", "PROART-RTX4060-O8G"],
  "MB-GIGABYTE-B550-AORUS-ELITE-V2": ["Gigabyte", "B550 AORUS ELITE V2"],
  "MON-ALIENWARE-AW2521HFLA": ["DELL", "AW2521HFLA"],
  "PAD-SONY-DUALSENSE-BLACK": ["Sony", "9827696"],
  "PAD-SONY-DUALSENSE-WHITE": ["Sony", "CFI-ZCT1W"],
  "PAD-SONY-DUALSHOCK-4-BLACK": ["Sony", "CUH-ZCT2"],
  "RAM-XPG-SPECTRIX-D60G-16G-3600": ["ADATA", "AX4U36008G18A-DT60"],
  "SSD-GIGABYTE-AORUS-GEN4-1TB": ["Gigabyte", "GP-ASM2NE6100TTTD"],
  "GPU-ASUS-DUAL-RTX4060-O8G": ["ASUS", "DUAL-RTX4060-O8G"],
  "GPU-ASUS-PRIME-RTX5070-O12G": ["ASUS", "PRIME-RTX5070-O12G"],
  "GPU-GIGABYTE-RTX5060TI-WF-16G": ["Gigabyte", "GV-N506TWF2OC-16GD"],
  "GPU-GIGABYTE-RX7600-GAMING-OC-8G": ["Gigabyte", "GV-R76GAMING OC-8GD"],
  "GPU-GIGABYTE-RX9070XT-GAMING-OC-16G": ["Gigabyte", "GV-R9070XTGAMING OC-16GD"],
  "GPU-MSI-RTX5060-VENTUS2X-8G": ["MSI", "GeForce RTX 5060 8G VENTUS 2X OC"],
  "GPU-MSI-RTX5070TI-GAMINGTRIO-16G": ["MSI", "GeForce RTX 5070 Ti 16G GAMING TRIO OC"],
  "HS-HYPERX-CLOUD-II": ["HyperX", "KHX-HSCP-RD"],
  "LAP-ASUS-TUF-A15-FA507NV": ["ASUS", "FA507NV-LP023W"],
  "LAP-ASUS-ZENBOOK-14-OLED-UX3405MA": ["ASUS", "UX3405MA-PP287W"],
  // The part number sold in the Middle East: the same body, screen and graphics card.
  "LAP-LENOVO-LOQ-15IRX9": ["Lenovo", "83DV0007AX"],
  "LAP-LENOVO-THINKPAD-E14-G5": ["Lenovo", "21JK0059GE"],
  "MB-ASUS-TUF-B650-PLUS-WIFI": ["ASUS", "90MB1BZ0-M0EAY0"],
  "MB-ASUS-TUF-B760-PLUS-WIFI-D4": ["ASUS", "90MB1DF0-M0EAY0"],
  "MB-GIGABYTE-B550M-DS3H": ["Gigabyte", "B550M DS3H"],
  "MB-GIGABYTE-Z790-AORUS-ELITE-AX": ["Gigabyte", "Z790 AORUS ELITE AX"],
  "MB-MSI-MAG-B650-TOMAHAWK-WIFI": ["MSI", "MAG B650 TOMAHAWK WIFI"],
  "MB-MSI-PRO-B650M-A-WIFI": ["MSI", "PRO B650M-A WIFI"],
  "MB-MSI-PRO-B760M-A-WIFI-DDR4": ["MSI", "PRO B760M-A WIFI DDR4"],
  "MIC-HYPERX-QUADCAST-S": ["HyperX", "HMIQ1S-XX-RG/G"],
  "MON-GIGABYTE-M27Q": ["Gigabyte", "M27Q"],
  "MON-LG-24MR400-B": ["LG", "24MR400-B"],
  "MON-LG-27GP850-B": ["LG", "27GP850-B"],
  "MON-LG-27UP850N-W": ["LG", "27UP850N-W"],
  "MON-SAMSUNG-ODYSSEY-G5-34": ["Samsung", "LC34G55TWWPXEN"],
  "NET-TPLINK-ARCHER-AX55": ["TP-Link", "Archer AX55"],
  "NET-TPLINK-ARCHER-TX20E": ["TP-Link", "Archer TX20E"],
  "NET-TPLINK-TL-SG108": ["TP-Link", "TL-SG108"],
  "PSU-MSI-MAG-A850GL-PCIE5": ["MSI", "MAG A850GL PCIE5"],
  "PSU-MSI-MPG-A1000G-PCIE5": ["MSI", "MPG A1000G PCIE5"],
  "RAM-KINGSTON-FURY-D4-16G-3200": ["Kingston", "KF432C16BBK2/16"],
  "RAM-KINGSTON-FURY-D5-16G-5600": ["Kingston", "KF556C40BBK2-16"],
  "RAM-KINGSTON-FURY-D5-32G-6000": ["Kingston", "KF560C40BBK2-32"],
  "RAM-KINGSTON-RENEGADE-D5-32G-6400": ["Kingston", "KF564C32RSK2-32"],
  "SSD-KINGSTON-NV3-1TB": ["Kingston", "SNV3S/1000G"],
  "SSD-SAMSUNG-870EVO-1TB": ["Samsung", "MZ-77E1T0BW"],
  "SSD-SAMSUNG-990EVO-1TB": ["Samsung", "MZ-V9E1T0BW"],
  "SSD-SAMSUNG-990PRO-2TB": ["Samsung", "MZ-V9P2T0BW"],
};

/** Where these pictures live, so they can be told from staff uploads and removed together. */
export const ICECAT_PREFIX = "products/icecat/";

export function icecatUrl(username: string, brand: string, code: string): string {
  const url = new URL("https://live.icecat.biz/api");
  url.search = new URLSearchParams({
    lang: "EN",
    shopname: username,
    Brand: brand,
    ProductCode: code,
  }).toString();
  return url.toString();
}

const address = z.url({ protocol: /^https$/, hostname: /(^|\.)icecat\.biz$/ });
const id = z.union([z.string(), z.number()]).transform(String);
const reserved = z.union([z.string(), z.number()]).optional();
const picture = z.object({
  ID: id,
  Pic: address,
  IsMain: z.string().optional(),
  IsPrivate: reserved,
  Size: z.coerce.number().optional().catch(undefined),
});
const banner = z.object({ ReasonToBuyID: id, HighPic: address, IsPrivate: reserved });
const answer = z.object({
  data: z.object({
    Gallery: z.array(z.unknown()),
    ReasonsToBuy: z.array(z.unknown()).nullish(),
  }),
});

/** Looked at and left out: a bottle that comes with a card, a near-copy, two with a grey border, and one with drawn arrows. */
const LEFT_OUT = new Set(["104400248", "76546783", "95234471", "95234470", "46614430"]);
/** As many as the product editor allows. */
const MAX_PICTURES = 12;
/** Some originals are print files of 25 MB and more; one of them holds up everything behind it. */
const MAX_BYTES = 10_000_000;

export type OpenPicture = { id: string; url: string };
const isOpen = (p: { IsPrivate?: string | number | undefined }) =>
  String(p.IsPrivate ?? "0") === "0";
const read = <T>(list: readonly unknown[], schema: z.ZodType<T>): T[] =>
  list.flatMap((entry) => {
    const parsed = schema.safeParse(entry);
    return parsed.success ? [parsed.data] : [];
  });

/**
 * The pictures that are open to everyone: `gallery` with the main one first, and `banners` that show one feature each. Brands
 * can reserve pictures (`IsPrivate`); those are never used. Without an open main picture the gallery is empty.
 */
export function openPictures(body: unknown): { gallery: OpenPicture[]; banners: OpenPicture[] } {
  const parsed = answer.safeParse(body);
  if (!parsed.success) return { gallery: [], banners: [] };
  const all = read(parsed.data.data.Gallery, picture).filter(isOpen);
  const main = all.find((p) => p.IsMain === "Y");
  return {
    gallery: main
      ? [
          main,
          ...all.filter((p) => p !== main && !LEFT_OUT.has(p.ID) && (p.Size ?? 0) <= MAX_BYTES),
        ]
          .slice(0, MAX_PICTURES)
          .map((p) => ({ id: p.ID, url: p.Pic }))
      : [],
    banners: read(parsed.data.data.ReasonsToBuy ?? [], banner)
      .filter(isOpen)
      .map((p) => ({ id: p.ReasonToBuyID, url: p.HighPic })),
  };
}

/** The notice the licence asks for next to every copy, in its own words. */
export const icecatCredit = (year: number) => ({
  credit: `Database Right data-sheet ${year} Icecat. All rights reserved.`,
  sourceUrl: "https://icecat.biz/",
  license: "Open Content License",
  licenseUrl: "https://iceclog.com/open-content-license/",
});
