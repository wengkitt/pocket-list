import { test, expect } from "@playwright/test";
for (const width of [375, 1280]) {
  test("Explore and share at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    await expect(
      page.getByText("Test Café", { exact: false }).first(),
    ).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.body.scrollWidth))
      .toBeLessThanOrEqual(width);
    await page
      .getByLabel("Destination")
      .selectOption({ label: "Ipoh, Malaysia" });
    await page.reload();
    await expect(page.locator(".grid a")).toHaveCount(1);
    await page.getByLabel("Search").fill("toast");
    await page.getByText("2 visits", { exact: false }).click();
    await page.reload();
    await expect(page.getByText("Milk tea", { exact: true })).toBeVisible();
    await expect(page.getByText("Toast", { exact: true })).toBeVisible();
    await page.getByText("Back to list").click();
    await page.getByLabel("Search").fill("unlisted");
    await page.getByText("Clear filters").click();
    await page.getByRole("button", { name: "Favourites" }).click();
    await expect(page.locator(".grid a")).toHaveCount(1);
    await page.getByRole("button", { name: "Map", exact: true }).click();
    await page.locator(".pin").click();
    await expect(
      page.getByRole("heading", { name: "Test Café" }),
    ).toBeVisible();
  });
}
