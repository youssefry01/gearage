import type { Tone } from "./ui/kit";

export const ORDER_TONE: Record<string, Tone> = {
  PENDING: "brand",
  CONFIRMED: "neutral",
  PACKED: "neutral",
  SHIPPED: "neutral",
  DELIVERED: "good",
  CANCELLED: "bad",
  RETURNED: "warn",
};
export const PAYMENT_TONE: Record<string, Tone> = {
  UNPAID: "neutral",
  PAID: "good",
  AWAITING: "warn",
  ABANDONED: "neutral",
  REFUND_DUE: "bad",
  REFUNDED: "neutral",
};
export const RETURN_TONE: Record<string, Tone> = {
  REQUESTED: "brand",
  APPROVED: "warn",
  REJECTED: "bad",
  CANCELLED: "neutral",
  RECEIVED: "good",
};
export const CODE_TONE: Record<string, Tone> = {
  AVAILABLE: "good",
  SOLD: "neutral",
  WITHDRAWN: "warn",
};
export const PROBLEM_TONE: Record<string, Tone> = {
  OPEN: "brand",
  WAITING: "warn",
  REPLACED: "good",
  REFUNDED: "good",
  REJECTED: "neutral",
};
