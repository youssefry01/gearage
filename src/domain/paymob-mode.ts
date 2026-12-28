export type PaymobMode = "test" | "live" | "unknown";

/** Paymob names the mode inside its secret and public keys (egy_sk_test_..., egy_pk_live_...). */
export const paymobKeyMode = (key: string | undefined): PaymobMode =>
  /(^|_)test_/i.test(key ?? "") ? "test" : /(^|_)live_/i.test(key ?? "") ? "live" : "unknown";

/** Paymob's published card for test payments. It only works with test keys. */
export const PAYMOB_TEST_CARD = { number: "4111 1111 1111 1111", expiry: "01/39", cvv: "123" };
