/** Escapes text for XML and drops the control characters XML forbids. */
const xml = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export type FeedItem = {
  sku: string;
  title: string;
  description: string;
  url: string;
  image: string;
  /** Piastres. */
  price: number;
  /** The higher price it is reduced from, or null. */
  compareAtPrice: number | null;
  inStock: boolean;
  condition: "new" | "refurbished";
  brand: string | null;
  mpn: string | null;
  category: string;
  isBundle: boolean;
};

const money = (piastres: number) => `${(piastres / 100).toFixed(2)} EGP`;

/** A Google Merchant Center product feed (RSS 2.0). Meta and most comparison sites read the same format. */
export function productFeed(
  store: { name: string; url: string; description: string },
  items: readonly FeedItem[],
): string {
  const rows = items.map((i) => {
    const reduced = i.compareAtPrice !== null && i.compareAtPrice > i.price;
    const fields: [string, string | null][] = [
      ["g:id", i.sku.slice(0, 50)],
      ["title", i.title.slice(0, 150)],
      ["description", i.description.slice(0, 5000)],
      ["link", i.url],
      ["g:image_link", i.image],
      ["g:availability", i.inStock ? "in_stock" : "out_of_stock"],
      ["g:price", money(reduced ? i.compareAtPrice! : i.price)],
      ["g:sale_price", reduced ? money(i.price) : null],
      ["g:condition", i.condition],
      ["g:brand", i.brand],
      ["g:mpn", i.mpn],
      ["g:product_type", i.category],
      ["g:is_bundle", i.isBundle ? "yes" : null],
      // Without a maker's number Google needs to be told there is none.
      ["g:identifier_exists", i.brand && i.mpn ? null : "no"],
    ];
    return `<item>${fields.flatMap(([k, v]) => (v ? [`<${k}>${xml(v)}</${k}>`] : [])).join("")}</item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${xml(store.name)}</title><link>${xml(store.url)}</link><description>${xml(store.description)}</description>
${rows.join("\n")}
</channel></rss>
`;
}
