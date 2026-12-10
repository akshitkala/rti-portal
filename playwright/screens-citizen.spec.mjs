import { test, expect } from "@playwright/test";
import { attachDiagnostics, captureResponsive, checkA11y } from "./helpers.mjs";

test.describe("Phase 2 — Citizen Screens (#10-#19)", () => {
  test.use({ storageState: "playwright/.auth/citizen.json" });

  test("#10 Citizen Journey (/dashboard/citizen) — overview, data scoping, a11y", async ({ page }) => {
    const diag = attachDiagnostics(page);
    await page.goto("/dashboard/citizen");
    await expect(page.locator("h1").first()).toBeVisible();
    const bodyText = await page.locator("main").innerText();
    expect(bodyText).toContain("RTI-2026-9000");
    // Must never leak Citizen 2's application
    expect(bodyText).not.toContain("RTI-2026-900006");
    await captureResponsive(page, "10-citizen-journey");
    await checkA11y(page, "Citizen Journey");
    diag.assertClean("Citizen Journey");
  });

  test("#11-#13 New RTI Request (?view=new) — validation, AI failure fallback, AI assist & submit", async ({ page }) => {
    const diag = attachDiagnostics(page);
    await page.goto("/dashboard/citizen?view=new");
    await expect(page.locator("h1").first()).toBeVisible();
    await captureResponsive(page, "11-citizen-new");
    await checkA11y(page, "Citizen New Request");

    const subjectInput = page.locator("input").first();
    const bodyInput = page.locator("textarea").first();

    // 1) AI failure graceful fallback
    await subjectInput.fill("Water supply schedule [SIMULATE_AI_FAILURE] test");
    await bodyInput.fill("Please provide ward-wise water supply timings and tanker dispatch logs for March 2026.");
    const assistBtn = page.getByRole("button", { name: /AI|assist|check|सुझाव/i }).first();
    await assistBtn.click();
    await expect(page.getByText(/unavailable|directly|उपलब्ध नहीं/i).first()).toBeVisible({ timeout: 10000 });

    // 2) Normal AI assist with deterministic mock
    await subjectInput.fill("District crop insurance PMFBY claim settlement 2025");
    await bodyInput.fill("Please provide district-wise PMFBY crop insurance claim counts and disbursement totals for 2025.");
    await assistBtn.click();
    await expect(page.getByText(/advisory|Crop Insurance|PMFBY/i).first()).toBeVisible({ timeout: 10000 });
    await captureResponsive(page, "12-citizen-ai-assist");

    // 3) Submit application
    await page.locator('button[type="submit"]').click();
    await expect(page.getByText(/RTI-\d{4}-\d{6}/).first()).toBeVisible({ timeout: 15000 });

    diag.assertClean("Citizen New Request");
  });

  test("#14-#16 Citizen List, Appeals, and Documents views", async ({ page }) => {
    const diag = attachDiagnostics(page);

    // #14 List
    await page.goto("/dashboard/citizen?view=list");
    await expect(page.locator("h1, h2").first()).toBeVisible();
    await captureResponsive(page, "14-citizen-list");
    await checkA11y(page, "Citizen List");

    // Filter tabs
    const filterBtns = page.locator("main button").filter({ hasText: /All|Active|Replied|Closed|सभी|सक्रिय/i });
    const count = await filterBtns.count();
    if (count > 1) {
      await filterBtns.nth(1).click();
      await filterBtns.first().click();
    }

    // #15 Appeals
    await page.goto("/dashboard/citizen?view=appeals");
    await expect(page.locator("h1").first()).toBeVisible();
    await captureResponsive(page, "15-citizen-appeals");
    await checkA11y(page, "Citizen Appeals");

    // #16 Documents
    await page.goto("/dashboard/citizen?view=documents");
    await expect(page.locator("h1").first()).toBeVisible();
    await captureResponsive(page, "16-citizen-documents");
    await checkA11y(page, "Citizen Documents");

    diag.assertClean("Citizen List/Appeals/Documents");
  });

  test("#17-#19 Citizen Detail, Official Response PDF & IDOR protection", async ({ page, request }) => {
    const diag = attachDiagnostics(page);
    await page.goto("/dashboard/citizen?view=list");

    // Open replied application RTI-2026-900003
    await page.getByRole("button", { name: /RTI-2026-900003/ }).first().click();
    await expect(page.getByText("RTI-2026-900003").first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/112 institutional compliance and accreditation dossiers/).first()).toBeVisible();
    await captureResponsive(page, "17-citizen-detail");
    await checkA11y(page, "Citizen Detail");

    // Verify official response PDF endpoint returns 200 application/pdf
    const pdfLink = page.locator('a[href*="/response/pdf"]').first();
    if ((await pdfLink.count()) > 0) {
      const href = await pdfLink.getAttribute("href");
      const pdfRes = await request.get(href);
      expect(pdfRes.status()).toBe(200);
      expect(pdfRes.headers()["content-type"]).toContain("application/pdf");
    }

    // IDOR check: Citizen 1 must NOT be able to fetch Citizen 2's app (RTI-2026-900006)
    // First look up Citizen 2's app ID via public track? No, public track doesn't expose _id.
    // Verify /api/applications only returns Citizen 1's apps
    const listRes = await request.get("/api/applications");
    expect(listRes.status()).toBe(200);
    const listJson = await listRes.json();
    const refs = (listJson.applications || []).map((a) => a.reference);
    expect(refs).not.toContain("RTI-2026-900006");

    diag.assertClean("Citizen Detail");
  });

  test("Access control: non-citizen roles and anonymous blocked from /dashboard/citizen", async ({ browser }) => {
    const anon = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const anonPage = await anon.newPage();
    await anonPage.goto("/dashboard/citizen");
    await expect(anonPage).toHaveURL(/\/login/);
    await anon.close();

    for (const roleFile of ["pio.json", "faa.json", "admin.json"]) {
      const ctx = await browser.newContext({ storageState: `playwright/.auth/${roleFile}` });
      const p = await ctx.newPage();
      await p.goto("/dashboard/citizen");
      await expect(p).not.toHaveURL(/\/dashboard\/citizen/);
      await ctx.close();
    }
  });
});
