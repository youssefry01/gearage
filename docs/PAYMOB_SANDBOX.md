# Paymob test payments

Works on the hosted demo since 2026-12-29: a payment, a declined card, Pay now and a refund were all done with Paymob's test keys.
Keys live only in `.env` or `.env.hosting`. Never put one in an issue, commit or message.

## On the hosted store

1. In Paymob's **test** mode note the Secret key, the Public key, the HMAC secret and the id of the online card integration.
2. `npm run hosting -- cards` adds the settings to `.env.hosting`. Fill them in, then run `npm run hosting -- check`.
3. Add the same settings in Vercel and redeploy.
4. In the card integration set "Transaction processed callback" to `https://<your store>/api/webhooks/payments/paymob`.

## On a development computer

Paymob must be able to reach it. Put `PAYMENT_PROVIDER=paymob` and the four `PAYMOB_*` values in `.env`, open a tunnel (for example
`cloudflared tunnel --url http://localhost:3000`), set `APP_URL` to the tunnel's address, restart, and use that address in the
callback setting and in the browser. Without Paymob, `PAYMENT_PROVIDER=mock` shows a stand-in payment page.

## What to try

| Try           | How                                                                                                                             | Expect                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Pay           | Check out with "Pay by card" and the test card the page shows                                                                   | "Paid by card" on the order, and one email                             |
| Decline       | Choose "(N) Not Authenticated" on the test bank page. Expiry 05/39, which Mastercard's own simulator declines, is approved here | The order keeps waiting and offers Pay now                             |
| Let it expire | Close the payment page and wait 30 minutes                                                                                      | The order closes by itself and the stock is free again                 |
| Refund        | Cancel the paid order in the store, then refund the transaction in Paymob's dashboard                                           | The order becomes "Refunded" ([ADR 0051](adr/0051-gateway-refunds.md)) |

**If a paid order stays waiting,** look for `payment_webhook_bad_signature` in the server log. A message with a wrong signature is
refused and nothing is marked as paid; check the HMAC secret first ([ADR 0036](adr/0036-card-payments.md)).
