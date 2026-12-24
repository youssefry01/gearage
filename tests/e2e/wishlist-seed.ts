import { withLocalDb } from "./restock";

/** In stock all through the e2e run (the reviews seed uses it too), and a seeded sold-out part. */
export const WISHLIST_PART_SLUG = "nvidia-geforce-rtx-5080-founders-edition-16gb";
export const WISHLIST_BUNDLE_SLUG = "budget-gaming-pc-ryzen-5-5600-rtx-4060";
/** Sold out in the seed (stock 0) and never restocked by any spec: the page where "Email me when it's back" shows. */
export const SOLD_OUT_SLUG = "gigabyte-radeon-rx-7600-gaming-oc-8gb";

/**
 * Plain SQL against the LOCAL development database (see `withLocalDb`): the matrix account saves a part and a bundle
 * and waits for the sold-out card, so `/account/wishlist` and the stock-alerts part of `/account/notifications` have
 * real rows in the matrices. Idempotent. Does nothing without DATABASE_URL.
 */
export async function seedMatrixWishlist(matrixEmail: string): Promise<void> {
  await withLocalDb(async (client) => {
    const user = await client.query<{ id: string }>(`SELECT "id" FROM "user" WHERE "email" = $1`, [
      matrixEmail,
    ]);
    const userId = user.rows[0]?.id;
    if (!userId) return;
    const products = await client.query<{ id: string; slug: string }>(
      `SELECT "id","slug" FROM "product" WHERE "slug" = ANY($1) AND "deletedAt" IS NULL`,
      [[WISHLIST_PART_SLUG, WISHLIST_BUNDLE_SLUG, SOLD_OUT_SLUG]],
    );
    const idOf = (slug: string) => products.rows.find((p) => p.slug === slug)?.id;
    for (const slug of [WISHLIST_PART_SLUG, WISHLIST_BUNDLE_SLUG]) {
      const productId = idOf(slug);
      if (!productId) continue;
      await client.query(
        `INSERT INTO "wishlist_item" ("userId","productId","createdAt")
         VALUES ($1, $2, now() AT TIME ZONE 'UTC') ON CONFLICT DO NOTHING`,
        [userId, productId],
      );
    }
    const soldOut = idOf(SOLD_OUT_SLUG);
    if (soldOut) {
      await client.query(
        `INSERT INTO "stock_alert" ("id","userId","productId","locale","createdAt")
         VALUES (gen_random_uuid(), $1, $2, 'en', now() AT TIME ZONE 'UTC')
         ON CONFLICT ("userId","productId") DO NOTHING`,
        [userId, soldOut],
      );
    }
  });
}
