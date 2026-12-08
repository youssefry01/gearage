import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paymob's callback signature (verified against Paymob's developer documentation, 2026-12): an HMAC-SHA512, keyed with the
 * account's HMAC secret, over the CONCATENATION (no separator) of twenty fields of the transaction object in a fixed order,
 * sent as the `hmac` query parameter. It is NOT a signature over the request body and NOT a header. Booleans are the
 * lowercase words `true` and `false`.
 *
 * Pure and framework-free so it can be tested against hand-computed vectors. A missing field becomes the empty string:
 * the digest then differs from the gateway's and the callback is refused (fail closed).
 */
type Obj = Record<string, unknown>;

const asRecord = (v: unknown): Obj => (v !== null && typeof v === "object" ? (v as Obj) : {});

const text = (v: unknown): string => {
  if (v === true) return "true";
  if (v === false) return "false";
  if (v === null || v === undefined) return "";
  return String(v);
};

/** The twenty values in Paymob's order. */
export function paymobSignedString(obj: Obj): string {
  const order = asRecord(obj.order);
  const source = asRecord(obj.source_data);
  return [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    order.id,
    obj.owner,
    obj.pending,
    source.pan,
    source.sub_type,
    source.type,
    obj.success,
  ]
    .map(text)
    .join("");
}

export function paymobHmac(obj: Obj, secret: string): string {
  return createHmac("sha512", secret).update(paymobSignedString(obj)).digest("hex");
}

/** Constant-time comparison of the expected digest with the one received. */
export function verifyPaymobHmac(obj: Obj, received: string | null, secret: string): boolean {
  if (!received) return false;
  const expected = Buffer.from(paymobHmac(obj, secret), "utf8");
  const given = Buffer.from(received.trim().toLowerCase(), "utf8");
  return expected.length === given.length && timingSafeEqual(expected, given);
}
