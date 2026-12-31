/**
 * Rate-limit policies (ADR 0021). A policy is a fixed window: at most `max` hits per `windowSec` per identifier.
 * `failMode` is what happens when NEITHER the Upstash limiter NOR the Postgres fallback can answer:
 *   "closed" = refuse (brute-force defence for authentication: better to be unavailable than unprotected),
 *   "open"   = allow (a public read must not break because a counter store is down).
 * Authentication policies are all fail-closed and public reads all fail-open; a test enforces both rules.
 */
export type RateLimitPolicy = {
  readonly name: string;
  readonly max: number;
  readonly windowSec: number;
  readonly failMode: "open" | "closed";
};

const policy = (
  name: string,
  max: number,
  windowSec: number,
  failMode: "open" | "closed",
): RateLimitPolicy => Object.freeze({ name, max, windowSec, failMode });

export const policies = {
  // Public reads (fail open). Per client IP; a shared "unknown" bucket applies when no trusted IP is available.
  searchSuggest: policy("search.suggest", 120, 60, "open"),
  productCards: policy("products.cards", 60, 60, "open"),
  status: policy("status", 60, 60, "open"),
  // The header asks who is signed in once per page load of anyone holding a session cookie (ADR 0028).
  accountState: policy("account.state", 120, 60, "open"),
  // View tracking (fail open: the event is dropped, the shopper never notices).
  viewIp: policy("product.view.ip", 120, 60, "open"),
  viewDedupe: policy("product.view.dedupe", 1, 30 * 60, "open"),
  // Counting visits: the same rules, and a person counts once in a day.
  visitIp: policy("visit.ip", 240, 60, "open"),
  visitorDaily: policy("visit.visitor", 1, 24 * 60 * 60, "open"),
  // Authentication (fail closed). Declared here so the failure policy is decided once, in one place.
  loginIp: policy("auth.login.ip", 20, 5 * 60, "closed"),
  loginEmail: policy("auth.login.email", 10, 15 * 60, "closed"),
  registerIp: policy("auth.register.ip", 10, 60 * 60, "closed"),
  // For the whole store, not per connection, so they hold against a group (ADR 0063). A mailbox counts once however its address
  // is written; a domain that is not a public mail service can belong to one attacker.
  registerMailbox: policy("auth.register.mailbox", 5, 24 * 60 * 60, "closed"),
  registerDomain: policy("auth.register.domain", 20, 24 * 60 * 60, "closed"),
  // The maximum of these two follows the email plan (`strangerMail` in domain/protection.ts).
  strangerMailHour: policy("auth.mail.hour", 30, 60 * 60, "closed"),
  strangerMailDay: policy("auth.mail.day", 150, 24 * 60 * 60, "closed"),
  attackAlert: policy("alert.attack", 1, 6 * 60 * 60, "open"),
  codeSendEmail: policy("auth.code.send.email", 3, 10 * 60, "closed"),
  codeSendIp: policy("auth.code.send.ip", 10, 60 * 60, "closed"),
  codeVerifyEmail: policy("auth.code.verify.email", 10, 15 * 60, "closed"),
  resetRequestEmail: policy("auth.reset.request.email", 3, 60 * 60, "closed"),
  resetRequestIp: policy("auth.reset.request.ip", 10, 60 * 60, "closed"),
  codeVerifyIp: policy("auth.code.verify.ip", 30, 15 * 60, "closed"),
  authSession: policy("auth.session.ip", 60, 60, "closed"),
  resetConfirmIp: policy("auth.reset.confirm.ip", 10, 15 * 60, "closed"),
  // Changing the password asks for the current one, so it is a password-guessing oracle for anyone holding a stolen
  // session: few tries per account (counted on every attempt, right or wrong) and per IP (ADR 0025).
  passwordChangeUser: policy("auth.password.change.user", 6, 15 * 60, "closed"),
  passwordChangeIp: policy("auth.password.change.ip", 20, 15 * 60, "closed"),
  // Export and deletion (ADR 0043) ask for the password again: the same guessing budget as a password change.
  accountDataUser: policy("auth.account.data.user", 6, 15 * 60, "closed"),
  accountDataIp: policy("auth.account.data.ip", 20, 15 * 60, "closed"),
  dataExportUser: policy("auth.account.export.user", 3, 24 * 60 * 60, "closed"),
  // Email change (ADR 0026). Starting one asks for the current password, so, like a password change, it is a
  // guessing oracle for a stolen session: few tries per account (counted on every attempt, right or wrong).
  emailChangeUser: policy("auth.email.change.user", 6, 15 * 60, "closed"),
  emailChangeIp: policy("auth.email.change.ip", 20, 15 * 60, "closed"),
  // Every request and every resend emails a stranger (the new address) and the owner (the current one): cap them per
  // account and per TARGET address, and count the target whether or not it has an account (no enumeration).
  emailChangeSendUser: policy("auth.email.change.send.user", 5, 60 * 60, "closed"),
  emailChangeSendTarget: policy("auth.email.change.send.target", 3, 60 * 60, "closed"),
  emailChangeVerifyUser: policy("auth.email.change.verify.user", 10, 15 * 60, "closed"),
  emailChangeCancelIp: policy("auth.email.change.cancel.ip", 10, 15 * 60, "closed"),
  // Staff second step (ADR 0046): a six-digit code is guessable, so few tries per account.
  staffCodeUser: policy("auth.staff.code.user", 6, 10 * 60, "closed"),
  // Every admin action, per IP, on top of the role and second-step checks.
  staffAction: policy("auth.staff.action.ip", 300, 60, "closed"),
  // Address book writes (ADR 0029): create, edit, delete and set-default share one budget per account, so a
  // script holding a session cannot churn rows; reads are free. Counted before any work.
  addressWriteUser: policy("auth.address.write.user", 60, 60 * 60, "closed"),
  emailChangeRevertIp: policy("auth.email.change.revert.ip", 10, 15 * 60, "closed"),
  // The cart (ADR 0031). A cart is not a security boundary, so all of these fail OPEN: a down counter store must
  // not stop someone from shopping. Reads and the Server Actions are limited per IP; writes also per signed-in account
  // so a script holding a session cannot churn rows (the cart holds at most 50 lines, but add/remove loops are cheap).
  cartRead: policy("cart.read.ip", 120, 60, "open"),
  cartWriteIp: policy("cart.write.ip", 120, 60, "open"),
  cartWriteUser: policy("cart.write.user", 300, 60 * 60, "open"),
  cartMergeUser: policy("cart.merge.user", 20, 60 * 60, "open"),
  // Promo code checks (ADR 0032). EVERY priced-cart request that carries a code counts, right or wrong, because
  // the limiter has no "count failures only"; the numbers leave room for a shopper changing quantities with a code on.
  // Fail OPEN like the rest of the cart: a code carries a capped value and the limits are enforced at order creation
  // whatever happens here. Over the limit the cart still loads; only the code check is refused.
  promoCheckIp: policy("cart.promo.ip", 60, 10 * 60, "open"),
  promoCheckUser: policy("cart.promo.user", 200, 60 * 60, "open"),
  // Orders (ADR 0033). Fail OPEN like the rest of the shop: a counter outage must not stop a paying customer. What
  // protects stock is not this limiter but the account requirement (verified email), the idempotency key, the one-click
  // cancel that restocks, and the per-account budget below. Placing an order costs a database transaction, so the budgets
  // are small: ten orders an hour per account is far above a real shopper.
  checkoutIp: policy("checkout.ip", 30, 60 * 60, "open"),
  checkoutUser: policy("checkout.user", 10, 60 * 60, "open"),
  orderCancelUser: policy("order.cancel.user", 20, 60 * 60, "open"),
  // Returns (ADR 0044): each request writes rows and sends an email. Open like the rest of the shop.
  returnRequestUser: policy("return.request.user", 10, 60 * 60, "open"),
  returnCancelUser: policy("return.cancel.user", 20, 60 * 60, "open"),
  // Card payments (ADR 0036). Starting a payment costs a call to the gateway, so it is limited per account. The
  // gateway callback is limited per IP generously (a real gateway retries, and several callbacks can arrive together);
  // its protection is the signature, not this limit, so it fails OPEN: a counter outage must never drop a real payment.
  paymentStartUser: policy("payment.start.user", 20, 60 * 60, "open"),
  paymentWebhookIp: policy("payment.webhook.ip", 600, 60, "open"),
  // Reviews (ADR 0039). Writing costs a row and moves a product's rating, so it is limited per account: far above
  // a real shopper (a handful of reviews a day) and far below a script. Votes are cheaper, with a bigger budget. Like every
  // non-auth policy they fail OPEN: a counter outage must not take reviews down, and the one-review-per-account unique
  // index, the length CHECKs and the verified-email requirement bound what a script could do meanwhile.
  // Gift cards (ADR 0059). Showing a code opens one encrypted value; someone with a stolen session must not empty an account in
  // one go, and nobody opens more than a few dozen by hand. A report writes a row and sends two emails.
  codeRevealUser: policy("code.reveal.user", 60, 60 * 60, "open"),
  codeReportUser: policy("code.report.user", 10, 60 * 60, "open"),
  // Questions on product pages (ADR 0061): each one is an email to the store and work for somebody.
  questionAskUser: policy("question.ask.user", 10, 60 * 60, "open"),
  reviewWriteUser: policy("review.write.user", 20, 60 * 60, "open"),
  reviewVoteUser: policy("review.vote.user", 120, 60 * 60, "open"),
  // Changing a notification choice (ADR 0041): a person flips a switch a few times; each real change is one
  // history row, so the budget is small. Fails OPEN like every non-auth policy; the trigger only records real changes.
  consentWriteUser: policy("consent.write.user", 20, 60 * 60, "open"),
  // Wishlist and stock alerts (ADR 0042). Saving and removing are one cheap row each, so the wishlist budget is
  // generous (a person tidying a list does dozens in a row); alerts are tighter because each can become an email. The
  // saved-state read is per IP. All fail OPEN like every non-auth policy: the caps of 200 and 50 rows and the unique
  // indexes bound what a script could do while the counter store is down.
  wishlistWriteUser: policy("wishlist.write.user", 240, 60 * 60, "open"),
  stockAlertWriteUser: policy("stock-alert.write.user", 60, 60 * 60, "open"),
  // Public forms that send email: contact, newsletter.
  contactIp: policy("contact.ip", 5, 60 * 60, "open"),
  contactEmail: policy("contact.email", 5, 24 * 60 * 60, "open"),
  newsletterIp: policy("newsletter.ip", 10, 60 * 60, "open"),
  newsletterEmail: policy("newsletter.email", 3, 24 * 60 * 60, "open"),
  savedRead: policy("saved.read.ip", 120, 60, "open"),
} as const;

export type LimitResult = {
  /** The request may proceed. */
  allowed: boolean;
  /** Seconds until the window resets (0 when allowed and nothing is known). */
  retryAfterSec: number;
  /** Neither store could answer; `allowed` then follows the policy's failMode. */
  unavailable: boolean;
};

/** Fixed-window decision for the count INCLUDING the current hit. */
export function isAllowed(count: number, max: number): boolean {
  return count <= max;
}

export function retryAfterSeconds(resetAtMs: number, nowMs: number): number {
  return Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000));
}
