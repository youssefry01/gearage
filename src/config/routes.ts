/** Route registry (locale-less paths). Header, footer and mega-menu link through this, so a path lives in one place. */
export const routes = {
  home: "/",
  search: "/search",
  cart: "/cart",
  wishlist: "/wishlist",
  account: "/account",
  login: "/login",
  register: "/register",
  verifyEmail: "/verify-email",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  compare: "/compare",
  deals: "/deals",
  builder: "/pc-builder",
  contact: "/contact",
  about: "/about",
  faq: "/faq",
  shipping: "/shipping-delivery",
  returns: "/returns-refunds",
  warranty: "/warranty",
  terms: "/terms",
  privacy: "/privacy",
  cookies: "/cookies",
  branches: "/branches",
  status: "/status",
} as const;

/** Pages inside the account area. Their titles come from `Account.*`, so they are not in `routes` (which needs `Routes.*`). */
export const accountRoutes = {
  profile: "/account/profile",
  security: "/account/security",
  addresses: "/account/addresses",
  /** The reviews the person wrote; `?page=N` for the numbered pages. */
  reviews: "/account/reviews",
  /** The saved products; `?page=N` for the numbered pages. `/wishlist` (the header icon) leads here. */
  wishlist: "/account/wishlist",
  /** Which emails the person gets: marketing consent on or off, and its history. */
  notifications: "/account/notifications",
  /** Accept an important change to the terms or the privacy policy. */
  termsUpdate: "/account/terms-update",
  /** Export the account's data, or delete the account. */
  data: "/account/data",
  /** The order list; `?page=N` for the numbered pages. */
  orders: "/account/orders",
  /** One order, addressed by its uuid and only ever shown to its owner. */
  order: (orderId: string) => `/account/orders/${orderId}`,
  /** The return request form for a delivered order. */
  orderReturn: (orderId: string) => `/account/orders/${orderId}/return`,
  /** The bilingual invoice of a delivered order, and the credit note of a received return. */
  invoice: (orderId: string) => `/account/orders/${orderId}/invoice`,
  creditNote: (orderId: string, returnNumber: number) =>
    `/account/orders/${orderId}/credit-note/${returnNumber}`,
  /** Change the email address. Needs a session. */
  email: "/account/email",
  /**
   * The page the "cancel" link in the notice to the CURRENT address opens. It needs no session on purpose: the
   * person reading that mailbox may be on another device. It does nothing until its button is pressed (a POST).
   */
  cancelEmailChange: "/email-change/cancel",
  /** The page the "undo" link in the notice to the OLD address opens after a change completed (ADR 0027). No session needed. */
  revertEmailChange: "/email-change/revert",
} as const;

/**
 * Checkout pages, titled from `Checkout.*`, so (like the account pages) not in `routes`. The confirmation
 * page is addressed by the order's uuid and is only ever shown to its owner.
 */
export const checkoutRoutes = {
  checkout: "/checkout",
  /** Only the gift cards of the cart, or only the rest (ADR 0059). `/checkout` finds out by itself when there is one kind. */
  checkoutFor: (kind: "goods" | "codes") => `/checkout?for=${kind}`,
  confirmation: (orderId: string) => `/checkout/confirmation/${orderId}`,
  /** Where the browser comes back from the card gateway. Re-reads the order; the query string is never trusted. */
  paymentReturn: (orderId: string) => `/checkout/payment-return/${orderId}`,
  /** The stand-in gateway page for development and tests only (404 anywhere else). */
  mockGateway: (paymentId: string) => `/checkout/mock-gateway/${paymentId}`,
} as const;

export type RouteKey = keyof typeof routes;
/** Routes that have a title message (`Routes.*`): everything except home. */
export type TitledRouteKey = Exclude<RouteKey, "home">;
