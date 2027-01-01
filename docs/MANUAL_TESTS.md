# Manual tests

What the automated tests cannot do: judge a real inbox, a real phone, a printer, a screen reader and the Arabic wording.
Everything else (every page in both languages, both themes and ten screen sizes, all shopping, account and staff flows) runs in
`npm test`, `npm run test:db` and `npm run test:e2e`. Tick a line when it was done on a real device, and write the date.

## Real inbox (Gmail and Outlook, on a computer and a phone)

- [ ] Sign-up code, password reset, password changed, email change with its cancel and undo links
- [ ] Order placed, card order paid, shipped, cancelled, return update, refund sent
- [ ] Transfer details, codes ready, codes being checked, and the answers to a code problem
- [ ] Back in stock, newsletter confirmation, account deleted
- [ ] The same emails in Arabic: right to left, and nothing in the spam folder

## Real phone

- [ ] Shop from the home page to a placed order, once in English and once in Arabic
- [ ] Swipe the product pictures and the home slider; open the large view
- [ ] Filter drawer, wishlist heart, compare bar, return form and invoice
- [ ] Buy a gift card, record the screen while opening the code, copy it and report a problem
- [ ] Type a code from an email: the phone offers it above the keyboard

## Screen reader (NVDA or VoiceOver)

- [ ] Cart: quantity changed, line removed, promo code applied and refused
- [ ] Checkout: address choice, an error message, the confirmation
- [ ] Order timeline, cancelling an order, the payment waiting page
- [ ] An open order whose status changes: the new status is read out once, and the Live button says what it does
- [ ] PC Builder: the Extras line says whether it is open and what it holds
- [ ] Review stars and helpful votes, wishlist messages, notification choices, status page

## Other browsers and paper

- [ ] Firefox and Safari: shop, sign in, pay by card in test mode
- [ ] Print an invoice, a credit note and a packing slip; save one as PDF from Firefox and Safari

## Arabic, by a native speaker

- [ ] The list in [I18N_REVIEW.md](I18N_REVIEW.md), read on the pages themselves

## On the hosted store

- [x] Card payment, declined card, Pay now and a refund in Paymob's test mode (2026-12-29)
- [ ] Rate limits count each visitor and not everyone together: wrong promo codes on a phone must not block a computer
- [ ] With Turnstile keys set: sign up on a computer and a phone; the check stays invisible or asks for one click
- [ ] The status page while the database is paused, and after it is back
