import { expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import path from "node:path";

export const SCREENSHOT_DIR = path.join(process.cwd(), "test-results", "screenshots");

export function attachDiagnostics(page, { allowExpected4xx = true } = {}) {
  const consoleErrors = [];
  const pageErrors = [];
  const serverErrors = [];
  const hydrationWarnings = [];

  page.on("console", (msg) => {
    const text = msg.text();
    if (msg.type() === "error") {
      // Ignore expected browser network log when testing 4xx validation responses
      if (allowExpected4xx && text.includes("status of 4")) return;
      // Google-hosted Material Symbols may fail certificate validation in isolated CI networks.
      const sourceUrl = msg.location()?.url || "";
      if (text.includes("ERR_CERT_AUTHORITY_INVALID") && /fonts\.(googleapis|gstatic)\.com/.test(sourceUrl)) return;
      consoleErrors.push(text);
    }
    if (/hydrat|did not match/i.test(text)) {
      hydrationWarnings.push(text);
    }
  });

  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  page.on("response", (res) => {
    if (res.status() >= 500) {
      serverErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  return {
    assertClean(contextLabel = "page") {
      expect(pageErrors, `${contextLabel}: uncaught page errors`).toEqual([]);
      expect(consoleErrors, `${contextLabel}: console errors`).toEqual([]);
      expect(serverErrors, `${contextLabel}: 5xx responses`).toEqual([]);
      expect(hydrationWarnings, `${contextLabel}: hydration warnings`).toEqual([]);
    },
  };
}

export async function captureResponsive(page, name) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${name}-1280.png`), fullPage: false });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${name}-390.png`), fullPage: false });
  await page.setViewportSize({ width: 1280, height: 800 });
}

export async function checkA11y(page, label) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const severe = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  expect(
    severe,
    `${label}: critical/serious axe violations:\n${severe.map((v) => `${v.id} (${v.impact}): ${v.description}`).join("\n")}`
  ).toEqual([]);
}
