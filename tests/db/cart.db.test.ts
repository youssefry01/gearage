import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_CART_LINES } from "@/domain/cart";
import { SHIPPING_SETTINGS_KEY } from "@/domain/shipping";
import { db, expectDbError, makeBundle, makeProduct, resetData } from "./helpers";

// Real PostgreSQL. Only the rate limiter is replaced (so a test can refuse a write and see who was counted).
let limiterAllows = true;
const hits: { policy: string; subject: string }[] = [];
vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async (policy: { name: string }, subject: string) => {
      hits.push({ policy: policy.name, subject });
      return { allowed: limiterAllows, retryAfterSec: 60, unavailable: false };
    },
  }),
}));

const cart = await import("@/server/services/cart.service");

let n = 0;
async function makeUser() {
  n += 1;
  const now = new Date();
  return db().user.create({
    data: {
      name: "Mona Hassan",
      email: `cart${n}-${randomUUID().slice(0, 6)}@example.test`,
      emailVerified: true,
      firstName: "Mona",
      lastName: "Hassan",
      phone: "+201012345678",
      termsAcceptedAt: now,
      termsVersion: "test",
      privacyAcceptedAt: now,
      privacyVersion: "test",
      createdAt: now,
      updatedAt: now,
    },
  });
}

const view = (userId: string | null, over: Partial<Parameters<typeof cart.getCartView>[0]> = {}) =>
  cart.getCartView({ userId, guestLines: [], governorate: null, ...over });
const stored = async (userId: string) =>
  (
    await db().cartItem.findMany({ where: { cart: { userId } }, orderBy: { createdAt: "asc" } })
  ).map((i) => ({ productId: i.productId, quantity: i.quantity, seenPrice: i.seenPrice }));

beforeEach(async () => {
  await resetData();
  limiterAllows = true;
  hits.length = 0;
});

describe("cart tables", () => {
  it("one cart per person, one line per product, quantity 1..10, price never negative", async () => {
    const user = await makeUser();
    const product = await makeProduct({ onHand: 5 });
    const now = new Date();
    const c = await db().cart.create({ data: { userId: user.id, createdAt: now, updatedAt: now } });
    await expect(
      db().cart.create({ data: { userId: user.id, createdAt: now, updatedAt: now } }),
    ).rejects.toThrow(/Unique constraint/i);
    const item = (over: Record<string, unknown>) => ({
      data: {
        cartId: c.id,
        productId: product.id,
        quantity: 1,
        createdAt: now,
        updatedAt: now,
        ...over,
      },
    });
    await db().cartItem.create(item({}));
    await expect(db().cartItem.create(item({}))).rejects.toThrow(/Unique constraint/i);
    await db().cartItem.deleteMany();
    for (const quantity of [0, -1, 11]) {
      await expectDbError(db().cartItem.create(item({ quantity })), /cart_item_quantity_check/);
    }
    await expectDbError(
      db().cartItem.create(item({ seenPrice: -1 })),
      /cart_item_seen_price_check/,
    );
    await expect(db().cartItem.create(item({ quantity: 10, seenPrice: 0 }))).resolves.toBeTruthy();
  });

  it("deleting a person or a product removes the cart lines that depend on them", async () => {
    const user = await makeUser();
    const product = await makeProduct({ onHand: 5 });
    await cart.addToCart(user.id, { productId: product.id, quantity: 1, seenPrice: null });
    await db().inventory.deleteMany();
    await db().product.delete({ where: { id: product.id } });
    expect(await db().cartItem.count()).toBe(0);
    await db().user.delete({ where: { id: user.id } });
    expect(await db().cart.count()).toBe(0);
  });
});

describe("addToCart", () => {
  it("creates the cart, adds units, and records the price the shopper saw", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 8, price: 250_000 });
    const first = await cart.addToCart(user.id, {
      productId: p.id,
      quantity: 2,
      seenPrice: 240_000,
    });
    expect(first).toEqual({ quantity: 2, capped: false, max: 8 });
    const second = await cart.addToCart(user.id, { productId: p.id, quantity: 3, seenPrice: null });
    expect(second.quantity).toBe(5);
    expect(await stored(user.id)).toEqual([{ productId: p.id, quantity: 5, seenPrice: 240_000 }]);
  });

  it("with no price seen, remembers today's price", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 8, price: 250_000 });
    await cart.addToCart(user.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect((await stored(user.id))[0]?.seenPrice).toBe(250_000);
  });

  it("caps at the stock on hand and at 10, and says so", async () => {
    const user = await makeUser();
    const low = await makeProduct({ onHand: 3 });
    const plenty = await makeProduct({ onHand: 50 });
    expect(
      await cart.addToCart(user.id, { productId: low.id, quantity: 2, seenPrice: null }),
    ).toMatchObject({ quantity: 2, capped: false });
    expect(
      await cart.addToCart(user.id, { productId: low.id, quantity: 2, seenPrice: null }),
    ).toMatchObject({ quantity: 3, capped: true, max: 3 });
    expect(
      await cart.addToCart(user.id, { productId: plenty.id, quantity: 10, seenPrice: null }),
    ).toMatchObject({ quantity: 10, capped: false });
    expect(
      await cart.addToCart(user.id, { productId: plenty.id, quantity: 1, seenPrice: null }),
    ).toMatchObject({ quantity: 10, capped: true, max: 10 });
  });

  it("refuses an out-of-stock product (CONFLICT out_of_stock) and a hidden or unknown one (NOT_FOUND)", async () => {
    const user = await makeUser();
    const out = await makeProduct({ onHand: 0 });
    const archived = await makeProduct({ onHand: 5, status: "ARCHIVED" });
    const deleted = await makeProduct({ onHand: 5, deletedAt: new Date() });
    await expect(
      cart.addToCart(user.id, { productId: out.id, quantity: 1, seenPrice: null }),
    ).rejects.toMatchObject({ code: "CONFLICT", details: { issue: "out_of_stock" } });
    for (const id of [archived.id, deleted.id, randomUUID()]) {
      await expect(
        cart.addToCart(user.id, { productId: id, quantity: 1, seenPrice: null }),
      ).rejects.toMatchObject({ code: "NOT_FOUND", details: { issue: "product_unavailable" } });
    }
    expect(await stored(user.id)).toEqual([]);
  });

  it("holds the line limit under concurrency", async () => {
    const user = await makeUser();
    // The first product creates the category chain; the rest can then be made in parallel without racing on it.
    const first = await makeProduct({ onHand: 5 });
    const rest = await Promise.all(
      Array.from({ length: MAX_CART_LINES + 7 }, () => makeProduct({ onHand: 5 })),
    );
    const products = [first, ...rest];
    const results = await Promise.allSettled(
      products.map((p) =>
        cart.addToCart(user.id, { productId: p.id, quantity: 1, seenPrice: null }),
      ),
    );
    expect((await stored(user.id)).length).toBe(MAX_CART_LINES);
    const refused = results.filter((r) => r.status === "rejected");
    expect(refused).toHaveLength(8);
    for (const r of refused)
      expect((r as PromiseRejectedResult).reason).toMatchObject({
        code: "CONFLICT",
        details: { issue: "cart_full" },
      });
  });

  it("parallel adds of the same product never exceed the cap", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 100 });
    await Promise.all(
      Array.from({ length: 15 }, () =>
        cart.addToCart(user.id, { productId: p.id, quantity: 1, seenPrice: null }),
      ),
    );
    expect((await stored(user.id))[0]?.quantity).toBe(10);
  });

  it("counts the write against the account's budget, and writes nothing when refused", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 5 });
    await cart.addToCart(user.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect(hits).toContainEqual({ policy: "cart.write.user", subject: user.id });
    limiterAllows = false;
    await expect(
      cart.addToCart(user.id, { productId: p.id, quantity: 1, seenPrice: null }),
    ).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect((await stored(user.id))[0]?.quantity).toBe(1);
  });

  it("an add never touches another person's cart", async () => {
    const [a, b] = [await makeUser(), await makeUser()];
    const p = await makeProduct({ onHand: 5 });
    await cart.addToCart(a.id, { productId: p.id, quantity: 2, seenPrice: null });
    await cart.addToCart(b.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect((await stored(a.id))[0]?.quantity).toBe(2);
    expect((await stored(b.id))[0]?.quantity).toBe(1);
  });
});

describe("setLineQuantity, removeLine, acknowledgeLine", () => {
  it("sets a quantity, capped by stock", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 4 });
    await cart.addToCart(user.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect(await cart.setLineQuantity(user.id, p.id, 3)).toMatchObject({
      quantity: 3,
      capped: false,
    });
    expect(await cart.setLineQuantity(user.id, p.id, 9)).toMatchObject({
      quantity: 4,
      capped: true,
    });
  });

  it("cannot reach a line that is not in the caller's own cart (no IDOR)", async () => {
    const [a, b] = [await makeUser(), await makeUser()];
    const p = await makeProduct({ onHand: 4 });
    await cart.addToCart(a.id, { productId: p.id, quantity: 2, seenPrice: null });
    await expect(cart.setLineQuantity(b.id, p.id, 1)).rejects.toMatchObject({
      code: "NOT_FOUND",
      details: { issue: "line_not_found" },
    });
    expect(await cart.removeLine(b.id, p.id)).toEqual({ removed: false });
    expect(await cart.acknowledgeLine(b.id, p.id)).toEqual({ acknowledged: false });
    expect((await stored(a.id))[0]?.quantity).toBe(2);
  });

  it("removing is idempotent", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 4 });
    await cart.addToCart(user.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect(await cart.removeLine(user.id, p.id)).toEqual({ removed: true });
    expect(await cart.removeLine(user.id, p.id)).toEqual({ removed: false });
    expect(await stored(user.id)).toEqual([]);
  });

  it("acknowledging a note stores today's price and the available quantity, and clears the note", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 9, price: 100_000 });
    await cart.addToCart(user.id, { productId: p.id, quantity: 6, seenPrice: 100_000 });
    await db().product.update({ where: { id: p.id }, data: { price: 120_000 } });
    await db().inventory.update({ where: { productId: p.id }, data: { onHand: 2 } });
    const before = await view(user.id);
    expect(before.lines[0]).toMatchObject({
      status: "reduced",
      quantity: 2,
      requestedQuantity: 6,
      priceChange: { from: 100_000, to: 120_000 },
    });
    expect(await cart.acknowledgeLine(user.id, p.id)).toEqual({ acknowledged: true });
    expect(await stored(user.id)).toEqual([{ productId: p.id, quantity: 2, seenPrice: 120_000 }]);
    const after = await view(user.id);
    expect(after.lines[0]).toMatchObject({ status: "ok", quantity: 2, priceChange: null });
    expect(after.totals.hasNotes).toBe(false);
  });

  it("refuses to change the quantity of a product that is gone, but lets it be removed", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 4 });
    await cart.addToCart(user.id, { productId: p.id, quantity: 1, seenPrice: null });
    await db().product.update({ where: { id: p.id }, data: { status: "ARCHIVED" } });
    await expect(cart.setLineQuantity(user.id, p.id, 2)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(await cart.removeLine(user.id, p.id)).toEqual({ removed: true });
  });
});

describe("getCartView", () => {
  it("prices a signed-in cart fresh, in piastres, with no reservation made", async () => {
    const user = await makeUser();
    const a = await makeProduct({ onHand: 5, price: 150_050 });
    const b = await makeProduct({ onHand: 5, price: 99_900 });
    await cart.addToCart(user.id, { productId: a.id, quantity: 2, seenPrice: null });
    await cart.addToCart(user.id, { productId: b.id, quantity: 1, seenPrice: null });
    const v = await view(user.id);
    expect(v.mode).toBe("user");
    expect(v.totals).toMatchObject({
      goodsTotal: 2 * 150_050 + 99_900,
      itemCount: 3,
      hasNotes: false,
    });
    expect(await db().stockReservation.count()).toBe(0);
    expect((await db().inventory.findUnique({ where: { productId: a.id } }))?.onHand).toBe(5);
  });

  it("shows out of stock, reduced, unavailable and a price change, each with its status", async () => {
    const user = await makeUser();
    const gone = await makeProduct({ onHand: 5 });
    const out = await makeProduct({ onHand: 5 });
    const few = await makeProduct({ onHand: 5 });
    const moved = await makeProduct({ onHand: 5, price: 10_000 });
    for (const p of [gone, out, few, moved])
      await cart.addToCart(user.id, { productId: p.id, quantity: 4, seenPrice: 10_000 });
    await db().product.update({ where: { id: gone.id }, data: { status: "ARCHIVED" } });
    await db().inventory.update({ where: { productId: out.id }, data: { onHand: 0 } });
    await db().inventory.update({ where: { productId: few.id }, data: { onHand: 2 } });
    await db().product.update({ where: { id: moved.id }, data: { price: 12_500 } });
    const v = await view(user.id);
    const by = new Map(v.lines.map((l) => [l.productId, l]));
    expect(by.get(gone.id)).toMatchObject({ status: "unavailable", slug: null, quantity: 0 });
    expect(by.get(out.id)).toMatchObject({ status: "out_of_stock", quantity: 0 });
    expect(by.get(few.id)).toMatchObject({ status: "reduced", quantity: 2, requestedQuantity: 4 });
    expect(by.get(moved.id)).toMatchObject({
      status: "ok",
      quantity: 4,
      priceChange: { from: 10_000, to: 12_500 },
    });
    expect(v.totals.goodsTotal).toBe(2 * 100_000 + 4 * 12_500);
    expect(v.totals.hasNotes).toBe(true);
    // Reading never rewrites the cart: the shopper's own numbers are still what is stored.
    expect((await stored(user.id)).map((l) => l.quantity)).toEqual([4, 4, 4, 4]);
  });

  it("derives a bundle's availability and price from its components", async () => {
    const user = await makeUser();
    const cpu = await makeProduct({ onHand: 3, price: 500_000 });
    const gpu = await makeProduct({ onHand: 10, price: 900_000 });
    const bundle = await makeBundle({
      components: [{ product: cpu }, { product: gpu, quantity: 2 }],
      price: 2_000_000,
    });
    await cart.addToCart(user.id, { productId: bundle.id, quantity: 2, seenPrice: null });
    expect((await view(user.id)).lines[0]).toMatchObject({
      status: "ok",
      quantity: 2,
      unitPrice: 2_000_000,
      wasPrice: 2_300_000,
    });
    await db().inventory.update({ where: { productId: cpu.id }, data: { onHand: 1 } });
    expect((await view(user.id)).lines[0]).toMatchObject({ status: "reduced", quantity: 1 });
    await db().product.update({ where: { id: gpu.id }, data: { status: "ARCHIVED" } });
    expect((await view(user.id)).lines[0]).toMatchObject({ status: "out_of_stock", quantity: 0 });
  });

  it("a guest cart is priced and not stored; a signed-in cart ignores the guest list", async () => {
    const user = await makeUser();
    const mine = await makeProduct({ onHand: 5, price: 10_000 });
    const theirs = await makeProduct({ onHand: 5, price: 77_700 });
    await cart.addToCart(user.id, { productId: mine.id, quantity: 1, seenPrice: null });
    const guest = await view(null, {
      guestLines: [
        { productId: theirs.id, quantity: 2, seenPrice: null },
        { productId: randomUUID(), quantity: 1, seenPrice: null },
      ],
    });
    expect(guest.mode).toBe("guest");
    expect(guest.totals.goodsTotal).toBe(2 * 77_700);
    expect(guest.unknownIds).toHaveLength(1);
    expect(await db().cart.count()).toBe(1);
    const signedIn = await view(user.id, {
      guestLines: [{ productId: theirs.id, quantity: 9, seenPrice: null }],
    });
    expect(signedIn.lines.map((l) => l.productId)).toEqual([mine.id]);
    expect(signedIn.unknownIds).toEqual([]);
  });

  it("a person with no cart yet gets an empty one, and reading creates nothing", async () => {
    const user = await makeUser();
    const v = await view(user.id);
    expect(v.lines).toEqual([]);
    expect(v.totals.goodsTotal).toBe(0);
    expect(await db().cart.count()).toBe(0);
  });
});

describe("delivery estimate in the cart", () => {
  async function zone(governorate: string, fee: number, threshold: number | null) {
    const now = new Date();
    const z = await db().shippingZone.create({
      data: {
        code: `z-${governorate}`,
        nameEn: "Z",
        nameAr: "ز",
        fee,
        etaMinDays: 1,
        etaMaxDays: 3,
        createdAt: now,
        updatedAt: now,
      },
    });
    await db().shippingZoneGovernorate.create({ data: { governorate, zoneId: z.id } });
    if (threshold !== null)
      await db().storeSetting.upsert({
        where: { key: SHIPPING_SETTINGS_KEY },
        update: { value: { freeShippingThreshold: threshold } },
        create: { key: SHIPPING_SETTINGS_KEY, value: { freeShippingThreshold: threshold } },
      });
    return z;
  }

  it("shows no fee until a governorate is chosen, and none for an empty cart", async () => {
    const user = await makeUser();
    await zone("cairo", 6000, null);
    expect((await view(user.id, { governorate: "cairo" })).delivery).toEqual({ status: "none" });
    const p = await makeProduct({ onHand: 5, price: 100_000 });
    await cart.addToCart(user.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect((await view(user.id)).delivery).toEqual({ status: "none" });
    expect((await view(user.id, { governorate: "cairo" })).delivery).toMatchObject({
      status: "ok",
      fee: 6000,
      etaMinDays: 1,
      etaMaxDays: 3,
    });
  });

  it("compares the goods total with the threshold, >= and after item prices", async () => {
    const user = await makeUser();
    await zone("giza", 6000, 500_000);
    const p = await makeProduct({ onHand: 10, price: 250_000 });
    await cart.addToCart(user.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect((await view(user.id, { governorate: "giza" })).delivery).toMatchObject({
      fee: 6000,
      waived: false,
      amountToFreeShipping: 250_000,
    });
    await cart.setLineQuantity(user.id, p.id, 2);
    expect((await view(user.id, { governorate: "giza" })).delivery).toMatchObject({
      fee: 0,
      waived: true,
      amountToFreeShipping: null,
    });
  });

  it("an out-of-stock line does not count toward the threshold", async () => {
    const user = await makeUser();
    await zone("giza", 6000, 500_000);
    const a = await makeProduct({ onHand: 10, price: 250_000 });
    const b = await makeProduct({ onHand: 10, price: 250_000 });
    await cart.addToCart(user.id, { productId: a.id, quantity: 1, seenPrice: null });
    await cart.addToCart(user.id, { productId: b.id, quantity: 1, seenPrice: null });
    expect((await view(user.id, { governorate: "giza" })).delivery).toMatchObject({ waived: true });
    await db().inventory.update({ where: { productId: b.id }, data: { onHand: 0 } });
    expect((await view(user.id, { governorate: "giza" })).delivery).toMatchObject({
      waived: false,
      fee: 6000,
    });
  });

  it("says when a governorate has no zone, or the code is not one of the 27", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 5 });
    await cart.addToCart(user.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect((await view(user.id, { governorate: "aswan" })).delivery).toEqual({
      status: "unavailable",
      governorate: "aswan",
      reason: "no_zone",
    });
    expect((await view(user.id, { governorate: "atlantis" })).delivery).toEqual({
      status: "unavailable",
      governorate: "atlantis",
      reason: "unknown_governorate",
    });
  });

  it("flags the figures as estimates while the demo notice is on", async () => {
    expect((await view(null)).estimateOnly).toBe(true);
    vi.stubEnv("CATALOG_DEMO_NOTICE", "false");
    try {
      expect((await view(null)).estimateOnly).toBe(false);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("mergeGuestCart", () => {
  const line = (productId: string, quantity: number, seenPrice: number | null = null) => ({
    productId,
    quantity,
    seenPrice,
  });

  it("moves a guest cart into an empty account cart", async () => {
    const user = await makeUser();
    const a = await makeProduct({ onHand: 5 });
    const b = await makeProduct({ onHand: 5 });
    const r = await cart.mergeGuestCart(user.id, [line(a.id, 2, 100), line(b.id, 1)]);
    expect(r.summary).toEqual({ added: 2, raised: 0, reduced: 0, dropped: 0 });
    expect(r.units).toBe(3);
    expect(await stored(user.id)).toEqual([
      { productId: a.id, quantity: 2, seenPrice: 100 },
      { productId: b.id, quantity: 1, seenPrice: null },
    ]);
  });

  it("keeps the order the shopper added things in", async () => {
    const user = await makeUser();
    const ids: string[] = [];
    for (let i = 0; i < 8; i++) ids.push((await makeProduct({ onHand: 5 })).id);
    await cart.mergeGuestCart(
      user.id,
      ids.map((id) => line(id, 1)),
    );
    expect((await stored(user.id)).map((l) => l.productId)).toEqual(ids);
  });

  it("takes the larger quantity, never the sum, and is idempotent", async () => {
    const user = await makeUser();
    const a = await makeProduct({ onHand: 9 });
    const b = await makeProduct({ onHand: 9 });
    await cart.addToCart(user.id, { productId: a.id, quantity: 4, seenPrice: null });
    await cart.addToCart(user.id, { productId: b.id, quantity: 1, seenPrice: null });
    const guest = [line(a.id, 3), line(b.id, 5)];
    const first = await cart.mergeGuestCart(user.id, guest);
    expect(first.summary).toMatchObject({ added: 0, raised: 1 });
    expect((await stored(user.id)).map((l) => l.quantity)).toEqual([4, 5]);
    const second = await cart.mergeGuestCart(user.id, guest);
    expect(second.summary).toMatchObject({ added: 0, raised: 0, reduced: 0 });
    expect((await stored(user.id)).map((l) => l.quantity)).toEqual([4, 5]);
  });

  it("caps by stock and by 10, keeps a sold-out product as one line, drops unknown ids", async () => {
    const user = await makeUser();
    const few = await makeProduct({ onHand: 3 });
    const plenty = await makeProduct({ onHand: 99 });
    const sold = await makeProduct({ onHand: 0 });
    const r = await cart.mergeGuestCart(user.id, [
      line(few.id, 8),
      line(plenty.id, 10),
      line(sold.id, 4),
      line(randomUUID(), 1),
      line("not-a-uuid", 1),
    ]);
    expect(r.summary).toMatchObject({ added: 3, reduced: 2, dropped: 1 });
    expect((await stored(user.id)).map((l) => l.quantity)).toEqual([3, 10, 1]);
  });

  it("two merges at the same moment give the same cart as one", async () => {
    const user = await makeUser();
    const a = await makeProduct({ onHand: 9 });
    const b = await makeProduct({ onHand: 9 });
    const guest = [line(a.id, 3), line(b.id, 2)];
    await Promise.all([cart.mergeGuestCart(user.id, guest), cart.mergeGuestCart(user.id, guest)]);
    expect((await stored(user.id)).map((l) => l.quantity).sort()).toEqual([2, 3]);
    expect(await db().cart.count()).toBe(1);
  });

  it("never changes another person's cart", async () => {
    const [a, b] = [await makeUser(), await makeUser()];
    const p = await makeProduct({ onHand: 9 });
    await cart.addToCart(a.id, { productId: p.id, quantity: 2, seenPrice: null });
    await cart.mergeGuestCart(b.id, [line(p.id, 7)]);
    expect((await stored(a.id))[0]?.quantity).toBe(2);
    expect((await stored(b.id))[0]?.quantity).toBe(7);
  });

  it("counts against its own budget and writes nothing when refused", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 5 });
    limiterAllows = false;
    await expect(cart.mergeGuestCart(user.id, [line(p.id, 1)])).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
    expect(hits).toContainEqual({ policy: "cart.merge.user", subject: user.id });
    expect(await db().cart.count()).toBe(0);
  });
});

describe("getCartUnits", () => {
  it("sums the stored units of the caller's own cart", async () => {
    const [a, b] = [await makeUser(), await makeUser()];
    const p = await makeProduct({ onHand: 9 });
    expect(await cart.getCartUnits(a.id)).toBe(0);
    await cart.addToCart(a.id, { productId: p.id, quantity: 3, seenPrice: null });
    await cart.addToCart(b.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect(await cart.getCartUnits(a.id)).toBe(3);
  });
});
