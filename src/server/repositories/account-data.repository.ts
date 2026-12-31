import { isOpenProblem } from "@/domain/gift-codes";
import { isOpenReturn } from "@/domain/returns";
import { getDb } from "@/server/db";
import type { Tx } from "@/server/repositories/inventory.repository";

type Db = Tx | ReturnType<typeof getDb>;

export async function deletionFacts(userId: string, now: Date, db: Db = getDb()) {
  // One after the other: inside the deletion transaction all of them share one connection.
  const orders = await db.order.findMany({
    where: { userId },
    select: {
      id: true,
      status: true,
      paymentStatus: true,
      paymentMethod: true,
      total: true,
    },
  });
  const ids = orders.map((o) => o.id);
  const payments = await db.payment.findMany({
    where: { orderId: { in: ids }, status: "SUCCEEDED" },
    select: { orderId: true },
  });
  const delivered = await db.orderStatusEvent.findMany({
    where: { orderId: { in: ids }, toStatus: "DELIVERED" },
    select: { orderId: true },
  });
  const returns = await db.returnRequest.findMany({
    where: { orderId: { in: ids } },
    select: { orderId: true, status: true, itemsRefund: true, shippingRefund: true },
  });
  const refunds = await db.refund.findMany({
    where: { orderId: { in: ids } },
    select: { orderId: true, amount: true },
  });
  const problems = await db.codeProblem.findMany({
    where: { orderId: { in: ids } },
    select: { orderId: true, status: true, refundAmount: true },
  });
  const reverts = await db.emailChangeRevert.count({ where: { userId, expiresAt: { gt: now } } });
  const wasDelivered = new Set(delivered.map((e) => e.orderId));
  return {
    orders: orders.map(({ id, ...o }) => {
      const mine = returns.filter((r) => r.orderId === id);
      return {
        ...o,
        succeededPayments: payments.filter((p) => p.orderId === id).length,
        wasDelivered: wasDelivered.has(id),
        openReturns: mine.filter((r) => isOpenReturn(r.status)).length,
        receivedReturns: mine
          .filter((r) => r.status === "RECEIVED")
          .map((r) => r.itemsRefund + r.shippingRefund),
        openReports: problems.filter((p) => p.orderId === id && isOpenProblem(p.status)).length,
        codeRefunds: problems.filter((p) => p.orderId === id).map((p) => p.refundAmount ?? 0),
        refunds: refunds.filter((r) => r.orderId === id).map((r) => r.amount),
      };
    }),
    liveEmailRevert: reverts > 0,
    isOwner: (await db.user.count({ where: { id: userId, isOwner: true } })) > 0,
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
  // What they wrote to the store or signed up for with the same address, with or without being signed in.
  await db.contactMessage.deleteMany({ where: { email: { in: emails } } });
  await db.newsletterSubscriber.deleteMany({ where: { email: { in: emails } } });
  // Free text the person wrote; the return itself stays with its order for the accounts.
  await db.returnRequest.updateMany({ where: { userId }, data: { note: null } });
  await db.codeProblem.updateMany({ where: { userId }, data: { details: "", videoUrl: null } });
  await db.user.delete({ where: { id: userId } });
}

const productRef = { select: { sku: true, titleEn: true, titleAr: true } } as const;

/**
 * Everything held about one account, scoped by its id in every query. Columns are listed one by one so that a secret
 * (password hash, session token, code hashes) or business data (cost) can never appear because a column was added.
 */
export async function readExport(userId: string, db: Db) {
  const owner = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, emailVerified: true },
  });
  // Messages and sign-ups are kept by address, so only a proved address opens them.
  const email = owner?.emailVerified ? owner.email : "";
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
    returns: await readReturns(userId, db),
    invoices: await readInvoices(userId, db),
    codeProblems: await db.codeProblem.findMany({
      where: { userId },
      orderBy: { number: "asc" },
      select: {
        number: true,
        reason: true,
        details: true,
        videoUrl: true,
        status: true,
        reply: true,
        refundAmount: true,
        createdAt: true,
        closedAt: true,
      },
    }),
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
    questions: await db.productQuestion.findMany({
      where: { userId },
      select: {
        question: true,
        answer: true,
        answeredAt: true,
        createdAt: true,
        product: productRef,
      },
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
    acceptedTerms: await db.legalAcceptance.findMany({
      where: { userId },
      select: {
        acceptedAt: true,
        source: true,
        contentHash: true,
        version: { select: { type: true, version: true, effectiveAt: true } },
      },
    }),
    // Only that a second step is set up and when; never its secret or codes.
    staffSignIn: await db.staffTotp.findMany({ where: { userId }, select: { createdAt: true } }),
    messages: await db.contactMessage.findMany({
      where: { email },
      select: {
        number: true,
        topic: true,
        orderNumber: true,
        name: true,
        body: true,
        status: true,
        createdAt: true,
      },
    }),
    newsletter: await db.newsletterSubscriber.findMany({
      where: { email },
      select: {
        status: true,
        locale: true,
        createdAt: true,
        confirmedAt: true,
        unsubscribedAt: true,
      },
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
            include: { serials: { select: { serial: true } } },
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
  const sent = await db.order.findMany({
    where,
    select: {
      id: true,
      refunds: { select: { amount: true, method: true, reference: true, createdAt: true } },
    },
  });
  const refunds = new Map(sent.map((r) => [r.id, r.refunds]));
  const byId = <T extends { id: string }>(rows: T[]) => new Map(rows.map((r) => [r.id, r]));
  const [items, events, payments] = [byId(lines), byId(history), byId(money)];
  return orders.map(({ id, ...order }) => ({
    ...order,
    items: items.get(id)?.items ?? [],
    events: events.get(id)?.events ?? [],
    payments: payments.get(id)?.payments ?? [],
    refunds: refunds.get(id) ?? [],
  }));
}

async function readReturns(userId: string, db: Db) {
  const rows = await db.returnRequest.findMany({
    where: { userId },
    orderBy: { number: "asc" },
    select: {
      id: true,
      number: true,
      status: true,
      reason: true,
      note: true,
      staffNote: true,
      itemsRefund: true,
      shippingRefund: true,
      createdAt: true,
      decidedAt: true,
      receivedAt: true,
      order: { select: { number: true } },
    },
  });
  const items = await db.returnItem.findMany({
    where: { returnId: { in: rows.map((r) => r.id) } },
    select: { returnId: true, quantity: true, amount: true, componentId: true },
  });
  const parts = await db.orderItemComponent.findMany({
    where: { id: { in: items.map((i) => i.componentId) } },
    select: { id: true, sku: true, titleEn: true, titleAr: true },
  });
  const part = new Map(parts.map(({ id, ...p }) => [id, p]));
  return rows.map(({ id, order, ...r }) => ({
    ...r,
    orderNumber: order.number,
    items: items
      .filter((i) => i.returnId === id)
      .map((i) => ({ ...part.get(i.componentId), quantity: i.quantity, amount: i.amount })),
  }));
}

/** The numbers and dates of the documents issued to the person; their content is the order and returns above. */
async function readInvoices(userId: string, db: Db) {
  const rows = await db.invoice.findMany({
    where: { order: { userId } },
    orderBy: { number: "asc" },
    select: { id: true, number: true, issuedAt: true, order: { select: { number: true } } },
  });
  const notes = await db.creditNote.findMany({
    where: { invoiceId: { in: rows.map((r) => r.id) } },
    orderBy: { number: "asc" },
    select: { invoiceId: true, number: true, issuedAt: true },
  });
  return rows.map(({ id, order, ...invoice }) => ({
    ...invoice,
    orderNumber: order.number,
    creditNotes: notes
      .filter((n) => n.invoiceId === id)
      .map(({ number, issuedAt }) => ({ number, issuedAt })),
  }));
}
