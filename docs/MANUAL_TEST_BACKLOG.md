# Manual test backlog

Items marked "[can wait for the pre-launch pass]" in the milestone manual tests. Anything touching security, payments,
orders, permissions or data deletion is never deferred. Tick an item when it has been done on a real device.

## From M6a-1 (docs/AUTH_MANUAL_TESTS.md section 20)

- [ ] Rail and gallery are in normal flow (not sticky) at 320px, 768px and phone landscape, with no horizontal scroll.
- [ ] Dark and light theme look unchanged around the filter rail and the gallery.

## From M6a-2 (docs/AUTH_MANUAL_TESTS.md section 21)

- [ ] The order summary is sticky one rem under the header at 1280px and in normal flow at 320px, 768px and phone landscape, with no horizontal scroll.
- [ ] Keyboard order and visible focus across the cart page; notes and summary readable in light and dark theme.
- [ ] A hand-edited localStorage `cart` gives an empty cart and no error.

## From M6a-3 (docs/AUTH_MANUAL_TESTS.md section 22)

- [ ] Screen reader announcements for applying, removing and refusing a code (step 9).
- [ ] The promo box at 320px, phone landscape and 768px, 44px targets, light and dark theme (step 10).
- [ ] The per-IP code-check limit with real Upstash (step 11).
- [ ] A hand-edited `cart.promo` gives a normal cart (step 12).
- Real touch devices, other browsers, CI on GitHub, the Windows setup.

## From M6b-2a (docs/AUTH_MANUAL_TESTS.md section 24)

- [ ] Arabic checkout, confirmation page and email, right-to-left (step 10).
- [ ] Checkout at 320px, phone landscape, 768px and 1280px, light and dark theme, 44px targets (step 11).
- [ ] Keyboard and screen reader behaviour of the address radios and the error alert (step 12).
- [ ] The order email in Gmail and Outlook, desktop and phone (step 13).
- [ ] The per-IP checkout limit with real Upstash (step 14).

## From M6b-2b (docs/AUTH_MANUAL_TESTS.md section 25)

- [ ] Numbered pages with more than ten orders (step 9).
- [ ] Arabic order list and order page, right-to-left timeline (step 10).
- [ ] Order list and order page at 320px, phone landscape, 768px and 1280px, light and dark, 44px targets (step 11).
- [ ] Screen reader: timeline announcement, cancel result and focus (step 12).
- [ ] The per-account cancel limit with real Upstash (step 13).

## From M7a-1 (docs/AUTH_MANUAL_TESTS.md section 26)

- [ ] Paymob sandbox account, keys, card integration id and the callback URL set in the dashboard (step 5). The first REAL
      sandbox payment, including the HMAC check against a real Paymob payload, is the first test of M7a-2.

## From M7a-2 (docs/AUTH_MANUAL_TESTS.md section 27)

- [ ] Arabic wording of the card pages, right to left (step 8).
- [ ] Card pages at 320px, phone landscape, light and dark, 44px targets (step 9).
- [ ] Screen reader on the payment-return page (step 10).

## From M7b to M8b (sections 28 to 35)

Layout, digits, direction, themes and contrast of these pages were checked in Chromium on 2026-12-28 (results at the end of
docs/AUTH_MANUAL_TESTS.md). What is left needs a person or a real device:

- [ ] Screen reader: status banner; review stars, helpful toggle and status line; a rated card; notification choices; wishlist heart and its messages.
- [ ] Native reading of the Arabic: status page, reviews, ratings, notifications, wishlist, your data, returns, invoices and their emails.
- [ ] A real phone: the "4 stars and up" filter drawer, the wishlist heart, the return form and the invoice.
- [ ] The cancellation, stock alert, return, refund and account-deleted emails through real Brevo, in Gmail and Outlook.
- [ ] A real printer, and the Firefox and Safari print dialogs, for the invoice.
- [ ] An open status page while the application server itself is stopped (section 28, step 6).
