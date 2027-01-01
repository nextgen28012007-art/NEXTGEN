import { test, expect } from "@playwright/test";

test.describe("Chairman AI Organization workspace", () => {
  test("Owner can submit department work and view the returned provider report", async ({ page }) => {
    await page.route("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm", route => route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: `
        export function createClient(){
          return {
            auth:{getSession:async()=>({data:{session:{user:{id:"chairman-test"}}},error:null})},
            rpc:async()=>({error:null}),
            functions:{invoke:async(_name,{body})=>body.action==="list"
              ? {data:{runs:[]},error:null}
              : {data:{run_id:"test-run",provider:"openai",model:"gpt-4o-mini",answer:"Mock Chairman report"},error:null}}
          };
        }
      `
    }));
    await page.goto("/admin/ai-organization.html");
    await expect(page.getByRole("heading", { name: "AI Organization" })).toBeVisible();
    await expect(page.locator("#aiOrgDepartment option")).toHaveCount(7);
    await expect(page.locator("#aiOrgApp a[href='../account/']")).toHaveCount(0);
    await page.locator("#aiOrgPrompt").fill("Prepare a short project risk report.");
    await page.getByRole("button", { name: "Start AI work" }).click();
    await expect(page.locator("#aiOrgResult")).toContainText("Completed using openai");
    await expect(page.locator("#aiOrgResult")).toContainText("Mock Chairman report");
  });

  test("AI Organization remains locked when the server-side Owner/MFA gate fails", async ({ page }) => {
    await page.route("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm", route => route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: `
        export function createClient(){
          return {
            auth:{getSession:async()=>({data:{session:{user:{id:"not-chairman"}}},error:null})},
            rpc:async()=>({error:{message:"Owner access required"}})
          };
        }
      `
    }));
    await page.goto("/admin/ai-organization.html");
    await expect(page.getByRole("heading", { name: "Chairman access denied" })).toBeVisible();
    await expect(page.locator("#aiOrgTaskForm")).toHaveCount(0);
  });
});
