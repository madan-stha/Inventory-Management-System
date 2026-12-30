import { expect, test, type Page } from "@playwright/test";
import { admin, signIn } from "./accounts";

/** A figure on the page, found by its label. */
const figure = (page: Page, label: string) =>
  page
    .locator("dl > div")
    .filter({ has: page.getByText(label, { exact: true }) });

/** The units bought, from "20 purchased" under the units sold. */
const purchased = async (page: Page) =>
  Number(
    (await figure(page, "Units sold").innerText()).match(/(\d+) purchased/)?.[1]
  );

test("create a product, sell and restock it, and see it on the dashboard", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await signIn(page, admin);
  await expect(figure(page, "Units sold")).toContainText("purchased");
  // Other tests may have bought something already.
  const purchasedBefore = await purchased(page);

  await page.goto("/products");
  await page.getByRole("button", { name: "New product" }).first().click();
  const form = page.getByRole("dialog", { name: "New product" });
  await form.getByLabel("Name", { exact: true }).fill("Test Fern");
  await form.getByLabel("Price ($)").fill("25");
  await form.getByLabel("Opening stock").fill("12");
  await form.getByRole("button", { name: "Create product" }).click();
  await expect(form).toBeHidden();

  await page.getByRole("link", { name: /Test Fern/ }).click();
  await expect(page.getByRole("heading", { name: "Test Fern" })).toBeVisible();
  await expect(figure(page, "In stock")).toContainText("12");

  // Selling more than there is can't be submitted.
  await page.getByRole("button", { name: "Record sale" }).click();
  const sale = page.getByRole("dialog", { name: "Record sale" });
  await sale.getByLabel("Quantity").fill("13");
  await expect(sale.getByText("Only 12 in stock")).toBeVisible();
  await expect(
    sale.getByRole("button", { name: "Record sale" })
  ).toBeDisabled();

  await sale.getByLabel("Quantity").fill("4");
  await expect(sale.getByText("total $100.00")).toBeVisible();
  await sale.getByRole("button", { name: "Record sale" }).click();
  await expect(sale).toBeHidden();
  await expect(figure(page, "In stock")).toContainText("8");
  await expect(page.getByText("Low stock", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Record purchase" }).click();
  const purchase = page.getByRole("dialog", { name: "Record purchase" });
  await purchase.getByLabel("Quantity").fill("20");
  await purchase.getByLabel("Unit cost ($)").fill("9.50");
  await purchase.getByRole("button", { name: "Record purchase" }).click();
  await expect(purchase).toBeHidden();
  await expect(figure(page, "In stock")).toContainText("28");
  await expect(page.getByText("Low stock", { exact: true })).toBeHidden();

  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(figure(page, "Revenue")).toContainText("$100");
  await expect(figure(page, "Units sold")).toContainText("4");
  await expect.poll(() => purchased(page)).toBe(purchasedBefore + 20);
  await expect(page.getByRole("link", { name: /Test Fern/ })).toBeVisible();
});
