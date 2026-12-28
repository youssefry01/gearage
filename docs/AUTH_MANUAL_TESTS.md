# Manual test guide: authentication and account (M5a-2, M5b-1, M5b-2a)

Use a **private window** per scenario. Run `npm run dev` (or a production build with `npm run build && npm start`).
Emails: with `EMAIL_PROVIDER=log` they are files in the folder named by `EMAIL_LOG_DIR` (default `.emails/`); with
Brevo, check the inbox and Brevo's Transactional log. Use `+` addresses (`you+t1@gmail.com`) to make many accounts.

## 1. Register

1. `/en/register`: submit empty: every required field shows an error under it and focus moves to the first.
2. Fill in, password `password1234`: the strength meter says Very weak or Weak. Type `tuba-mango-zephyr-quartz-81`: Good or Strong.
3. Untick the terms box and submit: "You need to accept to continue." Tick it and submit.
4. You land on `/en/verify-email` (the address is NOT in the URL; DevTools, Application, Cookies shows `auth.pending`: HttpOnly, SameSite Lax, about 30 minutes). The page says "If <your address> is new here, we've sent it a 6-digit code... If you already have an account with this address, we've emailed you instead" and has Sign in, Forgot your password? and Use a different email links. **Check the email**: one message, a 6-digit code, "valid for 10 minutes", your language, brand name from the config, no password in it.
5. Database check (psql): `select "emailVerified","termsAcceptedAt","termsVersion","privacyAcceptedAt","marketingConsent","marketingConsentAt","phone" from "user" order by "createdAt" desc limit 1;` shows `false`, both timestamps set, `+20...` phone; `marketingConsentAt` is null unless you ticked marketing.
6. `select left(password,40) from account order by "createdAt" desc limit 1;` starts with `pv1:$argon2id$v=19$m=65536,t=3,p=1$`.

## 1b. Form fields (M5a-3)

1. Phone field on `/en/register` (try it on a phone too): the telephone keypad opens, the placeholder is `01012345678`, you cannot type more than 20 characters or any letters, and Arabic digits (`٠١٠١٢٣٤٥٦٧٨`) turn into `01012345678` as you type. `01012345678`, `201012345678` and `+201012345678` all register; `select phone from "user" order by "createdAt" desc limit 1;` shows `+201012345678` for all three.
2. Cursor (desktop): hover "Create account", the theme and language switches, the footer links, the checkbox and its label: all show the hand. Hover a disabled button (for example "Create account" while it is sending): not-allowed.
3. Keyboard: Tab through the register form, the verify page and the account page: every control shows a visible focus ring.

## 2. Verify

0. Code field: the numeric keypad opens on a phone, the field takes digits only, the email's code pastes cleanly even as "123 456" or with spaces around it, and six digits submit themselves (no button press needed). On iOS and Android the keyboard offers the code from the email (one-time-code).
   0b. Open `/en/verify-email` in a private window (no cookie): you are sent to sign in. Wait 30 minutes on the page (or delete the `auth.pending` cookie) and try to submit: "This verification has expired. Sign in to get a new code, or register again."
1. Wrong code: "That code isn't right." Right code: you land on `/en/account` signed in ("Hello, <first name>").
2. Request a new code with "Send a new code": the message is the same whether or not the address exists. A second email arrives for a real unverified address.
3. Five wrong codes in a row, then the right one: refused (the code is used up); request a new code.

## 3. Login, logout, enumeration

1. Sign out, sign in: works. A wrong password for your address and for `nobody@example.com` show the **same** text and look the same.
2. Sign in to a never-verified account with the right password: you are sent to verify and get a fresh code.
3. `/en/login?next=//evil.example` then sign in: you land on `/en/account`, never on another site. `?next=/en/search` lands on search.
4. Register again with an address that already has an account: you land on the same verify page; the owner receives "You already have an account" and **no new code**.

## 4. Lockout

1. Five wrong passwords: the sixth attempt, even with the right password, says "Too many failed attempts. Try again in 1 min." (30 s rounds up to 1). Wait it out; the right password then works.
2. Do the same with an address that has no account: identical behaviour.
3. `select failures, "lockedUntil" from login_throttle;` shows rows with a hashed key (no email).

## 5. Forgot and reset

1. `/en/forgot-password`: the same confirmation for real and unknown addresses; only the real one gets an email.
2. **Check the email**: the link looks like `https://.../en/reset-password#token=...` with **no `?`**, valid 60 minutes.
3. Open the link twice (a scanner would): nothing is used up. Submit `short`: "Use at least 12 characters", and the link still works. Submit a good password: you go to sign-in with a success note.
4. The old password fails, the new one works, and any other browser that was signed in is signed out. Open the link again and submit: "invalid or has expired".

## 6. Session cookie flags (DevTools)

DevTools → Application → Cookies → your site. Find `auth.session_token` (over https: `__Secure-auth.session_token`).

| Column   | Expect                                                                   |
| -------- | ------------------------------------------------------------------------ |
| HttpOnly | ticked                                                                   |
| Secure   | **ticked in production (https)**; empty on `http://localhost` (expected) |
| SameSite | Lax                                                                      |
| Path     | `/`                                                                      |
| Domain   | the exact host only (no leading dot)                                     |
| Expires  | about 7 days ahead                                                       |

In the Console, `document.cookie` must **not** contain the session token. After sign-out the cookie is gone.

## 7. CSRF

1. Network tab, submit a wrong-password login. Select the POST to `/en/login` (it has a `Next-Action` request header).
2. Right-click → Copy → Copy as cURL (bash). Change the `origin:` header to `https://evil.example` and run it.
3. Expect an error status (not 200) and **no** `set-cookie`. The server log says "Invalid Server Actions request".
4. The same request with your real origin works, which shows the check is the origin and not something else.

## 8. Arabic and RTL

`/ar/register`, `/ar/login`: right-to-left, translated labels and errors, emails in Arabic (the Arabic text is a draft, see docs/I18N_REVIEW.md). Email and phone inputs stay left-to-right.

## 9. Housekeeping job

`curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/daily` then check the log line `auth_pruned`. To see it delete something, set an unverified user's `createdAt` to 8 days ago first.

## 10. Profile (M5b-1)

1. Sign in, open `/en/account`: a greeting, "Signed in as" your email (once), and two cards: Profile and Security ("You're signed in on N devices"). The mobile number is not repeated here; it is on Profile (as `01012345678`).
2. Open Profile. Change the first name and the mobile number, set a date of birth and a gender, **Save changes**. "Your details were saved." appears; reload and the values are still there; `/en/account` greets you by the new name.
3. In the mobile field type `12345`, save: "Enter an Egyptian mobile number like 01012345678". Paste 40 digits: the field stops at 17 characters. Type Arabic digits: they turn into 0-9.
4. Set a date of birth less than 16 years ago: a clear message. Clear the date and the gender, save, reload: both are empty.
5. Edit a field and try to close or reload the tab: the browser asks first. After saving it does not.
6. The email field is read-only, with "Your email address is changed under Security" and a **Go to Security** link. There is exactly one **Save changes** button on the page.

## 11. Change password (M5b-1)

Use **two browsers** (A and B, for example Chrome and Firefox) signed in to the same account.

1. In A open `/en/account/security`. The hint under the new password says "You can use any language."
2. Wrong current password: "That isn't your current password." Nothing changes (B is still signed in: reload it).
3. New password equal to the current one: "Choose a password that is different from your current one."
4. A new password such as `a completely different passphrase 2026` (spaces, or Arabic words) is accepted: "Your password was changed. Your other devices were signed out and we sent you a confirmation email."
5. A stays signed in. Reload B: it goes to the sign-in page. The old password no longer signs in; the new one does.
6. The email "Your ... password was changed" arrives (Brevo inbox, or `.emails/`): it names the device ("Chrome on Windows") and has a **Reset password** button to the forgot-password page. Check it in Arabic too (`/ar/account/security`).
7. Rate limit: five or six wrong attempts in a row end with "Too many attempts" (the limit is 6 per 15 minutes per account).

## 12. Signed-in devices (M5b-1)

1. With A and B signed in, A's Security page lists two devices: this one marked "This device" (no button) and the other, such as "Firefox on macOS", with a **Sign out** button, the sign-in time and the last-active date. Times are in Cairo time.
2. **Sign out** the other device in A. The list updates and "Signed out of 1 device." appears (a screen reader reads it once; focus moves to the list); reload B: it is signed out.
3. Sign in on B again, and on a third browser C. In A press **Sign out of other devices**: both go; A stays; "Signed out of 2 devices." appears (polite live region) and the button is replaced by "You're not signed in anywhere else."
4. The normal **Sign out** (account page) ends only the device you press it on.
5. Everything above in Arabic (`/ar/account/security`): right-to-left, "Chrome على Windows" style labels.

## 13. Security activity (M5b-1)

At the bottom of the Security page, newest first: "Signed in on Chrome on Windows" for sign-ins, "Password changed", "Password reset by email", "One device was signed out", "Other devices were signed out". No IP addresses appear anywhere. In the database check that sessions have no raw User-Agent or IP:

```sql
SELECT device, "userAgent", "ipAddress" FROM session;   -- userAgent and ipAddress are NULL for new sessions
SELECT type, device, "createdAt" FROM security_event ORDER BY "createdAt" DESC LIMIT 10;
```

To see the 12-month cleanup: set an event's `createdAt` to 400 days ago, then run the housekeeping job (section 9); the log line `auth_pruned` includes `securityEvents`.

## 14. Reset by email sends the password-changed notice (M5b-2a)

1. Forgot password for a real account, open the link, set a new password.
2. An email "Your ... password was changed" arrives at that address (Brevo inbox or `.emails/`), in the language of the page you used. It names the device and says that **every device was signed out** (not "this device stayed signed in"), with a **Reset password** button. Try once from `/ar/forgot-password`: the email is Arabic.
3. The activity list shows "Password reset by email". A wrong or used link sends no notice.

## 15. Change email address (M5b-2a)

Use **two browsers** (A and B) signed in to the same account, and two real mailboxes you can read: the current one (OLD) and another one (NEW, for example a `+` alias).

1. A: Profile, **Change email address** (or `/en/account/email`). Wrong password: "That isn't your current password." Nothing is sent. The same address as your current one, in capitals: "That is already your email address."
2. Right password and the NEW address: the page changes to **Enter the code** with `n***@...` (masked) and "5 attempts left"; focus is on that heading.
3. OLD mailbox: "An email change was requested on your ... account": masked new address, the device, a **Cancel the change** button, 30 minutes. NEW mailbox: the 6-digit code (nothing about your old address).
4. Reload the page: the code step is still there. Type a wrong code: error and "4 attempts left". Press **Send a new code**: "If the address can be used, we've sent a new code."; the first code stops working.
5. Enter the right code: "Your email address was changed. Your other devices were signed out..." (focus moves to it); the current address shown above is the new one.
6. Reload B: it goes to sign-in. OLD mailbox: "The email address of your ... account was changed" with a **Contact us** button. The Security page's activity list shows "Email address changed".
7. Sign in with the NEW address and the same password: works. With the OLD address: "Incorrect email or password." "Forgot password" for the OLD address sends nothing. A reset link that was in the OLD mailbox before the change no longer works.
8. Five wrong codes in a row: "Too many wrong codes. Request a new one."; the page returns to the start and even the right code no longer works.
9. **Use a different address** returns to the form (no confirmation: nothing is lost). Activity list: "Email change cancelled".
10. Arabic (`/ar/account/email`): right-to-left, the address stays left-to-right and in the right place in the emails.
11. Expiry (optional): start a change and wait 30+ minutes, or set `expiresAt` in the past: `update email_change_request set "expiresAt" = now() - interval '1 minute';` then enter the code: "That code has expired. Request a new one." The page returns to the start.

## 16. Cancel link and an address that already has an account (M5b-2a)

1. Start a change (section 15, steps 1 to 3) but do not enter the code. Open the **Cancel the change** link from the OLD mailbox in a **private window with no session**: the page only shows one button (opening the link changes nothing; the address bar shows `#token=...`).
2. Press **Cancel the email change**: "The email change was cancelled... every device was signed out", advice that a reset link was emailed, and the token is gone from the address bar. **Every browser is signed out, including A** (reload A: sign-in page); the OLD mailbox gets a "Reset your password" email; **the old password no longer works** (the cancel disables it like an undo, ADR 0027): signing in with it says "Incorrect email or password" until you set a new one through the emailed link. In A, the code from the NEW mailbox now says "There's no email change in progress. Start again." Pressing the button again (or opening a used link) says the link is invalid or has expired.
3. Another account's address: start a change to an address that already has an account (use a second test account). The page says exactly the same as in section 15 step 2, and the OLD mailbox gets the same notice. The OTHER address's mailbox gets "Someone asked to use your email for another ... account" (no code). Any code you type fails with "That code isn't right" and the attempts counter.
4. Rate limits (optional, with `RATE_LIMIT_SCALE` unset): more than 3 requests to the same new address in an hour, or 5 requests from the account in an hour, end with "Too many attempts".

```sql
select "userId", "newEmail", left("codeHash",8) as code_hash, attempts, "expiresAt" from email_change_request;   -- only hashes, never the code
select type, "createdAt" from security_event order by "createdAt" desc limit 6;
```

## 17. Undo an email change (ADR 0027)

Same set-up as section 15 (browsers A and B, mailboxes OLD and NEW, a second test account C with its own mailbox).

1. Complete an email change (section 15). The OLD mailbox's "The email address of your ... account was changed" now has an **Undo the change** button, says "next 7 days", and still has the contact link.
2. Reservation: from C, start an email change to the OLD address: the page behaves exactly as for any taken address (code step), the OLD mailbox gets "Someone asked to use your email for another ... account", and no code arrives. Registering a new account with the OLD address (private window): the same "check your email" step as always, and the OLD mailbox gets the "already has an account" email; no account is created.
3. Open **Undo the change** in a private window with no session: only a button is shown; the address bar has `#token=...`. Press **Undo the email change**: "The change was undone...", focus on that message, token gone from the address bar.
4. A and B are both signed out. OLD mailbox: "The email address of your ... account was restored" and a reset-password email; NEW mailbox: "An email address was removed from a ... account" (no link). Signing in with the OLD address and the OLD password: "Incorrect email or password." Use the reset email: set a new password, sign in. The activity list shows "Email change undone".
5. Press the same undo link again, or open it in a new tab: invalid or expired.
6. Two changes in a row (A to B, then B to C), then the FIRST undo link: the first address is restored and the address held at that moment is told.
7. After the window (optional): `update email_change_revert set "expiresAt" = now() - interval '1 minute', "createdAt" = now() - interval '8 days';` then the link says invalid or expired, and the old address can be registered again.
8. Arabic (`/ar/email-change/revert#token=` + 43 characters): right-to-left; the three new emails in Arabic.

```sql
select "oldEmail", "newEmail", left("tokenHash",8) as token_hash, "expiresAt" from email_change_revert;   -- hashes only
select type, "createdAt" from security_event order by "createdAt" desc limit 6;
```

## 18. Header account menu and the account shell (M5b-2b, ADR 0028)

1. Signed out, any page (try the home page and a product): the header shows the person icon. After a moment it is a button; press it: a panel with **Sign in** and **Create account**. Escape closes it and focus is back on the button; clicking elsewhere closes it; Tab through both links and out closes it. DevTools, Network: one `GET /api/account/state` per page load, response `{"signedIn":false}`, headers `Cache-Control: private, no-store` and `Vary: Cookie`; with no `auth.session_token` cookie it is answered without touching the database.
2. Sign in (use `?next=/en/cart` on the login page to land somewhere other than the account): on the page you land on, the button now shows your initial in an orange circle (at 1280px and wider also "Hello, <first name>"). Press it: "Signed in as <name>", **My account**, **Profile**, **Security**, **Sign out**. Choosing a link goes there and closes the panel.
3. On Profile change the first name and **Save changes**: the greeting in the header changes without a reload.
4. Sign out from the panel: you land on the home page, the header flips to the signed-out button, and `/en/account` sends you to the sign-in page. In DevTools, Application, Cookies, the session cookie is gone. Do the same with the **Sign out** button on any account page.
5. Two browsers: sign in on A and B, sign out other devices from A (Security): B's header still says signed in until you switch to B's tab for more than a minute or navigate to an account page; then it flips. (The page is checked again when the tab comes back after a minute.)
6. Account pages at 1280px: a column of Overview / Profile / Security with **Sign out** at its foot, the current page filled orange. At 320px (DevTools device toolbar): the same links as a wrapping row of 44px buttons above the content with **Sign out** last; nothing scrolls sideways, in English and in Arabic (`/ar/account`, mirrored).
7. Security shows, in order: Change password, Email address (your address and **Change email address**), Where you're signed in, Recent security activity. **Change email address** opens `/en/account/email`, where **Security** is the highlighted section and **Back to Security** returns. With a change waiting for its code, the Email section says so and the button reads **Continue the change**.
8. Phone: open the menu at 320px and in Arabic: the panel never goes past either screen edge. With the keyboard: Tab to the button, Enter opens, Tab moves into the panel, Escape closes.

## 19. Address book (M5b-2c, ADR 0029)

1. Signed in, open the header menu: **Addresses** is listed (also in the side menu on the account pages, current page filled orange). Signed out, `/en/account/addresses` sends you to sign-in and back.
2. First visit: "You haven't saved an address yet." and **Add your first address**. The form is pre-filled with your name and mobile, says the first address becomes your default, and focus is on its heading. Choose a governorate, fill city, area, street, building, **Save address**: the card appears with a **Default** badge, "Address added." is shown and focus is on "Saved addresses". The overview says "You have 1 saved address."
3. Submit an empty form: an error under each required field (and the governorate), focus on the first invalid one. A mobile like `12345` is refused with the Egyptian-mobile message. Cancel closes the form and saves nothing.
4. Add a second address, then a third with **Use as my default address** ticked: the badge always sits on exactly one card, and the default card is always first. **Set as default** on another card moves the badge and says "Default address updated."
5. **Edit** a card: the form holds its values; change the street and **Save changes**. The default does not change.
6. **Delete**: "Delete this address?" with **Keep it** focused (press Enter: nothing is deleted and focus returns to Delete). Delete the default: another address becomes the default. Delete the last one: the empty state returns.
7. Add addresses until you have 10: the add button is replaced by "You have saved the maximum of 10 addresses. Delete one to add another." and comes back after a delete.
8. Arabic (`/ar/account/addresses`): right-to-left, governorates listed and shown in Arabic, Arabic text and Arabic digits save and show; the mobile number stays left-to-right inside its card. The same address shows "Cairo" on the English page. Check at 320px: nothing scrolls sideways, every button is comfortably tappable.
9. With a screen reader (NVDA/VoiceOver) if you can: saving, setting the default and deleting each announce their result once; the cards are a list with a heading each.
10. Sign in as a SECOND person in another browser: their address book is empty and never shows the first person's.
11. Header height: on Security at 1024, 1280 and 1440px scroll down: the side menu sits one rem under the header (no overlap, no big gap), including when you resize the window with the page scrolled.
12. Real Brevo: no email is sent for address changes (none is planned); confirm none arrives.

## 20. Sticky offsets on the catalog and product pages (M6a-1, issue 124)

Needs the seeded catalog. Shipping zones have no screen yet, so this is the only visual check of M6a-1.

1. `/en/c/components/cpus` at 1024, 1280 and 1440px, scroll down: the **filter rail** stays one rem under the header (no overlap, no big gap) and its last control is reachable (the rail scrolls inside itself if the window is short). **[required now]**
2. Resize the window with the page scrolled: the rail follows the header's height (it does not jump under it). **[required now]**
3. Open any product at 1024, 1280 and 1440px and scroll: the **gallery** never slides under the header; where the description is long enough for it to stick, it sticks one rem below the header. **[required now]**
4. Repeat 1 and 3 in Arabic (`/ar/...`): same offsets, right-to-left layout, rail on the correct side. **[required now]**
5. At 320px, 768px and a phone in landscape the rail and gallery are NOT sticky (normal flow) and nothing scrolls sideways. **[can wait for the pre-launch pass]**
6. Dark and light theme: no change to colours, shadows or borders around the rail and gallery. **[can wait for the pre-launch pass]**

## 21. The cart (M6a-2, ADR 0031)

Needs the seeded catalog and a real mailbox (or the log email provider) for the sign-in steps. The demo notice should be ON, so delivery is labelled an estimate.

1. As a guest add a product on its page: the header cart shows a badge, the page says it was added. Open `/en/cart`: the line, its price and the total match the product page. DevTools > Application > Local Storage > `cart` holds only ids, quantities and prices seen, no titles. **[required now]**
2. Change the quantity in the picker: the line total, the summary and the badge follow, and a screen reader (or the hidden live region) says "Quantity updated". Remove the line: the empty state shows and the badge disappears. **[required now]**
3. Pick a governorate: before that no delivery fee is shown; after it the fee reads "Delivery fee (estimate)", with "N to M working days" and, below the free-delivery threshold, how much more waives the fee; at or above it "Fee waived at this total". The choice is still there after a reload. **[required now]**
4. Add a product, then in another tab change its stock or price (database or admin): reload the cart. A reduced quantity says "Only N are available ... from X to N"; a changed price says "The price changed from ... to ..." and the total uses the new price; an out-of-stock line is kept, explained and left out of the total. Nothing disappears until you press **Got it**. **[required now]**
5. Sign in with a cart already in the browser: the header badge keeps the number; open the cart: the same lines are there (the larger quantity per product if you had them already, never the sum), the browser's list is empty afterwards and a notice says what was added or lowered. Sign out and in again: nothing doubles. **[required now]**
6. Sign in on a second device or browser: the cart is the same; change it on one, reload the other. **[required now]**
7. Sign in as a SECOND person: their cart is empty and never shows the first person's. **[required now]**
8. Arabic (`/ar/cart`): right to left, labels, notes and the delivery block in Arabic, Western digits, the summary on the correct side. **[required now]**
9. 1280px: scroll a long cart; the summary stays one rem under the header (no overlap, no gap). At 320px, a phone in landscape and 768px it is in normal flow and nothing scrolls sideways. **[can wait for the pre-launch pass]**
10. Keyboard: Tab reaches each picker, Remove, Got it, the governorate list and the disabled checkout button in a sensible order; focus is always visible. Light and dark theme: notes and the summary are readable. **[can wait for the pre-launch pass]**
11. Edit localStorage `cart` by hand to garbage: the cart page shows an empty cart and no error. **[can wait for the pre-launch pass]**
12. The checkout button says "Checkout opens soon" and is disabled (M6b). **[required now]**

## 22. Promo codes in the cart (M6a-3, ADR 0032)

Needs the seeded catalog (`npm run db:seed`). Sample codes (illustrative): **SAVE200** (200 EGP off, minimum 3,000 EGP), **WELCOME10** (10%, cap 500, minimum 2,000, one use per person), **PERIPHERALS15** (15% off peripherals, cap 800), **SUMMER2026** (expired). Use a cart of about 3,300 to 6,600 EGP.

1. Add a graphics card or similar to the cart, open `/en/cart`, type `save200` in lower case and press Enter: the box shows "SAVE200 applied", a "Promo discount" row with a minus sign and 200 EGP, and the total is 200 EGP lower than the items total. DevTools > Local Storage > `cart.promo` holds only `{"state":{"code":"SAVE200"},"version":1}`. **[required now]**
2. Reload: the code is still applied. Click Remove: the row and the saving disappear, the total goes back, `cart.promo` is `null`. **[required now]**
3. Type `NOPE404`, then `SUMMER2026`, then `!!`: each shows the SAME sentence ("This code can't be used with your cart. Check the code, its dates and its conditions."). Nothing says whether the code exists, expired or is used up. The typed text stays in the box and `cart.promo` is empty. **[required now]**
4. With only a bundle in the cart, apply `WELCOME10`: the generic sentence. With a bundle plus a 3,300 EGP part: the discount is 10% of the part only (330), not of the bundle. **[required now]**
5. With a keyboard or mouse plus a graphics card, apply `PERIPHERALS15`: the discount is 15% of the peripheral only. With only a graphics card: the generic sentence. **[required now]**
6. Pick a governorate with a free-delivery threshold just above your goods total after the code: the summary tells you how much more waives the fee, counted from the total AFTER the code, and the fee is not waived until the discounted total reaches the threshold. **[required now]**
7. Sign in with a cart and apply `WELCOME10`: it works for the account's cart. In a second browser (signed in to the same account) the code is NOT carried over (it is device-only) and the cart is the same. **[required now]**
8. Open `/ar/cart` and repeat 1 to 3: right to left, Arabic labels and messages, the code field stays left to right, Western digits. Type the code with Arabic-Indic digits if your keyboard has them (`SAVE٢٠٠`): it works. **[required now]**
9. Screen reader (or watch the hidden live region): applying announces "Promo code applied", removing announces "Promo code removed", a refused code reads the generic sentence. **[can wait for the pre-launch pass]**
10. 320px, a phone in landscape and 768px: the box, the applied chip and the message never scroll sideways, the button and Remove are at least 44px tall. Light and dark theme: the message and the discount row are readable. **[can wait for the pre-launch pass]**
11. Rate limit (production-like setup with real Upstash): about 60 code checks in 10 minutes from one address show "Too many code checks. Wait a few minutes and try again." and the cart itself keeps working. **[can wait for the pre-launch pass]**
12. Hand-edit `cart.promo` in Local Storage to garbage: the cart loads normally with no code and no error. **[can wait for the pre-launch pass]**

## 23. Orders core (M6b-1, ADR 0033)

There is no checkout screen yet (M6b-2), so there is nothing to click. The behaviour is proven by 30 database tests (`npm run test:db`). Two quick checks by hand against your local database prove the guards are really installed. Use `psql` or any SQL client on the `gearage` database; these only read, or try a change that must be refused.

1. After `npx prisma migrate dev`, run `SELECT last_value FROM customer_order_number_seq;` : expect `100001` (nothing has been ordered yet). **[required now]**
2. `SELECT conname FROM pg_constraint WHERE conname IN ('promo_redemption_orderId_fkey','stock_reservation_orderId_fkey','inventory_adjustment_orderId_fkey');` : expect three rows. **[required now]**
3. `SELECT tgname FROM pg_trigger WHERE tgname LIKE 'customer_order%' OR tgname LIKE 'order_item%' OR tgname LIKE 'order_status%';` : expect the three `*_totals_trg` constraint triggers and the guard triggers (nine rows in all, no more). **[required now]**
4. `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code` : expect exit code 0 (no drift). **[required now]**
5. Open the seeded store, add to cart and sign in as before: nothing about the cart or checkout changed in this milestone (the checkout button is still disabled). **[can wait for the pre-launch pass]**

## 24. Checkout, confirmation page and email (M6b-2a, ADR 0034)

Use a signed-in account with a verified email, the seeded store, and a cart with one in-stock product (for example the
keyboard). Open Prisma Studio (`npx prisma studio`) for the database steps.

1. Cart page, signed in: the Checkout button is a link. Click it: `/checkout` opens with the items, no address chosen if
   you have none. **[required now]**
2. Add an address on the page ("Add a new address"): it is selected, the delivery fee and the "N to M working days" line
   appear, and the summary says the total is an estimate. **[required now]**
3. Terms unticked: Place order is disabled and a hint says to tick the box. Tick it: enabled. **[required now]**
4. Place the order: you land on the confirmation page with an order number of 100001 or more, the same total as the
   summary, "Cash on Delivery" and status "Received". **[required now]**
5. Email: with `EMAIL_PROVIDER=log` read the newest file in the email log folder, with Brevo check the inbox. Expect the
   order number in the subject, the items, totals, address and the "estimate, not a promise" line. **[required now]**
6. Prisma Studio: `customer_order` has the new row with status PENDING; `email_outbox` has an `order-placed` row; the
   product's stock on its page dropped by the quantity; your cart is empty. **[required now]**
7. Double click Place order quickly on a fresh cart: exactly one new order and one email. **[required now]**
8. Open the confirmation address in a private window: you are sent to sign in. Sign in as a DIFFERENT account and open it:
   a not-found page. **[required now]**
9. Price change: fill a cart, open `/checkout`, tick the terms, then in Prisma Studio change that product's price and save,
   then press Place order. Expect to be back on the cart with a message that no order was placed and the new price, and
   no new order or email. Put the price back afterwards. **[required now]**
10. Same flow in Arabic (`/ar/checkout`): right-to-left layout, Arabic confirmation page and an Arabic RTL email.
    **[can wait for the pre-launch pass]**
11. Visual check in light and dark theme at 320px, phone landscape, 768px and 1280px (the summary is sticky under the
    header only at desktop width); radios and the terms box have 44px targets. **[can wait for the pre-launch pass]**
12. Keyboard only: arrow keys move the address radios, Tab reaches Place order, an error message is announced and takes
    focus. **[can wait for the pre-launch pass]**
13. The order email in Gmail and Outlook (desktop and phone), including Arabic. **[can wait for the pre-launch pass]**
14. The per-IP checkout limit with real Upstash. **[can wait for the pre-launch pass]**

## 25. Order history, order page and cancel (M6b-2b, ADR 0035)

Use a signed-in, verified account with the seeded store. Prisma Studio (`npx prisma studio`) is needed for steps 7 and 8.

1. Header account menu and the account side menu list **Orders** between the overview and Profile; it is highlighted on
   its pages. **[required now]**
2. A new account's Orders page says it has no orders and offers "Start shopping". **[required now]**
3. Place an order (cart with the keyboard and one bundle). On the confirmation page click **My orders**: one card with
   the order number, today's date, "Received", "2 items", "and 1 other product" and the same total. **[required now]**
4. Open it: the order number as the heading, the five-step progress with "Order received" current and the time of
   placing, the bundle with its parts listed under it, totals equal to the confirmation page, the address and ETA.
   **[required now]**
5. Press **Cancel order**: a question appears with "Keep my order" focused. Press Enter: the order is kept and the
   button is back. Cancel again and confirm: status "Cancelled", "Your order was cancelled.", the progress stops at the
   cancellation, and the product's stock on its page went back up. **[required now]**
6. Open the same order's address while signed in as a different account, and an invented id: not-found page both times.
   Signed out: sent to sign in. **[required now]**
7. Race: open the question, then in Prisma Studio set that order's `status` to CONFIRMED (and nothing else), press
   "Yes, cancel order". Expect one calm message ("can't be cancelled here"), status "Confirmed", no button, no error
   page. **[required now]**
8. In Prisma Studio set `trackingCarrier` and `trackingNumber` on a SHIPPED order (status SHIPPED): the order page shows
   both, no cancel button and no apology. Try to change `total` in Studio: the database refuses. **[required now]**
9. With more than ten orders, the list has numbered links, `?page=99` goes to the last page, `?page=abc` shows page 1.
   **[can wait for the pre-launch pass]**
10. Arabic (`/ar/account/orders` and an order): right-to-left, Arabic status words and dates, numbers readable, the
    timeline marker and the connecting line on the right-hand side. **[can wait for the pre-launch pass]**
11. Order list and order page at 320px, phone landscape, 768px and 1280px, light and dark: no sideways scroll, 44px
    targets, the status pill readable. **[can wait for the pre-launch pass]**
12. Screen reader: the progress is announced as a list of five steps with each state in words; after cancelling, the
    result is announced and focus is on the heading. **[can wait for the pre-launch pass]**
13. The cancel limit with real Upstash (`order.cancel.user`). **[can wait for the pre-launch pass]**

## 26. Card payments core (M7a-1)

There is no checkout UI for cards yet (M7a-2), so these checks are about configuration and the callback door. Use a
development database and `npm run dev` (or a production build with `E2E_PROD`-style env).

1. In `.env` leave `PAYMENT_PROVIDER` blank and start the app. Send an unsigned POST:
   `curl -i -X POST http://localhost:3000/api/webhooks/payments/mock -d "{}"`. Expect **404** (card payment is off).
   **[required now]**
2. Set `PAYMENT_PROVIDER=mock` and restart. The same command now answers **401** with an empty body. A GET answers 405.
   **[required now]**
3. Set `PAYMENT_PROVIDER=paymob` with no Paymob keys and start the app: it refuses to start and the message names
   `PAYMOB_SECRET_KEY, PAYMOB_PUBLIC_KEY, PAYMOB_HMAC_SECRET, PAYMOB_INTEGRATION_ID`. **[required now]**
4. Set `NODE_ENV=production` for a production build with `PAYMENT_PROVIDER=mock` and no `TEST_MODE`: it refuses to start
   with "mock is not allowed in production". **[required now]**
5. Paymob sandbox account: create it, find the Secret key, Public key, HMAC secret and the CARD integration id (do not paste
   them anywhere), and set the transaction processed callback of that integration to
   `https://<your tunnel>/api/webhooks/payments/paymob`. **[can wait: the real sandbox payment is the first test of M7a-2]**
6. `npm run dev`, then in Prisma Studio check the new tables `payment` and `payment_event` exist and that editing a
   payment's `amount` is refused by the database. **[required now]**

## 27. Card payment screens (M7a-2, ADR 0037)

Use `npm run dev` with `PAYMENT_PROVIDER=mock` (or any value: test mode is not needed, the mock is allowed outside production).
Items marked **[real Paymob]** need `docs/PAYMOB_SANDBOX.md`.

1. Checkout shows two payment choices, Cash on Delivery selected. Choose card: the button reads "Continue to payment" and the
   note mentions the payment page. With `PAYMENT_PROVIDER` blank and not in test mode: only the cash text, no choice.
   **[required now]**
2. Pay by card with the mock: you land on "Test payment page" showing the order number and the exact total. Press Pay (test):
   after a moment the confirmation page says "Paid by card"; the email arrives saying "Paid by card"; stock fell by the
   quantity. **[required now]**
3. Decline (test): the page says nothing was charged and the buttons stay. "Back to the order" shows "Waiting for your
   payment" with Pay now; Pay now opens a new test page; Pay (test) completes it. **[required now]**
4. Order page of the paid card order: no Cancel button, a note says to contact us; the list says "Card". **[required now]**
5. Place a card order and do NOT pay: the order list shows "Waiting for payment", the order page has a payment panel and Pay now,
   no timeline. Cancel it: "Cancelled", stock unchanged. **[required now]**
6. In the address bar add `?success=true` to the payment-return page of an unpaid order: it still says waiting. **[required now]**
7. Sign in as someone else and open the payment-return, mock-gateway and confirmation addresses of another person's order:
   404 for each. **[required now]**
8. Arabic: every card page right to left, wording natural (draft, listed in docs/I18N_REVIEW.md). **[can wait for the
   pre-launch pass]**
9. Phone width 320 and landscape, light and dark: checkout radios, payment-return and order pages without sideways scroll,
   44px targets. **[can wait for the pre-launch pass]**
10. Screen reader: "Checking your payment" is announced politely once, the poller does not repeat every 3 seconds.
    **[can wait for the pre-launch pass]**
11. **[real Paymob]** The first real sandbox payment (docs/PAYMOB_SANDBOX.md) end to end, including a declined card and Pay now.
    **[required now]** (it is the point of this milestone)

## 28. The status page (M7b, ADR 0038)

Use `npm run dev` (or a production build). Nothing here needs a real Brevo or Paymob key.

1. Open `/en/status` and `/ar/status`: five rows, each with an icon and a word, "All systems operational" at the top, and a
   "Last checked at ... (Cairo time)" line. Arabic is right to left. **[required now]**
2. Click the footer dot on any page: it opens the status page. **[required now]**
3. Open `http://localhost:3000/api/status` in the browser: exactly `overall`, `components` (five names) and `checkedAt`; no
   host, version, error text or address. **[required now]**
4. Stop PostgreSQL, wait about a minute, reload the status page: Store data, Email and Payments say Down and the banner says
   "Service disruption". Start it again, wait about a minute: everything recovers. **[required now]**
5. With the dev tools network tab open on the status page: one `/api/status` request from the board on load and one more
   after about a minute (the footer dot adds its own, every five minutes), none while the tab is hidden. **[required now]**
6. Stop the dev server and reload an open status page after a minute: "Status unavailable" with "Try again". **[can wait for
   the pre-launch pass]**
7. Phone width 320 and landscape, light and dark, Arabic: no sideways scroll, rows readable. **[can wait for the pre-launch pass]**
8. Screen reader: the banner change is announced once, politely. **[can wait for the pre-launch pass]**
9. Arabic wording of the page (draft, listed in docs/I18N_REVIEW.md). **[can wait for the pre-launch pass]**

## 29. Reviews and ratings (M8a-1, ADR 0039)

Use `npm run dev` (or a production build) with the seeded catalog. Nothing here needs a real Brevo or Paymob key; the
sign-up code comes from the dev outbox as usual. Use a product that has no review of yours yet.

1. Signed out, open any product page, scroll to "Customer reviews": no form, a "Sign in" link. Follow it, sign in: you
   come back to the same product at the reviews. **[required now]**
2. Signed in with a verified email, write a review: pick 4 stars with the arrow keys, type 9 characters, press "Post
   review": "Write at least 10 characters." Fix it and post: "Thank you. Your review is live.", your review appears in
   the list as "First L.", a rating line appears under the product title, and the page source contains
   `"AggregateRating"`. **[required now]**
3. Press "Edit your review", change the stars and text, save: the list shows "Edited". Press "Delete review", then "Keep
   it": nothing changes. Delete again and confirm: the review is gone and the form is back. **[required now]**
4. With a second account, press "Helpful" on the first account's review: the button stays pressed and the count says "1
   person found this helpful"; reload: still pressed; press again: back to none. On your own review there is no button.
   **[required now]**
5. In `/account/reviews` the review is listed with its product; "Open product" goes to the reviews. **[required now]**
6. Permissions: while signed out, `POST` to the review action is refused (sign-in redirect); a second account cannot edit
   or delete the first account's review (no such control, and the action answers "not found"). **[required now]**
7. Hide one review with SQL (`UPDATE review SET status='HIDDEN', "moderatedAt"=now() WHERE ...`): it disappears from the
   list and the counters drop for others; its author sees the "hidden" note in the panel and in My reviews. Set it back to
   `PUBLISHED` afterwards. **[required now]**
8. Arabic: `/ar/p/...` is right to left, labels and errors are Arabic, an Arabic review is marked `lang="ar"` (DevTools).
   **[can wait for the pre-launch pass]**
9. Reviews block at 320px, phone landscape, light and dark, English and Arabic: no sideways scroll, stars and buttons at
   least 44px, bars readable. **[can wait for the pre-launch pass]**
10. Screen reader on the star group ("N stars, k of 5"), the helpful toggle and the status line. **[can wait for the
    pre-launch pass]**

## 30. Rating in listings and search (M8a-1b, ADR 0040)

Use the seeded catalog and the sample reviews that the e2e global setup writes (budget bundle, RTX 5080), or write a
review or two yourself (section 29). Nothing here needs a real Brevo or Paymob key.

1. Open `/en/c/pc-bundles`: a rated card shows stars, an average and a count in brackets, on one line under its title; an
   unrated card shows no rating line. Cards in `/en/c/components/cpus` (no reviews) show none. **[required now]**
2. In the sidebar tick "4 stars and up": the URL becomes `?rating=4`, only products that show 4.0 or more remain, a chip
   "4 stars and up" appears; the chip removes it. Page source: `noindex, follow`, canonical to the filtered URL, no
   `hreflang`. **[required now]**
3. Sort by "Top rated" on `/en/c/components/graphics-cards`: rated products come first, unrated last; the URL has
   `sort=rating` and is `noindex`. On a category page the sort list has no "Most relevant"; on `/en/search?q=rtx` it does,
   first. **[required now]**
4. On a phone width the Filters drawer has the same checkbox and "Show results" applies it. **[can wait for the
   pre-launch pass]**
5. Sign in with a guest cart in the browser (add something while signed out, then sign in and open the cart): the cart
   shows the items without a reload. **[required now]**
6. Arabic: `/ar/c/pc-bundles?rating=4`: chip, checkbox label and sort option read correctly (plural "4 نجوم فأكثر"),
   digits in the rating line are Arabic-Indic, layout right to left. **[can wait for the pre-launch pass]**
7. Cards at 320px, phone landscape, light and dark, English and Arabic: the rating line fits (wraps, never sideways
   scroll), stars readable. **[can wait for the pre-launch pass]**
8. Screen reader on a rated card: one sentence ("Rated 4.5 out of 5 from 2 reviews"), no repeated figures. **[can wait for
   the pre-launch pass]**

## 31. Notification choices and the cancellation email (M8a-2a, ADR 0041)

Use the real Brevo key for steps 1 and 2 (`EMAIL_PROVIDER=brevo`), or the log transport and the `.emails` folder. Sign in as
an account you can lose; place a COD order first (budget bundle or a keyboard).

1. Open the order's page and press Cancel, then confirm. Within a minute an email "Your {brand} order N was cancelled"
   arrives at the address you ordered with: it names the order, says "As you asked", says nothing was charged and the items
   are back in stock, and its button opens that order page. Pressing Cancel again changes nothing and sends no second email.
   **[required now]**
2. Place a CARD order (mock gateway or Paymob sandbox) and do not pay it; cancel it from the order page. The email says the
   payment was not received and to contact us if you paid; it does NOT say "nothing was charged". **[required now]**
3. Open `/en/account/notifications`. Under "Emails we always send" two lines, no control. Under "Emails you can choose" one
   checkbox, unchecked, and Save is disabled. "Your choices over time" has one row ("Stopped news and offers ... when you
   created your account"). **[required now]**
4. Tick the box: Save enables. Press Save: a green status line says you will get news and offers, Save disables again, a
   new top row "Agreed to news and offers ... on this page" appears with today's date and Cairo time. Reload: still ticked.
   **[required now]**
5. Untick and Save: the status says you won't get them; a third row "Stopped ...". Press Save twice quickly or save an
   unchanged form: no extra row. **[required now]**
6. Consent is per account: sign in as a second account in another browser; its page shows its own single row. Signed out,
   `/en/account/notifications` sends you to sign in. **[required now]**
7. Register a new account with the "news and offers" box ticked: its first history row says "Agreed ... when you created
   your account". **[required now]**
8. Arabic: `/ar/account/notifications` is right to left, labels read correctly, times use Western digits (ADR 0006).
   **[can wait for the pre-launch pass]**
9. 320px, phone landscape, light and dark, both languages: no sideways scroll, checkbox row and Save at least 44px, the
   history rows wrap. **[can wait for the pre-launch pass]**
10. Screen reader: the status line is announced after Save; the hint is read with the checkbox. **[can wait for the
    pre-launch pass]**
11. Status page: with the app running, open `/en/status` a few times. If the overall state ever shows "Down" while the
    site works, copy the `status_not_operational` line from the server log (reason per row) into an issue.
    **[required now]**

## 32. Wishlist and back-in-stock alerts (M8a-2b, ADR 0042)

Use the real Brevo key for step 6 (`EMAIL_PROVIDER=brevo`), or the log transport and the `.emails` folder. Sign in as an
account you can lose. The seed has sold-out products, for example `/en/p/gigabyte-radeon-rx-7600-gaming-oc-8gb`.

1. Signed out, press the heart on any listing card: you land on the sign-in page, and after signing in you are back on the
   same listing. Signed out, `/en/wishlist` shows a page with a Sign in button, which leads to sign in and then to `/en/account/wishlist`. **[required now]**
2. Signed in, press the heart on a card: it fills (outline to solid) at once. Reload: still filled. On the product page the
   button reads "Save to wishlist" and after pressing "Saved to wishlist", with a short confirmation line under it. Press it
   again: it reverts. **[required now]**
3. Header heart (desktop) and the account menu's "Wishlist" open `/en/account/wishlist`: the products you saved, newest
   first, each with a "Remove" button, and no heart. "N products saved. You can keep up to 200." Remove one: it disappears,
   focus lands on that count line, a screen reader says "Removed from your wishlist." Remove the last: "Nothing saved yet"
   with a "Browse products" button. **[required now]**
4. Two accounts, two browsers: save a product in A. In B the same product's heart is empty, B's wishlist and notifications
   pages are empty, and B pressing "Save" does not change A's list. Sign out of A in a tab, then sign in as B in the same
   tab: no heart of A's is filled. **[required now]**
5. Archive a saved product in the database (`UPDATE product SET status = 'ARCHIVED' WHERE slug = '...'`, then restore it
   after): the wishlist shows its name with "No longer available" and a Remove button; the heart on other pages is not
   offered for it (it is not listed). **[required now]**
6. Alerts. On a sold-out product press "Email me when it's back in stock": the button becomes "You'll get one email when this
   is back in stock." with "Cancel alert". `/en/account/notifications` lists it under "Stock alerts" as "Waiting for stock".
   Now put the product back in stock (`UPDATE inventory SET "onHand" = 5 WHERE "productId" = (SELECT id FROM product WHERE slug = '...')`)
   and run the job: `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/tick`. Within a minute one
   email "... is back in stock at {brand}" arrives (in the language you asked from), with the product name and a button to
   its page, and it says it is the only email about it. The notifications page now says "Emailed <date>". Run the tick again:
   no second email. **[required now]**
7. The daily slot: set the product's stock to 0, ask again, set it to 5, run the tick within the same day: NO email yet (it
   waits). To see it go out without waiting, delete the product's row in `stock_alert_dispatch` and tick again. **[required now]**
8. Cancel an alert from the product page and from the notifications page: both say "Alert cancelled." and the row goes.
   An in-stock product page has no alert button. **[required now]**
9. Arabic: `/ar/account/wishlist`, the alert button and the notifications part read correctly, right to left; digits and dates
   are Western (ADR 0006). **[can wait for the pre-launch pass]**
10. Phone widths (320px, phone landscape), light and dark, both languages: the heart on a card is at least 44px and does not
    cover the price or the Compare box; the wishlist cards stack without sideways scroll. **[can wait for the pre-launch pass]**
11. Screen reader: the card heart is announced as a toggle button with the product name and "pressed" when saved; the
    outcome lines are read out. **[can wait for the pre-launch pass]**
12. Delete the account (SQL: `DELETE FROM "user" WHERE email = '...'`): its wishlist and alerts rows are gone too (the real
    deletion flow comes in M8b). **[can wait for the pre-launch pass]**

## 33. Your data: export and account deletion (M8b-1, ADR 0043)

Use a throw-away account on real Brevo.

1. [required] Account menu, "Your data". A wrong password is refused under the field; the right one downloads a JSON file.
2. [required] Open the file: your addresses and orders are there; search for `password`, `token`, `cost`: nothing.
3. [required] With an order not yet delivered, the delete part shows why and has no form. Cancel the order; reload.
4. [required] Delete the account. You land on the sign-in page with a confirmation; the email arrives (check the language).
5. [required] Sign in with the old details: refused. A second signed-in browser is signed out on its next page.
6. [required] In `npx prisma studio`, the cancelled order still exists with an empty `userId`.
7. [can wait] Arabic page and email read naturally; 320px and phone landscape, light and dark.

## 34. Returns, refunds and cancelling a paid order (M8b-2, ADR 0044)

Use a throw-away account. `ops` sends through the provider in `.env`; keep the dev server running so links open.

1. [required] Place a COD order of 2 units. Run `npm run ops -- order <number> confirmed`, then `packed`, `shipped`,
   `delivered`. The order page shows "Returns and refunds" with a last date.
2. [required] Return 1 unit. The estimate has no delivery fee; the "request received" email arrives.
3. [required] `npm run ops -- returns`, then `return approve <n>`, then `return receive <n>`. Stock rises by 1
   (change of mind) and the page says what is owed. Both emails arrive.
4. [required] `npm run ops -- refund <order> --amount <EGP> --method cash --ref TEST-1 --return <n>`. The page lists it,
   the email shows the same amount. Running it again says "Already recorded". A larger amount is refused.
5. [required] A second account opening the first one's `/account/orders/<id>/return` gets a 404.
6. [required] With card payment set to `mock`: pay an order, cancel it from the order page. Stock returns, the page says
   a refund is owed, one cancellation email promises the money. `npm run ops -- owed` lists it; record the refund.
7. [required] "Your data": the file lists the return and refund; with a refund still owed, deletion is blocked.
8. [can wait] Arabic form, page and emails read naturally; 320px and phone landscape, light and dark.

## 35. Invoices and credit notes (M8b-3, ADR 0045)

Use a throw-away account. Save a `seller.json` OUTSIDE the repo with `legalName` and `address` (each `en` and `ar`).

1. [required] `npm run ops -- seller set <path>/seller.json`, then `seller show`. Both print the details.
2. [required] Place a COD order (with a bundle), mark it confirmed, packed, shipped, delivered. The order page shows
   "Documents"; the invoice has your seller details and the order's total.
3. [required] Return one unit, `return approve`, `return receive`. A credit note appears; the invoice lists it and the
   amount matches what is owed.
4. [required] A second account opening the first one's invoice URL gets a 404.
5. [required] "Print or save as PDF" on the Arabic page: header and menus are absent, the text reads right to left.
6. [can wait] Arabic wording, a phone, dark theme, a real printer, Firefox and Safari.

## Results: sections 28 to 35 (2026-12-28)

Run in Chromium on a production build with a separate, freshly seeded database, the log email provider and the mock card
gateway. Two or more accounts were used where a step needs them; staff steps used `npm run ops`.

| Section                              | Result                                                                                                                                                                                                                 |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 28 Status page                       | Steps 1 to 5 pass. With PostgreSQL stopped the page said "Service disruption" within about a minute and recovered by itself. Step 6 is covered by `status.spec.ts` with a failing request, not by stopping the server. |
| 29 Reviews                           | Steps 1 to 7 pass, including replaying a delete request from another account ("not found") and signed out ("please sign in").                                                                                          |
| 30 Ratings in listings               | Steps 1 to 3 and 5 pass.                                                                                                                                                                                               |
| 31 Notifications, cancellation email | Steps 1 to 7 pass with logged emails.                                                                                                                                                                                  |
| 32 Wishlist, stock alerts            | Steps 1 to 8 pass, including the once-only email and the daily slot.                                                                                                                                                   |
| 33 Export and deletion               | Steps 1 to 6 pass with a logged email.                                                                                                                                                                                 |
| 34 Returns and refunds               | Steps 1 to 7 pass, for one part, a whole bundle and a paid card order.                                                                                                                                                 |
| 35 Invoices                          | Steps 1 to 5 pass; the Arabic page was saved as a PDF and read.                                                                                                                                                        |

Layout of these pages: English and Arabic, light and dark, at 320px, phone landscape, 768px and 1280px: no sideways scroll,
44px targets on phones, no axe violations.

Found and fixed: a phone invoice crushed the "Payment method" label; a failure in the page shell showed the framework's
own error page, and "Try again" did not load the page again; a merged guest cart could change the order of its lines; the
staff refund message gave the amount in piastres; one Arabic text used Arabic-Indic digits.

Still to do by a person: real Brevo emails in a real inbox, the first Paymob sandbox payment, a real phone, a printer,
Firefox and Safari, a screen reader, and the Arabic wording.
