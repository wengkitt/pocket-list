import { test, expect } from "@playwright/test";
for (const width of [390, 1360]) {
  test("Hong Kong guide at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 880 });
    await page.goto("/");
    const cards = page.locator("article");
    const search = page.getByRole("searchbox");
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    await expect(cards).toHaveCount(9);
    await page.waitForLoadState("networkidle");
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await search.fill("燒鵝");
    await expect(cards).toHaveCount(1);
    await cards.locator(".card").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page).toHaveURL(/#kams$/);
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
    await click("Noodles");
    await expect(cards).toHaveCount(2);
    await page.getByLabel("Filter by area").selectOption("Jordan");
    await expect(cards).toHaveCount(0);
    await click("Clear filters");
    await page.getByLabel("Sort").selectOption("Name A–Z");
    await expect(cards.first()).toContainText("Australia Dairy");
    await click("Worth the hype?");
    await search.fill("har gow");
    await expect(cards).toHaveCount(1);
    await click("Map");
    await expect(page.locator(".pin")).toHaveCount(9);
    await page.locator(".pin").first().click();
    await expect(page.locator("dialog")).toContainText("Kam Wah");
  });
}
