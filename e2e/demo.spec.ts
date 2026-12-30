import { expect, test } from "@playwright/test";

test("a visitor opens the demo and receives an order", async ({ page }) => {
  await page.goto("/purchase-orders");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByText("You're in the demo.")).toBeVisible();
  // Back on the page they came for.
  await expect(page).toHaveURL("/purchase-orders");

  const menu = page.getByLabel("Main");
  await expect(menu.getByRole("link", { name: "Suppliers" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Users" })).toBeHidden();

  // The order the late supplier still owes.
  await page
    .getByRole("row", { name: /Desert Bloom Wholesale/ })
    .getByRole("link")
    .first()
    .click();
  await page.getByRole("button", { name: "Receive", exact: true }).click();
  await page.getByRole("button", { name: "Add to stock" }).click();
  await expect(
    page.getByText("Received", { exact: true }).first()
  ).toBeVisible();

  await menu.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByText("Demo visitor").first()).toBeVisible();
  await expect(page.getByText("Change password")).toBeHidden();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("the sign-in page says so while the server wakes up", async ({ page }) => {
  let wake = () => {};
  const awake = new Promise<void>((resolve) => (wake = resolve));
  await page.route("**/api/**", async (route) => {
    await awake;
    await route.continue();
  });
  await page.goto("/login");
  await expect(page.getByText("Waking up the server")).toBeVisible();
  wake();
  await expect(
    page.getByRole("button", { name: "Try the demo" })
  ).toBeVisible();
  await expect(page.getByText("Waking up the server")).toBeHidden();
});
