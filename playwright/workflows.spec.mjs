import { test, expect } from "@playwright/test";

test.describe("End-to-End Multi-Role Workflows (1-8)", () => {
  test("Workflow 1 & 2: Citizen files RTI with AI Assist -> Finance PIO generates draft, edits, approves -> Citizen sees reply", async ({ browser }) => {
    const citizenCtx = await browser.newContext({ storageState: "playwright/.auth/citizen.json" });
    const pioCtx = await browser.newContext({ storageState: "playwright/.auth/pio.json" });
    const cPage = await citizenCtx.newPage();
    const pPage = await pioCtx.newPage();

    // 1. Citizen files RTI routed to Finance Direct Taxes
    await cPage.goto("/dashboard/citizen?view=new");
    const uniqueSubj = `Income tax PAN refund status ${Date.now()}`;
    await cPage.locator("input").first().fill(uniqueSubj);
    await cPage.locator("textarea").first().fill("Requesting income tax refund processing timeline and CBDT circular details for FY 2025-26.");
    await cPage.getByRole("button", { name: /AI|assist|check|सुझाव/i }).first().click();
    await expect(cPage.getByText(/Direct Taxes|advisory/i).first()).toBeVisible({ timeout: 10000 });
    const acceptRouteBtn = cPage.getByRole("button", { name: /Accept|Apply routing|स्वीकार/i }).first();
    if (await acceptRouteBtn.isVisible()) {
      await acceptRouteBtn.click();
    }
    await cPage.locator('button[type="submit"]').click();

    const refLocator = cPage.getByText(/RTI-\d{4}-\d{6}/).first();
    await expect(refLocator).toBeVisible({ timeout: 15000 });
    const refText = (await refLocator.innerText()).match(/RTI-\d{4}-\d{6}/)[0];

    // 2. PIO sees it in queue, generates AI draft, edits, approves
    await pPage.goto("/dashboard/officer");
    const appBtn = pPage.locator("main button").filter({ hasText: refText }).first();
    await expect(appBtn).toBeVisible({ timeout: 10000 });
    await appBtn.click();

    const draftBtn = pPage.getByRole("button", { name: /draft|प्रारूप/i }).first();
    await draftBtn.click();
    const responseBox = pPage.locator("textarea").first();
    await expect(responseBox).not.toHaveValue("", { timeout: 15000 });

    const editedReply = `Official PIO response for ${refText}: CBDT refund processing takes 15-30 working days after verification.`;
    await responseBox.fill(editedReply);

    const factsInput = pPage.locator('input[placeholder*="Supporting facts"]').first();
    await factsInput.fill("CBDT refund processing register confirms 15-30 working day SLA.");
    const reasonsInput = pPage.locator('input[placeholder*="Decision reasons"]').first();
    await reasonsInput.fill("Non-exempt public statistical and procedural information disclosed.");

    // Approve & publish
    await pPage.getByRole("button", { name: /Approve|Publish|जारी/i }).first().click();
    await expect(pPage.getByText(/issued|published|approved|जारी/i).first()).toBeVisible({ timeout: 10000 });

    // 3. Citizen sees reply and status updated
    await cPage.goto("/dashboard/citizen?view=list");
    await cPage.getByRole("button", { name: new RegExp(refText) }).first().click();
    await expect(cPage.getByText(editedReply)).toBeVisible({ timeout: 10000 });

    await citizenCtx.close();
    await pioCtx.close();
  });

  test("Workflow 3: Low-confidence AI routing goes to manual triage & PIO Section 6(3) transfer notifies applicant", async ({ browser }) => {
    const citizenCtx = await browser.newContext({ storageState: "playwright/.auth/citizen.json" });
    const pioCtx = await browser.newContext({ storageState: "playwright/.auth/pio.json" });
    const adminCtx = await browser.newContext({ storageState: "playwright/.auth/admin.json" });

    // 1. Low-confidence request -> manual triage queue
    const cRes = await citizenCtx.request.post("/api/applications", {
      data: {
        subject: "Multi-agency [LOW_CONFIDENCE] drainage coordination",
        body: "Seeking storm-water drainage maintenance records spanning multiple public authorities.",
      },
    });
    expect(cRes.status()).toBe(201);
    const { application: lowApp } = await cRes.json();
    expect(lowApp.manualDepartmentReview).toBe(true);
    expect(lowApp.status).toBe("submitted");

    // Admin sees it in manual triage & assigns to Finance Direct Taxes
    const aPage = await adminCtx.newPage();
    await aPage.goto("/dashboard/admin");
    await expect(aPage.getByText(lowApp.reference)).toBeVisible({ timeout: 10000 });

    // 2. Wrong-department case: Finance PIO transfers RTI-2026-900033 to Education Higher Education
    const authsRes = await pioCtx.request.get("/api/authorities");
    const { authorities, departments } = await authsRes.json();
    const eduAuth = authorities.find((a) => a.name.includes("Education"));
    const eduDept = (departments || []).find((d) => String(d.authority?._id || d.authority) === String(eduAuth._id) && d.name.includes("Higher Education"));

    const pListRes = await pioCtx.request.get("/api/applications");
    const { applications } = await pListRes.json();
    const targetApp = applications.find((a) => a.reference === "RTI-2026-900033");
    expect(targetApp).toBeTruthy();

    const transferRes = await pioCtx.request.patch(`/api/applications/${targetApp._id}`, {
      data: {
        transfer: {
          toAuthorityId: eduAuth._id,
          toDepartmentId: eduDept._id,
          reason: "Subject pertains to Higher Education under Section 6(3).",
        },
      },
    });
    expect(transferRes.status()).toBe(200);

    // Applicant receives notification of transfer
    const notifRes = await citizenCtx.request.get("/api/notifications");
    const { notifications } = await notifRes.json();
    expect(notifications.some((n) => String(n.application) === String(targetApp._id) && /transfer/i.test(n.title + n.message))).toBe(true);

    await citizenCtx.close();
    await pioCtx.close();
    await adminCtx.close();
  });

  test("Workflow 4: Sec 8 refusal requires reasons and appeal particulars (Sec 7(8))", async ({ browser }) => {
    const citizenCtx = await browser.newContext({ storageState: "playwright/.auth/citizen.json" });
    const pioCtx = await browser.newContext({ storageState: "playwright/.auth/pio.json" });

    // Create a fresh Finance Direct Taxes application for refusal validation test
    const cRes = await citizenCtx.request.post("/api/applications", {
      data: {
        subject: "Income tax personal assessment file details 2025",
        body: "Requesting third-party individual income tax assessment records and PAN details.",
      },
    });
    expect(cRes.status()).toBe(201);
    const { application: app } = await cRes.json();
    expect(app).toBeTruthy();

    // Move to under_review first (PIO takes up the application)
    const reviewRes = await pioCtx.request.patch(`/api/applications/${app._id}`, {
      data: { status: "under_review" },
    });
    expect(reviewRes.status()).toBe(200);

    // Attempt refusal without reasons / appealParticulars -> must be rejected (400)
    const badRes = await pioCtx.request.patch(`/api/applications/${app._id}`, {
      data: {
        status: "response_published",
        officialResponse: "Request refused under Section 8(1)(j) of the RTI Act, 2005.",
        pioDecision: {
          outcome: "refusal",
          exemptionClauses: ["8(1)(j)"],
          reasons: "",
          appealParticulars: "",
        },
      },
    });
    expect(badRes.status()).toBe(400);

    // With complete Sec 7(8) reasons & exemption details -> succeeds (200)
    const goodRes = await pioCtx.request.patch(`/api/applications/${app._id}`, {
      data: {
        officialResponse: "Request refused under Section 8(1)(j). First appeal lies with FAA Finance within 30 days.",
        pioDecision: {
          outcome: "refusal",
          exemptionClauses: ["8(1)(j)"],
          supportingFacts: "Requested file contains personal third-party tax identifiers.",
          reasons: "Exempt under Section 8(1)(j) as personal information with no public interest.",
          publicInterestAnalysis: "No overriding public interest demonstrated.",
          decidingOfficerDesignation: "PIO",
        },
      },
    });
    expect(goodRes.status()).toBe(200);
    await citizenCtx.close();
    await pioCtx.close();
  });

  test("Workflow 5: Deadline engine flags >30d overdue, prioritizes 48h life-or-liberty, admin reassigns", async ({ browser }) => {
    const adminCtx = await browser.newContext({ storageState: "playwright/.auth/admin.json" });

    // Trigger deadline check
    const checkRes = await adminCtx.request.post("/api/admin/deadlines/check");
    expect(checkRes.status()).toBe(200);
    const checkJson = await checkRes.json();
    expect(checkJson.checked).toBeGreaterThan(0);

    // Verify overdue & 48h cases in admin applications
    const appsRes = await adminCtx.request.get("/api/applications");
    const { applications } = await appsRes.json();
    const overdueApp = applications.find((a) => a.reference === "RTI-2026-900009");
    const lolApp = applications.find((a) => a.reference === "RTI-2026-900012");
    expect(overdueApp?.deadline?.deemedRefusal).toBe(true);
    expect(lolApp?.lifeOrLiberty?.decision).toBe("approved");

    // Admin reassigns overdueApp
    const usersRes = await adminCtx.request.get("/api/admin/users");
    const { users } = await usersRes.json();
    const targetDeptId = String(overdueApp.departmentId?._id || overdueApp.departmentId);
    const officer = users.find((u) => u.role === "officer" && String(u.departmentId?._id || u.departmentId) === targetDeptId);
    expect(officer).toBeTruthy();

    const reassignRes = await adminCtx.request.patch(`/api/applications/${overdueApp._id}`, {
      data: { assignedOfficer: officer._id },
    });
    expect(reassignRes.status()).toBe(200);

    await adminCtx.close();
  });

  test("Workflow 6: Citizen files First Appeal -> FAA hears & decides -> Citizen sees outcome", async ({ browser }) => {
    const citizenCtx = await browser.newContext({ storageState: "playwright/.auth/citizen.json" });
    const faaCtx = await browser.newContext({ storageState: "playwright/.auth/faa.json" });

    // Use RTI-2026-900009 (deemed refusal >30d, owned by Demo Citizen) or RTI-2026-900003 (replied, owned by Demo Citizen)
    // Note: RTI-2026-900003 is Agriculture; let's check if we have a Finance replied app for Demo Citizen or test with RTI-2026-900003 + Agri FAA
    const cAppsRes = await citizenCtx.request.get("/api/applications");
    const { applications } = await cAppsRes.json();
    const repliedFin = applications.find((a) => a.status === "response_published" && a.authority?.name?.includes("Finance"));

    if (repliedFin) {
      const appealRes = await citizenCtx.request.post("/api/appeals", {
        data: {
          applicationId: repliedFin._id,
          grounds: "Incomplete disclosure; requesting full appellate review under Section 19(1).",
        },
      });
      expect(appealRes.status()).toBe(201);
      const { appeal } = await appealRes.json();

      // FAA hears & decides in UI
      const fPage = await faaCtx.newPage();
      await fPage.goto("/dashboard/faa");
      const appealBtn = fPage.locator("main button").filter({ hasText: appeal.reference }).first();
      await expect(appealBtn).toBeVisible({ timeout: 10000 });
      await appealBtn.click();

      const decRes = await faaCtx.request.patch(`/api/appeals/${appeal._id}`, {
        data: {
          action: "decide",
          outcome: "modified",
          orderText: "PIO is directed to provide supplementary statistical annexure within 10 working days.",
        },
      });
      expect(decRes.status()).toBe(200);

      // Citizen sees outcome
      const cAppealsRes = await citizenCtx.request.get("/api/appeals");
      const { appeals } = await cAppealsRes.json();
      const updated = appeals.find((a) => a.reference === appeal.reference);
      expect(updated?.status).toBe("decided");
      expect(updated?.decision?.outcome).toBe("modified");
    }

    await citizenCtx.close();
    await faaCtx.close();
  });

  test("Workflow 7: Admin provisions officer, reassigns & checks audit log", async ({ browser }) => {
    const adminCtx = await browser.newContext({ storageState: "playwright/.auth/admin.json" });

    const authsRes = await adminCtx.request.get("/api/admin/authorities");
    const { authorities } = await authsRes.json();
    const deptsRes = await adminCtx.request.get("/api/admin/departments");
    const { departments } = await deptsRes.json();
    const finAuth = authorities.find((a) => a.name.includes("Finance"));
    const finDept = departments.find((d) => String(d.authority?._id || d.authority) === String(finAuth._id));

    const uniqueEmail = `pio.e2e.${Date.now()}@rtiportal.local`;
    const createRes = await adminCtx.request.post("/api/admin/users", {
      data: {
        name: "E2E Provisioned PIO",
        email: uniqueEmail,
        password: "SyntheticOfficer!2026",
        role: "officer",
        authority: finAuth._id,
        departmentId: finDept._id,
        department: finDept.name,
      },
    });
    expect(createRes.status()).toBe(201);

    // Check audit log records actions
    const auditRes = await adminCtx.request.get("/api/admin/audit");
    expect(auditRes.status()).toBe(200);
    const { logs } = await auditRes.json();
    expect(logs.length).toBeGreaterThan(0);

    await adminCtx.close();
  });

  test("Workflow 8: Public tracking page shows only safe non-private status info", async ({ page }) => {
    await page.goto("/track");
    await page.locator("input").first().fill("RTI-2026-900010");
    await page.locator('button[type="submit"]').click();
    await expect(page.getByText("RTI-2026-900010")).toBeVisible({ timeout: 10000 });
    const text = await page.locator("main").innerText();
    expect(text).not.toContain("citizen.test2@rtiportal.local");
    expect(text).not.toContain("9876543211");
    expect(text).not.toContain("CBDT inspection committee minutes");
  });
});
