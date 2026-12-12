import { test, expect } from "@playwright/test";
for (const width of [390, 1360]) {
  test("Hong Kong guide at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 880 });
    await page.goto("/");
    const cards = page.locator("article");
    const search = page.getByRole("searchbox");
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    if (await page.getByRole("status").isVisible()) {
      await expect(page.getByRole("status")).toContainText(
        "No spots published yet",
      );
      await expect(cards).toHaveCount(0);
      await expect(page.getByText("Kam Wah Cafe")).toHaveCount(0);
      await click("Check for updates");
      await expect(page.getByRole("status")).toContainText(
        "No spots published yet",
      );
      expect(
        await page.evaluate(() => document.body.scrollWidth),
      ).toBeLessThanOrEqual(width);
      return;
    }
    const total = await cards.count();
    expect(total).toBeGreaterThan(0);
    const name = await cards.first().locator("h3").innerText();
    await page.waitForLoadState("networkidle");
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await search.fill(name);
    await cards.first().locator(".card").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page).toHaveURL(/#.+$/);
    await expect(
      page.getByRole("link", { name: "Search Threads" }),
    ).toHaveAttribute("href", /threads[.]com[/]search/);
    await click("Save");
    await page.reload();
    await expect(page.locator("dialog")).toBeVisible();
    await click("Close");
    await page.locator(".saveNav").click();
    await expect(cards).toHaveCount(1);
    const exported = page.waitForEvent("download");
    await click("Export");
    expect((await exported).suggestedFilename()).toContain("Hong-Kong");
    await click("Discover");
    await click("Worth the hype?");
    await search.fill(name);
    await expect(cards.first()).toContainText(name);
    await click("Map");
    await expect(page.locator(".pin")).toHaveCount(total);
    await page.locator(".pin").first().click();
    await expect(page.locator("dialog")).toBeVisible();
  });
}
