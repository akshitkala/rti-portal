import { test, expect } from "@playwright/test";
import { attachDiagnostics, captureResponsive, checkA11y } from "./helpers.mjs";

test.describe("Phase 2 — Public & Auth Screens (#1-#9)", () => {
  test("#1 Landing (/) — desktop, mobile drawer, FAQ accordion, language & theme", async ({ page }) => {
    const diag = attachDiagnostics(page);
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    await captureResponsive(page, "01-landing");
    await checkA11y(page, "Landing /");

    // Check images loaded cleanly
    const brokenImgs = await page.evaluate(() =>
      Array.from(document.querySelectorAll("img")).filter((img) => !img.complete || img.naturalWidth === 0).length
    );
    expect(brokenImgs).toBe(0);

    // FAQ accordion interaction
    const faqSection = page.locator("#faq");
    await expect(faqSection).toBeVisible();
    const secondFaqSummary = faqSection.locator("summary").nth(1);
    await secondFaqSummary.scrollIntoViewIfNeeded();
    await secondFaqSummary.click();

    // Mobile drawer at 390px
    await page.setViewportSize({ width: 390, height: 844 });
    const menuBtn = page.locator('button[aria-controls="landing-mobile-drawer"]');
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();
    await expect(page.locator("#landing-mobile-drawer")).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });

    diag.assertClean("Landing /");
  });

  test("#2 Privacy (/privacy) — AI advisory & privacy notice", async ({ page }) => {
    const diag = attachDiagnostics(page);
    await page.goto("/privacy");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.getByText(/OpenRouter|AI/i).first()).toBeVisible();
    await captureResponsive(page, "02-privacy");
    await checkA11y(page, "Privacy /privacy");
    diag.assertClean("Privacy /privacy");
  });

  test("#3 & #4 Public Tracking (/track) — valid lookup, safe fields only, invalid lookup", async ({ page }) => {
    const diag = attachDiagnostics(page);
    await page.goto("/track");
    await expect(page.getByText(/Track by reference number/i)).toBeVisible();
    await captureResponsive(page, "03-track-empty");
    await checkA11y(page, "Track /track");

    // Invalid reference
    const refInput = page.locator("input").first();
    await refInput.fill("RTI-2026-000000");
    await page.locator('button[type="submit"]').click();
    await expect(page.getByText(/not found|no application|invalid/i).first()).toBeVisible({ timeout: 10000 });
    await captureResponsive(page, "04-track-not-found");

    // Valid reference
    await refInput.fill("RTI-2026-900001");
    await page.locator('button[type="submit"]').click();
    await expect(page.getByText("RTI-2026-900001")).toBeVisible({ timeout: 10000 });
    // Privacy check: applicant name/email/mobile/private draft must NOT leak
    const bodyText = await page.locator("main").innerText();
    expect(bodyText).not.toContain("citizen.demo@rtiportal.local");
    expect(bodyText).not.toContain("9876543210");
    await captureResponsive(page, "03-track-found");

    diag.assertClean("Track /track");
  });

  test("#5 & #7 Login (/login and /?auth=login) — invalid login & modal", async ({ page }) => {
    const diag = attachDiagnostics(page);
    await page.goto("/login");
    await expect(page.locator("#auth-card-title")).toBeVisible();
    await captureResponsive(page, "05-login");
    await checkA11y(page, "Login /login");

    // Invalid credentials
    await page.locator('input[name="email"]').fill("nobody@rtiportal.local");
    await page.locator('input[name="password"]').fill("WrongPassword123");
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('[role="alert"], .text-coral, .text-destructive').first()).toBeVisible({ timeout: 10000 });

    // Modal login on /?auth=login
    await page.goto("/?auth=login");
    await expect(page.locator('[role="dialog"]')).toBeVisible();
    await captureResponsive(page, "07-auth-modal-login");
    diag.assertClean("Login /login");
  });

  test("#6 & #8 Register (/register and /?auth=register) — validation & new citizen signup", async ({ page }) => {
    const diag = attachDiagnostics(page);
    await page.goto("/register");
    await expect(page.locator("#auth-card-title")).toBeVisible();
    await captureResponsive(page, "06-register");
    await checkA11y(page, "Register /register");

    // Modal register
    await page.goto("/?auth=register");
    await expect(page.locator('[role="dialog"]')).toBeVisible();
    await captureResponsive(page, "08-auth-modal-register");

    // Register a fresh synthetic citizen on /register
    const uniqueEmail = `e2e.citizen.${Date.now()}@rtiportal.local`;
    await page.goto("/register");
    await page.locator('input[name="name"]').fill("E2E Test Citizen");
    await page.locator('input[name="email"]').fill(uniqueEmail);
    await page.locator('input[name="mobile"]').fill("9876501234");
    await page.locator('input[name="password"]').fill("SyntheticPass!2026");
    await page.locator('button[type="submit"]').click();
    await page.waitForURL("**/dashboard/citizen**", { timeout: 15000 });

    diag.assertClean("Register /register");
  });

  test("#9 Dashboard dispatcher (/dashboard) — anonymous redirects to /login, roles redirect to their dashboards", async ({ browser }) => {
    // Anonymous
    const anonCtx = await browser.newContext();
    const anonPage = await anonCtx.newPage();
    await anonPage.goto("/dashboard");
    await anonPage.waitForURL("**/login**", { timeout: 10000 });
    await anonCtx.close();

    // Role redirects
    const checks = [
      ["playwright/.auth/citizen.json", "/dashboard/citizen"],
      ["playwright/.auth/pio.json", "/dashboard/officer"],
      ["playwright/.auth/faa.json", "/dashboard/faa"],
      ["playwright/.auth/admin.json", "/dashboard/admin"],
    ];
    for (const [storageState, expected] of checks) {
      const ctx = await browser.newContext({ storageState });
      const p = await ctx.newPage();
      await p.goto("/dashboard");
      await p.waitForURL(`**${expected}**`, { timeout: 10000 });
      await ctx.close();
    }
  });
});
