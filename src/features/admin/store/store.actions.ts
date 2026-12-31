"use server";

import { getSession } from "@/server/auth/session";
import { AppError } from "@/lib/errors";
import { z } from "zod";
import { optionalText, requiredText } from "@/domain/admin-input";
import { shippingSettingsSchema } from "@/domain/shipping";
import {
  branchSchema,
  faqSchema,
  legalDraftSchema,
  legalPublishSchema,
  promoSchema,
  zoneSchema,
} from "@/domain/store-content";
import { staffAction } from "@/server/actions/client";
import * as people from "@/server/services/admin-people.service";
import * as store from "@/server/services/admin-store.service";
import * as content from "@/server/services/content.service";
import * as legal from "@/server/services/legal.service";
import { refreshCatalog } from "@/server/services/revalidate";
import * as staff from "@/server/services/staff.service";

const id = z.uuid();
const done = () => {
  refreshCatalog();
  return { ok: true };
};

export const savePromoAction = staffAction("promos")
  .inputSchema(promoSchema)
  .action(async ({ parsedInput, ctx }) => {
    await store.savePromo(parsedInput, ctx.staff.actor);
    return { ok: true };
  });
export const saveZoneAction = staffAction("shipping")
  .inputSchema(zoneSchema)
  .action(async ({ parsedInput, ctx }) => {
    await store.saveZone(parsedInput, ctx.staff.actor);
    return done();
  });
export const saveThresholdAction = staffAction("shipping")
  .inputSchema(shippingSettingsSchema)
  .action(async ({ parsedInput, ctx }) => {
    await store.saveSetting("shipping", parsedInput, ctx.staff.actor);
    return done();
  });
export const saveSettingAction = staffAction("settings")
  .inputSchema(
    z.object({
      name: z.enum([
        "contact",
        "topbar",
        "seller",
        "ordering",
        "search",
        "payments",
        "giftcards",
        "protection",
      ]),
      value: z.unknown(),
    }),
  )
  .action(async ({ parsedInput: i, ctx }) => {
    await store.saveSetting(i.name, i.value, ctx.staff.actor);
    return done();
  });
export const moderateReviewAction = staffAction("reviews")
  .inputSchema(z.object({ id, status: z.enum(["PUBLISHED", "HIDDEN"]) }))
  .action(async ({ parsedInput: i, ctx }) => {
    await people.moderateReview(i.id, i.status, ctx.staff.actor);
    return done();
  });
export const updateMessageAction = staffAction("messages")
  .inputSchema(
    z.object({
      number: z.number().int().positive(),
      status: z.enum(["NEW", "OPEN", "CLOSED"]),
      staffNote: optionalText(2000),
    }),
  )
  .action(async ({ parsedInput: { number, ...change }, ctx }) => {
    await people.updateMessage(number, change, ctx.staff.actor);
    return { ok: true };
  });
export const saveBranchAction = staffAction("content")
  .inputSchema(branchSchema)
  .action(async ({ parsedInput, ctx }) => {
    await content.saveBranch(parsedInput, ctx.staff.actor);
    return done();
  });
export const saveFaqAction = staffAction("content")
  .inputSchema(faqSchema)
  .action(async ({ parsedInput, ctx }) => {
    await content.saveFaq(parsedInput, ctx.staff.actor);
    return done();
  });
export const adoptFaqAction = staffAction("content")
  .inputSchema(z.object({}))
  .action(async ({ ctx }) => {
    await content.adoptDefaultFaq(ctx.staff.actor);
    return done();
  });
export const deleteContentAction = staffAction("content")
  .inputSchema(z.object({ kind: z.enum(["faq", "branch"]), id }))
  .action(async ({ parsedInput: i, ctx }) => {
    await content.deleteContent(i.kind, i.id, ctx.staff.actor);
    return done();
  });
export const saveLegalDraftAction = staffAction("legal")
  .inputSchema(legalDraftSchema)
  .action(async ({ parsedInput, ctx }) => {
    await legal.saveLegalDraft(parsedInput, ctx.staff.actor);
    return { ok: true };
  });
export const publishLegalAction = staffAction("legal")
  .inputSchema(legalPublishSchema)
  .action(async ({ parsedInput: i, ctx }) => {
    await legal.publishLegal(i.type, i.effectiveAt, ctx.staff.actor);
    return done();
  });
export const grantRoleAction = staffAction("staff")
  .inputSchema(z.object({ email: requiredText(254), role: z.enum(["STAFF", "ADMIN"]) }))
  .action(async ({ parsedInput: i, ctx }) =>
    staff.setStaffRole({ email: i.email }, i.role, ctx.staff.actor),
  );
export const changeRoleAction = staffAction("staff")
  .inputSchema(z.object({ id, role: z.enum(["CUSTOMER", "STAFF", "ADMIN"]) }))
  .action(async ({ parsedInput: i, ctx }) =>
    staff.setStaffRole({ id: i.id }, i.role, ctx.staff.actor),
  );
export const handOverAction = staffAction("staff")
  .inputSchema(z.object({ id, code: z.string().trim().min(6, "wrong_code").max(40, "wrong_code") }))
  .action(async ({ parsedInput: i }) => {
    const session = await getSession();
    if (!session) throw new AppError("UNAUTHENTICATED", "Please sign in.");
    await staff.handOverOwnership(session, i.id, i.code);
    return { ok: true };
  });
export const resetAuthenticatorAction = staffAction("staff")
  .inputSchema(z.object({ id }))
  .action(async ({ parsedInput: i, ctx }) => {
    await staff.resetAuthenticator(i.id, ctx.staff.actor);
    return { ok: true };
  });
