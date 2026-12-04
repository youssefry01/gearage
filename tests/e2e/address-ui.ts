import { expect, type Page } from "@playwright/test";

/** The English labels of the address form (src/features/account/address-form.tsx). */
const L = {
  label: "Name for this address (optional)",
  phone: "Recipient's mobile number",
  governorate: "Governorate",
  city: "City or district",
  area: "Area or neighborhood",
  street: "Street",
  building: "Building name or number",
  floor: "Floor (optional)",
  apartment: "Apartment (optional)",
} as const;

/** Fills the open address form with a Cairo address (the seeded zones cover it) and saves it. */
export async function fillAndSaveAddress(
  page: Page,
  over: { street?: string } = {},
): Promise<void> {
  await page.getByLabel(L.governorate, { exact: true }).selectOption({ label: "Cairo" });
  await page.getByLabel(L.city, { exact: true }).fill("Nasr City");
  await page.getByLabel(L.area, { exact: true }).fill("Seventh District");
  await page.getByLabel(L.street, { exact: true }).fill(over.street ?? "Abbas El Akkad");
  await page.getByLabel(L.building, { exact: true }).fill("12");
  await page.getByLabel(L.floor, { exact: true }).fill("3");
  await page.getByLabel(L.apartment, { exact: true }).fill("8");
  await page.getByRole("button", { name: "Save address" }).click();
  await expect(page.getByTestId("address-form")).toHaveCount(0);
}
