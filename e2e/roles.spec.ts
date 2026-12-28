import { expect, test } from "@playwright/test";
import { admin, signIn } from "./accounts";

test("an admin adds a staff member, who only gets what the role allows", async ({
  page,
}) => {
  // Signed out: sent to the sign-in page, then back to the page asked for.
  await page.goto("/users");
  await expect(page).toHaveURL(/\/login\?next=%2Fusers$/);
  await page.getByLabel("Email").fill(admin.email);
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Wrong email or password")).toBeVisible();
  await signIn(page, admin);
  await expect(page).toHaveURL(/\/users$/);

  const sam = { email: "sam@example.com", password: "sams-password" };
  await page.getByRole("button", { name: "New user" }).click();
  const form = page.getByRole("dialog", { name: "New user" });
  await form.getByLabel("Name").fill("Sam Staff");
  await form.getByLabel("Email").fill(sam.email);
  await form.getByLabel("Password").fill(sam.password);
  await form.getByRole("button", { name: "Add user" }).click();
  await expect(form).toBeHidden();
  await expect(page.getByRole("row", { name: /Sam Staff/ })).toContainText(
    "Can sign in"
  );

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, sam);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("link", { name: "Users" })).toBeHidden();
  await page.goto("/products");
  await expect(page.getByRole("heading", { name: "Products" })).toBeVisible();
  await expect(page.getByRole("button", { name: "New product" })).toBeHidden();
  await page.goto("/users");
  await expect(page.getByText("Only admins can see")).toBeVisible();
});
