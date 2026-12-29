import { test, expect } from "@playwright/test";

test.describe("NEXTGEN Education rebuilt workspace", () => {
  test("shows all supported education pathways without hard-coded sample lessons", async ({ page }) => {
    await page.goto("/education/");
    await expect(page.getByRole("heading", { name: /Grow your skills/i })).toBeVisible();
    await expect(page.locator("#catalog")).toBeVisible();
    for (const level of ["School", "College", "Polytechnic", "University", "Skills", "Online Courses"]) {
      await expect(page.locator("#levelFilters").getByRole("button", { name: level })).toBeVisible();
    }
    await expect(page.getByText(/AI Tutor/i)).toHaveCount(0);
    await expect(page.getByText(/What is 12 × 8/i)).toHaveCount(0);
  });

  test("keeps Education AI scoped to assessment and feedback", async ({ page }) => {
    await page.goto("/education/");
    await expect(page.getByRole("heading", { name: "Education AI" })).toBeVisible();
    await expect(page.getByText(/Generate questions, run tests, check answers and receive improvement feedback/i)).toBeVisible();
    await expect(page.getByText(/Not a tutor or general chatbot/i)).toBeVisible();
    await expect(page.getByText(/verified uploads from NEXTGEN Official Classes/i)).toBeVisible();
    await expect(page.getByRole("link", { name: "Education AI →", exact: true })).toBeVisible();
    await page.goto("/education/ai/");
    await expect(page.getByRole("heading", { name: "Education AI" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Find official class videos" })).toBeVisible();
    await expect(page.locator('a[href="https://www.youtube.com/@NEXTGENOfficial-cls"]')).toHaveCount(1);
  });

  test("provides separate dedicated routes for every Education system", async ({ page }) => {
    const routes = [
      ["courses", /Courses & Learning/i], ["course-details", /Course Details/i],
      ["classes", /Video Classes/i], ["assignments", /Assignments & Homework/i],
      ["exams", /Exams & Quizzes/i], ["results", /Results & Progress/i],
      ["certificates", /Certificates/i], ["ai", /Education AI/i],
      ["student", /Student Workspace/i], ["teacher", /Teacher Workspace/i],
      ["institutions", /Institution Management/i], ["planner", /Study Planner/i],
      ["library", /Digital Library/i], ["notifications", /Education Notifications/i]
    ] as const;
    await page.goto("/education/");
    for (const [route, heading] of routes) {
      if (route !== "course-details") {
        await expect(page.locator('a[href="' + route + '/"]')).toHaveCount(1);
      }
      await page.goto("/education/" + route + "/");
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    }
  });

  test("renders the new workspace on a narrow mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/education/");
    await expect(page.getByRole("heading", { name: /Grow your skills/i })).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(hasHorizontalOverflow).toBe(false);
  });
});
