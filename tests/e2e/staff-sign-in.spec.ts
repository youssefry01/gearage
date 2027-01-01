import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";
import { codeNow, enterPassword, signInAsStaff } from "./staff-ui";

// The rules are in tests/db/staff.db.test.ts (ADR 0068); here is the way back in for someone without their phone.
test("without the phone: in with a recovery code, then a new phone and new codes", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const codes: string[] = [];
  const email = await signInAsStaff(page, "staff", codes);
  expect(codes).toHaveLength(8);
  await page.getByTestId("logout").click();
  await expect(page).not.toHaveURL(/\/admin/);

  await enterPassword(page, email);
  const form = page.getByTestId("staff-verify");
  await whenHydrated(form.getByRole("button"));
  await page.getByText("Can’t get a code?").click();
  await expect(form).toContainText("Type one of your recovery codes in the same box.");
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await form.getByLabel("Code", { exact: true }).fill(codes[0]!);
  await form.getByRole("button").click();

  await expect(page).toHaveURL(/\/admin\/sign-in/);
  const left = page.getByTestId("codes-left");
  await expect(left).toHaveText("7 recovery codes left");
  const start = page.getByRole("button", { name: "Set up a new phone" });
  await whenHydrated(start);
  await start.click();
  const phone = page.getByTestId("new-phone");
  await phone.getByText("Can’t scan it?").click();
  const secret = (await phone.getByTestId("staff-secret").innerText()).trim();
  const confirm = phone.getByRole("button", { name: "Use this phone" });
  await phone.getByLabel("Code from the new phone").fill(codeNow(secret));
  await phone.getByLabel("A code to confirm it’s you").fill(codes[0]!); // already used
  await confirm.click();
  await expect(phone.getByRole("alert")).toContainText("That code isn’t right.");
  await phone.getByLabel("Code from the new phone").fill(codeNow(secret));
  await phone.getByLabel("A code to confirm it’s you").fill(codes[1]!);
  await confirm.click();

  const fresh = page.getByTestId("staff-recovery");
  await expect(fresh.getByRole("listitem")).toHaveCount(8);
  const shown = await fresh.getByRole("listitem").allInnerTexts();
  const saved = page.waitForEvent("download");
  await fresh.getByRole("button", { name: "Save as a file" }).click();
  expect((await readFile(await (await saved).path(), "utf8")).split("\r\n")).toEqual(shown);
  await fresh.getByRole("button", { name: "I saved them" }).click();
  await expect(left).toHaveText("8 recovery codes left");

  const renew = page.getByTestId("renew-codes");
  await renew.getByLabel("A code to confirm it’s you").fill(shown[0]!);
  await renew.getByRole("button", { name: "Get new codes" }).click();
  await expect(fresh.getByRole("listitem").first()).not.toHaveText(shown[0]!);
  await fresh.getByRole("button", { name: "I saved them" }).click();
  await expect(left).toHaveText("8 recovery codes left");
});
