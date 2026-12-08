import { createHmac } from "node:crypto";
import { expect, test } from "./fixtures";
import { E2E_AUTH_SECRET } from "./e2e-env";

// The card gateway's callback route on a production build (M7a-1, ADR 0036). Test mode always selects the MOCK gateway,
// so these never reach a real one. The signing helper mirrors src/server/payments/mock.ts on purpose: if the server's
// scheme changes, this spec must fail.

const URL_PATH = "/api/webhooks/payments/mock";
const sign = (raw: string) =>
  createHmac(
    "sha256",
    createHmac("sha256", E2E_AUTH_SECRET).update("mock-gateway:v1").digest("hex"),
  )
    .update(raw)
    .digest("hex");

const callback = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    kind: "SUCCEEDED",
    providerRef: "mock_e2e_ghost",
    merchantReference: null,
    transactionId: "tx-e2e-ghost",
    amount: 100,
    currency: "EGP",
    ...over,
  });

test.describe("payment webhook", () => {
  test("refuses an unsigned, wrongly signed or edited callback with 401 and says nothing else", async ({
    request,
  }) => {
    const raw = callback();
    const variants: Record<string, string>[] = [
      {},
      { "x-mock-signature": "0".repeat(64) },
      { "x-mock-signature": sign(raw + " ") },
    ];
    for (const headers of variants) {
      const res = await request.post(URL_PATH, { data: raw, headers });
      expect(res.status()).toBe(401);
      expect(await res.text()).toBe("");
    }
  });

  test("answers 404 for a gateway that is not the configured one", async ({ request }) => {
    const raw = callback();
    for (const segment of ["paymob", "stripe"]) {
      const res = await request.post(`/api/webhooks/payments/${segment}`, {
        data: raw,
        headers: { "x-mock-signature": sign(raw) },
      });
      expect(res.status()).toBe(404);
    }
  });

  test("accepts a signed callback for an unknown payment with 200 and a signed junk body with 400", async ({
    request,
  }) => {
    const raw = callback({ transactionId: `tx-e2e-${Date.now()}` });
    const ok = await request.post(URL_PATH, {
      data: raw,
      headers: { "x-mock-signature": sign(raw) },
    });
    expect(ok.status()).toBe(200);
    const junk = JSON.stringify({ hello: "world" });
    const bad = await request.post(URL_PATH, {
      data: junk,
      headers: { "x-mock-signature": sign(junk) },
    });
    expect(bad.status()).toBe(400);
  });

  test("only accepts POST", async ({ request }) => {
    expect((await request.get(URL_PATH)).status()).toBe(405);
  });
});
