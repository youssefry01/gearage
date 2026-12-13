import { withLocalDb } from "./restock";

/** The two product pages in the matrices (viewports.ts PAGES) get reviews, so the list, the bars and the badge are measured. */
export const REVIEWED_PART_SLUG = "nvidia-geforce-rtx-5080-founders-edition-16gb";
export const REVIEWED_BUNDLE_SLUG = "budget-gaming-pc-ryzen-5-5600-rtx-4060";

const REVIEWERS = [
  { email: "e2e-reviewer-1@example.test", first: "Omar", last: "Said" },
  { email: "e2e-reviewer-2@example.test", first: "Nour", last: "Fathy" },
  { email: "e2e-reviewer-3@example.test", first: "Layla", last: "Mansour" },
] as const;

/**
 * Plain SQL against the LOCAL development database (see `withLocalDb`): three throw-away reviewers write reviews of
 * the part (one in Arabic, one long, one with a headline) and one of them reviews the bundle together with the matrix
 * account, so `/account/reviews` has a row. Idempotent: a second run changes nothing. Does nothing without DATABASE_URL.
 */
export async function seedMatrixReviews(matrixEmail: string): Promise<void> {
  await withLocalDb(async (client) => {
    for (const r of REVIEWERS) {
      await client.query(
        `INSERT INTO "user" ("id","name","email","emailVerified","firstName","lastName","phone","termsAcceptedAt","termsVersion",
           "privacyAcceptedAt","privacyVersion","createdAt","updatedAt")
         VALUES (gen_random_uuid(), $2, $1, true, $3, $4, '+201012345678', now() AT TIME ZONE 'UTC', 'e2e',
           now() AT TIME ZONE 'UTC', 'e2e', now() AT TIME ZONE 'UTC', now() AT TIME ZONE 'UTC')
         ON CONFLICT ("email") DO NOTHING`,
        [r.email, `${r.first} ${r.last}`, r.first, r.last],
      );
    }
    const users = await client.query<{ id: string; email: string }>(
      `SELECT "id","email" FROM "user" WHERE "email" = ANY($1)`,
      [[...REVIEWERS.map((r) => r.email), matrixEmail]],
    );
    const idOf = (email: string) => users.rows.find((u) => u.email === email)!.id;
    const products = await client.query<{ id: string; slug: string }>(
      `SELECT "id","slug" FROM "product" WHERE "slug" = ANY($1) AND "deletedAt" IS NULL`,
      [[REVIEWED_PART_SLUG, REVIEWED_BUNDLE_SLUG]],
    );
    const productOf = (slug: string) => products.rows.find((p) => p.slug === slug)?.id;
    const part = productOf(REVIEWED_PART_SLUG);
    const bundle = productOf(REVIEWED_BUNDLE_SLUG);
    if (!part || !bundle) return;

    const rows: [string, string, number, string | null, string, string][] = [
      [
        part,
        REVIEWERS[0].email,
        5,
        "Quiet and fast",
        "Runs cool and quiet under load, and the driver install was painless. Worth every pound.",
        "en",
      ],
      [
        part,
        REVIEWERS[1].email,
        4,
        null,
        "كارت ممتاز وهادي جدا، الأداء قوي في الألعاب والتبريد كويس. السعر مرتفع شوية لكنه يستاهل.",
        "ar",
      ],
      [
        part,
        REVIEWERS[2].email,
        2,
        "Coil whine",
        "Good frame rates but there is audible coil whine at high load. Returned it for a replacement. "
          .repeat(3)
          .trim(),
        "en",
      ],
      [
        bundle,
        REVIEWERS[0].email,
        4,
        null,
        "A solid starter build. Everything arrived in the box and the parts fit together without surprises.",
        "en",
      ],
      [
        bundle,
        matrixEmail,
        5,
        "Great value",
        "Exactly what I needed for 1080p gaming. The parts list on the page matched the box.",
        "en",
      ],
    ];
    for (const [productId, email, rating, title, body, language] of rows) {
      await client.query(
        `INSERT INTO "review" ("id","productId","userId","rating","title","body","language","createdAt","updatedAt")
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, now() AT TIME ZONE 'UTC', now() AT TIME ZONE 'UTC')
         ON CONFLICT ("productId","userId") DO NOTHING`,
        [productId, idOf(email), rating, title, body, language],
      );
    }
    // One helpful vote (Nour on Omar's review of the part), so the list shows a non-zero count.
    await client.query(
      `INSERT INTO "review_vote" ("reviewId","userId","createdAt")
       SELECT r."id", $2, now() AT TIME ZONE 'UTC' FROM "review" r WHERE r."productId" = $1 AND r."userId" = $3
       ON CONFLICT DO NOTHING`,
      [part, idOf(REVIEWERS[1].email), idOf(REVIEWERS[0].email)],
    );
  });
}
