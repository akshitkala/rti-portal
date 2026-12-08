import { test as setup, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const authDir = path.join(process.cwd(), "playwright", ".auth");

const ACCOUNTS = [
  {
    key: "citizen",
    email: "citizen.demo@rtiportal.local",
    password: process.env.SEED_CITIZEN_PASSWORD || "DemoCitizen!2026",
    expectedPath: "/dashboard/citizen",
  },
  {
    key: "pio",
    email: "pio.fin-tax@rtiportal.local",
    password: process.env.SEED_OFFICER_PASSWORD || "DemoOfficer!2026",
    expectedPath: "/dashboard/officer",
  },
  {
    key: "faa",
    email: "faa.fin@rtiportal.local",
    password: process.env.SEED_FAA_PASSWORD || "DemoFaaUser!2026",
    expectedPath: "/dashboard/faa",
  },
  {
    key: "admin",
    email: "admin.demo@rtiportal.local",
    password: process.env.SEED_ADMIN_PASSWORD || "DemoAdmin!2026",
    expectedPath: "/dashboard/admin",
  },
];

setup("authenticate all 4 roles and save storageState", async ({ browser }) => {
  fs.mkdirSync(authDir, { recursive: true });

  for (const acc of ACCOUNTS) {
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto("/login");
    await page.locator('input[name="email"]').fill(acc.email);
    await page.locator('input[name="password"]').fill(acc.password);
    await page.locator('button[type="submit"]').click();

    await page.waitForURL(`**${acc.expectedPath}**`, { timeout: 15000 });
    await expect(page).not.toHaveURL(/\/login/);

    // Confirm session cookie and role-specific dashboard rendered
    const cookies = await context.cookies();
    expect(cookies.some((c) => c.name === "rti_session" && c.value.length > 10)).toBeTruthy();

    await context.storageState({ path: path.join(authDir, `${acc.key}.json`) });
    await context.close();
  }
});
