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
