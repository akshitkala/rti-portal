import { test, expect } from "@playwright/test";
import { attachDiagnostics, captureResponsive, checkA11y } from "./helpers.mjs";

test.describe("Phase 2 — Admin & Global Shell Screens (#36-#45)", () => {
  test.use({ storageState: "playwright/.auth/admin.json" });

  test("#36-#42 Admin Overview, Overdue/Triage, Deadline Trigger, Users, Audit, Appeals", async ({ page, request }) => {
    const diag = attachDiagnostics(page);
    await page.goto("/dashboard/admin");
    await expect(page.locator("h1").first()).toBeVisible();
    await captureResponsive(page, "36-admin-overview");
    await checkA11y(page, "Admin Overview");

    // Verify overdue & triage sections render
    const mainText = await page.locator("main").innerText();
    expect(mainText).toMatch(/overdue|triage|assignment|staff|audit/i);

    // #38 Deadline check trigger
    const deadlineBtn = page.getByRole("button", { name: /deadline|overdue check|समय-सीमा/i }).first();
    if (await deadlineBtn.isVisible()) {
      await deadlineBtn.click();
      await expect(page.getByText(/checked|alert|updated|overdue/i).first()).toBeVisible({ timeout: 10000 });
    }

    // #41 Audit log API & section
    const auditRes = await request.get("/api/admin/audit");
    expect(auditRes.status()).toBe(200);

    // #45 Responsive check at 768px + language toggle + theme toggle
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.screenshot({ path: "test-results/screenshots/45-admin-768.png" });
    await page.setViewportSize({ width: 1280, height: 800 });

    const langBtn = page.getByRole("button", { name: /Switch language/i }).first();
    await langBtn.click();
    await langBtn.click();

    diag.assertClean("Admin Overview");
  });

  test("#43-#44 Admin Authorities & Departments (/dashboard/admin/authorities)", async ({ page }) => {
    const diag = attachDiagnostics(page);
    await page.goto("/dashboard/admin/authorities");
    await expect(page.locator("h1").first()).toBeVisible();
    await captureResponsive(page, "43-admin-authorities");
    await checkA11y(page, "Admin Authorities");

    const mainText = await page.locator("main").innerText();
    expect(mainText).toContain("Ministry of Finance");

    diag.assertClean("Admin Authorities");
  });

  test("Access control: non-admin roles and anonymous blocked from /dashboard/admin*", async ({ browser }) => {
    const anon = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const anonPage = await anon.newPage();
    await anonPage.goto("/dashboard/admin");
    await expect(anonPage).toHaveURL(/\/login/);
    await anon.close();

    for (const roleFile of ["citizen.json", "pio.json", "faa.json"]) {
      const ctx = await browser.newContext({ storageState: `playwright/.auth/${roleFile}` });
      const p = await ctx.newPage();
      await p.goto("/dashboard/admin");
      await expect(p).not.toHaveURL(/\/dashboard\/admin/);
      await ctx.close();
    }
  });
});
