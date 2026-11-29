import { readFile } from "node:fs/promises";
import type { BrowserContext } from "@playwright/test";
import { AUTH_STATE_FILE } from "./e2e-env";
import { seedGuestCart } from "./cart-fixtures";
import { addPendingVerification } from "./pending-cookie";
import { FILLED_CART_PAGE, SIGNED_IN_PAGES, VERIFY_PAGE } from "./viewports";

/** Gives a context what a page in the matrices needs: the pending-verification cookie, or a signed-in session. */
export async function preparePage(
  context: BrowserContext,
  baseURL: string,
  path: string,
): Promise<void> {
  if (path === VERIFY_PAGE) await addPendingVerification(context, baseURL);
  // A cart page with every kind of line on it (ok, reduced with a price note, bundle, out of stock), as a guest.
  if (path === FILLED_CART_PAGE) {
    await seedGuestCart(context, baseURL, [
      { slug: "nvidia-geforce-rtx-5080-founders-edition-16gb", quantity: 10, seenPrice: 1 },
      { slug: "budget-gaming-pc-ryzen-5-5600-rtx-4060", quantity: 1, seenPrice: "current" },
      { slug: "asus-dual-geforce-rtx-4060-oc-edition-8gb", quantity: 2 },
      { slug: "intel-arc-b580-limited-edition-12gb", quantity: 1 },
    ]);
  }
  if ((SIGNED_IN_PAGES as readonly string[]).includes(path.split("?")[0]!)) {
    const state = JSON.parse(await readFile(AUTH_STATE_FILE, "utf8")) as {
      cookies: Parameters<BrowserContext["addCookies"]>[0];
    };
    await context.addCookies(state.cookies);
  }
}
