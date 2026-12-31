import { config as loadEnv } from "dotenv";
import pg from "pg";
import { assertLocalDatabaseUrl } from "../../prisma/guard";

/**
 * Plain SQL against the LOCAL development database, for e2e specs only. The Playwright process has none of the
 * app's environment, so it cannot import the services; these helpers write what the services would write, in one
 * transaction, and refuse any database that is not on this machine. In CI the database is fresh every run, and without
 * `DATABASE_URL` they do nothing.
 */
export async function withLocalDb<T>(
  fn: (client: pg.Client) => Promise<T>,
): Promise<T | undefined> {
  loadEnv({ quiet: true });
  const url = process.env.DATABASE_URL;
  if (!url) return undefined;
  assertLocalDatabaseUrl("e2e database helper", "DATABASE_URL", url);
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    await client.end();
  }
}

/**
 * Raises a seeded product's stock to AT LEAST `minOnHand`; for a bundle, every one of its parts. Every full e2e run
 * places real orders on the development database and re-seeding never resets stock, so a long-lived database
 * eventually runs out. Specs that place orders call this in `beforeAll`. It does nothing when stock is already enough,
 * and writes a RECEIVED adjustment (the same history row the inventory service writes) when it tops a product up.
 */
export async function restockForE2E(slug: string, minOnHand = 40): Promise<void> {
  await withLocalDb(async (client) => {
    const found = await client.query<{ id: string; type: string }>(
      `SELECT "id", "type" FROM "product" WHERE "slug" = $1 AND "deletedAt" IS NULL`,
      [slug],
    );
    const product = found.rows[0];
    if (!product) throw new Error(`restockForE2E: no product with slug "${slug}"`);
    const ids =
      product.type === "BUNDLE"
        ? (
            await client.query<{ componentId: string }>(
              `SELECT "componentId" FROM "bundle_item" WHERE "bundleId" = $1 ORDER BY "componentId"`,
              [product.id],
            )
          ).rows.map((r) => r.componentId)
        : [product.id];
    // Row locks in a fixed order, like the app, so two helpers never deadlock.
    for (const id of [...ids].sort()) {
      const row = await client.query<{ onHand: number }>(
        `SELECT "onHand" FROM "inventory" WHERE "productId" = $1 FOR UPDATE`,
        [id],
      );
      const onHand = row.rows[0]?.onHand;
      if (onHand === undefined || onHand >= minOnHand) continue;
      await client.query(
        `UPDATE "inventory" SET "onHand" = $2, "updatedAt" = timezone('UTC', now()) WHERE "productId" = $1`,
        [id, minOnHand],
      );
      await client.query(
        `INSERT INTO "inventory_adjustment" ("id", "productId", "delta", "onHandAfter", "reason", "note", "createdAt")
         VALUES (gen_random_uuid(), $1, $2, $3, 'RECEIVED', 'e2e restock', timezone('UTC', now()))`,
        [id, minOnHand - onHand, minOnHand],
      );
    }
  });
}

/**
 * Moves an order on the way staff will in M9 (until then nothing in the app can): sets its status, records the status
 * event, and optionally the tracking details. It does not touch stock or promo use, so use it only to put an order in a
 * state the page should show; the cancel path itself is always exercised through the real button.
 */
export async function advanceOrderForE2E(
  orderId: string,
  to: "CONFIRMED" | "PACKED" | "SHIPPED" | "DELIVERED",
  tracking?: { carrier: string; number: string },
): Promise<void> {
  await withLocalDb(async (client) => {
    const row = await client.query<{ status: string }>(
      `SELECT "status" FROM "customer_order" WHERE "id" = $1 FOR UPDATE`,
      [orderId],
    );
    const from = row.rows[0]?.status;
    if (!from) throw new Error(`advanceOrderForE2E: no order ${orderId}`);
    await client.query(
      `UPDATE "customer_order" SET "status" = $2::"OrderStatus", "updatedAt" = timezone('UTC', now()),
         "trackingCarrier" = COALESCE($3, "trackingCarrier"), "trackingNumber" = COALESCE($4, "trackingNumber")
       WHERE "id" = $1`,
      [orderId, to, tracking?.carrier ?? null, tracking?.number ?? null],
    );
    await client.query(
      `INSERT INTO "order_status_event" ("id", "orderId", "fromStatus", "toStatus", "createdAt")
       VALUES (gen_random_uuid(), $1, $2::"OrderStatus", $3::"OrderStatus", timezone('UTC', now()))`,
      [orderId, from, to],
    );
  });
}

/** A delivered order of one part (not a bundle) for the account with this email: only customers who received it may review it. */
export async function deliverForE2E(email: string, slug: string): Promise<void> {
  await withLocalDb((client) =>
    client.query(
      `WITH o AS (
         INSERT INTO "customer_order" ("id","userId","customerName","customerEmail","customerPhone","locale","paymentMethod","status",
           "shipName","shipPhone","shipGovernorate","shipCity","shipArea","shipStreet","shipBuilding","shippingZoneCode",
           "shippingBaseFee","shippingFee","shippingWaived","etaMinDays","etaMaxDays","subtotal","promoDiscount","total","vatTotal",
           "termsVersion","termsAcceptedAt","placedAt","createdAt","updatedAt")
         SELECT gen_random_uuid(), u."id", u."name", u."email", '+201012345678', 'en', 'COD', 'DELIVERED',
           u."name", '+201012345678', 'cairo', 'c', 'a', 's', '1', 'zone', 0, 0, false, 1, 2, 100, 0, 100, 0,
           'e2e', t.at, t.at, t.at, t.at
         FROM "user" u, (SELECT timezone('UTC', now()) AS at) t WHERE u."email" = $1 RETURNING "id"
       ), p AS (SELECT * FROM "product" WHERE "slug" = $2 AND "deletedAt" IS NULL), i AS (
         INSERT INTO "order_item" ("id","orderId","productId","type","sku","titleEn","titleAr","quantity","unitPrice","lineSubtotal",
           "promoShare","lineTotal","vatAmount","warrantyMonths","sortOrder")
         SELECT gen_random_uuid(), o."id", p."id", p."type", p."sku", p."titleEn", p."titleAr", 1, 100, 100, 0, 100, 0, 0, 0
         FROM o, p RETURNING "id"
       )
       INSERT INTO "order_item_component" ("id","orderItemId","productId","sku","titleEn","titleAr","quantity","allocatedSubtotal",
         "promoShare","allocatedTotal","vatAmount","warrantyMonths","sortOrder")
       SELECT gen_random_uuid(), i."id", p."id", p."sku", p."titleEn", p."titleAr", 1, 100, 0, 100, 0, 0, 0 FROM i, p`,
      [email, slug],
    ),
  );
}

/** Stops or resumes orders for one product, as the switch in the product editor does. */
export async function pauseOrdersForE2E(slug: string, paused: boolean): Promise<void> {
  await withLocalDb((client) =>
    client.query(
      `UPDATE "product" SET "ordersPaused" = $2 WHERE "slug" = $1 AND "deletedAt" IS NULL`,
      [slug, paused],
    ),
  );
}

const quoteList = (columns: readonly string[]) => columns.map((c) => `"${c}"`).join(", ");

async function columnsOf(
  client: pg.Client,
  table: string,
  omit: readonly string[],
): Promise<string[]> {
  const res = await client.query<{ column_name: string }>(
    `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1
     ORDER BY ordinal_position`,
    [table],
  );
  return res.rows.map((r) => r.column_name).filter((c) => !omit.includes(c));
}

/**
 * Makes `copies` more orders for the same person, each a full copy of `orderId` (lines, parts and a first status
 * event) placed one minute apart, newest copy first. It exists so the pagination spec can reach a second page without
 * eleven trips through the checkout page. New numbers come from the sequence like real orders; everything else is the
 * source order's own data, so the copies satisfy the database's own totals check. Returns the new order ids.
 */
export async function cloneOrderForE2E(orderId: string, copies: number): Promise<string[]> {
  const ids = await withLocalDb(async (client) => {
    const orderCols = await columnsOf(client, "customer_order", ["id", "number", "idempotencyKey"]);
    const itemCols = await columnsOf(client, "order_item", ["id", "orderId"]);
    const partCols = await columnsOf(client, "order_item_component", ["id", "orderItemId"]);
    const items = await client.query<{ id: string }>(
      `SELECT "id" FROM "order_item" WHERE "orderId" = $1 ORDER BY "sortOrder"`,
      [orderId],
    );
    const created: string[] = [];
    for (let i = 1; i <= copies; i++) {
      const shifted = orderCols.map((c) =>
        c === "placedAt" || c === "createdAt" ? `"${c}" - ($2 * interval '1 minute')` : `"${c}"`,
      );
      const order = await client.query<{ id: string }>(
        `INSERT INTO "customer_order" ("id", ${quoteList(orderCols)})
         SELECT gen_random_uuid(), ${shifted.join(", ")} FROM "customer_order" WHERE "id" = $1 RETURNING "id"`,
        [orderId, i],
      );
      const newId = order.rows[0]!.id;
      created.push(newId);
      for (const item of items.rows) {
        const copy = await client.query<{ id: string }>(
          `INSERT INTO "order_item" ("id", "orderId", ${quoteList(itemCols)})
           SELECT gen_random_uuid(), $2, ${quoteList(itemCols)} FROM "order_item" WHERE "id" = $1 RETURNING "id"`,
          [item.id, newId],
        );
        await client.query(
          `INSERT INTO "order_item_component" ("id", "orderItemId", ${quoteList(partCols)})
           SELECT gen_random_uuid(), $2, ${quoteList(partCols)} FROM "order_item_component" WHERE "orderItemId" = $1`,
          [item.id, copy.rows[0]!.id],
        );
      }
      await client.query(
        `INSERT INTO "order_status_event" ("id", "orderId", "fromStatus", "toStatus", "createdAt")
         VALUES (gen_random_uuid(), $1, NULL, 'PENDING', timezone('UTC', now()) - ($2 * interval '1 minute'))`,
        [newId, i],
      );
    }
    return created;
  });
  return ids ?? [];
}

/**
 * Puts a card order in the state a late payment leaves it in (cancelled, money owed back), so the payment-return page
 * can be looked at in that state. The real path to it (a signed callback after the order closed) is covered by
 * the database tests; the guard allows exactly these three columns to change. Touches no stock and no promo use.
 */
export async function markRefundDueForE2E(orderId: string): Promise<void> {
  await withLocalDb(async (client) => {
    const row = await client.query<{ status: string }>(
      `SELECT "status" FROM "customer_order" WHERE "id" = $1 FOR UPDATE`,
      [orderId],
    );
    const from = row.rows[0]?.status;
    if (!from) throw new Error(`markRefundDueForE2E: no order ${orderId}`);
    await client.query(
      `UPDATE "customer_order" SET "status" = 'CANCELLED', "paymentStatus" = 'REFUND_DUE',
         "cancelledAt" = timezone('UTC', now()), "updatedAt" = timezone('UTC', now()) WHERE "id" = $1`,
      [orderId],
    );
    await client.query(
      `INSERT INTO "order_status_event" ("id", "orderId", "fromStatus", "toStatus", "createdAt")
       VALUES (gen_random_uuid(), $1, $2::"OrderStatus", 'CANCELLED', timezone('UTC', now()))`,
      [orderId, from],
    );
  });
}

/**
 * Marks an open return as received, as `npm run ops -- return receive` would (status only: no restock, no email). The
 * credit note is then issued when the documents are first opened.
 */
export async function receiveReturnForE2E(orderId: string): Promise<void> {
  await withLocalDb(async (client) => {
    await client.query(
      `UPDATE "return_request" SET "status" = 'RECEIVED', "restocked" = false,
         "decidedAt" = timezone('UTC', now()), "receivedAt" = timezone('UTC', now()),
         "updatedAt" = timezone('UTC', now())
       WHERE "orderId" = $1 AND "status" IN ('REQUESTED', 'APPROVED')`,
      [orderId],
    );
  });
}

/** Puts one product on sale, or ends the sale with null. The seed has no sales: a "was" price must be a real one. */
export async function saleForE2E(slug: string, percentMore: number | null): Promise<void> {
  await withLocalDb((db) =>
    db.query(
      `UPDATE "product" SET "compareAtPrice" = CASE WHEN $2::int IS NULL THEN NULL ELSE "price" + "price" * $2::int / 100 END
       WHERE "slug" = $1`,
      [slug, percentMore],
    ),
  );
}

/** The suite is one very busy shopper: the limits against robots (ADR 0063) have database tests of their own. */
export async function relaxProtectionForE2E(): Promise<void> {
  await withLocalDb((db) =>
    db.query(
      `INSERT INTO "store_setting" ("key", "value", "updatedAt") VALUES ('protection', $1::jsonb, now())
       ON CONFLICT ("key") DO UPDATE SET "value" = EXCLUDED."value"`,
      [JSON.stringify({ openOrders: 100_000, newPerHour: 100_000, newCustomerMax: null })],
    ),
  );
}
