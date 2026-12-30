import { expect, test } from "@playwright/test";
import { admin, signIn } from "./accounts";

test("order from a new supplier, receive a short delivery and see the stock", async ({
  page,
}) => {
  await page.goto("/suppliers");
  await signIn(page, admin);
  await page.getByRole("button", { name: "New supplier" }).click();
  const supplier = page.getByRole("dialog", { name: "New supplier" });
  await supplier.getByLabel("Name").fill("Alpine Nursery");
  await supplier.getByRole("button", { name: "Add supplier" }).click();
  await expect(supplier).toBeHidden();

  await page.goto("/products");
  await page.getByRole("button", { name: "New product" }).first().click();
  const product = page.getByRole("dialog", { name: "New product" });
  await product.getByLabel("Name", { exact: true }).fill("Edelweiss");
  await product.getByLabel("Price ($)").fill("9");
  await product.getByLabel("Opening stock").fill("3");
  await product
    .getByLabel("Supplier (optional)")
    .selectOption("Alpine Nursery");
  await product.getByRole("button", { name: "Create product" }).click();
  await expect(product).toBeHidden();

  await page.getByRole("link", { name: "Suppliers" }).click();
  await page.getByRole("link", { name: "Alpine Nursery" }).click();
  await page.getByRole("link", { name: "New order" }).click();
  await page.getByRole("button", { name: "Add 1 low on stock" }).click();
  // Up to twice the reorder level of 10.
  await expect(page.getByLabel("Quantity of Edelweiss")).toHaveValue("17");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Unit cost must be a number")).toBeVisible();
  await page.getByLabel("Unit cost of Edelweiss").fill("2.50");
  await page.getByRole("button", { name: "Save draft" }).click();

  await expect(page.getByRole("heading", { name: /^PO-\d{4}$/ })).toBeVisible();
  await page.getByRole("button", { name: "Mark as ordered" }).click();
  await page.getByRole("button", { name: "Receive" }).click();
  const receive = page.getByRole("dialog", { name: "Receive order" });
  await receive.getByLabel("Edelweiss").fill("15");
  await receive.getByRole("button", { name: "Add to stock" }).click();
  await expect(receive).toBeHidden();
  await expect(page.getByRole("row", { name: /Edelweiss/ })).toContainText(
    "$37.50"
  );

  // 3 + 15, with a link back to the order in the history.
  await page.getByRole("link", { name: /Edelweiss/ }).click();
  await expect(
    page
      .locator("dl > div")
      .filter({ has: page.getByText("In stock", { exact: true }) })
  ).toContainText("18");
  await expect(page.getByRole("link", { name: /^PO-\d{4}$/ })).toBeVisible();
});
