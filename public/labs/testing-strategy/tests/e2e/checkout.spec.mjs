import { expect, test } from "@playwright/test";

test("使用优惠后更新应付金额", async ({ page }) => {
  await page.goto("/");
  const total = page.getByRole("status");
  await expect(total).toHaveText("应付 ¥100.00");

  await page.getByRole("button", { name: "使用优惠" }).click();

  await expect(total).toHaveText("应付 ¥90.00");
});
