import { execFileSync } from "node:child_process";
import { expect, test } from "./fixtures";
import { signInAsStaff } from "./staff-ui";

// The rules are in tests/db/staff.db.test.ts (ADR 0064); here is what administrators see of them.
test("the owner is out of reach for other administrators, and everyone sees what a role can do", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const owner = await signInAsStaff(page, "admin");
  execFileSync(
    process.execPath,
    ["node_modules/tsx/dist/cli.mjs", "scripts/ops.ts", "staff", "owner", owner],
    { stdio: "pipe" },
  );
  const office = await browser.newContext({ baseURL });
  const other = await office.newPage();
  const admin = await signInAsStaff(other, "admin");

  await other.goto("/en/admin/staff");
  const protectedRow = other.getByTestId("staff-row").filter({ hasText: owner });
  await expect(protectedRow).toContainText("Owner");
  await expect(protectedRow).toContainText("Nobody else can change or remove this access.");
  await expect(protectedRow.getByRole("button")).toHaveCount(0);
  for (const name of ["Make owner", "Make administrator", "Make staff"])
    await expect(other.getByRole("button", { name })).toHaveCount(0);
  await expect(other.getByTestId("staff-grant").getByLabel("Role")).toHaveCount(0);

  await page.goto("/en/admin/staff");
  await expect(page.getByTestId("staff-grant").getByLabel("Role").getByRole("option")).toHaveText([
    "Staff",
    "Administrator",
  ]);
  const row = page.getByTestId("staff-row").filter({ hasText: admin });
  await row.getByRole("button", { name: "Make owner" }).click();
  const form = page.getByTestId("hand-over");
  await form.getByLabel("Code from your app").fill("000000");
  await form.getByRole("button", { name: "Make owner" }).click();
  await expect(form).toContainText(/code/i);
  await expect(page.getByTestId("staff-row").filter({ hasText: owner })).toContainText("Owner");

  const refunds = page.getByTestId("can-refunds").getByRole("cell");
  await expect(refunds).toHaveText([/refunds/i, "No", "Yes", "Yes"]);
  await expect(page.getByTestId("can-orders").getByRole("cell").nth(1)).toHaveText("Yes");
  await expect(page.getByTestId("can-administrators").getByRole("cell")).toHaveText([
    /administrators/,
    "No",
    "No",
    "Yes",
  ]);
  await expect(page.getByTestId("can-protected").getByRole("cell").last()).toHaveText("Yes");
  await office.close();
});
