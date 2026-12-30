import { expect, test, type Browser, type Page } from "@playwright/test";
import { admin, signIn } from "./accounts";

const openFern = async (
  browser: Browser,
  prepare?: (page: Page) => unknown
) => {
  const page = await (await browser.newContext()).newPage();
  await prepare?.(page);
  await page.goto("/products");
  await signIn(page, admin);
  await page.getByPlaceholder("Filter by name or SKU").fill("Gila Milkvetch");
  await page.getByRole("link", { name: /Gila Milkvetch/ }).click();
  await expect(
    page.getByRole("heading", { name: "Gila Milkvetch" })
  ).toBeVisible();
  return page;
};

const stock = (page: Page) =>
  page
    .locator("dl > div")
    .filter({ has: page.getByText("In stock", { exact: true }) })
    .locator("dd p");

const sellOne = async (page: Page) => {
  await page.getByRole("button", { name: "Record sale" }).click();
  const form = page.getByRole("dialog", { name: "Record sale" });
  await form.getByLabel("Quantity").fill("1");
  await form.getByRole("button", { name: "Record sale" }).click();
  await expect(form).toBeHidden();
};

test("a sale in one browser shows up in another", async ({ browser }) => {
  const seller = await openFern(browser);
  const connected = { is: false };
  const watcher = await openFern(browser, (page) =>
    page.on("response", (res) => {
      if (res.url().includes("/api/live") && res.ok()) connected.is = true;
    })
  );
  await expect.poll(() => connected.is).toBe(true);
  const before = Number(await stock(watcher).innerText());

  // Halfway through a form, which must survive the update.
  await watcher.getByRole("button", { name: "Record purchase" }).click();
  const form = watcher.getByRole("dialog", { name: "Record purchase" });
  await form.getByLabel("Quantity").fill("7");

  await sellOne(seller);
  await expect(stock(seller)).toHaveText(String(before - 1));
  // Well within the 15 seconds that polling would take.
  await expect(stock(watcher)).toHaveText(String(before - 1), {
    timeout: 3000,
  });
  await expect(form.getByLabel("Quantity")).toHaveValue("7");
});

test("without a live connection, pages still catch up", async ({ browser }) => {
  const watcher = await openFern(browser, async (page) => {
    await page.route("**/api/live*", (route) => route.abort());
    await page.clock.install();
  });
  const seller = await openFern(browser);
  const before = Number(await stock(watcher).innerText());
  await sellOne(seller);
  await expect(stock(seller)).toHaveText(String(before - 1));
  await expect(stock(watcher)).toHaveText(String(before));

  await watcher.clock.runFor(26_000);
  await expect(stock(watcher)).toHaveText(String(before - 1));
});
