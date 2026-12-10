import { test, expect } from "@playwright/test";
import { attachDiagnostics, captureResponsive, checkA11y } from "./helpers.mjs";

test.describe("Error Handling & Loading States", () => {
  test("Custom 404 page renders branded error with Go Home, Go Back, and Track links", async ({ page }) => {
    const diag = attachDiagnostics(page);
    const res = await page.goto("/non-existent-rti-route-404");
    expect(res?.status()).toBe(404);

    await expect(page.locator("#error-state-title")).toBeVisible();
    await expect(page.getByText("HTTP 404")).toBeVisible();
    await expect(page.getByRole("link", { name: /Go Home/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Go Back/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Track an RTI/i })).toBeVisible();

    await captureResponsive(page, "error-404");
    await checkA11y(page, "Custom 404");
    diag.assertClean("Custom 404");
  });

  test("Track page shows skeleton on slow network, error banner on failure, and recovers on Retry", async ({ page }) => {
    const diag = attachDiagnostics(page, { allowExpected4xx: true });
    // Suppress expected console error from our intentional 503 mock
    const origErrors = [];
    page.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("503")) origErrors.push(m.text());
    });
    await page.goto("/track");

    let mode = "fail";
    await page.route("**/api/applications/track/**", async (route) => {
      if (mode === "fail") {
        await new Promise((r) => setTimeout(r, 400));
        await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "Service temporarily unavailable" }) });
      } else if (mode === "slow") {
        await new Promise((r) => setTimeout(r, 900));
        await route.continue();
      } else {
        await route.continue();
      }
    });

    const input = page.locator('input[aria-label="RTI reference number"]');
    await input.fill("RTI-2026-900001");
    await page.locator('button[type="submit"]').click();

    // Skeleton should appear during fetch
    await expect(page.getByRole("status", { name: /Looking up RTI status/i })).toBeVisible();
    // After 503, InlineErrorBanner + Retry button appear
    await expect(page.getByRole("alert")).toBeVisible({ timeout: 10000 });
    const retryBtn = page.getByRole("button", { name: /Retry/i });
    await expect(retryBtn).toBeVisible();

    // Switch to slow-but-valid mode and click Retry
    mode = "slow";
    await retryBtn.click();
    await expect(page.getByRole("status", { name: /Looking up RTI status/i })).toBeVisible();
    await expect(page.getByText("RTI-2026-900001").first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("status", { name: /Looking up RTI status/i })).toHaveCount(0);

    await page.unroute("**/api/applications/track/**");
    expect(origErrors).toEqual([]);
  });

  test("Admin dashboard shows skeleton on slow API, error banner on failure, and recovers on Retry", async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: "playwright/.auth/admin.json" });
    const page = await ctx.newPage();
    const unexpectedErrors = [];
    page.on("pageerror", (e) => unexpectedErrors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("500")) unexpectedErrors.push(m.text());
    });

    let shouldFail = true;
    let releaseUsersResponse;
    const usersResponseGate = new Promise((resolve) => { releaseUsersResponse = resolve; });
    const usersRequest = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/admin/users");
    await page.route("**/api/admin/users", async (route) => {
      if (shouldFail) {
        await usersResponseGate;
        await route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "Temporary outage" }) });
      } else {
        await route.continue();
      }
    });

    await page.goto("/dashboard/admin");
    await usersRequest;
    // Skeleton visible while waiting
    await expect(page.getByRole("status", { name: /Loading administration workspace/i })).toBeVisible({ timeout: 10000 });
    releaseUsersResponse();

    // Error banner + Retry button visible after failure
    const retryBtn = page.getByRole("button", { name: /Retry/i });
    await expect(retryBtn).toBeVisible({ timeout: 10000 });

    // Retry succeeds
    shouldFail = false;
    await retryBtn.click();
    await expect(page.locator("h1").first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("status", { name: /Loading administration workspace/i })).toHaveCount(0);

    await page.unroute("**/api/admin/users");
    expect(unexpectedErrors).toEqual([]);
    await ctx.close();
  });
});
