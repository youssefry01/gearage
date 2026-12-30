"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { PaymentMethod } from "@/domain/payment-settings";
import { ConfirmButton, StatusLine } from "../ui/controls";
import { Check, Input, Select, Textarea } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
import {
  addNoteAction,
  advanceOrderAction,
  cancelOrderAction,
  confirmTransferAction,
  decideReturnAction,
  deliverCodesAction,
  receiveReturnAction,
  recordRefundAction,
  refuseParcelAction,
  saveSerialsAction,
  saveTrackingAction,
} from "./orders.actions";

const read = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  return (name: string) => String(data.get(name) ?? "");
};
type Step = "CONFIRMED" | "PACKED" | "SHIPPED" | "DELIVERED";

/** The one thing to do next is one big button; what can go wrong sits under it. */
export function OrderSteps({
  orderNumber,
  forward,
  canCancel,
  canRefuse,
  codAmount,
  tracking,
}: {
  orderNumber: number;
  forward: Step | null;
  canCancel: boolean;
  canRefuse: boolean;
  codAmount: string | null;
  tracking: { carrier: string; number: string };
}) {
  const t = useTranslations("Admin.order");
  const [cancelling, setCancelling] = useState(false);
  const options = { success: t("updated") };
  const advance = useAdminAction(advanceOrderAction, options);
  const track = useAdminAction(saveTrackingAction, options);
  const cancel = useAdminAction(cancelOrderAction, {
    ...options,
    onSuccess: () => setCancelling(false),
  });
  const refuse = useAdminAction(refuseParcelAction, options);
  const busy = advance.pending || track.pending || cancel.pending || refuse.pending;
  const trackingFields = (
    <div className="grid gap-3 sm:grid-cols-2">
      <Input label={t("carrier")} name="carrier" defaultValue={tracking.carrier} maxLength={80} />
      <Input
        label={t("tracking")}
        name="number"
        defaultValue={tracking.number}
        dir="ltr"
        maxLength={80}
      />
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      {forward === "SHIPPED" ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            const f = read(e);
            advance.run({
              orderNumber,
              to: "SHIPPED",
              tracking: { carrier: f("carrier"), number: f("number") },
            });
          }}
        >
          {trackingFields}
          <p className="text-small text-muted-foreground">{t("shippedNote")}</p>
          <Button type="submit" disabled={busy} data-testid="order-advance">
            {t("to.SHIPPED")}
          </Button>
        </form>
      ) : forward ? (
        <>
          {forward === "DELIVERED" && codAmount ? (
            <p className="text-small text-muted-foreground">
              {t("codDelivered", { amount: codAmount })}
            </p>
          ) : null}
          <Button
            disabled={busy}
            onClick={() => advance.run({ orderNumber, to: forward })}
            data-testid="order-advance"
          >
            {t(`to.${forward}`)}
          </Button>
        </>
      ) : null}
      {canRefuse ? (
        <>
          <form
            className="border-border flex flex-col gap-3 border-t pt-4"
            onSubmit={(e) => {
              const f = read(e);
              track.run({ orderNumber, tracking: { carrier: f("carrier"), number: f("number") } });
            }}
          >
            {trackingFields}
            <Button type="submit" variant="secondary" disabled={busy}>
              {t("saveTracking")}
            </Button>
          </form>
          <ConfirmButton
            testId="order-refused"
            question={t("refusedQuestion")}
            confirm={t("refused")}
            disabled={busy}
            onConfirm={() => refuse.run({ orderNumber })}
          >
            {t("refused")}
          </ConfirmButton>
        </>
      ) : null}
      {canCancel ? (
        cancelling ? (
          <form
            className="border-border flex flex-col gap-3 border-t pt-4"
            onSubmit={(e) => cancel.run({ orderNumber, reason: read(e)("reason") })}
          >
            <p className="text-small">{t("cancelQuestion")}</p>
            <Input
              label={t("cancelReason")}
              name="reason"
              maxLength={300}
              autoFocus
              required
              error={cancel.fields.reason}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy} data-testid="admin-cancel-confirm">
                {t("cancel")}
              </Button>
              <KeepButton onClick={() => setCancelling(false)} />
            </div>
          </form>
        ) : (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => setCancelling(true)}
            data-testid="admin-cancel"
          >
            {t("cancel")}
          </Button>
        )
      ) : null}
      <StatusLine message={advance.message ?? track.message ?? cancel.message ?? refuse.message} />
    </div>
  );
}
function KeepButton({ onClick }: { onClick: () => void }) {
  const t = useTranslations("Admin.common");
  return (
    <Button variant="ghost" onClick={onClick}>
      {t("keep")}
    </Button>
  );
}

export function NoteForm({ orderNumber }: { orderNumber: number }) {
  const t = useTranslations("Admin.order");
  const [key, setKey] = useState(0);
  const { run, pending, message, fields } = useAdminAction(addNoteAction, {
    onSuccess: () => setKey((k) => k + 1),
  });
  return (
    <form
      key={key}
      className="flex flex-col gap-3"
      onSubmit={(e) => run({ orderNumber, body: read(e)("body") })}
    >
      <Textarea
        label={t("noteLabel")}
        name="body"
        rows={2}
        maxLength={2000}
        required
        error={fields.body}
      />
      <Button type="submit" variant="secondary" disabled={pending} className="self-start">
        {t("addNote")}
      </Button>
      {message?.tone === "bad" ? <StatusLine message={message} /> : null}
    </form>
  );
}

export function ReturnActions({
  returnNumber,
  status,
  restockDefault,
}: {
  returnNumber: number;
  status: "REQUESTED" | "APPROVED";
  restockDefault: boolean;
}) {
  const t = useTranslations("Admin.returns");
  const decide = useAdminAction(decideReturnAction, { success: t("updated") });
  const receive = useAdminAction(receiveReturnAction, { success: t("updated") });
  const [note, setNote] = useState("");
  const [restock, setRestock] = useState(restockDefault);
  return (
    <div className="flex flex-col gap-3">
      {status === "REQUESTED" ? (
        <>
          <Textarea
            label={t("note")}
            rows={2}
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            error={decide.fields.note}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={decide.pending}
              onClick={() => decide.run({ returnNumber, decision: "approve", note })}
              data-testid="return-approve"
            >
              {t("approve")}
            </Button>
            <Button
              variant="secondary"
              disabled={decide.pending}
              onClick={() => decide.run({ returnNumber, decision: "reject", note })}
              data-testid="return-reject"
            >
              {t("reject")}
            </Button>
          </div>
        </>
      ) : (
        <>
          <Check
            label={t("restock")}
            checked={restock}
            onChange={(e) => setRestock(e.target.checked)}
          />
          <Button
            className="self-start"
            disabled={receive.pending}
            onClick={() => receive.run({ returnNumber, restock })}
            data-testid="return-receive"
          >
            {t("receive")}
          </Button>
        </>
      )}
      <StatusLine message={decide.message ?? receive.message} />
    </div>
  );
}

export function RefundForm({
  orderNumber,
  owed,
  reference,
  returns,
  method,
}: {
  orderNumber: number;
  owed: string;
  /** Known already when the gateway reported the refund. */
  reference: string;
  returns: readonly number[];
  method: PaymentMethod;
}) {
  const t = useTranslations("Admin.order");
  const { run, pending, message, fields } = useAdminAction(recordRefundAction, {
    success: t("refundSaved"),
  });
  return (
    <form
      className="flex flex-col gap-3"
      data-testid="refund-form"
      onSubmit={(e) => {
        const f = read(e);
        run({
          orderNumber,
          returnNumber: f("return") ? Number(f("return")) : null,
          amount: f("amount"),
          method: f("method") as "CASH",
          reference: f("reference"),
        });
      }}
    >
      <p className="text-small text-muted-foreground">{t("refundBody")}</p>
      {method === "CARD" && !reference ? (
        <p className="text-small text-muted-foreground">{t("refundAuto")}</p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label={t("amount")}
          name="amount"
          defaultValue={owed}
          inputMode="decimal"
          dir="ltr"
          required
          error={fields.amount}
        />
        <Select
          label={t("refundMethod")}
          name="method"
          defaultValue={method === "CARD" ? "CARD_REVERSAL" : "BANK_TRANSFER"}
        >
          {(["CARD_REVERSAL", "BANK_TRANSFER", "MOBILE_WALLET", "CASH"] as const).map((m) => (
            <option key={m} value={m}>
              {t(`refundMethods.${m}`)}
            </option>
          ))}
        </Select>
        <Input
          label={t("reference")}
          name="reference"
          defaultValue={reference}
          dir="ltr"
          maxLength={100}
          required
          error={fields.reference}
        />
        <Select label={t("forReturn")} name="return" defaultValue={returns[0] ?? ""}>
          <option value="">{t("wholeOrder")}</option>
          {returns.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </Select>
      </div>
      <Button type="submit" disabled={pending} className="self-start">
        {t("recordRefund")}
      </Button>
      <StatusLine message={message} />
    </form>
  );
}

/** Serial numbers of one part, scanned or typed one per line. Closed when they are complete, so the page stays short. */
export function SerialsForm({
  orderNumber,
  componentId,
  units,
  serials,
  title,
}: {
  orderNumber: number;
  componentId: string;
  units: number;
  serials: readonly string[];
  title: string;
}) {
  const t = useTranslations("Admin.order");
  const { run, pending, message, fields } = useAdminAction(saveSerialsAction, {
    success: t("updated"),
  });
  return (
    <details data-testid="serials">
      <summary className="text-small hover:text-link min-h-11 content-center">
        {t("serials", { done: serials.length, units })}
        <span className="sr-only">: {title}</span>
      </summary>
      <form
        className="flex flex-col gap-3 pb-2"
        onSubmit={(e) => run({ orderNumber, componentId, serials: read(e)("serials") })}
      >
        <Textarea
          label={t("serialsLabel")}
          hint={t("serialsHint")}
          name="serials"
          dir="ltr"
          rows={Math.min(Math.max(units, 2), 8)}
          defaultValue={serials.join("\n")}
          error={fields.serials}
        />
        <Button type="submit" variant="secondary" disabled={pending} className="self-start">
          {t("serialsSave")}
        </Button>
        <StatusLine message={message} />
      </form>
    </details>
  );
}

/** The money of a transfer is in the account: write down its reference and the order goes on by itself. */
export function TransferForm({
  orderNumber,
  amount,
  digital,
}: {
  orderNumber: number;
  /** Ready to show. */
  amount: string;
  digital: boolean;
}) {
  const t = useTranslations("Admin.order");
  const { run, pending, message, fields } = useAdminAction(confirmTransferAction, {
    success: t("updated"),
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      data-testid="transfer-form"
      onSubmit={(e) => run({ orderNumber, reference: read(e)("reference") })}
    >
      <p className="text-small">{t("transferCheck", { amount })}</p>
      <Input
        label={t("transferReference")}
        hint={t("transferReferenceHint")}
        name="reference"
        dir="ltr"
        maxLength={100}
        error={fields.reference}
      />
      <Button type="submit" disabled={pending} data-testid="transfer-confirm">
        {t(digital ? "transferPaidCodes" : "transferPaid")}
      </Button>
      <StatusLine message={message} />
    </form>
  );
}

/** A paid order of gift cards that waited for a look. */
export function DeliverCodes({ orderNumber }: { orderNumber: number }) {
  const t = useTranslations("Admin.order");
  const { run, pending, message } = useAdminAction(deliverCodesAction, { success: t("updated") });
  return (
    <div className="flex flex-col gap-2">
      <p className="text-small">{t("codesWaiting")}</p>
      <Button disabled={pending} onClick={() => run({ orderNumber })} data-testid="deliver-codes">
        {t("deliverCodes")}
      </Button>
      <StatusLine message={message} />
    </div>
  );
}
