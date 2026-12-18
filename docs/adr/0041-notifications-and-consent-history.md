# ADR 0041: Cancellation email, notification choices and consent history (M8a-2a)

Status: Accepted (built in M8a-2a). Builds on the email outbox (ADR 0003 and the outbox notes in HANDOFF), orders and cancel
(ADR 0033, 0035) and card payments (ADR 0036).

## Context

Three small things landed together because they share the email rules. A shopper who cancels an order (or whose unpaid card
order is closed by the expiry job) was told nothing by email. A person could not change the marketing choice they made at
registration. And the account had no place that says which emails exist and which can be switched off. A wishlist and
back-in-stock alerts (M8a-2b) need the same page and the same consent rules, so the groundwork is built first.

## Decisions

1. **Two kinds of email, said on the page.** Transactional email (orders, sign-in codes, security notices) cannot be
   switched off and the page lists it in words, with no control. Marketing email (news and offers) is off unless the person
   agrees and can be withdrawn at any time. No marketing email exists yet; the first one (M11) must ship with its
   unsubscribe link, as decided on 2026-11-05.
2. **Cancellation email: `order-cancelled`, queued in the closing transaction.** `closeOrder` (shared by the shopper's cancel
   and the expiry sweep) now queues the email in the same transaction, so it exists if and only if the cancellation
   committed, and it is dispatched after the commit like every order email (the outbox job retries a miss). It goes to the
   address the order was placed with, in the order's language. The payload is the number, the reason (`customer` or `unpaid`),
   the payment method and the link to the order: no money figure, no address. A repeated cancel queues nothing.
3. **The wording never says "nothing was charged" for a card order.** A payment can be in flight when an unpaid card order
   closes (a payment after close becomes REFUND_DUE, ADR 0036), so card orders say "we had not received a payment" and tell the
   person to contact us with the order number if they paid. Only a COD order says nothing was charged.
4. **Not built: the email for a PAID order that is cancelled because stock ran out.** It promises money back, so it belongs
   with the refund flow (M8b).
5. **Consent history is written by a database trigger.** `consent_event` (user, kind, granted, source, time) gets a row when
   an account is created (granted or not) and whenever `marketingConsent` changes, whatever code path changed it. A write
   that leaves the flag as it was records nothing, so saving the same choice twice is one event, and two saves at once are
   one event (the update is conditional on the value changing). The history therefore cannot disagree with the flag. No IP
   address and no text are stored; the legal-documents model (HANDOFF section 15) will tie a version of the consent text to
   each row. History is deleted with the account (cascade), like every other personal record.
6. **`marketingConsentAt` means "when consent was last granted".** A CHECK keeps it in step with the flag: set while consent is
   on, empty while it is off. The migration first repairs any row that disagreed.
7. **One form, one Save.** The page has the checkbox, a Save button that is disabled until something changed, a status line
   that announces the result in words ("Saved. You won't get news and offers by email."), and the last ten history rows
   (newest first, Cairo time, page language). The write is a Server Action behind the signed-in session, with a per-account
   budget (20 an hour, fails open like every non-auth policy) and the per-IP budget of the other account actions.
8. **Account menus.** "Notifications" is a new account section (side menu and header menu are generated from one list).

## Consequences

- The migration is hand-written (the schema engine cannot be downloaded in the sandbox it was written in): the owner runs
  `migrate dev` and the drift check. The trigger and the CHECK are not modelled by Prisma and appear in the migration only.
- The `source` column has two values today (`REGISTER`, `ACCOUNT`); the unsubscribe link (M11) adds a third.
- Status page signals (separate finding, HANDOFF issue 216): the board's "down" is now explained by a server log line and by
  the failing test's message; see the HANDOFF record for what was and was not established.
