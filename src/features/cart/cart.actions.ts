"use server";

import { z } from "zod";
import { policies } from "@/domain/rate-limit";
import { authedAction } from "@/server/actions/client";
import * as cart from "@/server/services/cart.service";

/**
 * Cart Server Actions for a SIGNED-IN person (M6a-2, ADR 0031). Every one is an `authedAction`: the session is proved
 * BEFORE any work runs, the owner is that session's user and never an id from the client (so there is no cart or line id
 * to tamper with: a line is addressed by PRODUCT id inside the caller's own cart), and each declares its rate-limit
 * policy (a structure test enforces both). The service adds a per-account budget. A guest's cart never reaches the
 * server except to be priced (GET /api/cart).
 */

const productId = z.uuid();
const quantity = z.number().int().min(1).max(10);
const price = z.number().int().min(0).max(2_147_483_647);

export const addToCartAction = authedAction
  .metadata({ policy: policies.cartWriteIp.name })
  .inputSchema(z.object({ productId, quantity, seenPrice: price.nullable() }).strict())
  .action(async ({ parsedInput, ctx }) => cart.addToCart(ctx.session.user.id, parsedInput));

export const setCartQuantityAction = authedAction
  .metadata({ policy: policies.cartWriteIp.name })
  .inputSchema(z.object({ productId, quantity }).strict())
  .action(async ({ parsedInput, ctx }) =>
    cart.setLineQuantity(ctx.session.user.id, parsedInput.productId, parsedInput.quantity),
  );

export const removeCartLineAction = authedAction
  .metadata({ policy: policies.cartWriteIp.name })
  .inputSchema(z.object({ productId }).strict())
  .action(async ({ parsedInput, ctx }) =>
    cart.removeLine(ctx.session.user.id, parsedInput.productId),
  );

export const acknowledgeCartLineAction = authedAction
  .metadata({ policy: policies.cartWriteIp.name })
  .inputSchema(z.object({ productId }).strict())
  .action(async ({ parsedInput, ctx }) =>
    cart.acknowledgeLine(ctx.session.user.id, parsedInput.productId),
  );

/**
 * The guest lines are validated loosely on purpose: they come from localStorage, which anyone can edit, and one bad line
 * must not stop the rest from merging. The service sanitizes them (ids, quantities, at most 50 lines).
 */
export const mergeGuestCartAction = authedAction
  .metadata({ policy: policies.cartWriteIp.name })
  .inputSchema(
    z
      .object({
        lines: z
          .array(
            z.object({
              productId: z.string().max(40),
              quantity: z.number(),
              seenPrice: z.number().nullable().optional(),
            }),
          )
          .max(100),
      })
      .strict(),
  )
  .action(async ({ parsedInput, ctx }) =>
    cart.mergeGuestCart(
      ctx.session.user.id,
      parsedInput.lines.map((l) => ({ ...l, seenPrice: l.seenPrice ?? null })),
    ),
  );
