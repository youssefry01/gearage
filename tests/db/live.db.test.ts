import { beforeEach, describe, expect, it } from "vitest";
import { db, poolOrderId, resetData, seedOrderPool } from "./helpers";

const live = await import("@/server/services/live.service");

beforeEach(async () => {
  await resetData();
  await seedOrderPool(3);
});

const now = new Date("2026-12-31T10:00:00Z");

describe("has anything changed (ADR 0067)", () => {
  it("the store's stamp stays the same until an order changes or a message arrives", async () => {
    const before = await live.getOrdersStamp();
    expect(await live.getOrdersStamp()).toBe(before);
    await db().order.update({
      where: { id: poolOrderId() },
      data: { updatedAt: new Date("2030-01-01") },
    });
    const after = await live.getOrdersStamp();
    expect(after).not.toBe(before);
    await db().contactMessage.create({
      data: {
        topic: "ORDER",
        name: "M",
        email: "m@example.test",
        body: "Where is my order?",
        locale: "en",
        createdAt: now,
        updatedAt: now,
      },
    });
    expect(await live.getOrdersStamp()).not.toBe(after);
  });
});
