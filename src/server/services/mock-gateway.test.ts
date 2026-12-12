import { describe, expect, it, vi } from "vitest";

// The stand-in gateway must not exist for a real gateway: every entry point is a NOT_FOUND.
vi.mock("@/server/payments", () => ({
  getPaymentProvider: () => ({ name: "paymob" }),
}));
vi.mock("@/server/repositories/payment.repository", () => ({
  readPaymentOfUser: vi.fn(async () => {
    throw new Error("must not be reached");
  }),
}));

const { answerMockPayment, getMockGatewayView } = await import("./mock-gateway.service");
const ID = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";

describe("mock gateway service with a real gateway configured", () => {
  it("shows nothing and answers nothing", async () => {
    await expect(getMockGatewayView(ID, ID)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(answerMockPayment(ID, ID, "pay")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
