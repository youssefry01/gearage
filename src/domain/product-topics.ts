import { FEATURED_TAG } from "./home";
import { clearedFilters, listingFacets, listingQuery, parseListingParams } from "./listing";
import type { ListingFilters, SpecSelection } from "./listing";
import { buildSpecRows, type Bilingual, type SpecDisplay } from "./product-page";
import type { SpecDef } from "./specs";

/** One link under the product's facts: something people shop by, and the list of products that share it. */
export type ProductTopic = {
  /** What the value is about ("Socket"); null when it speaks for itself (a tag, "RGB lighting"). */
  label: Bilingual | null;
  value: SpecDisplay;
  /** Category path and canonical query of the list. */
  path: string;
  query: string;
};

/** How many products of a category have a tag or a spec value. */
export type TopicCounts = {
  path: string;
  tags: Readonly<Record<string, number>>;
  specs: Readonly<Record<string, unknown>>;
};

const MAX_SPECS = 5;
const MAX_TAGS = 4;
/** A longer list ("fits six sockets") describes the product; it is not what someone shops by. */
const MAX_LIST = 2;
/** The name people use for a resolution, so "1440p" is not offered next to "2560x1440". */
const SAME_AS: Readonly<Record<string, string>> = {
  "1920x1080": "1080p",
  "2560x1440": "1440p",
  "3840x2160": "4k",
};
const NOTHING = new Set(["none", "no"]);

const words = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}.]+/gu, " ")
    .trim()} `;

/**
 * The links of a product: its key specifications first (in the category's filter order), then its tags. Each opens the
 * category filtered by exactly that. One that would only lead back to this product is left out, and so is a tag that a
 * specification already says. The counts come narrowest category first; a tag that is rare there may be wider known.
 */
export function productTopics(input: {
  defs: readonly SpecDef[];
  specs: Readonly<Record<string, unknown>>;
  tags: readonly { slug: string; name: Bilingual }[];
  counts: readonly TopicCounts[];
}): ProductTopic[] {
  const [own] = input.counts;
  if (!own) return [];
  const none = clearedFilters(parseListingParams({}));
  const link = (path: string, over: Partial<ListingFilters>) => ({
    path,
    query: listingQuery({ ...none, ...over }),
  });
  const shared = (key: string, value: string | null): boolean => {
    const entry = own.specs[key] as { counts?: Record<string, number>; count?: number } | undefined;
    return ((value === null ? entry?.count : entry?.counts?.[value]) ?? 0) > 1;
  };

  const topics: ProductTopic[] = [];
  const said: string[] = [];
  const add = (
    def: SpecDef,
    raw: string | null,
    value: SpecDisplay,
    label: Bilingual | null,
    text: string,
  ) => {
    if (topics.length >= MAX_SPECS || !shared(def.key, raw)) return;
    const selection: SpecSelection = raw === null ? { on: true } : { values: [raw] };
    topics.push({ label, value, ...link(own.path, { specs: { [def.key]: selection } }) });
    said.push(words(text), words(SAME_AS[text] ?? text));
  };
  for (const def of listingFacets(input.defs)) {
    const row = buildSpecRows([def], input.specs)[0];
    if (!row) continue;
    const { display, label } = row;
    if (def.facet === "TOGGLE") {
      if (display.kind === "boolean" && display.value)
        add(def, null, { kind: "text", text: label }, null, label.en);
    } else if (def.facet === "CHECKBOX") {
      if (display.kind === "list") {
        if (display.items.length <= MAX_LIST)
          for (const item of display.items)
            add(def, item, { kind: "text", text: { en: item, ar: item } }, label, item);
      } else if (display.kind !== "boolean") {
        const raw = String(input.specs[def.key]);
        if (!NOTHING.has(raw.toLowerCase()))
          add(def, raw, display, label, display.kind === "text" ? display.text.en : raw);
      }
    }
  }

  const tags = input.tags.flatMap((tag): ProductTopic[] => {
    // "Featured" is how the store arranges its home page, not something about the product.
    if (tag.slug === FEATURED_TAG || said.some((s) => s.includes(words(tag.name.en)))) return [];
    const where = input.counts.find((c) => (c.tags[tag.slug] ?? 0) > 1);
    return where
      ? [
          {
            label: null,
            value: { kind: "text", text: tag.name },
            ...link(where.path, { tags: [tag.slug] }),
          },
        ]
      : [];
  });
  return [...topics, ...tags.slice(0, MAX_TAGS)];
}
