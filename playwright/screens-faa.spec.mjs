import { test, expect } from "@playwright/test";
import { attachDiagnostics, captureResponsive, checkA11y } from "./helpers.mjs";

test.describe("Phase 2 — FAA Screens (#31-#35)", () => {
  test.use({ storageState: "playwright/.auth/faa.json" });

  test("#31-#35 FAA Queue, Hearings, Orders, and Authority Scoping", async ({ page, request }) => {
    const diag = attachDiagnostics(page);

    // #31 FAA Queue
    await page.goto("/dashboard/faa");
    await expect(page.locator("h1").first()).toBeVisible();
    const mainText = await page.locator("main").innerText();
    // Finance FAA should see Finance appeal APP-2026-900001
    expect(mainText).toContain("APP-2026-900001");
    // Must NOT see other authorities' appeals (e.g. Health APP-2026-900002, Road Transport APP-2026-900004)
    expect(mainText).not.toContain("APP-2026-900002");
    expect(mainText).not.toContain("APP-2026-900004");
    await captureResponsive(page, "31-faa-queue");
    await checkA11y(page, "FAA Queue");

    // #32 Hearings
    await page.goto("/dashboard/faa?view=hearings");
    await expect(page.locator("h1").first()).toBeVisible();
    await captureResponsive(page, "32-faa-hearings");
    await checkA11y(page, "FAA Hearings");

    // #33 Issued Orders
    await page.goto("/dashboard/faa?view=orders");
    await expect(page.locator("h1").first()).toBeVisible();
    await captureResponsive(page, "33-faa-orders");
    await checkA11y(page, "FAA Orders");

    // API scoping check
    const res = await request.get("/api/appeals");
    expect(res.status()).toBe(200);
    const json = await res.json();
    const refs = (json.appeals || []).map((a) => a.reference);
    expect(refs).toContain("APP-2026-900001");
    expect(refs).not.toContain("APP-2026-900002");

    diag.assertClean("FAA Screens");
  });

  test("Access control: non-FAA roles and anonymous blocked from /dashboard/faa", async ({ browser }) => {
    const anon = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const anonPage = await anon.newPage();
    await anonPage.goto("/dashboard/faa");
    await expect(anonPage).toHaveURL(/\/login/);
    await anon.close();

    for (const roleFile of ["citizen.json", "pio.json", "admin.json"]) {
      const ctx = await browser.newContext({ storageState: `playwright/.auth/${roleFile}` });
      const p = await ctx.newPage();
      await p.goto("/dashboard/faa");
      await expect(p).not.toHaveURL(/\/dashboard\/faa/);
      await ctx.close();
    }
  });
});
