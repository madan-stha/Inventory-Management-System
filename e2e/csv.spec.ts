import { readFile } from "fs/promises";
import { expect, test } from "@playwright/test";
import { admin, signIn } from "./accounts";

const csv = (text: string | Buffer, name = "plants.csv") => ({
  name,
  mimeType: "text/csv",
  buffer: Buffer.from(text),
});

test("import products from a spreadsheet, then export them", async ({
  page,
}) => {
  await page.goto("/products");
  await signIn(page, admin);
  await page.getByRole("link", { name: "Import" }).click();
  const file = page.getByLabel(/Choose .* file/);

  await file.setInputFiles(csv("PK\u0003\u0004", "plants.xlsx"));
  await expect(page.getByText("This is an Excel workbook")).toBeVisible();
  await file.setInputFiles(csv("Name,Colour\nRose,Red\n"));
  await expect(page.getByText("Missing: Price, Stock.")).toBeVisible();

  // Row numbers match the spreadsheet, blank rows included.
  await file.setInputFiles(
    csv("Name,Price,Stock\nImported Rose,5,1\n\nImported Lily,free,2\n")
  );
  await expect(page.getByText("1 of 2 products can't be added")).toBeVisible();
  await expect(page.getByRole("row", { name: /Imported Lily/ })).toContainText(
    /^4.*Price must be a number/
  );

  // As a European Excel saves it: semicolons, decimal commas, Windows-1252.
  await file.setInputFiles(
    csv(
      Buffer.from(
        "SKU;Product name;Price;Stock;Colour\r\nIMP-1;Rosé;5,50;1.200;Red\r\n;Imported Lily;3;2;White\r\n",
        "latin1"
      )
    )
  );
  await expect(page.getByText("2 products ready to add")).toBeVisible();
  await expect(page.getByText("Columns not used: Colour")).toBeVisible();
  await expect(page.getByRole("row", { name: /Rosé/ })).toContainText("$5.50");
  await expect(page.getByRole("row", { name: /Rosé/ })).toContainText("1,200");
  await page.getByRole("button", { name: "Add 2 products" }).click();
  await expect(page.getByText("2 products added.")).toBeVisible();

  // The same file again: its SKU is taken now.
  await file.setInputFiles(csv("SKU,Name,Price,Stock\nimp-1,Rose,5,1\n"));
  await expect(
    page.getByText("A product with SKU IMP-1 already exists")
  ).toBeVisible();

  await page.getByLabel("Main").getByRole("link", { name: "Products" }).click();
  await page.getByPlaceholder("Filter by name or SKU").fill("IMP-1");
  await expect(page.getByRole("link", { name: /Rosé/ })).toBeVisible();
  await page.getByRole("button", { name: "Export" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download CSV" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^products-.*\.csv$/);
  expect(await readFile(await download.path(), "utf8")).toContain(
    "IMP-1,Rosé,,,5.5,1200,10,,"
  );

  await page.getByRole("button", { name: "Sales", exact: true }).click();
  await page.getByLabel("From").fill("2020-01-01");
  await expect(page.getByText("Choose at most 366 days")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Download CSV" })
  ).toBeDisabled();
});
