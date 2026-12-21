import { test, expect } from "@playwright/test";
import { getAuthBlockReason, hasCredentials, signIn } from "./helpers";
test.describe("Signed-in module smoke tests @auth", () => {
  test.skip(!hasCredentials, "Set NEXTGEN_E2E_EMAIL and NEXTGEN_E2E_PASSWORD to run authenticated E2E.");
  test.beforeEach(() => {
    const reason = getAuthBlockReason();
    test.skip(Boolean(reason), reason);
  });
  test("Community post can be published and deleted by its author", async ({ page }) => {
    await signIn(page);
    await page.goto("/community/");
    const marker = `E2E community ${Date.now()}`;
    await page.locator("#postText").fill(marker);
    await expect(page.locator("#publish")).toBeEnabled();
    await page.locator("#publish").click();
    const post = page.locator("#feed .post").filter({ hasText: marker });
    await expect(post).toBeVisible();
    page.once("dialog", dialog => dialog.accept());
    await post.getByRole("button", { name: "Delete" }).click();
    await expect(page.locator("#feed")).not.toContainText(marker);
  });

  test("Education level filters show the matching sample course", async ({ page }) => {
    await signIn(page);
    await page.goto("/education/");
    await page.locator('#levelFilters button[data-level="Diploma"]').click();
    await expect(page.locator("#courseGrid .course")).toHaveCount(1);
    await expect(page.locator("#courseGrid")).toContainText("Computer Fundamentals");
  });

  test("Design project can be saved and deleted in cloud storage", async ({ page }) => {
    await signIn(page);
    await page.goto("/design/");
    const name = `E2E Design ${Date.now()}`;
    await expect(page.locator("#saveDesign")).toBeEnabled();
    page.once("dialog", dialog => dialog.accept(name));
    await page.locator("#saveDesign").click();
    await expect(page.locator("#projectList")).toContainText(name);
    const project = page.locator("#projectList .project-item").filter({ hasText: name });
    page.once("dialog", dialog => dialog.accept());
    await project.locator('button[title="Delete project"]').click();
    await expect(page.locator("#projectList")).not.toContainText(name);
  });

  test("Developer snippet can be saved, loaded and deleted from cloud library", async ({ page }) => {
    await signIn(page);
    await page.goto("/developer/");
    await page.locator('[data-tab="snippets"]').click();
    const name = `E2E Snippet ${Date.now()}`;
    await expect(page.locator("#saveSnippet")).toBeEnabled();
    await page.locator("#snippetName").fill(name);
    await page.locator("#saveSnippet").click();
    await expect(page.locator("#snippetList")).toContainText(name);
    const snippet = page.locator("#snippetList .snippet").filter({ hasText: name });
    await snippet.getByRole("button", { name: "Load" }).click();
    await expect(page.locator("#runStatus")).toContainText("Preview refreshed");
    await page.locator('[data-tab="snippets"]').click();
    page.once("dialog", dialog => dialog.accept());
    await snippet.getByRole("button", { name: "Delete" }).click();
    await expect(page.locator("#snippetList")).not.toContainText(name);
  });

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
