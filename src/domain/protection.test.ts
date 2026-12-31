import { describe, expect, it } from "vitest";
import {
  defaultProtectionSettings as normal,
  isSharedDomain,
  mailboxOf,
  refuseOrder,
  strangerMail,
  type OrderFacts,
} from "./protection";

const facts = (over: Partial<OrderFacts> = {}): OrderFacts => ({
  method: "COD",
  total: 1000_00,
  blocked: false,
  known: false,
  openOfCustomer: 0,
  openOfPhone: 0,
  newLastHour: 0,
  newWaitingForCard: 0,
  ...over,
});
const attack = { ...normal, underAttack: true };

describe("an unpaid order", () => {
  it("of an ordinary shopper goes through", () => {
    expect(refuseOrder(facts(), normal)).toBeNull();
    expect(
      refuseOrder(facts({ known: true, total: 900_000_00, newLastHour: 500 }), attack),
    ).toBeNull();
  });
  it("is refused when too many are open, for the account or for the phone", () => {
    expect(refuseOrder(facts({ openOfCustomer: 3 }), normal)).toBe("open_orders");
    expect(refuseOrder(facts({ openOfPhone: 3 }), normal)).toBe("open_orders");
    expect(refuseOrder(facts({ openOfPhone: 3, known: true }), normal)).toBeNull();
    expect(refuseOrder(facts({ openOfPhone: 9, known: true }), normal)).toBe("open_orders");
  });
  it("of a new customer has a largest amount, unless the owner takes it away", () => {
    expect(refuseOrder(facts({ total: 50_000_01 }), normal)).toBe("first_order_max");
    expect(
      refuseOrder(facts({ total: 50_000_01 }), { ...normal, newCustomerMax: null }),
    ).toBeNull();
    expect(refuseOrder(facts({ total: 50_000_01, method: "CARD" }), normal)).toBeNull();
  });
  it("of new customers stops for the whole store after so many in an hour", () => {
    expect(refuseOrder(facts({ newLastHour: 14 }), normal)).toBeNull();
    expect(refuseOrder(facts({ newLastHour: 15 }), normal)).toBe("pay_later_busy");
    expect(refuseOrder(facts({ newLastHour: 15, method: "CARD" }), normal)).toBeNull();
    expect(refuseOrder(facts({ newWaitingForCard: 60, method: "CARD" }), normal)).toBe(
      "pay_later_busy",
    );
  });
  it("needs payment first during an attack, and a blocked account orders nothing", () => {
    expect(refuseOrder(facts(), attack)).toBe("prepaid_only");
    expect(refuseOrder(facts({ method: "CARD" }), attack)).toBeNull();
    expect(refuseOrder(facts({ blocked: true, known: true, method: "CARD" }), normal)).toBe(
      "orders_blocked",
    );
  });
});

describe("addresses", () => {
  it("of one mailbox count as one", () => {
    expect(mailboxOf("Mo.Na+1@Gmail.com")).toBe("mona@gmail.com");
    expect(mailboxOf("mona+shop@googlemail.com")).toBe("mona@gmail.com");
    expect(mailboxOf("mo.na+x@outlook.com")).toBe("mo.na@outlook.com");
  });
  it("on a private domain can all be one person's", () => {
    expect(isSharedDomain("gmail.com")).toBe(true);
    expect(isSharedDomain("evil.example")).toBe(false);
  });
});

it("strangers may cause half of a day's emails, and fewer an hour during an attack", () => {
  expect(strangerMail(300, false)).toEqual({ day: 150, hour: 30 });
  expect(strangerMail(300, true)).toEqual({ day: 150, hour: 10 });
});
