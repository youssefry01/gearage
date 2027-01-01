import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { codeForStep, stepAt } from "../../src/domain/totp";
import { whenHydrated } from "./helpers";
import { PASSWORD, registerAndVerify, uniqueEmail } from "./order-ui";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const decode = (secret: string) => {
  const bits = [...secret].map((c) => ALPHABET.indexOf(c).toString(2).padStart(5, "0")).join("");
  return new Uint8Array(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
};
/** What a phone's code app would show now for this secret. */
export const codeNow = (secret: string) =>
  codeForStep(
    decode(secret),
    stepAt(new Date()),
    (key, message) => new Uint8Array(createHmac("sha1", key).update(message).digest()),
  );

/** The first step of a staff sign-in. Ends where the code is asked. */
export async function enterPassword(page: Page, email: string): Promise<void> {
  await page.goto("/en/login?next=%2Fadmin");
  const signIn = page.getByRole("button", { name: "Sign in", exact: true }).last();
  await whenHydrated(signIn);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await signIn.click();
  await expect(page).toHaveURL(/\/admin\/two-step/);
}

/**
 * A new member of staff, signed in with both steps: registers, gets the role from the operator script (as the owner
 * would give the first one), signs in again and sets up the code app. Ends on the admin overview. The recovery codes
 * are added to `keep`.
 */
export async function signInAsStaff(
  page: Page,
  role: "admin" | "staff" = "admin",
  keep: string[] = [],
): Promise<string> {
  const email = uniqueEmail(role);
  await registerAndVerify(page, email);
  execFileSync(
    process.execPath,
    ["node_modules/tsx/dist/cli.mjs", "scripts/ops.ts", "staff", "grant", email, role],
    { stdio: "pipe" },
  );
  await enterPassword(page, email);
  await page.getByText("Can’t scan it?").click();
  const secret = (await page.getByTestId("staff-secret").innerText()).trim();
  const form = page.getByTestId("staff-enroll");
  await whenHydrated(form.getByRole("button"));
  await form.getByLabel("Code").fill(codeNow(secret));
  await form.getByRole("button").click();
  await expect(page.getByTestId("staff-recovery")).toBeVisible();
  keep.push(...(await page.getByTestId("staff-recovery").getByRole("listitem").allInnerTexts()));
  await page.getByRole("button", { name: "I saved them" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  return email;
}
