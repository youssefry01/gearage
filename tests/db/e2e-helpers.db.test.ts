import { beforeEach, describe, expect, it } from "vitest";
import { advanceOrderForE2E, cloneOrderForE2E, restockForE2E } from "../e2e/restock";
import {
  db,
  makeBundle,
  makeProduct,
  onHandOf,
  poolOrderId,
  resetData,
  seedOrderPool,
} from "./helpers";

// The e2e specs' SQL helpers run against a real database here, so a typo in them fails `npm run test:db` and not the
// first e2e run on someone's machine. (`DATABASE_URL` is the test database for every DB test, see setup.ts.)
describe("e2e database helpers", () => {
  beforeEach(async () => {
    await resetData();
    await seedOrderPool(5);
  });

  it("restock tops a product up to the minimum with a RECEIVED history row, and leaves enough stock alone", async () => {
    const p = await makeProduct({ onHand: 2 });
    await restockForE2E(p.slug, 10);
    expect(await onHandOf(p.id)).toBe(10);
    const rows = await db().inventoryAdjustment.findMany({ where: { productId: p.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      delta: 8,
      onHandAfter: 10,
      reason: "RECEIVED",
      note: "e2e restock",
    });
    await restockForE2E(p.slug, 10);
    await restockForE2E(p.slug, 4);
    expect(await onHandOf(p.id)).toBe(10);
    expect(await db().inventoryAdjustment.count({ where: { productId: p.id } })).toBe(1);
  });

  it("restocking a bundle tops up every part, and an unknown slug is an error", async () => {
    const a = await makeProduct({ onHand: 0 });
    const b = await makeProduct({ onHand: 3 });
    const bundle = await makeBundle({ components: [{ product: a }, { product: b, quantity: 2 }] });
    await restockForE2E(bundle.slug, 7);
    expect(await onHandOf(a.id)).toBe(7);
    expect(await onHandOf(b.id)).toBe(7);
    await expect(restockForE2E("no-such-product")).rejects.toThrow(/no product/);
  });

  it("advancing an order sets its status, records the event, and writes tracking the guard allows", async () => {
    const id = poolOrderId();
    await advanceOrderForE2E(id, "CONFIRMED");
    await advanceOrderForE2E(id, "SHIPPED", { carrier: "Bosta", number: "BO-1" });
    const order = await db().order.findUniqueOrThrow({
      where: { id },
      include: { events: { orderBy: { createdAt: "asc" } } },
    });
    expect(order).toMatchObject({
      status: "SHIPPED",
      trackingCarrier: "Bosta",
      trackingNumber: "BO-1",
    });
    expect(order.events.map((e) => [e.fromStatus, e.toStatus])).toEqual([
      ["PENDING", "CONFIRMED"],
      ["CONFIRMED", "SHIPPED"],
    ]);
    await expect(advanceOrderForE2E(randomMissing(), "PACKED")).rejects.toThrow(/no order/);
  });

  it("cloning an order makes full copies with their own numbers, lines and parts, placed minutes apart", async () => {
    const source = poolOrderId();
    const ids = await cloneOrderForE2E(source, 3);
    expect(ids).toHaveLength(3);
    const all = await db().order.findMany({
      where: { id: { in: [source, ...ids] } },
      include: { items: { include: { components: true } } },
      orderBy: { placedAt: "desc" },
    });
    expect(all).toHaveLength(4);
    expect(new Set(all.map((o) => o.number)).size).toBe(4);
    expect(all.map((o) => o.id)).toEqual([source, ...ids]);
    for (const o of all) {
      expect(o.items).toHaveLength(1);
      expect(o.items[0]?.components).toHaveLength(1);
      expect(o.total).toBe(100);
    }
  });
});

const randomMissing = () => "00000000-0000-4000-8000-000000000000";
