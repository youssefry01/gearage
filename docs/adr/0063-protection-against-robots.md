# ADR 0063: Protection against mass sign-ups and orders

Status: accepted (2026-12-31). Adds to ADR 0021 (rate limits) and ADR 0033 (orders).

## Context

Limits per connection and per account stop one attacker. A group with a connection and a mailbox each passes them. Measured on a test database before this change: 1,000 robots made 1,000 accounts and queued 1,000 emails in half a minute, on a mail plan of 300 a day, and 40 of them reserved the whole stock with Cash on Delivery orders nobody would pay for.

## Decision

**Sign-ups**

1. Emails that a person without a proved address can cause (codes, newsletter, contact) share **half of the daily mail plan** (`EMAIL_DAILY_LIMIT`), a fifth of that half in one hour, for the whole store. Orders and password emails of customers always have the other half. Counted before the password hash, so a refused robot costs almost nothing.
2. One **mailbox** counts once however it is written (`a.b+c@gmail.com`), and a **private mail domain** may make 20 accounts a day.
3. A hidden field catches simple robots. **Cloudflare Turnstile** is optional: with its two free keys the sign-up form also checks that a person fills it in. If Cloudflare does not answer, the form works and the limits remain.

**Orders that are not paid yet** (Cash on Delivery, transfer, and card orders waiting for payment) keep items from others. Inside the order's transaction:

4. A new customer, and a delivery phone, may have **3** open. Someone who has paid or received an order may have three times as many. **Paying by card now is never refused because of them.**
5. A new customer may pay later up to an **amount** (50,000 EGP), and the whole store takes **15** such orders an hour. A lock lets them through one at a time, so many at the same moment cannot all see a free place.
6. **Under attack**, a switch: new customers pay by card, and sign-ups get a third of their hourly share. Customers who bought before notice nothing.

**The owner**

7. Gets one email in six hours for each limit that was reached. All numbers are under Settings.
8. Staff select fake orders and **cancel them together**, with the stock put back and no emails sent, and can stop those accounts from ordering.

**The database**

9. A server remembers who is over a limit and refuses the rest itself, so a flood does not become one database write per request.

**Ordinary customers**

10. The checkout tells people beforehand when an order must be paid now, and up to which amount it can wait, with card payment chosen for them. Without card payment there is no largest amount, so nobody is left without a way to order.
11. The contact form takes messages also when no more emails may go to strangers; the message waits in the back office. Password emails never count, because they only go to people with an account.
12. The hidden field has a name that means nothing, so no password manager fills it in, and a refusal is said openly: a real person must never wait for an email that is not coming.

## Consequences

- During an attack new customers may have to wait an hour to sign up. That is the price of keeping the store open for everyone else; Turnstile makes it rare.
- A busy campaign can reach the same limits. The email says which number to raise.
- A flood of plain page views is not handled here but by the host: Vercel's firewall, with its Attack Mode, is included in every plan ([HANDOFF](../../HANDOFF.md#7-running-the-store)).
