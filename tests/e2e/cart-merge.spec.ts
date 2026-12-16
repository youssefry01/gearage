import { expect, test } from "./fixtures";
import { preparePage } from "./page-setup";
import { FILLED_CHECKOUT_PAGE } from "./viewports";

// Signing in with a guest cart (M8a-1b). The browser's cart is merged into the account's by a server action; the priced
// cart the page shows is fetched from the server. A priced-cart request that was sent BEFORE the merge finished came
// back with the pre-merge (empty) cart, and the invalidation after the merge landed on that request while it was still
// in flight, so the page kept the empty answer until a reload. The fix: a signed-in person's cart is not fetched until
// the merge has settled. This test makes the old failure certain instead of rare: the server answers every priced-cart
// request at once, but the answer reaches the page 1.5 s later, so any request sent before the merge is still in flight
// when the merge ends.
test("the priced cart is never the empty pre-merge answer after signing in with a guest cart", async ({
  page,
  context,
  baseURL,
}) => {
  await preparePage(context, baseURL!, FILLED_CHECKOUT_PAGE);
  await page.route(/\/api\/cart\?/, async (route) => {
    const response = await route.fetch();
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.fulfill({ response });
  });
  await page.goto("/en/checkout");
  await expect(page.getByTestId("checkout-items").locator("li")).toHaveCount(2, {
    timeout: 15_000,
  });
});
