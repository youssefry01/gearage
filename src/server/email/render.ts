import { brandVars } from "@/config/brand";
import { describeDevice } from "@/domain/device";
import { formatAddressLines } from "@/domain/address";
import { formatPrice } from "@/domain/money";
import { REFUND_DAYS } from "@/domain/refund";
import { emailPayloads, type EmailPayload, type EmailTemplate } from "@/domain/email-outbox";
import { directionOf, type Locale } from "@/i18n/locales";
import { brandColors, colorTokens } from "@/design/tokens";
import { interpolateBrand } from "@/i18n/brand-messages";
import type en from "../../../messages/en.json";

type EmailMessages = typeof en.Email;

/** Loaded like the app's own messages, so adding a locale needs only its message file (ADR 0006). */
async function loadEmailMessages(locale: Locale): Promise<EmailMessages> {
  const raw = (await import(`../../../messages/${locale}.json`)) as {
    default: { Email: EmailMessages };
  };
  return raw.default.Email;
}

export type RenderedEmail = { subject: string; html: string; text: string };

const esc = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

/** Keeps an address (always left-to-right) from being reordered inside an Arabic sentence: Unicode LTR isolates. */
const ltr = (value: string): string => `\u2066${value}\u2069`;

const fill = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (whole, key: string) => String(values[key] ?? whole));

// Email clients support neither CSS variables nor dark-mode tokens, so the light palette is inlined from the tokens.
const C = colorTokens.light;
const HEADER_BG = colorTokens.dark.background;
const BRAND_ORANGE = brandColors.orange;
const FONT =
  "-apple-system,'Segoe UI',Roboto,'Noto Sans Arabic','Noto Naskh Arabic',Tahoma,Arial,sans-serif";

type Block = { html: string; text: string };

function layout(
  locale: Locale,
  brand: string,
  title: string,
  blocks: Block[],
  footer: string,
): RenderedEmail["html"] {
  const dir = directionOf(locale);
  const align = dir === "rtl" ? "right" : "left";
  return `<!doctype html>
<html lang="${locale}" dir="${dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${C.muted};">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${C.muted};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:${C.background};border-radius:12px;overflow:hidden;font-family:${FONT};color:${C.foreground};">
<tr><td style="background:${HEADER_BG};padding:20px 28px;text-align:${align};font-size:20px;font-weight:700;letter-spacing:0.5px;color:${colorTokens.dark.foreground};">${esc(brand)}</td></tr>
<tr><td style="padding:28px;text-align:${align};font-size:16px;line-height:1.6;">
${blocks.map((b) => b.html).join("\n")}
</td></tr>
<tr><td style="padding:16px 28px 24px;text-align:${align};font-size:13px;line-height:1.5;color:${C["muted-foreground"]};border-top:1px solid ${C.border};">${esc(footer)}</td></tr>
</table></td></tr></table>
</body></html>`;
}

const heading = (text: string): Block => ({
  html: `<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:${C.foreground};">${esc(text)}</h1>`,
  text: `${text}\n`,
});
const paragraph = (text: string): Block => ({
  html: `<p style="margin:0 0 16px;">${esc(text)}</p>`,
  text,
});
const muted = (text: string): Block => ({
  html: `<p style="margin:0 0 8px;font-size:14px;color:${C["muted-foreground"]};">${esc(text)}</p>`,
  text,
});
const codeBlock = (code: string): Block => ({
  html: `<p dir="ltr" style="margin:0 0 16px;text-align:center;"><span style="display:inline-block;padding:12px 20px;background:${C.muted};border:1px solid ${C.border};border-radius:8px;font:700 30px/1.2 'SFMono-Regular',Consolas,'Liberation Mono',monospace;letter-spacing:8px;color:${C.foreground};">${esc(code)}</span></p>`,
  text: `\n    ${code}\n`,
});
const button = (label: string, url: string): Block => ({
  html: `<p style="margin:0 0 16px;"><a href="${esc(url)}" style="display:inline-block;padding:14px 24px;background:${BRAND_ORANGE};color:${HEADER_BG};font-weight:700;text-decoration:none;border-radius:8px;min-width:44px;">${esc(label)}</a></p>`,
  text: `${label}: ${url}`,
});
const linkLine = (url: string): Block => ({
  html: `<p dir="ltr" style="margin:0 0 16px;font-size:13px;word-break:break-all;"><a href="${esc(url)}" style="color:${C.link};">${esc(url)}</a></p>`,
  text: url,
});

/** Label and value rows (the order's lines and totals). Values are shown as given; `strong` makes the last row bold. */
const rowsTable = (rows: { label: string; value: string; strong?: boolean }[]): Block => ({
  html: `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 16px;border-top:1px solid ${C.border};">${rows
    .map(
      (r) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid ${C.border};font-size:15px;${r.strong ? "font-weight:700;" : ""}">${esc(r.label)}</td><td dir="ltr" style="padding:8px 0;border-bottom:1px solid ${C.border};font-size:15px;white-space:nowrap;text-align:${"end"};${r.strong ? "font-weight:700;" : ""}">${esc(r.value)}</td></tr>`,
    )
    .join("")}</table>`,
  text: rows.map((r) => `${r.label}: ${r.value}`).join("\n"),
});

/**
 * Renders a template to subject, HTML and plain text, in one language. Pure: no I/O. The payload is validated, all
 * text comes from the `Email` messages (brand name interpolated from the brand config) and every value is escaped.
 */
export async function renderEmail<T extends EmailTemplate>(
  template: T,
  locale: Locale,
  rawPayload: unknown,
): Promise<RenderedEmail> {
  const payload = emailPayloads[template].parse(rawPayload) as EmailPayload<T>;
  const vars = brandVars(locale);
  const m = interpolateBrand(await loadEmailMessages(locale), vars);
  let subject: string;
  let title: string;
  let blocks: Block[];

  switch (template) {
    case "verify-code": {
      const p = payload as EmailPayload<"verify-code">;
      subject = m.verifyCode.subject;
      title = m.verifyCode.heading;
      blocks = [
        heading(m.verifyCode.heading),
        paragraph(m.verifyCode.intro),
        codeBlock(p.code),
        muted(fill(m.verifyCode.expires, { minutes: p.expiresMinutes })),
        muted(m.verifyCode.ignore),
      ];
      break;
    }
    case "reset-password": {
      const p = payload as EmailPayload<"reset-password">;
      subject = m.resetPassword.subject;
      title = m.resetPassword.heading;
      blocks = [
        heading(m.resetPassword.heading),
        paragraph(m.resetPassword.intro),
        button(m.resetPassword.button, p.url),
        muted(m.resetPassword.fallback),
        linkLine(p.url),
        muted(fill(m.resetPassword.expires, { minutes: p.expiresMinutes })),
        muted(m.resetPassword.ignore),
      ];
      break;
    }
    case "account-exists": {
      subject = m.accountExists.subject;
      title = m.accountExists.heading;
      blocks = [
        heading(m.accountExists.heading),
        paragraph(m.accountExists.intro),
        paragraph(m.accountExists.action),
        muted(m.accountExists.ignore),
      ];
      break;
    }
    case "password-changed": {
      const p = payload as EmailPayload<"password-changed">;
      const viaReset = p.method === "reset";
      subject = m.passwordChanged.subject;
      title = m.passwordChanged.heading;
      blocks = [
        heading(m.passwordChanged.heading),
        paragraph(m.passwordChanged.intro),
        ...(p.device
          ? [
              paragraph(
                fill(m.passwordChanged.device, { device: describeDevice(p.device, m.devices) }),
              ),
            ]
          : []),
        // A reset by link signs EVERY device out (nobody is left signed in); a change from the account keeps this one.
        paragraph(viaReset ? m.passwordChanged.allSignedOut : m.passwordChanged.othersSignedOut),
        paragraph(viaReset ? m.passwordChanged.wasntYouReset : m.passwordChanged.wasntYou),
        button(m.passwordChanged.button, p.resetUrl),
        muted(m.passwordChanged.fallback),
        linkLine(p.resetUrl),
        muted(m.passwordChanged.itWasYou),
      ];
      break;
    }
    case "email-change-code": {
      const p = payload as EmailPayload<"email-change-code">;
      subject = m.emailChangeCode.subject;
      title = m.emailChangeCode.heading;
      blocks = [
        heading(m.emailChangeCode.heading),
        paragraph(m.emailChangeCode.intro),
        codeBlock(p.code),
        muted(fill(m.emailChangeCode.expires, { minutes: p.expiresMinutes })),
        muted(m.emailChangeCode.ignore),
      ];
      break;
    }
    case "email-change-notice": {
      const p = payload as EmailPayload<"email-change-notice">;
      subject = m.emailChangeNotice.subject;
      title = m.emailChangeNotice.heading;
      blocks = [
        heading(m.emailChangeNotice.heading),
        paragraph(fill(m.emailChangeNotice.intro, { address: ltr(p.newEmailMasked) })),
        ...(p.device
          ? [
              paragraph(
                fill(m.emailChangeNotice.device, { device: describeDevice(p.device, m.devices) }),
              ),
            ]
          : []),
        paragraph(m.emailChangeNotice.wasntYou),
        button(m.emailChangeNotice.button, p.cancelUrl),
        muted(m.emailChangeNotice.fallback),
        linkLine(p.cancelUrl),
        muted(fill(m.emailChangeNotice.expires, { minutes: p.expiresMinutes })),
        muted(m.emailChangeNotice.itWasYou),
      ];
      break;
    }
    case "email-changed": {
      const p = payload as EmailPayload<"email-changed">;
      subject = m.emailChanged.subject;
      title = m.emailChanged.heading;
      blocks = [
        heading(m.emailChanged.heading),
        paragraph(fill(m.emailChanged.intro, { address: ltr(p.newEmailMasked) })),
        paragraph(m.emailChanged.othersSignedOut),
        // With a revert link (ADR 0027) the undo comes first and support second; a row queued before the revert existed
        // has no link and keeps the original wording.
        ...(p.revertUrl
          ? [
              paragraph(fill(m.emailChanged.revert, { days: p.revertDays ?? 7 })),
              button(m.emailChanged.revertButton, p.revertUrl),
              muted(m.emailChanged.fallback),
              linkLine(p.revertUrl),
              paragraph(m.emailChanged.revertHelp),
              linkLine(p.contactUrl),
            ]
          : [
              paragraph(m.emailChanged.wasntYou),
              button(m.emailChanged.button, p.contactUrl),
              muted(m.emailChanged.fallback),
              linkLine(p.contactUrl),
            ]),
        muted(m.emailChanged.itWasYou),
      ];
      break;
    }
    case "email-reverted": {
      subject = m.emailReverted.subject;
      title = m.emailReverted.heading;
      blocks = [
        heading(m.emailReverted.heading),
        paragraph(m.emailReverted.intro),
        paragraph(m.emailReverted.allSignedOut),
        paragraph(m.emailReverted.resetNext),
        muted(m.emailReverted.wasntYou),
      ];
      break;
    }
    case "email-revert-released": {
      subject = m.emailRevertReleased.subject;
      title = m.emailRevertReleased.heading;
      blocks = [
        heading(m.emailRevertReleased.heading),
        paragraph(m.emailRevertReleased.intro),
        muted(m.emailRevertReleased.ignore),
      ];
      break;
    }
    case "email-change-taken": {
      subject = m.emailChangeTaken.subject;
      title = m.emailChangeTaken.heading;
      blocks = [
        heading(m.emailChangeTaken.heading),
        paragraph(m.emailChangeTaken.intro),
        paragraph(m.emailChangeTaken.action),
        muted(m.emailChangeTaken.ignore),
      ];
      break;
    }
    case "order-placed": {
      const p = payload as EmailPayload<"order-placed">;
      const money = (n: number) => formatPrice(n, locale);
      subject = fill(m.orderPlaced.subject, { number: p.number });
      title = m.orderPlaced.heading;
      blocks = [
        heading(m.orderPlaced.heading),
        paragraph(fill(m.orderPlaced.intro, { number: p.number })),
        rowsTable(
          p.lines.map((l) => ({
            label: fill(m.orderPlaced.line, { title: l.title, quantity: l.quantity }),
            value: money(l.lineTotal),
          })),
        ),
        rowsTable([
          { label: m.orderPlaced.subtotal, value: money(p.subtotal) },
          ...(p.discount > 0
            ? [{ label: m.orderPlaced.discount, value: `-${money(p.discount)}` }]
            : []),
          {
            label: m.orderPlaced.delivery,
            value: p.shippingWaived ? m.orderPlaced.deliveryFree : money(p.shippingFee),
          },
          { label: m.orderPlaced.total, value: money(p.total), strong: true },
        ]),
        paragraph(
          {
            CARD: m.orderPlaced.paymentCard,
            TRANSFER: m.orderPlaced.paymentTransfer,
            COD: m.orderPlaced.payment,
          }[p.paymentMethod],
        ),
        paragraph(
          `${m.orderPlaced.deliverTo} ${[
            p.recipient,
            ...formatAddressLines(p.address, locale, {
              floor: m.orderPlaced.floorWord,
              apartment: m.orderPlaced.apartmentWord,
              landmark: m.orderPlaced.landmarkWord,
            }),
          ].join(", ")}`,
        ),
        muted(fill(m.orderPlaced.eta, { min: p.etaMinDays, max: p.etaMaxDays })),
        button(m.orderPlaced.button, p.orderUrl),
        muted(m.orderPlaced.fallback),
        linkLine(p.orderUrl),
        muted(m.orderPlaced.help),
      ];
      break;
    }
    case "order-cancelled": {
      const p = payload as EmailPayload<"order-cancelled">;
      subject = fill(m.orderCancelled.subject, { number: p.number });
      title = m.orderCancelled.heading;
      blocks = [
        heading(m.orderCancelled.heading),
        paragraph(
          fill(
            {
              customer: m.orderCancelled.byYou,
              unpaid: m.orderCancelled.unpaid,
              unavailable: m.orderCancelled.unavailable,
              late_payment: m.orderCancelled.latePayment,
              store: m.orderCancelled.byStore,
            }[p.reason],
            { number: p.number },
          ),
        ),
        paragraph(
          p.refundDue
            ? fill(m.orderCancelled.refundNote, { days: REFUND_DAYS })
            : p.reason === "unpaid"
              ? m.orderCancelled.unpaidNote
              : p.paymentMethod !== "COD"
                ? m.orderCancelled.cardNote
                : m.orderCancelled.codNote,
        ),
        button(m.orderCancelled.button, p.orderUrl),
        muted(m.orderCancelled.fallback),
        linkLine(p.orderUrl),
        muted(m.orderCancelled.help),
      ];
      break;
    }
    case "order-shipped": {
      const p = payload as EmailPayload<"order-shipped">;
      const t = m.orderShipped;
      subject = fill(t.subject, { number: p.number });
      title = t.heading;
      blocks = [
        heading(t.heading),
        paragraph(fill(t.body, { number: p.number })),
        paragraph(
          p.etaMinDays === p.etaMaxDays
            ? fill(t.etaSame, { max: p.etaMaxDays })
            : fill(t.eta, { min: p.etaMinDays, max: p.etaMaxDays }),
        ),
        ...(p.carrier || p.trackingNumber
          ? [
              rowsTable([
                ...(p.carrier ? [{ label: t.carrier, value: p.carrier }] : []),
                ...(p.trackingNumber ? [{ label: t.tracking, value: p.trackingNumber }] : []),
              ]),
            ]
          : []),
        button(t.button, p.orderUrl),
        muted(t.fallback),
        linkLine(p.orderUrl),
      ];
      break;
    }
    case "contact-received": {
      const p = payload as EmailPayload<"contact-received">;
      subject = fill(m.contactReceived.subject, { number: p.number });
      title = m.contactReceived.heading;
      blocks = [
        heading(m.contactReceived.heading),
        paragraph(fill(m.contactReceived.body, { name: p.name, number: p.number })),
        muted(m.contactReceived.reply),
      ];
      break;
    }
    case "contact-notify": {
      const p = payload as EmailPayload<"contact-notify">;
      subject = fill(m.contactNotify.subject, { number: p.number, topic: p.topic });
      title = m.contactNotify.heading;
      blocks = [
        heading(m.contactNotify.heading),
        rowsTable([
          { label: m.contactNotify.from, value: p.name },
          { label: m.contactNotify.email, value: p.email },
        ]),
        ...p.body.split(/\n{2,}/).map((part) => paragraph(part)),
        button(m.contactNotify.button, p.adminUrl),
      ];
      break;
    }
    case "newsletter-confirm": {
      const p = payload as EmailPayload<"newsletter-confirm">;
      const t = m.newsletterConfirm;
      subject = t.subject;
      title = t.heading;
      blocks = [
        heading(t.heading),
        paragraph(t.body),
        button(t.button, p.confirmUrl),
        muted(t.fallback),
        linkLine(p.confirmUrl),
        muted(t.ignore),
      ];
      break;
    }
    case "legal-notice": {
      const p = payload as EmailPayload<"legal-notice">;
      const t = m.legalNotice;
      const document = t.documents[p.document];
      subject = fill(t.subject, { document });
      title = t.heading;
      blocks = [
        heading(t.heading),
        paragraph(fill(t.body, { document, date: p.effectiveOn })),
        paragraph(p.summary),
        paragraph(t.next),
        button(t.button, p.url),
        muted(t.fallback),
        linkLine(p.url),
      ];
      break;
    }
    case "low-stock": {
      const p = payload as EmailPayload<"low-stock">;
      subject = fill(m.lowStock.subject, { count: p.items.length });
      title = m.lowStock.heading;
      blocks = [
        heading(m.lowStock.heading),
        rowsTable(p.items.map((i) => ({ label: i.title, value: String(i.available) }))),
        button(m.lowStock.button, p.adminUrl),
      ];
      break;
    }
    case "return-update": {
      const p = payload as EmailPayload<"return-update">;
      const values = { number: p.returnNumber, order: p.orderNumber };
      const text = m.returnUpdate[p.status];
      subject = fill(text.subject, values);
      title = text.heading;
      blocks = [
        heading(text.heading),
        paragraph(fill(text.body, values)),
        ...(p.note ? [paragraph(fill(m.returnUpdate.note, { note: p.note }))] : []),
        button(m.returnUpdate.button, p.orderUrl),
        muted(m.returnUpdate.fallback),
        linkLine(p.orderUrl),
      ];
      break;
    }
    case "refund-sent": {
      const p = payload as EmailPayload<"refund-sent">;
      subject = fill(m.refundSent.subject, { order: p.orderNumber });
      title = m.refundSent.heading;
      blocks = [
        heading(m.refundSent.heading),
        paragraph(fill(m.refundSent.body, { order: p.orderNumber })),
        rowsTable([
          { label: m.refundSent.amount, value: formatPrice(p.amount, locale), strong: true },
          { label: m.refundSent.method, value: m.refundSent.methods[p.method] },
          { label: m.refundSent.reference, value: p.reference },
        ]),
        muted(m.refundSent.timing),
        button(m.refundSent.button, p.orderUrl),
        muted(m.refundSent.fallback),
        linkLine(p.orderUrl),
      ];
      break;
    }
    case "transfer-waiting": {
      const p = payload as EmailPayload<"transfer-waiting">;
      const t = m.transferWaiting;
      subject = fill(t.subject, { number: p.number });
      title = t.heading;
      blocks = [
        heading(t.heading),
        paragraph(fill(t.intro, { number: p.number, amount: formatPrice(p.total, locale) })),
        ...p.note
          .split("\n")
          .filter((line) => line.trim())
          .map((line) => paragraph(line)),
        muted(fill(t.until, { date: p.payBefore })),
        button(t.button, p.orderUrl),
        muted(t.fallback),
        linkLine(p.orderUrl),
      ];
      break;
    }
    case "codes-ready": {
      const p = payload as EmailPayload<"codes-ready">;
      const t = m.codesReady;
      subject = fill(t.subject, { number: p.number });
      title = t.heading;
      blocks = [
        heading(t.heading),
        paragraph(fill(t.intro, { number: p.number })),
        rowsTable([
          ...p.lines.map((l) => ({ label: l.title, value: `× ${l.quantity}` })),
          { label: t.total, value: formatPrice(p.total, locale), strong: true },
        ]),
        paragraph(t.video),
        button(t.button, p.orderUrl),
        muted(t.fallback),
        linkLine(p.orderUrl),
        muted(t.warning),
      ];
      break;
    }
    case "codes-checking": {
      const p = payload as EmailPayload<"codes-checking">;
      const t = m.codesChecking;
      subject = fill(t.subject, { number: p.number });
      title = t.heading;
      blocks = [
        heading(t.heading),
        paragraph(t.body),
        button(t.button, p.orderUrl),
        muted(t.fallback),
        linkLine(p.orderUrl),
      ];
      break;
    }
    case "code-problem": {
      const p = payload as EmailPayload<"code-problem">;
      const t = m.codeProblem;
      const text = t[p.status];
      const wantsVideo = p.status === "waiting" || p.status === "received_no_video";
      subject = fill(text.subject, { number: p.problemNumber });
      title = text.heading;
      blocks = [
        heading(text.heading),
        paragraph(
          fill(text.body, {
            amount: p.amount ? formatPrice(p.amount, locale) : "",
            days: REFUND_DAYS,
          }),
        ),
        ...(p.note ? [paragraph(fill(t.note, { note: p.note }))] : []),
        ...(wantsVideo && p.mailbox
          ? [paragraph(fill(t.mail, { mailbox: p.mailbox, number: p.problemNumber }))]
          : []),
        muted(fill(t.intro, { number: p.problemNumber, product: p.product, order: p.orderNumber })),
        button(t.button, p.orderUrl),
        muted(t.fallback),
        linkLine(p.orderUrl),
      ];
      break;
    }
    case "attack-notify": {
      const p = payload as EmailPayload<"attack-notify">;
      const t = m.attackNotify;
      subject = t[p.kind].subject;
      title = t[p.kind].heading;
      blocks = [
        heading(t[p.kind].heading),
        paragraph(t[p.kind].body),
        paragraph(t[p.kind].todo),
        button(t[p.kind].button, p.adminUrl),
      ];
      break;
    }
    case "code-problem-notify": {
      const p = payload as EmailPayload<"code-problem-notify">;
      const t = m.codeProblemNotify;
      subject = fill(t.subject, { number: p.problemNumber, product: p.product });
      title = t.heading;
      blocks = [
        heading(t.heading),
        rowsTable([
          { label: t.product, value: p.product },
          { label: t.reason, value: t.reasons[p.reason] },
          { label: t.order, value: String(p.orderNumber) },
          { label: t.from, value: p.name },
          { label: t.email, value: p.email },
          { label: t.video, value: p.videoUrl ?? t.noVideo },
        ]),
        paragraph(p.details),
        button(t.button, p.adminUrl),
      ];
      break;
    }
    case "question-notify": {
      const p = payload as EmailPayload<"question-notify">;
      const t = m.questionNotify;
      subject = fill(t.subject, { product: p.product });
      title = t.heading;
      blocks = [
        heading(t.heading),
        muted(p.product),
        paragraph(p.question),
        button(t.button, p.adminUrl),
      ];
      break;
    }
    case "question-answered": {
      const p = payload as EmailPayload<"question-answered">;
      const t = m.questionAnswered;
      subject = fill(t.subject, { product: p.product });
      title = t.heading;
      blocks = [
        heading(t.heading),
        muted(fill(t.asked, { question: p.question })),
        ...p.answer
          .split("\n")
          .filter((line) => line.trim())
          .map((line) => paragraph(line)),
        button(t.button, p.productUrl),
        muted(t.fallback),
        linkLine(p.productUrl),
      ];
      break;
    }
    case "back-in-stock": {
      const p = payload as EmailPayload<"back-in-stock">;
      subject = fill(m.backInStock.subject, { title: p.productTitle });
      title = m.backInStock.heading;
      blocks = [
        heading(m.backInStock.heading),
        paragraph(m.backInStock.intro),
        paragraph(fill(m.backInStock.product, { title: p.productTitle })),
        muted(m.backInStock.note),
        button(m.backInStock.button, p.productUrl),
        muted(m.backInStock.fallback),
        linkLine(p.productUrl),
        muted(m.backInStock.once),
        muted(m.backInStock.manage),
        linkLine(p.alertsUrl),
      ];
      break;
    }
    case "account-deleted": {
      subject = m.accountDeleted.subject;
      title = m.accountDeleted.heading;
      blocks = [
        heading(m.accountDeleted.heading),
        paragraph(m.accountDeleted.body),
        paragraph(m.accountDeleted.kept),
        muted(m.accountDeleted.notYou),
      ];
      break;
    }
    case "test": {
      subject = m.test.subject;
      title = m.test.heading;
      blocks = [heading(m.test.heading), paragraph(m.test.body)];
      break;
    }
    default:
      throw new Error(`Unknown email template: ${String(template)}`);
  }

  const footer = `${m.common.footer} ${m.common.automatic}`;
  return {
    subject,
    html: layout(locale, vars.brand, title, blocks, footer),
    text: [...blocks.map((b) => b.text), "", footer].join("\n"),
  };
}
