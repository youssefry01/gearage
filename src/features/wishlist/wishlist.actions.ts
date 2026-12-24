"use server";

import { policies } from "@/domain/rate-limit";
import { stockAlertToggleSchema, wishlistToggleSchema } from "@/domain/wishlist";
import { authedAction } from "@/server/actions/client";
import * as alerts from "@/server/services/stock-alert.service";
import * as wishlist from "@/server/services/wishlist.service";

/**
 * Wishlist and stock-alert Server Actions (M8a-2b, ADR 0042). Each is an `authedAction`: the session is proved before any
 * work, the owner is the session's account (never a client value), and each declares its rate-limit policy (a structure
 * test enforces both). The services add a per-account write budget of their own.
 */

export const setWishlistAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(wishlistToggleSchema)
  .action(async ({ parsedInput, ctx }) =>
    wishlist.setWishlist(ctx.session.user.id, parsedInput.productId, parsedInput.on),
  );

export const setStockAlertAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(stockAlertToggleSchema)
  .action(async ({ parsedInput, ctx }) =>
    alerts.setStockAlert(
      ctx.session.user.id,
      parsedInput.productId,
      parsedInput.on,
      parsedInput.locale,
    ),
  );
