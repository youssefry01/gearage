import { emailsFor, waitForEmail } from "./emails";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";
import { uniqueEmail } from "./order-ui";

/** The pages that inform and the forms that reach the store (ADR 0047). */
test("the contact form names what is missing, then sends and confirms by email", async ({
  page,
}) => {
  const email = uniqueEmail("asker");
  await page.goto("/en/contact?order=1042");
  const form = page.getByTestId("contact-form");
  await whenHydrated(form.getByRole("button"));
  await expect(form.getByLabel("Order number (optional)")).toHaveValue("1042");
  await expect(form.getByLabel("What is it about?")).toHaveValue("ORDER");
  await form.getByRole("button").click();
  await expect(form.getByLabel("Your name")).toBeFocused();
  await expect(form.getByText("Enter a valid email address.")).toBeVisible();
  await form.getByLabel("Your name").fill("Omar");
  await form.getByLabel("Email").fill(email);
  await form.getByLabel("Message").fill("Where is my order, please?");
  await form.getByRole("button").click();
  const sent = page.getByTestId("contact-sent");
  await expect(sent).toBeFocused();
  const number = /number is (\d+)/.exec(await sent.innerText())![1]!;
  expect((await waitForEmail(email)).text).toContain(number);
});

test("a newsletter address is added only after its owner confirms", async ({ page }) => {
  const email = uniqueEmail("reader");
  await page.goto("/en/about");
  const form = page.getByTestId("newsletter-form");
  await whenHydrated(form.getByRole("button"));
  await form.getByLabel("Get news and offers").fill("not an address");
  await form.getByRole("button").click();
  await expect(form.getByRole("status")).toHaveText("Enter a valid email address.");
  await form.getByLabel("Get news and offers").fill(email);
  await form.getByRole("button").click();
  await expect(form.getByRole("status")).toContainText("Check your inbox");
  const link = /https?:\/\/[^\s"<>]+\/newsletter#token=[\w-]+/.exec(
    (await waitForEmail(email)).text,
  )![0];
  await page.goto(link);
  const confirm = page.getByTestId("newsletter-confirm");
  await whenHydrated(confirm);
  await confirm.click();
  await expect(page.getByText("You’re signed up.")).toBeVisible();
  await page.getByRole("button", { name: "Stop these emails" }).click();
  await expect(page.getByText("You won’t get these emails any more.")).toBeVisible();
  expect(await emailsFor(email)).toHaveLength(1);
});

test("the map loads from its provider only after the visitor asks", async ({ page }) => {
  const outside: string[] = [];
  await page.route("**/tile.openstreetmap.org/**", (route) => {
    outside.push(route.request().url());
    return route.abort();
  });
  await page.goto("/en/branches");
  await expect(page.getByTestId("branch").first()).toBeVisible();
  const show = page.getByTestId("show-map");
  await whenHydrated(show);
  expect(outside).toEqual([]);
  await show.click();
  await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();
  await expect.poll(() => outside.length).toBeGreaterThan(0);
});

test("the answers open, link to real pages and carry structured data", async ({
  page,
  request,
}) => {
  await page.goto("/en/faq");
  const first = page.locator("main details").first();
  await first.locator("summary").click();
  await expect(first).toHaveAttribute("open", "");
  const links = await page
    .locator("main details a[href^='/']")
    .evaluateAll((a) => [...new Set(a.map((x) => x.getAttribute("href")!))]);
  for (const href of links)
    expect((await request.get(href, { maxRedirects: 3 })).ok(), href).toBe(true);
  expect(await page.locator('script[type="application/ld+json"]').allTextContents()).toEqual(
    expect.arrayContaining([expect.stringContaining('"FAQPage"')]),
  );
});

test("every link in the footer leads to a real page", async ({ page, request }) => {
  await page.goto("/ar");
  const links = await page
    .locator("footer a[href^='/']")
    .evaluateAll((a) => [...new Set(a.map((x) => x.getAttribute("href")!))]);
  expect(links.length).toBeGreaterThan(15);
  for (const href of links) expect((await request.get(href)).status(), href).toBe(200);
});
