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

## From M7b (docs/AUTH_MANUAL_TESTS.md section 28)

- [ ] "Status unavailable" and Try again with the server stopped (step 6).
- [ ] Status page at 320px, phone landscape, light and dark, Arabic (step 7).
- [ ] Screen reader on the status banner (step 8).
- [ ] Arabic wording of the status page (step 9).

## From M8a-1 (docs/AUTH_MANUAL_TESTS.md section 29)

- [ ] Arabic wording and right-to-left layout of the reviews block and My reviews (step 8).
- [ ] Reviews block at 320px, phone landscape, light and dark, 44px targets (step 9).
- [ ] Screen reader on the star group, the helpful toggle and the status line (step 10).

## From M8a-1b (docs/AUTH_MANUAL_TESTS.md section 30)

- [ ] The drawer's "4 stars and up" on a real phone (step 4).
- [ ] Arabic wording, digits and right-to-left layout of the rating line, chip and sort (step 6).
- [ ] Rating line on cards at 320px, phone landscape, light and dark, both languages (step 7).
- [ ] Screen reader on a rated card (step 8).

## From M8a-2a (section 31 of AUTH_MANUAL_TESTS.md)

- Step 8: Arabic notifications page, digits and direction.
- Step 9: notifications page at 320px, phone landscape, light and dark, both languages.
- Step 10: screen reader on the status line and the checkbox hint.

## From M8a-2b (section 32 of AUTH_MANUAL_TESTS.md)

- Step 9: Arabic wishlist, alert button and notifications part, digits and direction.
- Step 10: card heart and wishlist grid at 320px and phone landscape, light and dark, both languages.
- Step 11: screen reader on the heart and the outcome lines.
- Step 12: account removal cascade (the real flow is M8b).

## M8b-1

- Section 33 step 7: Arabic wording, phone widths, both themes.

## M8b-2

- Section 34 step 8: Arabic wording, phone widths, both themes.

## M8b-3

- Section 35 step 6: Arabic wording, phone, dark theme, a real printer, Firefox and Safari print dialogs.
