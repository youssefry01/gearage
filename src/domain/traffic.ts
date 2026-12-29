/** Counting visits (ADR 0057). Pure: which source a visit counts for, and which page a path is. */

/** Sources with a name of their own; every address of theirs counts as one. */
export const SOURCE_NAMES: Readonly<Record<string, string>> = {
  google: "Google",
  bing: "Bing",
  duckduckgo: "DuckDuckGo",
  yahoo: "Yahoo",
  facebook: "Facebook",
  instagram: "Instagram",
  x: "X",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  whatsapp: "WhatsApp",
  reddit: "Reddit",
  github: "GitHub",
};
const HOSTS: readonly [RegExp, string][] = [
  [/(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
  [/(^|\.)yahoo\.com$/, "yahoo"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(x\.com|twitter\.com|t\.co)$/, "x"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"],
  [/(^|\.)reddit\.com$/, "reddit"],
  [/(^|\.)github\.com$/, "github"],
];
/** Typed in, a bookmark, an app, or a page that does not say where it sent someone from. */
export const DIRECT = "direct";
export const OTHER_PAGES = "other";
const HOST = /^(?=.{4,100}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/;

/** `host` is the address of the page before ours, without anything after it. */
export function visitSource(host: string | null | undefined, ownHost: string): string {
  const h = host?.toLowerCase().replace(/^www\./, "") ?? "";
  if (!HOST.test(h) || h === ownHost.toLowerCase().replace(/^www\./, "")) return DIRECT;
  return HOSTS.find(([re]) => re.test(h))?.[1] ?? h;
}

/** Pages for one person count together: which order someone looked at is nobody's business. */
const PERSONAL = ["/account", "/checkout"] as const;

/** The page to count for a path without its language. Anything the store does not have is "other", so nobody can fill the list. */
export function pageKey(path: string, known: ReadonlySet<string>): string {
  const clean = path === "" ? "/" : path;
  const personal = PERSONAL.find((p) => clean === p || clean.startsWith(`${p}/`));
  if (personal) return personal;
  return known.has(clean) ? clean : OTHER_PAGES;
}
