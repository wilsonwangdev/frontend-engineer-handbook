import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("handbook chapters", () => {
  test("chapter 0 renders title and content", async ({ page }) => {
    await page.goto("/chapter-00");
    await expect(page.getByRole("heading", { name: "如何使用本手册", level: 1 })).toBeVisible();
    await expect(page.locator('[data-testid="nav-术语表"]')).toBeVisible();
  });

  test("chapter 1 renders four delegation tiers", async ({ page }) => {
    await page.goto("/chapter-01");
    const article = page.locator("article");
    await expect(article.getByRole("heading", { level: 1 })).toBeVisible();
    const tiers = article.getByRole("heading", { level: 3, name: /^Tier [1-4][：:]/ });
    await expect(tiers).toHaveCount(4);
    await expect(tiers.first()).toMatchAriaSnapshot("- heading /^Tier 1[：:]/ [level=3]");
    await expect(tiers.last()).toMatchAriaSnapshot("- heading /^Tier 4[：:]/ [level=3]");
  });

  test("sidebar lists chapters and supports navigation", async ({ page }) => {
    await page.goto("/chapter-00");
    const sidebar = page.getByRole("navigation", { name: "章节导航" }).first();
    await expect(sidebar.getByRole("link", { name: /如何使用本手册/ })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: /AI 时代前端工程师的能力地图/ })).toBeVisible();
    await sidebar.getByRole("link", { name: /AI 时代前端工程师的能力地图/ }).click();
    await expect(page).toHaveURL(/chapter-01/);
  });

  test("矮屏下左侧目录可以独立滚动", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 480 });
    await page.goto("/chapter-04/modules");

    const sidebar = page.getByRole("navigation", { name: "章节导航" });
    const lastLink = sidebar.getByRole("link").last();
    await expect(sidebar).toBeVisible();
    await page.evaluate(() => scrollTo({ top: 240, behavior: "instant" }));
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(240);
    await expect(lastLink).not.toBeInViewport();

    await sidebar.hover({ position: { x: 60, y: 100 } });
    await page.mouse.wheel(0, 4000);
    await expect(lastLink).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => scrollY)).toBe(240);

    await page.mouse.wheel(0, -4000);
    await expect(sidebar.getByRole("link").first()).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => scrollY)).toBe(240);
  });

  test("prev/next navigation works", async ({ page }) => {
    await page.goto("/chapter-00");
    await page.getByRole("link", { name: /下一节.*AI 时代/ }).click();
    await expect(page).toHaveURL(/chapter-01/);
    await page.getByRole("link", { name: /上一节.*如何使用本手册/ }).click();
    await expect(page).toHaveURL(/chapter-00/);
  });

  test("chapter pages have no axe a11y violations", async ({ page }) => {
    await page.goto("/chapter-00");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
