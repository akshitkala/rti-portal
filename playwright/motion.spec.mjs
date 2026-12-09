import { test, expect } from "@playwright/test";

test.describe("Motion accessibility", () => {
  test.use({ reducedMotion: "reduce" });

  test("content stays visible and controls work with reduced motion", async ({ page }) => {
    await page.goto("/?auth=login");
    await expect(page.locator("#top h1")).toBeVisible();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();

    const reduced = await page.evaluate(() => {
      const button = document.querySelector("button");
      return {
        preference: matchMedia("(prefers-reduced-motion: reduce)").matches,
        transition: getComputedStyle(button).transitionDuration,
      };
    });
    expect(reduced.preference).toBe(true);
    expect(reduced.transition.split(",").every((duration) => parseFloat(duration) < 0.001)).toBe(true);

    const email = page.locator('input[name="email"]');
    await email.fill("motion@example.test");
    await expect(email).toHaveValue("motion@example.test");
  });
});
