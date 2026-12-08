import { expect, test } from "@playwright/test";

test("手册实验先展示本地文件，点击后才打开在线项目", async ({ page }) => {
  const requests: string[] = [];
  await page.route("https://stackblitz.com/**", async (route) => {
    requests.push(route.request().method());
    await route.abort();
  });

  await page.goto("/chapter-06/package-management");
  const lab = page.getByRole("region", { name: "改清单，跑冻结安装" });
  const heading = lab.getByRole("heading");
  const headingInset = await heading.evaluate((element) => {
    const header = element.closest("header");
    if (!header) throw new Error("Lab heading must be inside its header");
    return {
      distance: element.getBoundingClientRect().top - header.getBoundingClientRect().top,
      padding: Number.parseFloat(getComputedStyle(header).paddingTop),
    };
  });
  expect(headingInset.distance).toBeCloseTo(headingInset.padding);
  const anchor = heading.getByRole("button", { name: "复制此节链接" });
  await expect(anchor).toBeVisible();
  await anchor.scrollIntoViewIfNeeded();
  expect(
    await anchor.evaluate((button) => {
      const { x, y, width, height } = button.getBoundingClientRect();
      const card = button.closest("section")?.getBoundingClientRect();
      return (
        !!card &&
        x >= card.left &&
        x + width <= card.right &&
        button.contains(document.elementFromPoint(x + width / 2, y + height / 2))
      );
    }),
  ).toBe(true);
  await expect(lab.getByLabel("package.json", { exact: true })).toContainText("3.0.1");
  await lab.getByRole("button", { name: "pnpm-lock.yaml" }).click();
  await expect(lab.getByLabel("pnpm-lock.yaml", { exact: true })).toContainText("lockfileVersion");
  await lab.getByText("查看本地实测记录", { exact: true }).click();
  await expect(lab.getByText(/ERR_PNPM_OUTDATED_LOCKFILE/)).toBeVisible();
  expect(requests).toEqual([]);

  await lab.getByRole("button", { name: "打开在线实验" }).click();
  await expect(lab.locator("iframe")).toHaveAttribute("title", /在线编辑器/);
  await expect.poll(() => requests).toContain("POST");
  await lab.getByRole("button", { name: "关闭在线实验" }).click();
  await expect(lab.locator("iframe")).toHaveCount(0);
  await expect(lab.getByText(/ERR_PNPM_OUTDATED_LOCKFILE/)).toBeVisible();
});
