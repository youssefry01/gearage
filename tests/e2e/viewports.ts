/**
 * The fixed viewport matrix every milestone is checked against, in LTR (en) and RTL (ar).
 * Mobile-first: 320px phones up to ultra-wide. Add a row here and every responsive/a11y spec covers it.
 * `touch` rows run as real touch contexts (isMobile + hasTouch => `(pointer: coarse)`), which is what the 44px
 * target rule is defined against.
 */
const row = (name: string, width: number, height: number) => ({
  name,
  width,
  height,
  touch: width < 1024 || height < 500,
});

export const VIEWPORTS = [
  row("phone-small-320", 320, 568),
  row("phone-360", 360, 740),
  row("phone-390", 390, 844),
  row("phone-landscape", 844, 390),
  row("foldable-600", 600, 960),
  row("tablet-768", 768, 1024),
  row("tablet-landscape-1024", 1024, 768),
  row("laptop-1280", 1280, 800),
  row("desktop-1920", 1920, 1080),
  row("ultrawide-3440", 3440, 1440),
] as const;

export const LOCALES = ["en", "ar"] as const;
export const THEMES = ["dark", "light"] as const;
/** The verify page needs the signed pending-verification cookie (see page-setup.ts). */
export const VERIFY_PAGE = "/verify-email";
/** The cart page with a seeded guest cart (every line state). The query is ignored by the app; the specs key off it. */
export const FILLED_CART_PAGE = "/cart?filled=1";
/** The same cart with the sample code SAVE200 applied (M6a-3), and with a code the server refuses (the one generic message). */
export const FILLED_CART_PROMO_PAGE = "/cart?filled=1&promo=ok";
export const FILLED_CART_PROMO_BAD_PAGE = "/cart?filled=1&promo=bad";
export const FILLED_CART_PAGES = [
  FILLED_CART_PAGE,
  FILLED_CART_PROMO_PAGE,
  FILLED_CART_PROMO_BAD_PAGE,
] as string[];
/**
 * The checkout page (M6b-2) for the signed-in matrix account, which has one saved address (global setup). The page
 * seeds a guest cart that merges into the account at sign-in; the query is ignored by the app.
 */
export const FILLED_CHECKOUT_PAGE = "/checkout?filled=1";
/** Pages that need a signed-in session (global setup saves one; page-setup.ts loads it). */
/**
 * The matrix account's order detail page. The order id exists only after global setup placed the order, so the path
 * carries this placeholder and `resolvePagePath` (page-setup.ts) swaps in the real id before navigating.
 */
export const ORDER_DETAIL_PAGE = "/account/orders/matrix-order";
/**
 * The matrix account's second order: a CARD order left waiting for payment (global setup places it through the real
 * checkout and stops on the stand-in gateway page). Its id and payment id exist only after global setup, so these paths
 * carry placeholders that `resolvePagePath` swaps. Whatever the clock does to the 30-minute hold during a long run, each
 * page renders in a valid state, so the specs wait on test ids present in every state.
 */
export const CARD_ORDER_DETAIL_PAGE = "/account/orders/matrix-card-order";
export const PAYMENT_RETURN_PAGE = "/checkout/payment-return/matrix-card-order";
export const MOCK_GATEWAY_PAGE = "/checkout/mock-gateway/matrix-card-payment";
/** The public status page (M7b). Its board is drawn after a client fetch of `/api/status`. */
export const STATUS_PAGE = "/status";
/** The reviews the matrix account wrote (M8a-1); the list or the empty note, depending on whether the local database could be seeded. */
export const MY_REVIEWS_PAGE = "/account/reviews";
/** The notification choices (M8a-2a): two cards and the consent history (the matrix account has its registration row). */
export const NOTIFICATIONS_PAGE = "/account/notifications";
/** The saved products (M8a-2b): two cards from the seed (part and bundle) with Remove under each, or the empty state without a local database. */
export const WISHLIST_PAGE = "/account/wishlist";
/** Export and deletion (M8b-1): two password forms, or the blocked list (the matrix account has open orders). */
export const DATA_PAGE = "/account/data";
/** A sold-out part: the page that offers "Email me when it's back in stock" (M8a-2b). */
export const SOLD_OUT_PAGE = "/p/gigabyte-radeon-rx-7600-gaming-oc-8gb";
export const SIGNED_IN_PAGES = [
  "/account",
  "/account/profile",
  "/account/security",
  "/account/addresses",
  "/account/email",
  "/account/orders",
  MY_REVIEWS_PAGE,
  NOTIFICATIONS_PAGE,
  WISHLIST_PAGE,
  DATA_PAGE,
  ORDER_DETAIL_PAGE,
  CARD_ORDER_DETAIL_PAGE,
  PAYMENT_RETURN_PAGE,
  MOCK_GATEWAY_PAGE,
  "/checkout",
] as const;
/** Pages covered by the responsive/a11y specs ("" = home). The style guide is enabled by ENABLE_STYLEGUIDE=1. */
export const PAGES = [
  "",
  "/styleguide",
  "/cart",
  FILLED_CART_PAGE,
  FILLED_CART_PROMO_PAGE,
  FILLED_CART_PROMO_BAD_PAGE,
  "/c/components/graphics-cards",
  "/c/components/graphics-cards?in_stock=1&sort=price-asc",
  "/c/pc-bundles",
  // Rating in listings (M8a-1b): the "4 stars and up" filter with its chip, and the rating sort (rated cards first).
  "/c/pc-bundles?rating=4",
  "/c/components/graphics-cards?sort=rating",
  "/c/components/cpus?brand=nvidia",
  // Product pages: a part (low stock, showcase with video) and a bundle (parts table, compatibility badge).
  "/p/nvidia-geforce-rtx-5080-founders-edition-16gb",
  "/p/budget-gaming-pc-ryzen-5-5600-rtx-4060",
  // A sold-out part (M8a-2b): the stock alert button and the wishlist button.
  SOLD_OUT_PAGE,
  // The header heart for a visitor (M8a-2b): a plain sign-in page.
  "/wishlist",
  // Search results (M4a): matches, the all-products view (also deals / best sellers), a corrected search, no results.
  "/search?q=rtx%204060",
  "/search?in_stock=1&sale=1&sort=discount",
  "/search?q=ryzn%205%205600",
  "/search?q=xyzzy",
  // Compare (M4b): three graphics cards of different brands, two bundles, and the empty state.
  "/compare?p=asus-dual-geforce-rtx-4060-oc-edition-8gb,asus-prime-geforce-rtx-5070-oc-edition-12gb,gigabyte-geforce-rtx-5060-ti-windforce-oc-16gb",
  "/compare?p=budget-gaming-pc-ryzen-5-5600-rtx-4060,high-end-gaming-pc-ryzen-7-7800x3d-rtx-5080",
  "/compare",
  // Authentication (M5a-2): every public form page, the verify page runs with a signed pending-verification cookie (the specs add it).
  "/login",
  "/register",
  VERIFY_PAGE,
  "/forgot-password",
  "/reset-password#token=abcdefghijklmnopqrstuvwx",
  // Account (M5a-2, M5b-1): need the signed-in session.
  "/account",
  "/account/profile",
  "/account/security",
  "/account/addresses",
  "/account/email",
  // Order history (M6b-2b): the list (one order) and that order's page (a bundle with parts, a part, the timeline).
  "/account/orders",
  ORDER_DETAIL_PAGE,
  // My reviews (M8a-1): the matrix account's own review of the bundle (or the empty note without a seeded database).
  MY_REVIEWS_PAGE,
  // Notifications (M8a-2a): always-sent list, the one choice, its history.
  NOTIFICATIONS_PAGE,
  // The wishlist (M8a-2b): saved part and bundle with Remove, signed in.
  WISHLIST_PAGE,
  // Your data (M8b-1).
  DATA_PAGE,
  // Card payment (M7a-2): the order waiting for payment, where the shopper returns to, and the stand-in gateway page.
  CARD_ORDER_DETAIL_PAGE,
  PAYMENT_RETURN_PAGE,
  MOCK_GATEWAY_PAGE,
  // Checkout (M6b-2a): signed in, one saved address, two purchasable lines.
  FILLED_CHECKOUT_PAGE,
  // The status page (M7b): a static shell whose board fills after a client fetch (waitForPageContent waits for it).
  STATUS_PAGE,
  // Trust and content pages: one legal text (they share a template), and each page with its own layout.
  "/terms",
  "/about",
  "/faq",
  "/contact",
  "/branches",
  "/newsletter",
  // The PC Builder: empty, and with two parts that do not fit together.
  "/pc-builder",
  "/pc-builder?cpu=amd-ryzen-5-5600&motherboard=msi-pro-b760m-a-wifi-ddr4-motherboard-lga1700&gpu=asus-dual-geforce-rtx-4060-oc-edition-8gb",
  // Email change (M5b-2a): the public cancel page opened from the notice, with a token-shaped fragment.
  "/email-change/cancel#token=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  // The undo link after a completed change (ADR 0027): the public revert page.
  "/email-change/revert#token=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
] as const;
