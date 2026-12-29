# ADR 0051: Refunds reported by the card gateway

Status: accepted (2026-12-29). Changes ADR 0036 and 0044, which only logged such messages.

## Context

A refund for a card payment is made in Paymob's dashboard. Paymob then sends a signed message about the original payment. Staff also had to record the refund on the order, and the first real refund showed how easy that second step is to miss: the money was back, but the order still said "refund due" and the customer got no email.

## Decision

1. **The store records the refund itself** when there is only one way to read the message: the payment was received, the amount is known and not more than was paid, and that much is owed on the order. It writes the refund, updates the order, emails the customer and adds a line to the activity log under the gateway's name.
2. **Paymob reports a running total per payment.** The store records only what is new, so repeated messages change nothing and partial refunds add up. Each total is its own event.
3. **A return gets the refund** only when exactly one received return waits for that amount.
4. **Everything else goes to staff**, on the order page, with the amount and reference filled in: an order that is still open, an unknown amount, more than is owed, or a card refund staff already typed in with their own reference.
5. **The store never sends money back by itself.** Making a refund stays a decision of a person in Paymob's dashboard.

## Consequences

- `refunded_amount_cents` is not among the fields Paymob signs. The signature proves that this payment was refunded, not how much. That is why the amount is limited by what was paid and what is owed.
- All of it runs under the order lock, in the same transaction as the event, so ten copies at once record one refund (tested).
- A void counts as a refund of the whole payment.
- There is still no status inquiry: if a message never arrives, staff record the refund by hand as before.
