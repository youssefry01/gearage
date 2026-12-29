# Paymob test payments

First done on the hosted demo on 2026-12-29: paid, signature accepted, order marked paid, email sent. A decline, Pay now and a refund followed.

**To decline:** pay with the usual test card and choose "(N) Not Authenticated" on the test bank page. Mastercard's own simulator declines expiry 05/39, but Paymob approves it.

**To refund:** cancel the order in the store, then refund the transaction in Paymob's dashboard (Test). The order becomes "Refunded" by itself ([ADR 0051](adr/0051-gateway-refunds.md)).

Never put a key in an issue, commit or message. Keys live only in `.env`.

On the hosted demo it is simpler, because Paymob can already reach it: run `npm run hosting -- cards`, fill in the four
values, `npm run hosting -- check`, add them in Vercel, redeploy, then continue at step 4. The steps below are for a
development machine.

1. **Account and keys.** In your Paymob sandbox (test) account: note the Secret key, Public key, the HMAC secret, and the id
   of the CARD integration (an online-card integration in test mode). Put them in `.env`:
   `PAYMENT_PROVIDER=paymob`, `PAYMOB_SECRET_KEY`, `PAYMOB_PUBLIC_KEY`, `PAYMOB_HMAC_SECRET`, `PAYMOB_INTEGRATION_ID`.
2. **A public address for the callback.** Paymob must reach your computer. Use any tunnel you trust (for example
   `cloudflared tunnel --url http://localhost:3000`) and set `APP_URL` in `.env` to the tunnel's `https://...` address.
   Restart the app (`npm run dev`).
3. **Callback setting.** In the card integration's settings set "Transaction processed callback" to
   `https://<tunnel>/api/webhooks/payments/paymob`.
4. **Pay.** Sign in at the tunnel address (not localhost, so cookies match), add the keyboard, check out with Pay by card.
   You land on Paymob's page; pay with the sandbox test card Paymob lists in its documentation.
5. **Expect:** back on "Payment" for a few seconds, then the confirmation page "Paid by card"; the order page says Paid by
   card; one email "Paid by card" in your inbox (or `tests/.emails` when `EMAIL_PROVIDER=log`); the `payment` row `SUCCEEDED`
   and a `payment_event` row with outcome `applied`.
6. **If the order stays waiting:** look at the app log for `payment_webhook_bad_signature`. That means the HMAC field set differs
   from real Paymob payloads (ADR 0036 known limit). Record only the log line and the list of top-level field
   names of the callback body (Paymob's dashboard shows delivered callbacks). A wrong signature fails closed: nothing is paid.
7. **Also try:** a declined test card (order keeps waiting, retry works), closing the Paymob page and using Pay now on the order
   page, and waiting past 30 minutes (the order stays waiting until the expiry job runs; stock is safe).
