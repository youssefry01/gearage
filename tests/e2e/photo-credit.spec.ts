import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";

/** Open licences ask for the photographer, the source and the licence next to the picture (docs/ASSETS.md). */
for (const locale of ["en", "ar"] as const)
  test(`${locale}: a real photo names its maker on the page and in the full-screen view`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/p/noctua-nh-d15-dual-tower-cpu-cooler`);
    const image = page.getByTestId("gallery-main");
    await expect(image).toHaveAttribute("src", /photo\.webp/);
    await expect
      .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(300);
    const credit = page.getByTestId("photo-credit");
    await expect(credit).toContainText("Kaleb Kloppe");
    await expect(credit.getByRole("link", { name: "Kaleb Kloppe" })).toHaveAttribute(
      "href",
      /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/,
    );
    await expect(credit.getByRole("link", { name: "CC BY 2.0" })).toHaveAttribute(
      "href",
      "https://creativecommons.org/licenses/by/2.0",
    );
    const enlarge = page.getByRole("button", { name: locale === "en" ? "Enlarge image" : /تكبير/ });
    await whenHydrated(enlarge);
    await enlarge.click();
    const viewer = page.getByRole("dialog");
    await expect(viewer.getByTestId("photo-credit")).toContainText("Kaleb Kloppe");
    const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });

test("a drawn placeholder credits nobody", async ({ page }) => {
  await page.goto("/en/p/nvidia-geforce-rtx-5080-founders-edition-16gb");
  await expect(page.getByTestId("gallery-main")).toBeVisible();
  await expect(page.getByTestId("photo-credit")).toHaveCount(0);
});
