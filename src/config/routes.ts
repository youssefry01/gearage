/**
 * Route registry (locale-less paths). Header, footer and mega-menu link through this, so a path lives in one place.
 * Routes whose real page does not exist yet are served by the "coming soon" catch-all until their milestone
 * lands; a real page at the same path simply takes precedence (specific routes beat the catch-all).
 */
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

/**
 * Pages inside the account area (M5b-1). They are real pages from the start, so they are not in `routes` (that registry
 * also drives the "coming soon" placeholders and requires a `Routes.*` title for every key).
 */
export const accountRoutes = {
  profile: "/account/profile",
  security: "/account/security",
  addresses: "/account/addresses",
  /** The reviews the person wrote (M8a-1); `?page=N` for the numbered pages. */
  reviews: "/account/reviews",
  /** The saved products (M8a-2b); `?page=N` for the numbered pages. `/wishlist` (the header icon) leads here. */
  wishlist: "/account/wishlist",
  /** Which emails the person gets (M8a-2a): marketing consent on or off, and its history. */
  notifications: "/account/notifications",
  /** Export the account's data, or delete the account (M8b-1). */
  data: "/account/data",
  /** The order list (M6b-2b); `?page=N` for the numbered pages. */
  orders: "/account/orders",
  /** One order, addressed by its uuid and only ever shown to its owner. */
  order: (orderId: string) => `/account/orders/${orderId}`,
  /** The return request form for a delivered order (M8b-2). */
  orderReturn: (orderId: string) => `/account/orders/${orderId}/return`,
  /** The bilingual invoice of a delivered order, and the credit note of a received return (M8b-3). */
  invoice: (orderId: string) => `/account/orders/${orderId}/invoice`,
  creditNote: (orderId: string, returnNumber: number) =>
    `/account/orders/${orderId}/credit-note/${returnNumber}`,
  /** Change the email address (M5b-2a). Needs a session. */
  email: "/account/email",
  /**
   * The page the "cancel" link in the notice to the CURRENT address opens (M5b-2a). It needs no session on purpose: the
   * person reading that mailbox may be on another device. It does nothing until its button is pressed (a POST).
   */
  cancelEmailChange: "/email-change/cancel",
  /** The page the "undo" link in the notice to the OLD address opens after a change completed (ADR 0027). No session needed. */
  revertEmailChange: "/email-change/revert",
} as const;

/**
 * Checkout pages (M6b-2). Real pages from the start, so (like the account pages) not in `routes`. The confirmation
 * page is addressed by the order's uuid and is only ever shown to its owner.
 */
export const checkoutRoutes = {
  checkout: "/checkout",
  confirmation: (orderId: string) => `/checkout/confirmation/${orderId}`,
  /** Where the browser comes back from the card gateway (M7a-2). Re-reads the order; the query string is never trusted. */
  paymentReturn: (orderId: string) => `/checkout/payment-return/${orderId}`,
  /** The stand-in gateway page for development and tests only (404 anywhere else). */
  mockGateway: (paymentId: string) => `/checkout/mock-gateway/${paymentId}`,
} as const;

export type RouteKey = keyof typeof routes;
/** Routes that have a title message (`Routes.*`): everything except home. */
export type PlaceholderRouteKey = Exclude<RouteKey, "home">;

/** Routes that have a real page, so the "coming soon" catch-all must not serve them. */
const REAL_PAGES: ReadonlySet<RouteKey> = new Set<RouteKey>([
  "home",
  "search",
  "deals",
  "compare",
  "cart",
  "account",
  "login",
  "register",
  "verifyEmail",
  "forgotPassword",
  "resetPassword",
  "status",
  "wishlist",
]);

/** Routes without a real page yet. Add a key to REAL_PAGES when its page ships. */
export const PLACEHOLDER_ROUTES = (Object.keys(routes) as RouteKey[]).filter(
  (k): k is PlaceholderRouteKey => !REAL_PAGES.has(k),
);

export function routeKeyForPath(path: string): PlaceholderRouteKey | undefined {
  const normalized = `/${path.replace(/^\/+|\/+$/g, "")}`;
  return PLACEHOLDER_ROUTES.find((k) => routes[k] === normalized);
}
