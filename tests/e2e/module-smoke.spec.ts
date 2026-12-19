import { test, expect } from "@playwright/test";
import { hasCredentials, signIn } from "./helpers";
test.describe("Signed-in module smoke tests", () => {
  test.skip(!hasCredentials, "Set NEXTGEN_E2E_EMAIL and NEXTGEN_E2E_PASSWORD to run authenticated E2E.");
  test("Community opens and loads its feed", async ({ page }) => {
    await signIn(page);
    await page.goto("/community/");
    await expect(page.getByRole("heading", { name: "Share ideas. Grow together." })).toBeVisible();
    await expect(page.locator("#feed")).toBeVisible();
  });
  test("Education catalog opens", async ({ page }) => {
    await signIn(page);
    await page.goto("/education/");
    await expect(page.getByRole("heading", { name: /Grow your skills/ })).toBeVisible();
    await expect(page.locator("#catalog")).toBeVisible();
  });
  test("Design workspace opens", async ({ page }) => {
    await signIn(page);
    await page.goto("/design/");
    await expect(page.getByRole("heading", { name: "NEXTGEN Design" })).toBeVisible();
    await expect(page.locator("#artboard")).toBeVisible();
  });
  test("Business workspace opens", async ({ page }) => {
    await signIn(page);
    await page.goto("/business/");
    await expect(page.getByRole("heading", { name: "NEXTGEN Business" })).toBeVisible();
    await expect(page.locator("#modeStatus")).toBeVisible();
  });
  test("Developer workspace opens", async ({ page }) => {
    await signIn(page);
    await page.goto("/developer/");
    await expect(page.getByRole("heading", { name: "Build. Test. Learn." })).toBeVisible();
    await expect(page.locator("#preview")).toBeVisible();
  });
});
