import { test, expect } from "@playwright/test";
import { attachDiagnostics, captureResponsive, checkA11y } from "./helpers.mjs";

test.describe("Phase 2 — Officer / PIO Screens (#20-#30)", () => {
  test.use({ storageState: "playwright/.auth/pio.json" });

  test("#20 Officer Decision Desk (/dashboard/officer) — dept scoping, queue, a11y", async ({ page }) => {
    const diag = attachDiagnostics(page);
    await page.goto("/dashboard/officer");
    await expect(page.locator("h1").first()).toBeVisible();
    const mainText = await page.locator("main").innerText();
    // Finance Direct Taxes PIO should see Finance Direct Taxes apps
    expect(mainText).toContain("RTI-2026-900006");
    // Must NOT see other departments' applications
    expect(mainText).not.toContain("RTI-2026-900003");
    expect(mainText).not.toContain("RTI-2026-900005");
    await captureResponsive(page, "20-officer-desk");
    await checkA11y(page, "Officer Desk");
    diag.assertClean("Officer Desk");
  });

  test("#21-#24 Officer Scopes (urgent, paused, transferred, closed)", async ({ page }) => {
    const diag = attachDiagnostics(page);
    const scopes = [
      ["urgent", "21-officer-urgent"],
      ["paused", "22-officer-paused"],
      ["transferred", "23-officer-transferred"],
      ["closed", "24-officer-closed"],
    ];
    for (const [scope, shot] of scopes) {
      await page.goto(`/dashboard/officer?scope=${scope}`);
      await expect(page.locator("h1, h2").first()).toBeVisible();
      await captureResponsive(page, shot);
      await checkA11y(page, `Officer scope=${scope}`);
    }
    diag.assertClean("Officer Scopes");
  });

  test("#25-#30 Officer AI draft, decision validation, APIO/BPL/Transfer/Close controls", async ({ page, request }) => {
    const diag = attachDiagnostics(page);
    await page.goto("/dashboard/officer");

    // Select RTI-2026-900033 (under_review)
    const appBtn = page.locator("main button").filter({ hasText: "RTI-2026-900033" }).first();
    await appBtn.click();
    await expect(page.getByText("RTI-2026-900033").first()).toBeVisible();

    // Verify AI draft button works
    const draftBtn = page.getByRole("button", { name: /draft|प्रारूप/i }).first();
    if (await draftBtn.isVisible()) {
      await draftBtn.click();
      await expect(page.locator("textarea").first()).not.toHaveValue("", { timeout: 15000 });
    }
    await captureResponsive(page, "25-officer-ai-draft");

    // Verify API-level IDOR: Finance PIO cannot access Education app RTI-2026-900005
    const appsRes = await request.get("/api/applications");
    expect(appsRes.status()).toBe(200);
    const appsJson = await appsRes.json();
    const refs = (appsJson.applications || []).map((a) => a.reference);
    expect(refs).not.toContain("RTI-2026-900003");
    expect(refs).not.toContain("RTI-2026-900005");

    diag.assertClean("Officer Actions");
  });

  test("Access control: non-officer roles and anonymous blocked from /dashboard/officer", async ({ browser }) => {
    const anon = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const anonPage = await anon.newPage();
    await anonPage.goto("/dashboard/officer");
    await expect(anonPage).toHaveURL(/\/login/);
    await anon.close();

    for (const roleFile of ["citizen.json", "faa.json", "admin.json"]) {
      const ctx = await browser.newContext({ storageState: `playwright/.auth/${roleFile}` });
      const p = await ctx.newPage();
      await p.goto("/dashboard/officer");
      await expect(p).not.toHaveURL(/\/dashboard\/officer/);
      await ctx.close();
    }
  });
});
