import { test, expect } from "@playwright/test";

test.describe("Free compromised-password screening", () => {
  test("rejects a password present in the breach range response", async ({ page }) => {
    await page.goto("/");
    await page.route("https://api.pwnedpasswords.com/range/*", async route => {
      // SHA-1("password") = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
      await route.fulfill({ status: 200, body: "1E4C9B93F3F0682250B6CF8331B7EE68FD8:42\n" });
    });
    const result = await page.evaluate(async () => {
      const { checkCompromisedPassword } = await import("/account/password-security.js");
      try {
        await checkCompromisedPassword("password");
        return "accepted";
      } catch (error) {
        return error.message;
      }
    });
    expect(result).toContain("appeared in known data breaches");
  });

  test("accepts a password absent from the breach range response", async ({ page }) => {
    await page.goto("/");
    await page.route("https://api.pwnedpasswords.com/range/*", async route => {
      await route.fulfill({ status: 200, body: "00000000000000000000000000000000000:1\n" });
    });
    const result = await page.evaluate(async () => {
      const { checkCompromisedPassword } = await import("/account/password-security.js");
      return checkCompromisedPassword("password").then(() => true);
    });
    expect(result).toBe(true);
  });

  test("fails closed when the breach check cannot be reached", async ({ page }) => {
    await page.goto("/");
    await page.route("https://api.pwnedpasswords.com/range/*", route => route.abort());
    const result = await page.evaluate(async () => {
      const { checkCompromisedPassword } = await import("/account/password-security.js");
      try {
        await checkCompromisedPassword("password");
        return "accepted";
      } catch (error) {
        return error.message;
      }
    });
    expect(result).toContain("temporarily unavailable");
  });

  test("rejects passwords shorter than eight characters before making a request", async ({ page }) => {
    await page.goto("/");
    const result = await page.evaluate(async () => {
      const { checkCompromisedPassword } = await import("/account/password-security.js");
      try {
        await checkCompromisedPassword("short");
        return "accepted";
      } catch (error) {
        return error.message;
      }
    });
    expect(result).toContain("at least 8 characters");
  });
});
