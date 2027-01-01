import { createHmac, randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { COMMAND_LINE, type StaffActor } from "@/domain/staff";
import { codeForStep, stepAt } from "@/domain/totp";
import { db, expectDbError, makeProduct, onHandOf, resetData } from "./helpers";

// Staff access, the audit log and staff order operations (ADR 0046) on real PostgreSQL.
vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async () => ({ allowed: true, retryAfterSec: 60, unavailable: false }),
  }),
}));
vi.mock("@/server/services/after-response", () => ({ dispatchAfterResponse: () => undefined }));
const staff = await import("@/server/services/staff.service");
const live = await import("@/server/services/live.service");
const work = await import("@/server/services/return-staff.service");
const orders = await import("@/server/services/order.service");
const payments = await import("@/server/services/payment.service");
const cart = await import("@/server/services/cart.service");
const { getDeletionBlockers } = await import("@/server/services/account-data.service");
const { getAdminOrder } = await import("@/server/services/admin-order.service");
const { adjustByStaff } = await import("@/server/services/admin-stock.service");

const NOW = new Date("2026-12-28T10:00:00Z");
const at = (seconds = 0) => ({ now: () => new Date(NOW.getTime() + seconds * 1000) });
beforeEach(resetData);

async function person(role: "CUSTOMER" | "STAFF" | "ADMIN" = "CUSTOMER", verified = true) {
  const user = await db().user.create({
    data: {
      name: "Sara Ali",
      email: `${randomUUID().slice(0, 8)}@example.test`,
      emailVerified: verified,
      firstName: "Sara",
      lastName: "Ali",
      phone: "+201012345678",
      termsAcceptedAt: NOW,
      termsVersion: "t",
      privacyAcceptedAt: NOW,
      privacyVersion: "t",
      createdAt: NOW,
      updatedAt: NOW,
      role,
    },
  });
  const s = await db().session.create({
    data: {
      userId: user.id,
      token: randomUUID(),
      expiresAt: new Date("2030-01-01"),
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  const session = {
    sessionId: s.id,
    expiresAt: s.expiresAt,
    user: {
      id: user.id,
      email: user.email,
      emailVerified: verified,
      firstName: "Sara",
      lastName: "Ali",
      locale: "en",
    },
  };
  const actor: StaffActor = { id: user.id, label: "Sara Ali" };
  return { user, session, actor };
}
const bytes = (base32: string) => {
  const bits = [...base32]
    .map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0"))
    .join("");
  return new Uint8Array(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
};
const codeAt = (secret: string, seconds = 0) =>
  codeForStep(
    bytes(secret),
    stepAt(new Date(NOW.getTime() + seconds * 1000)),
    (k, m) => new Uint8Array(createHmac("sha1", k).update(m).digest()),
  );
const audits = async () =>
  (await db().auditLog.findMany({ orderBy: { createdAt: "asc" } })).map((a) => a.action);

describe("the second step", () => {
  it("opens the admin area only after a code, once per code, and again after twelve hours", async () => {
    const p = await person("STAFF");
    const state = async (s = 0) => (await staff.getStaffAccess(p.session, at(s).now())).state;
    expect(await state()).toBe("enroll");
    const { secret } = await staff.startEnrollment(p.session, at());
    expect((await staff.startEnrollment(p.session, at())).secret).toBe(secret);
    await expect(staff.confirmEnrollment(p.session, "000000", at())).rejects.toMatchObject({
      details: { issue: "wrong_code" },
    });
    const { recoveryCodes } = await staff.confirmEnrollment(p.session, codeAt(secret), at());
    expect(await state(60)).toBe("ready");
    expect(await state(12 * 3600)).toBe("verify");

    await expect(staff.verifyStaffCode(p.session, codeAt(secret), at(5))).rejects.toMatchObject({
      details: { issue: "wrong_code" },
    });
    await staff.verifyStaffCode(p.session, codeAt(secret, 60), at(60));
    expect(await staff.verifyStaffCode(p.session, recoveryCodes[0]!.toLowerCase(), at(90))).toEqual(
      { usedRecovery: true },
    );
    await expect(staff.verifyStaffCode(p.session, recoveryCodes[0]!, at(95))).rejects.toThrow();

    const stored = JSON.stringify([
      await db().staffTotp.findMany(),
      await db().staffRecoveryCode.findMany(),
    ]);
    expect(stored).not.toContain(secret);
    expect(stored).not.toContain(recoveryCodes[1]!.replaceAll("-", ""));
  });

  it("gives new recovery codes only for a fresh code, and the old ones stop working", async () => {
    const p = await person("ADMIN");
    const { secret } = await staff.startEnrollment(p.session, at());
    const { recoveryCodes: old } = await staff.confirmEnrollment(p.session, codeAt(secret), at());
    for (const wrong of ["000000", codeAt(secret), "ABCD-EFGH-JKLM-NPQR"])
      await expect(staff.renewRecoveryCodes(p.session, wrong, at(5))).rejects.toMatchObject({
        details: { field: "code", issue: "wrong_code" },
      });
    expect(await staff.countRecoveryCodes(p.session)).toBe(8);

    await staff.verifyStaffCode(p.session, old[0]!, at(10));
    expect(await staff.countRecoveryCodes(p.session)).toBe(7);
    const { recoveryCodes } = await staff.renewRecoveryCodes(p.session, old[1]!, at(20));
    expect(await staff.countRecoveryCodes(p.session)).toBe(8);
    await expect(staff.verifyStaffCode(p.session, old[2]!, at(30))).rejects.toThrow();
    await staff.verifyStaffCode(p.session, recoveryCodes[0]!, at(40));
    expect(await audits()).toContain("staff.recovery_codes_renewed");
  });

  it("moves the code app to a new phone: all of it or nothing, and other browsers need a code again", async () => {
    const p = await person("ADMIN");
    const { secret } = await staff.startEnrollment(p.session, at());
    const { recoveryCodes: old } = await staff.confirmEnrollment(p.session, codeAt(secret), at());
    const elsewhere = await db().session.create({
      data: {
        userId: p.user.id,
        token: randomUUID(),
        expiresAt: new Date("2030-01-01"),
        createdAt: NOW,
        updatedAt: NOW,
        staffVerifiedAt: NOW,
      },
    });
    const offer = staff.offerAuthenticator(p.session);
    const move = (code: string, newCode: string, s: number, sealed = offer.sealed) =>
      staff.replaceAuthenticator(p.session, { code, newCode, sealed }, at(s));

    await expect(move("000000", codeAt(offer.secret, 60), 60)).rejects.toMatchObject({
      details: { field: "code" },
    });
    // A wrong code from the new phone uses nothing up: the recovery code and the old phone still work.
    await expect(move(old[0]!, "000000", 60)).rejects.toMatchObject({
      details: { field: "newCode", issue: "wrong_new_code" },
    });
    expect(await staff.countRecoveryCodes(p.session)).toBe(8);
    await staff.verifyStaffCode(p.session, codeAt(secret, 60), at(60));
    // An offer made for somebody else, or a changed one, is worth nothing.
    const other = staff.offerAuthenticator((await person("ADMIN")).session);
    for (const sealed of [other.sealed, `${offer.sealed.slice(0, -4)}AAAA`, "v1.x", ""])
      await expect(move(old[0]!, codeAt(other.secret, 90), 90, sealed)).rejects.toMatchObject({
        details: { issue: "conflict" },
      });

    const { recoveryCodes } = await move(old[0]!, codeAt(offer.secret, 120), 120);
    await expect(staff.verifyStaffCode(p.session, codeAt(secret, 180), at(180))).rejects.toThrow();
    await staff.verifyStaffCode(p.session, codeAt(offer.secret, 180), at(180));
    await expect(staff.verifyStaffCode(p.session, old[1]!, at(190))).rejects.toThrow();
    await staff.verifyStaffCode(p.session, recoveryCodes[0]!, at(190));
    const session = await db().session.findUniqueOrThrow({ where: { id: elsewhere.id } });
    expect(session.staffVerifiedAt).toBeNull();
    expect(JSON.stringify(await db().staffTotp.findMany())).not.toContain(offer.secret);
    expect(await audits()).toContain("staff.authenticator_replaced");
  });

  it("gives a shopper no codes and no new phone", async () => {
    const shopper = await person();
    const { sealed } = staff.offerAuthenticator(shopper.session);
    await expect(staff.renewRecoveryCodes(shopper.session, "000000")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      staff.replaceAuthenticator(shopper.session, { code: "000000", newCode: "000000", sealed }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("two requests cannot both use one code", async () => {
    const p = await person("STAFF");
    const { secret } = await staff.startEnrollment(p.session, at());
    await staff.confirmEnrollment(p.session, codeAt(secret), at());
    const tries = await Promise.allSettled(
      Array.from({ length: 6 }, () => staff.verifyStaffCode(p.session, codeAt(secret, 60), at(60))),
    );
    expect(tries.filter((t) => t.status === "fulfilled")).toHaveLength(1);
  });

  it("gives a shopper nothing, and tells staff without the permission so", async () => {
    const shopper = await person();
    expect(await staff.getStaffAccess(shopper.session)).toEqual({ state: "none" });
    await expect(staff.startEnrollment(shopper.session)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(staff.requireCapability(shopper.session, "orders")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(staff.requireCapability(null, "orders")).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    const clerk = await person("STAFF");
    await expect(staff.requireCapability(clerk.session, "orders")).rejects.toMatchObject({
      details: { issue: "step_up" },
    });
    const { secret } = await staff.startEnrollment(clerk.session);
    const live = codeForStep(
      bytes(secret),
      stepAt(new Date()),
      (k, m) => new Uint8Array(createHmac("sha1", k).update(m).digest()),
    );
    await staff.confirmEnrollment(clerk.session, live);
    expect((await staff.requireCapability(clerk.session, "orders")).actor.id).toBe(clerk.user.id);
    await expect(staff.requireCapability(clerk.session, "refunds")).rejects.toMatchObject({
      details: { issue: "not_allowed" },
    });
  });
});

describe("roles", () => {
  it("changes a role, signs the person out and never removes the last admin", async () => {
    const boss = await person("ADMIN");
    await db().user.update({ where: { id: boss.user.id }, data: { isOwner: true } });
    const other = await person();
    await staff.setStaffRole({ email: other.user.email.toUpperCase() }, "ADMIN", boss.actor, at());
    expect(await db().session.count({ where: { userId: other.user.id } })).toBe(0);
    await expect(
      staff.setStaffRole({ id: boss.user.id }, "CUSTOMER", boss.actor, at()),
    ).rejects.toMatchObject({ details: { issue: "own_role" } });
    const unverified = await person("CUSTOMER", false);
    await expect(
      staff.setStaffRole({ id: unverified.user.id }, "STAFF", other.actor, at()),
    ).rejects.toMatchObject({ details: { issue: "unverified_account" } });
  });

  it("two removals at the same moment leave one administrator", async () => {
    const [one, two] = [await person("ADMIN"), await person("ADMIN")];
    const both = await Promise.allSettled(
      [one, two].map((p) => staff.setStaffRole({ id: p.user.id }, "CUSTOMER", COMMAND_LINE, at())),
    );
    expect(both.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(both.find((r) => r.status === "rejected")).toMatchObject({
      reason: { details: { issue: "last_admin" } },
    });
    expect(await db().user.count({ where: { role: "ADMIN" } })).toBe(1);
  });
});

describe("the owner (ADR 0064)", () => {
  /** An administrator with a code app, set up the real way. */
  async function admin() {
    const p = await person("ADMIN");
    const { secret } = await staff.startEnrollment(p.session, at());
    await staff.confirmEnrollment(p.session, codeAt(secret), at());
    return { ...p, code: (seconds: number) => codeAt(secret, seconds) };
  }
  const owners = async () =>
    (await db().user.findMany({ where: { isOwner: true } })).map((u) => u.id);
  const issue = (name: string) => ({ details: { issue: name } });

  it("is the first administrator of a new store, and no later one", async () => {
    const first = await admin();
    await admin();
    expect(await owners()).toEqual([first.user.id]);
  });

  it("cannot be demoted, removed or locked out by another administrator", async () => {
    const [owner, other] = [await admin(), await admin()];
    for (const role of ["STAFF", "CUSTOMER"] as const)
      await expect(
        staff.setStaffRole({ id: owner.user.id }, role, other.actor, at()),
      ).rejects.toMatchObject(issue("owner_protected"));
    await expect(staff.resetAuthenticator(owner.user.id, other.actor, at())).rejects.toMatchObject(
      issue("owner_protected"),
    );
    // The other way round it works.
    await staff.setStaffRole({ id: other.user.id }, "STAFF", owner.actor, at());
    expect(await owners()).toEqual([owner.user.id]);
  });

  it("alone adds, changes, removes and resets administrators; administrators manage staff", async () => {
    const [owner, other, third] = [await admin(), await admin(), await admin()];
    const [clerk, shopper] = [await person("STAFF"), await person()];
    const refused = async (p: Promise<unknown>) =>
      expect(p).rejects.toMatchObject(issue("owner_only"));
    await refused(staff.setStaffRole({ email: shopper.user.email }, "ADMIN", other.actor, at()));
    await refused(staff.setStaffRole({ id: clerk.user.id }, "ADMIN", other.actor, at()));
    await refused(staff.setStaffRole({ id: third.user.id }, "STAFF", other.actor, at()));
    await refused(staff.setStaffRole({ id: third.user.id }, "CUSTOMER", other.actor, at()));
    await refused(staff.resetAuthenticator(third.user.id, other.actor, at()));
    const role = async (p: { user: { id: string } }) =>
      (await db().user.findUniqueOrThrow({ where: { id: p.user.id } })).role;
    expect([await role(shopper), await role(clerk), await role(third)]).toEqual([
      "CUSTOMER",
      "STAFF",
      "ADMIN",
    ]);
    expect(await db().staffTotp.count({ where: { userId: third.user.id } })).toBe(1);

    await staff.setStaffRole({ email: shopper.user.email }, "STAFF", other.actor, at());
    await staff.resetAuthenticator(shopper.user.id, other.actor, at());
    await staff.setStaffRole({ id: shopper.user.id }, "CUSTOMER", other.actor, at());
    expect(await role(shopper)).toBe("CUSTOMER");

    await staff.setStaffRole({ id: clerk.user.id }, "ADMIN", owner.actor, at());
    await staff.resetAuthenticator(third.user.id, owner.actor, at());
    await staff.setStaffRole({ id: third.user.id }, "CUSTOMER", owner.actor, at());
    expect([await role(clerk), await role(third)]).toEqual(["ADMIN", "CUSTOMER"]);

    // After handing over, the old owner is an administrator like the others.
    await staff.handOverOwnership(owner.session, other.user.id, owner.code(120), at(120));
    await refused(staff.setStaffRole({ id: clerk.user.id }, "STAFF", owner.actor, at(130)));
    await staff.setStaffRole({ id: clerk.user.id }, "STAFF", other.actor, at(130));
    expect(await role(clerk)).toBe("STAFF");
  });

  it("is guarded by the database too: always an administrator, and only one", async () => {
    const [owner, other] = [await admin(), await admin()];
    await expect(
      db().user.update({ where: { id: owner.user.id }, data: { role: "CUSTOMER" } }),
    ).rejects.toThrow(/user_owner_is_admin_chk/);
    await expect(
      db().user.update({ where: { id: other.user.id }, data: { isOwner: true } }),
    ).rejects.toThrow();
    expect(await owners()).toEqual([owner.user.id]);
  });

  it("hands over only with a fresh code, only to an administrator with a code app", async () => {
    const [owner, other] = [await admin(), await admin()];
    const clerk = await person("STAFF");
    await expect(
      staff.handOverOwnership(other.session, other.user.id, other.code(60), at(60)),
    ).rejects.toMatchObject(issue("owner_protected"));
    await expect(
      staff.handOverOwnership(owner.session, other.user.id, "000000", at(60)),
    ).rejects.toMatchObject(issue("wrong_code"));
    await expect(
      staff.handOverOwnership(owner.session, clerk.user.id, owner.code(60), at(60)),
    ).rejects.toMatchObject(issue("owner_needs_admin"));
    expect(await owners()).toEqual([owner.user.id]);

    await staff.handOverOwnership(owner.session, other.user.id, owner.code(120), at(120));
    expect(await owners()).toEqual([other.user.id]);
    expect(await db().user.findUnique({ where: { id: owner.user.id } })).toMatchObject({
      role: "ADMIN",
    });
    expect(await audits()).toContain("staff.owner_changed");
  });

  it("cannot delete the account while owning the store", async () => {
    const owner = await admin();
    expect(await getDeletionBlockers(owner.user.id)).toEqual(["owner"]);
  });

  it("gets back in from the command line when phone and recovery codes are gone", async () => {
    const owner = await admin();
    await staff.resetAuthenticator(owner.user.id, COMMAND_LINE, at());
    expect(await owners()).toEqual([owner.user.id]);
    expect(await db().staffTotp.count({ where: { userId: owner.user.id } })).toBe(0);
  });
});

async function order(method: "COD" | "CARD", productId: string) {
  if (!(await db().shippingZoneGovernorate.findUnique({ where: { governorate: "cairo" } }))) {
    const z = await db().shippingZone.create({
      data: {
        code: "z",
        nameEn: "Z",
        nameAr: "ز",
        fee: 5000,
        etaMinDays: 1,
        etaMaxDays: 3,
        createdAt: NOW,
        updatedAt: NOW,
      },
    });
    await db().shippingZoneGovernorate.create({ data: { governorate: "cairo", zoneId: z.id } });
  }
  const { user } = await person();
  const a = await db().address.create({
    data: {
      userId: user.id,
      recipientName: "S",
      phone: "+201012345678",
      governorate: "cairo",
      city: "c",
      area: "a",
      street: "s",
      building: "1",
      isDefault: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  await cart.addToCart(user.id, { productId, quantity: 2, seenPrice: null });
  const input = {
    userId: user.id,
    addressId: a.id,
    promoCode: null,
    expectedTotal: 2 * 100_000 + 5000,
    idempotencyKey: randomUUID(),
    locale: "ar" as const,
    acceptedTerms: true as const,
  };
  const placed =
    method === "COD"
      ? await orders.placeCodOrder({ ...input, paymentMethod: "COD" }, at())
      : await orders.placeCardOrder({ ...input, paymentMethod: "CARD" }, at());
  return { ...placed, userId: user.id };
}

describe("orders in staff hands", () => {
  it("an open page learns that its order moved on, and nobody else's page does (ADR 0067)", async () => {
    const boss = await person("ADMIN");
    const p = await makeProduct({ onHand: 10 });
    const [mine, other] = [await order("COD", p.id), await order("COD", p.id)];
    const before = await live.getOrderStamp(mine.userId, mine.orderId);
    const others = await live.getOrderStamp(other.userId, other.orderId);
    expect(await live.getOrderStamp(mine.userId, mine.orderId)).toBe(before);
    await work.advanceOrder(mine.number, "CONFIRMED", { ...at(60), actor: boss.actor });
    expect(await live.getOrderStamp(mine.userId, mine.orderId)).not.toBe(before);
    expect(await live.getOrderStamp(other.userId, other.orderId)).toBe(others);
    for (const id of [mine.orderId, "1' or '1'='1"])
      await expect(live.getOrderStamp(other.userId, id)).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
  });

  it("ships with tracking, tells the shopper in their language, and records who did it", async () => {
    const boss = await person("ADMIN");
    const p = await makeProduct({ onHand: 10 });
    const o = await order("COD", p.id);
    const deps = { ...at(), actor: boss.actor };
    await work.advanceOrder(o.number, "CONFIRMED", deps);
    await work.advanceOrder(o.number, "PACKED", deps);
    await expect(work.advanceOrder(o.number, "DELIVERED", deps)).rejects.toMatchObject({
      details: { issue: "order_state" },
    });
    await work.advanceOrder(o.number, "SHIPPED", deps, { carrier: "Bosta", number: " 123 " });
    const mail = await db().emailOutbox.findFirstOrThrow({ where: { template: "order-shipped" } });
    expect(mail).toMatchObject({
      locale: "ar",
      payload: { carrier: "Bosta", trackingNumber: "123" },
    });
    expect(await audits()).toEqual(["order.confirmed", "order.packed", "order.shipped"]);
    const view = await getAdminOrder(o.number);
    expect(view).toMatchObject({
      forward: "DELIVERED",
      canCancel: false,
      canRefuse: true,
      trackingNumber: "123",
    });
    expect(view!.names.get(boss.user.id)).toBe("Sara Ali");
  });

  it("a parcel refused at the door goes back on the shelf; a paid one is owed back; neither has an invoice", async () => {
    const boss = await person("ADMIN");
    const p = await makeProduct({ onHand: 10 });
    const deps = { ...at(), actor: boss.actor };
    const cod = await order("COD", p.id);
    const card = await order("CARD", p.id);
    const started = await payments.startCardPayment(card.userId, card.orderId, at());
    const pay = await db().payment.findUniqueOrThrow({ where: { id: started.paymentId } });
    await payments.applyGatewayEvent(
      {
        provider: "mock",
        eventId: "e1",
        kind: "SUCCEEDED",
        providerRef: pay.providerRef ?? "x",
        merchantReference: pay.id,
        transactionId: "t1",
        amount: pay.amount,
        currency: "EGP",
      },
      at(5),
    );
    expect(await onHandOf(p.id)).toBe(6);
    for (const o of [cod, card]) {
      for (const s of ["CONFIRMED", "PACKED", "SHIPPED"] as const)
        await work.advanceOrder(o.number, s, deps);
      await work.markParcelRefused(o.number, deps);
      await expect(work.markParcelRefused(o.number, deps)).rejects.toMatchObject({
        details: { issue: "order_state" },
      });
    }
    expect(await onHandOf(p.id)).toBe(10);
    expect(await db().invoice.count()).toBe(0);
    expect((await getAdminOrder(cod.number))!).toMatchObject({
      status: "RETURNED",
      paymentStatus: "UNPAID",
      balance: { owed: 0 },
    });
    expect((await getAdminOrder(card.number))!).toMatchObject({
      status: "RETURNED",
      paymentStatus: "REFUND_DUE",
      balance: { owed: 205_000 },
    });
  });

  it("cancels a packed order like any cancellation and refuses one that left", async () => {
    const boss = await person("ADMIN");
    const p = await makeProduct({ onHand: 3 });
    const deps = { ...at(), actor: boss.actor };
    const o = await order("COD", p.id);
    await work.advanceOrder(o.number, "CONFIRMED", deps);
    await work.cancelOrderByStaff(o.number, "Out of stock at supplier", deps);
    expect(await onHandOf(p.id)).toBe(3);
    const mail = await db().emailOutbox.findFirstOrThrow({
      where: { template: "order-cancelled" },
    });
    expect(mail.payload).toMatchObject({ reason: "store" });
    expect(
      (await db().auditLog.findFirstOrThrow({ where: { action: "order.cancelled" } })).details,
    ).toMatchObject({ from: "CONFIRMED", reason: "Out of stock at supplier" });
    const o2 = await order("COD", p.id);
    for (const s of ["CONFIRMED", "PACKED", "SHIPPED"] as const)
      await work.advanceOrder(o2.number, s, deps);
    await expect(work.cancelOrderByStaff(o2.number, "too late", deps)).rejects.toMatchObject({
      details: { issue: "not_cancellable" },
    });
  });

  it("a failed stock change leaves no trace in the log", async () => {
    const boss = await person("STAFF");
    const p = await makeProduct({ onHand: 2 });
    await expect(
      adjustByStaff({ productId: p.id, delta: -3, reason: "DAMAGED" }, boss.actor, NOW),
    ).rejects.toMatchObject({ details: { code: "NEGATIVE_STOCK" } });
    expect(await audits()).toEqual([]);
    await adjustByStaff(
      { productId: p.id, delta: 5, reason: "RECEIVED", note: "Invoice 88" },
      boss.actor,
      NOW,
    );
    expect(await onHandOf(p.id)).toBe(7);
    expect(await audits()).toEqual(["stock.adjusted"]);
  });
});

describe("the database keeps the record", () => {
  it("refuses to change or delete an audit row", async () => {
    const row = await db().auditLog.create({
      data: {
        actorLabel: "x",
        action: "order.shipped",
        entityType: "order",
        entityId: "1",
        label: "#1",
        createdAt: NOW,
      },
    });
    await expectDbError(
      db().auditLog.update({ where: { id: row.id }, data: { label: "y" } }),
      /append-only/,
    );
    await expectDbError(db().auditLog.delete({ where: { id: row.id } }), /append-only/);
  });

  it("writes every price and keeps old product addresses", async () => {
    const p = await makeProduct({ price: 100_00, slug: "old-name" });
    await db().product.update({
      where: { id: p.id },
      data: { price: 90_00, compareAtPrice: 100_00 },
    });
    await db().product.update({ where: { id: p.id }, data: { titleEn: "Same price" } });
    expect(
      (
        await db().productPriceHistory.findMany({
          where: { productId: p.id },
          orderBy: { changedAt: "asc" },
        })
      ).map((h) => h.price),
    ).toEqual([100_00, 90_00]);
    await db().product.update({ where: { id: p.id }, data: { slug: "new-name" } });
    await db().product.update({ where: { id: p.id }, data: { slug: "newer-name" } });
    expect(
      (await db().productSlugRedirect.findMany({ orderBy: { slug: "asc" } })).map((r) => r.slug),
    ).toEqual(["new-name", "old-name"]);
    await db().product.update({ where: { id: p.id }, data: { slug: "old-name" } });
    expect(
      (await db().productSlugRedirect.findMany({ orderBy: { slug: "asc" } })).map((r) => r.slug),
    ).toEqual(["new-name", "newer-name"]);
  });
});
