import { getDb } from "@/server/db";

/** A short text that differs whenever an order, a return, a message or a reported code changed. */
export async function ordersStamp(): Promise<string> {
  const [row] = await getDb().$queryRaw<{ stamp: string }[]>`
    SELECT concat_ws('/',
      (SELECT concat(count(*), '.', max("updatedAt")) FROM "customer_order"),
      (SELECT concat(count(*), '.', max("updatedAt")) FROM "return_request"),
      (SELECT count(*) FROM "contact_message" WHERE "status" = 'NEW'),
      (SELECT count(*) FROM "code_problem" WHERE "status" = 'OPEN')) AS stamp`;
  return row!.stamp;
}

/** The same for one order of one person; null when it is not theirs. */
export async function orderStamp(userId: string, orderId: string): Promise<string | null> {
  const [row] = await getDb().$queryRaw<{ stamp: string }[]>`
    SELECT concat_ws('/', o."updatedAt", o."status", o."paymentStatus",
      (SELECT concat(count(*), '.', max(r."updatedAt")) FROM "return_request" r WHERE r."orderId" = o."id")) AS stamp
    FROM "customer_order" o WHERE o."id" = ${orderId}::uuid AND o."userId" = ${userId}::uuid`;
  return row?.stamp ?? null;
}
