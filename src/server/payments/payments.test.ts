import { describe, expect, it, vi } from "vitest";
import { paymobHmac, paymobSignedString, verifyPaymobHmac } from "./paymob-hmac";
import { createPaymobProvider, kindOfTransaction } from "./paymob";
import { MOCK_SIGNATURE_HEADER, createMockProvider, signMockBody } from "./mock";
import type { SessionRequest } from "./provider";

const SECRET = "test-hmac-secret-0123456789";

/** A transaction object shaped like Paymob's "transaction processed" callback (fields trimmed to what matters). */
const tx = (over: Record<string, unknown> = {}) => ({
  amount_cents: 125000,
  created_at: "2026-12-05T10:15:30.123456",
  currency: "EGP",
  error_occured: false,
  has_parent_transaction: false,
  id: 555001,
  integration_id: 4097558,
  is_3d_secure: true,
  is_auth: false,
  is_capture: false,
  is_refunded: false,
  is_standalone_payment: true,
  is_voided: false,
  order: { id: 217503754, merchant_order_id: "pay-uuid-1" },
  owner: 164295,
  pending: false,
  source_data: { pan: "2346", sub_type: "MasterCard", type: "card" },
  success: true,
  ...over,
});

describe("Paymob HMAC", () => {
  it("builds the signed string from the twenty fields in Paymob's order", () => {
    expect(paymobSignedString(tx())).toBe(
      "1250002026-12-05T10:15:30.123456EGPfalsefalse5550014097558truefalsefalsefalsetruefalse217503754164295false2346MasterCardcardtrue",
    );
  });
  it("builds exactly the string of Paymob's own published example", () => {
    const example = tx({
      amount_cents: 100000,
      created_at: "2024-06-13T11:33:44.592345",
      id: 192036465,
      owner: 302852,
    });
    expect(paymobSignedString(example)).toBe(
      "1000002024-06-13T11:33:44.592345EGPfalsefalse1920364654097558truefalsefalsefalsetruefalse217503754302852false2346MasterCardcardtrue",
    );
  });
  it("matches a digest computed independently (python hashlib)", () => {
    expect(paymobHmac(tx(), SECRET)).toBe(
      "98f7ae25f56175eaf62201a2a41eb653a72344a8e16e047a99d299ecf0588a1f4a797dd3dca47f1bca2f24df5fe761a3014c7d877bc347e19c34c1849edfa251",
    );
  });
  it("accepts the right digest (any letter case) and refuses everything else", () => {
    const good = paymobHmac(tx(), SECRET);
    expect(verifyPaymobHmac(tx(), good, SECRET)).toBe(true);
    expect(verifyPaymobHmac(tx(), good.toUpperCase(), SECRET)).toBe(true);
    expect(verifyPaymobHmac(tx(), null, SECRET)).toBe(false);
    expect(verifyPaymobHmac(tx(), "", SECRET)).toBe(false);
    expect(verifyPaymobHmac(tx(), good.slice(0, -2), SECRET)).toBe(false);
    expect(verifyPaymobHmac(tx(), good, "another-secret-0123456789")).toBe(false);
  });
  it("breaks when any signed field is tampered with", () => {
    const good = paymobHmac(tx(), SECRET);
    for (const tampered of [
      tx({ amount_cents: 100 }),
      tx({ success: false }),
      tx({ currency: "USD" }),
      tx({ id: 555002 }),
      tx({ pending: true }),
      tx({ order: { id: 1 } }),
    ])
      expect(verifyPaymobHmac(tampered, good, SECRET)).toBe(false);
  });
  it("does not sign fields outside the twenty (a changed merchant_order_id is NOT detected by the HMAC)", () => {
    // Documented in ADR 0036: this is why we never trust merchant_order_id alone, only the gateway order id we stored.
    const good = paymobHmac(tx(), SECRET);
    expect(
      verifyPaymobHmac(
        tx({ order: { id: 217503754, merchant_order_id: "attacker" } }),
        good,
        SECRET,
      ),
    ).toBe(true);
  });
});

describe("Paymob transaction kinds", () => {
  const parse = (over: Record<string, unknown>) =>
    kindOfTransaction(tx(over) as Parameters<typeof kindOfTransaction>[0]);
  it("reads a plain successful charge as SUCCEEDED and a decline as FAILED", () => {
    expect(parse({})).toBe("SUCCEEDED");
    expect(parse({ success: false, error_occured: true })).toBe("FAILED");
  });
  it("never reads a refund, a void, a follow-up, an authorisation or a pending transaction as a payment", () => {
    expect(parse({ is_refund: true, has_parent_transaction: true })).toBe("PENDING");
    expect(parse({ is_refunded: true })).toBe("REFUNDED");
    expect(parse({ is_voided: true })).toBe("VOIDED");
    expect(parse({ is_void: true, has_parent_transaction: true })).toBe("PENDING");
    expect(parse({ has_parent_transaction: true })).toBe("PENDING");
    expect(parse({ is_auth: true, is_capture: false })).toBe("PENDING");
    expect(parse({ pending: true, success: false })).toBe("PENDING");
  });
});

const signedUrl = (obj: Record<string, unknown>, secret = SECRET) =>
  new URLSearchParams({ hmac: paymobHmac(obj, secret) });

const provider = createPaymobProvider({
  secretKey: "sk_test_0123456789",
  publicKey: "pk_test_0123456789",
  hmacSecret: SECRET,
  integrationId: 4097558,
  baseUrl: "https://accept.paymob.com",
});

describe("Paymob webhook parsing", () => {
  const input = (obj: Record<string, unknown>, params = signedUrl(obj), type = "TRANSACTION") => ({
    rawBody: JSON.stringify({ type, obj }),
    searchParams: params,
    headers: new Headers(),
  });

  it("turns a signed success into our event", () => {
    const r = provider.parseWebhook(input(tx()));
    expect(r).toEqual({
      ok: true,
      event: {
        provider: "paymob",
        eventId: "555001:SUCCEEDED",
        kind: "SUCCEEDED",
        providerRef: "217503754",
        merchantReference: "pay-uuid-1",
        transactionId: "555001",
        amount: 125000,
        currency: "EGP",
        refundedTotal: null,
      },
    });
  });
  it("refuses an unsigned or wrongly signed message before reading it", () => {
    expect(provider.parseWebhook(input(tx(), new URLSearchParams()))).toEqual({
      ok: false,
      reason: "bad_signature",
    });
    expect(provider.parseWebhook(input(tx(), signedUrl(tx(), "other-secret-0123456789")))).toEqual({
      ok: false,
      reason: "bad_signature",
    });
    expect(provider.parseWebhook(input(tx({ amount_cents: 1 }), signedUrl(tx())))).toEqual({
      ok: false,
      reason: "bad_signature",
    });
  });
  it("ignores genuine non-transaction messages (card tokens) and rejects nonsense", () => {
    expect(provider.parseWebhook(input(tx(), new URLSearchParams(), "TOKEN"))).toEqual({
      ok: false,
      reason: "ignored",
    });
    expect(
      provider.parseWebhook({
        rawBody: "not json",
        searchParams: new URLSearchParams(),
        headers: new Headers(),
      }),
    ).toEqual({
      ok: false,
      reason: "malformed",
    });
    expect(
      provider.parseWebhook({
        rawBody: "[]",
        searchParams: new URLSearchParams(),
        headers: new Headers(),
      }),
    ).toEqual({
      ok: false,
      reason: "malformed",
    });
  });
  it("gives a refund its own event id so it never collides with the payment", () => {
    const r = provider.parseWebhook(input(tx({ is_refunded: true })));
    expect(r.ok && r.event).toMatchObject({ eventId: "555001:REFUNDED", refundedTotal: null });
  });
  it("reads how much went back, and sees a second partial refund as news", () => {
    const refunded = (total: number) => {
      const r = provider.parseWebhook(
        input(tx({ is_refunded: true, refunded_amount_cents: total })),
      );
      return r.ok ? [r.event.eventId, r.event.refundedTotal] : null;
    };
    expect(refunded(5000)).toEqual(["555001:REFUNDED:5000", 5000]);
    expect(refunded(9000)).toEqual(["555001:REFUNDED:9000", 9000]);
    const voided = provider.parseWebhook(input(tx({ is_voided: true })));
    expect(voided.ok && voided.event.refundedTotal).toBe(125000);
  });
});

const request: SessionRequest = {
  paymentId: "0194f0a0-0000-7000-8000-000000000001",
  orderNumber: 100042,
  amount: 125000,
  locale: "en",
  expiresInSeconds: 1800,
  customer: { name: "Mona Ahmed Hassan", email: "mona@example.com", phone: "+201012345678" },
  returnUrl: "https://shop.example/en/checkout/payment-return",
  notifyUrl: "https://shop.example/api/webhooks/payments/paymob",
};

describe("Paymob session", () => {
  it("creates an intention with the secret key and sends the checkout link on", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fake = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init: init ?? {} });
      return new Response(
        JSON.stringify({ client_secret: "csk_abc", intention_order_id: 217503754, id: "x" }),
        {
          status: 201,
        },
      );
    }) as unknown as typeof fetch;
    const p = createPaymobProvider(
      {
        secretKey: "sk_test_0123456789",
        publicKey: "pk_test_0123456789",
        hmacSecret: SECRET,
        integrationId: 4097558,
        baseUrl: "https://accept.paymob.com/",
      },
      fake,
    );
    const session = await p.createSession(request);
    expect(session.providerRef).toBe("217503754");
    const url = new URL(session.redirectUrl);
    expect(url.origin + url.pathname).toBe("https://eg.checkout.paymob.com/");
    expect(url.searchParams.get("publicKey")).toBe("pk_test_0123456789");
    expect(url.searchParams.get("clientSecret")).toBe("csk_abc");

    const call = calls[0]!;
    expect(call.url).toBe("https://accept.paymob.com/v1/intention/");
    expect((call.init.headers as Record<string, string>).Authorization).toBe(
      "Token sk_test_0123456789",
    );
    const sent = JSON.parse(String(call.init.body));
    expect(sent).toMatchObject({
      amount: 125000,
      currency: "EGP",
      payment_methods: [4097558],
      special_reference: request.paymentId,
      expiration: 1800,
      notification_url: request.notifyUrl,
      redirection_url: request.returnUrl,
      billing_data: {
        first_name: "Mona",
        last_name: "Ahmed Hassan",
        email: "mona@example.com",
        phone_number: "+201012345678",
      },
    });
    // The items add up to the amount (Paymob refuses otherwise).
    expect(
      sent.items.reduce(
        (n: number, i: { amount: number; quantity: number }) => n + i.amount * i.quantity,
        0,
      ),
    ).toBe(125000);
    // No address, no cart contents, no card data.
    expect(JSON.stringify(sent)).not.toMatch(/street|governorate|sku/i);
  });
  it("fails calmly (UNAVAILABLE) when the gateway is down, refuses or answers nonsense", async () => {
    const make = (impl: () => Promise<Response>) =>
      createPaymobProvider(
        {
          secretKey: "sk_test_0123456789",
          publicKey: "pk_test_0123456789",
          hmacSecret: SECRET,
          integrationId: 1,
          baseUrl: "https://accept.paymob.com",
        },
        impl as unknown as typeof fetch,
      );
    await expect(
      make(async () => {
        throw new Error("network");
      }).createSession(request),
    ).rejects.toMatchObject({ code: "UNAVAILABLE" });
    await expect(
      make(async () => new Response("{}", { status: 401 })).createSession(request),
    ).rejects.toMatchObject({ code: "UNAVAILABLE" });
    await expect(
      make(async () => new Response("{}", { status: 200 })).createSession(request),
    ).rejects.toMatchObject({ code: "UNAVAILABLE" });
  });
});

describe("mock gateway", () => {
  const AUTH = "a".repeat(40);
  const mock = createMockProvider({ authSecret: AUTH, appUrl: "http://localhost:3000/" });
  const payload = {
    kind: "SUCCEEDED",
    providerRef: "mock_p1",
    merchantReference: "p1",
    transactionId: "t1",
    amount: 5000,
    currency: "EGP",
  };
  it("sends the shopper to the in-app gateway page", async () => {
    const s = await mock.createSession({ ...request, paymentId: "p1", locale: "ar" });
    expect(s).toEqual({
      providerRef: "mock_p1",
      redirectUrl: "http://localhost:3000/ar/checkout/mock-gateway/p1",
    });
  });
  it("accepts only a body signed with the derived secret", () => {
    const raw = JSON.stringify(payload);
    const ok = mock.parseWebhook({
      rawBody: raw,
      searchParams: new URLSearchParams(),
      headers: new Headers({ [MOCK_SIGNATURE_HEADER]: signMockBody(raw, AUTH) }),
    });
    expect(ok.ok && ok.event.eventId).toBe("t1:SUCCEEDED");
    for (const headers of [
      new Headers(),
      new Headers({ [MOCK_SIGNATURE_HEADER]: signMockBody(raw, "b".repeat(40)) }),
    ])
      expect(
        mock.parseWebhook({ rawBody: raw, searchParams: new URLSearchParams(), headers }),
      ).toEqual({
        ok: false,
        reason: "bad_signature",
      });
    // a signed body that was edited afterwards
    expect(
      mock.parseWebhook({
        rawBody: raw.replace("5000", "1"),
        searchParams: new URLSearchParams(),
        headers: new Headers({ [MOCK_SIGNATURE_HEADER]: signMockBody(raw, AUTH) }),
      }),
    ).toEqual({ ok: false, reason: "bad_signature" });
  });
});
