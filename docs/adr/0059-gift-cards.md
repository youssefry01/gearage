# ADR 0059: Gift cards and payment methods

Status: accepted (2026-12-30). Extends ADR 0008 (stock), 0033 (orders), 0036 (payments), 0044 (refunds).

## Context

The owner sells gift cards for games and stores: codes bought elsewhere, uploaded with a reference each, delivered the moment an order is paid. Codes are as good as cash: they can be stolen from a database, bought with stolen cards, and used by a buyer who then says they did not work. Some buyers pay outside the site (InstaPay, a wallet), and the owner wants to pause any way to pay.

## Decision

**Codes**

1. A gift card is a product like any other, one per brand, region and amount. The product page turns the products of a brand into two choices, Region and Amount, which are plain links.
2. **Codes are encrypted** (AES-256-GCM, bound to their row) with a key of their own, `GIFT_CODE_KEY`. It is not `AUTH_SECRET`, which may be changed at any time. The key can be changed by adding a second version. Without a key the hosted store refuses to store codes.
3. A keyed hash of each code stops the same code from being uploaded twice. Lists show the reference and the last characters. Only administrators upload, see or withdraw codes, and every look is written in the activity log.
4. **The stock of a gift card is the number of its free codes**, in the same rows as goods. Holding, selling and giving back work without new rules, and the database refuses to commit when the two numbers differ.

**Orders**

5. An order holds goods or gift cards, never both. Gift cards have no address, are always paid first, and go from pending straight to delivered. A mixed cart leads to two checkouts.
6. The codes are given in the same transaction that records the payment, oldest first. They are **never in an email**: the email says they are there, and the order page shows them to the signed-in buyer.
7. A code goes back on sale only if its order was cancelled before the buyer could see it. A delivered order cannot be cancelled or returned.
8. One person can order 10 codes in 24 hours, and orders above an amount the owner sets wait until an administrator delivers them.

**When a code does not work**

9. Before the first look the buyer reads the important terms and confirms that the screen is being recorded. The same terms are on the product page and have their own box at checkout; the order keeps when they were accepted. The time of the first look and the number of looks are kept.
10. The buyer reports a code from the order, with a link to the recording or by email with the number of the report. Videos are not uploaded to the store: they are large, private and expensive to keep.
11. Staff ask for the recording, send another code, refund that code or reject the report. A refund makes the store owe exactly what the code cost, recorded like every refund.

**Ways to pay**

12. Cash on Delivery, card and transfer each have a switch in Settings. The checkout shows what is on, and the server refuses the rest. Orders already placed go on.
13. A transfer holds the items for the hours the owner sets. An administrator confirms it with its reference, which is unique, so one transfer pays one order. From there everything runs as after a card payment.

## Consequences

- Losing `GIFT_CODE_KEY` loses every unsold and sold code. It belongs in a password manager.
- The recording rule may not override the buyer's legal rights. A lawyer must check it, and an accountant how VAT applies to vouchers (HANDOFF launch checklist).
- Selling codes needs authorised sources and a payment provider that allows digital goods.
- The sample cards show what is possible. Prices and amounts per region must be checked before selling.
