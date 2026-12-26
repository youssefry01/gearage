import { getDb } from "@/server/db";
import type { Tx } from "@/server/repositories/inventory.repository";

type Db = Tx | ReturnType<typeof getDb>;

export async function deletionFacts(userId: string, now: Date, db: Db = getDb()) {
  // One after the other: inside the deletion transaction both share one connection.
  const orders = await db.order.findMany({
    where: { userId },
    select: {
      status: true,
      paymentStatus: true,
      paymentMethod: true,
      payments: { where: { status: "SUCCEEDED" }, select: { id: true } },
    },
  });
  const reverts = await db.emailChangeRevert.count({ where: { userId, expiresAt: { gt: now } } });
  return {
    orders: orders.map(({ payments, ...o }) => ({ ...o, succeededPayments: payments.length })),
    liveEmailRevert: reverts > 0,
  };
}

export async function findDeletable(userId: string, db: Db) {
  return db.user.findUnique({
    where: { id: userId },
    select: { email: true, emailChangeReverts: { select: { oldEmail: true } } },
  });
}

/**
 * Deletes the account. Foreign keys cascade to the person's own rows and set NULL on orders and promo uses. Two tables
 * hold the address without a foreign key and are cleared here: queued or sent emails, and one-time codes and tokens.
 */
export async function deleteAccountRows(userId: string, emails: string[], db: Tx): Promise<void> {
  await db.emailOutbox.deleteMany({ where: { toEmail: { in: emails } } });
  await db.verification.deleteMany({
    where: {
      OR: [
        { value: userId },
        { identifier: { in: emails.map((e) => `email-verification-otp-${e}`) } },
      ],
    },
  });
  await db.user.delete({ where: { id: userId } });
}

const productRef = { select: { sku: true, titleEn: true, titleAr: true } } as const;

/**
 * Everything held about one account, scoped by its id in every query. Columns are listed one by one so that a secret
 * (password hash, session token, code hashes) or business data (cost) can never appear because a column was added.
 */
export async function readExport(userId: string, db: Db) {
  return {
    profile: await db.user.findUnique({
      where: { id: userId },
      select: {
        firstName: true,
        lastName: true,
        email: true,
        emailVerified: true,
        phone: true,
        dateOfBirth: true,
        gender: true,
        locale: true,
        createdAt: true,
        updatedAt: true,
        termsAcceptedAt: true,
        termsVersion: true,
        privacyAcceptedAt: true,
        privacyVersion: true,
        marketingConsent: true,
        marketingConsentAt: true,
      },
    }),
    signInMethods: await db.account.findMany({
      where: { userId },
      select: { providerId: true, createdAt: true },
    }),
    sessions: await db.session.findMany({
      where: { userId },
      select: { device: true, createdAt: true, updatedAt: true, expiresAt: true },
    }),
    securityActivity: await db.securityEvent.findMany({
      where: { userId },
      select: { type: true, device: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    consentHistory: await db.consentEvent.findMany({
      where: { userId },
      select: { kind: true, granted: true, source: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    pendingEmailChange: await db.emailChangeRequest.findMany({
      where: { userId },
      select: { newEmail: true, createdAt: true, expiresAt: true },
    }),
    emailChanges: await db.emailChangeRevert.findMany({
      where: { userId },
      select: { oldEmail: true, newEmail: true, createdAt: true, expiresAt: true },
    }),
    addresses: await db.address.findMany({ where: { userId }, omit: { id: true, userId: true } }),
    cart: await db.cart.findMany({
      where: { userId },
      select: { items: { select: { quantity: true, product: productRef } } },
    }),
    orders: await readOrders(userId, db),
    promoCodesUsed: await db.promoRedemption.findMany({
      where: { userId },
      select: {
        amount: true,
        redeemedAt: true,
        releasedAt: true,
        promoCode: { select: { code: true } },
      },
    }),
    reviews: await db.review.findMany({
      where: { userId },
      omit: { id: true, userId: true, productId: true },
      include: { product: productRef },
    }),
    helpfulVotes: await db.reviewVote.findMany({
      where: { userId },
      select: { createdAt: true, review: { select: { product: productRef } } },
    }),
    wishlist: await db.wishlistItem.findMany({
      where: { userId },
      select: { createdAt: true, product: productRef },
    }),
    stockAlerts: await db.stockAlert.findMany({
      where: { userId },
      select: { locale: true, createdAt: true, notifiedAt: true, product: productRef },
    }),
  };
}

/**
 * One relation per query: inside a transaction there is a single connection, and Prisma would otherwise load sibling
 * relations side by side on it (deprecated in `pg`, removed in its next major version).
 */
async function readOrders(userId: string, db: Db) {
  const where = { userId };
  const orders = await db.order.findMany({
    where,
    orderBy: { placedAt: "asc" },
    omit: { userId: true, idempotencyKey: true },
  });
  const lines = await db.order.findMany({
    where,
    select: {
      id: true,
      items: {
        orderBy: { sortOrder: "asc" },
        omit: { id: true, orderId: true, productId: true },
        include: {
          components: {
            orderBy: { sortOrder: "asc" },
            omit: { id: true, orderItemId: true, productId: true, costTotal: true },
          },
        },
      },
    },
  });
  const history = await db.order.findMany({
    where,
    select: {
      id: true,
      events: {
        orderBy: { createdAt: "asc" },
        select: { fromStatus: true, toStatus: true, createdAt: true },
      },
    },
  });
  const money = await db.order.findMany({
    where,
    select: {
      id: true,
      payments: {
        select: {
          provider: true,
          status: true,
          amount: true,
          currency: true,
          transactionId: true,
          createdAt: true,
          paidAt: true,
        },
      },
    },
  });
  const byId = <T extends { id: string }>(rows: T[]) => new Map(rows.map((r) => [r.id, r]));
  const [items, events, payments] = [byId(lines), byId(history), byId(money)];
  return orders.map(({ id, ...order }) => ({
    ...order,
    items: items.get(id)?.items ?? [],
    events: events.get(id)?.events ?? [],
    payments: payments.get(id)?.payments ?? [],
  }));
}
