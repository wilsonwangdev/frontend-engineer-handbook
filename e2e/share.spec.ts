import { test, expect } from "@playwright/test";

test.describe("Share", () => {
  test("share button visible on chapter page", async ({ page }) => {
    await page.goto("/chapter-05/styling-solutions");
    await expect(page.getByRole("button", { name: /分享|复制链接/ })).toBeVisible();
  });

  test("heading anchor buttons exist on page", async ({ page }) => {
    await page.goto("/chapter-05/styling-solutions");
    await expect(page.locator('[data-testid="heading-anchor"]').first()).toBeVisible();
  });

  test("章节引用可直接访问的静态 PNG", async ({ page, request }) => {
    const chapter = "/chapter-07/testing-strategy";
    await page.goto(chapter);
    const imagePath = `/og${chapter}.png`;
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      new RegExp(`${imagePath.replace(".", "\\.")}$`),
    );
    const image = await request.get(imagePath);
    expect(image.ok()).toBe(true);
    expect(image.headers()["content-type"]).toContain("image/png");
    const bytes = await image.body();
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
  });
});
