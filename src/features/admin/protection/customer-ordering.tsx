"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { StatusLine } from "../ui/controls";
import { useAdminAction } from "../ui/use-admin-action";
import { setCustomerOrderingAction } from "./protection.actions";

/** Stops an account from ordering, or lets it order again. Signing in keeps working. */
export function CustomerOrdering({ userId, stopped }: { userId: string; stopped: string | null }) {
  const t = useTranslations("Admin.customers");
  const { run, pending, message } = useAdminAction(setCustomerOrderingAction);
  return (
    <div className="flex flex-col items-start gap-3" data-testid="customer-ordering">
      <p className="text-small text-muted-foreground">
        {stopped ? t("orderingOff", { date: stopped }) : t("orderingOn")}
      </p>
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() => run({ userId, allowed: stopped !== null })}
      >
        {t(stopped ? "allowOrders" : "blockOrders")}
      </Button>
      <StatusLine message={message} />
    </div>
  );
}
