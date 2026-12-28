import { expect, type Page } from "@playwright/test";

/** The admin the test API starts with. */
export const admin = {
  email: "admin@example.com",
  password: "browser-test-admin",
};

/** Fill in the sign-in page, which must be open. */
export async function signIn(
  page: Page,
  { email, password }: { email: string; password: string }
) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeHidden();
}
