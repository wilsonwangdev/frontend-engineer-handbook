import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";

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
  await expect(lab.locator('pre[aria-label="package.json"]')).toContainText("3.0.1");
  await lab.getByRole("button", { name: "pnpm-lock.yaml" }).click();
  await expect(lab.locator('pre[aria-label="pnpm-lock.yaml"]')).toContainText("lockfileVersion");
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

test("子目录箭头和文件夹图标跟随自己的展开状态", async ({ page }) => {
  await page.goto("/chapter-06/ci-and-delivery");
  const tree = page.getByRole("group", { name: "选择实验文件" });
  const parent = tree.locator("summary").filter({ hasText: /^\.github$/ });
  const child = tree.locator("summary").filter({ hasText: /^workflows$/ });
  const parentArrow = parent.locator(".lucide-chevron-right");
  const childArrow = child.locator(".lucide-chevron-right");

  await expect(parentArrow).toHaveCSS("rotate", "90deg");
  await expect(childArrow).toHaveCSS("rotate", "90deg");
  await child.press("Enter");
  await expect(tree.getByRole("button", { name: ".github/workflows/ci.yml" })).toBeHidden();
  await expect(childArrow).toHaveCSS("rotate", "none");
  await expect(child.locator(".lucide-folder")).toBeVisible();
  await expect(child.locator(".lucide-folder-open")).toBeHidden();
  await expect(parentArrow).toHaveCSS("rotate", "90deg");

  await child.click();
  await expect(tree.getByRole("button", { name: ".github/workflows/ci.yml" })).toBeVisible();
  await expect(childArrow).toHaveCSS("rotate", "90deg");
  await expect(child.locator(".lucide-folder-open")).toBeVisible();
});

for (const { path, id, entry, text } of [
  {
    path: "/chapter-07/testing-strategy",
    id: "testing-strategy",
    entry: "tests/e2e/checkout.spec.mjs",
    text: "应付 ¥90.00",
  },
  {
    path: "/chapter-07/type-checking",
    id: "type-checking",
    entry: "src/price.ts",
    text: 'formatPrice("12.99")',
  },
  {
    path: "/chapter-06/ci-and-delivery",
    id: "ci-and-delivery",
    entry: ".github/workflows/ci.yml",
    text: "name: Web CI",
  },
]) {
  test(`${id} 的 ZIP 保留目录与练习文件名`, async ({ page }) => {
    await page.goto(path);
    const archive = page.getByRole("link", { name: "下载完整示例（ZIP）" });
    const pending = page.waitForEvent("download");
    await archive.click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe(`${id}.zip`);

    const files = unzipSync(await readFile(await download.path()));
    const prefix = `${id}/`;
    const source = files[prefix + entry];
    if (!source) throw new Error(`Missing ZIP entry: ${prefix + entry}`);
    expect(strFromU8(source)).toContain(text);
    expect(files[prefix + "package.json"]).toBeDefined();
    expect(files[prefix + entry + ".txt"]).toBeUndefined();
  });
}

for (const width of [390, 820, 1440]) {
  test(`${width}px 下实验源码区固定高度并在面板内滚动`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await page.goto("/chapter-06/vite-and-build-tools");
    const lab = page.getByRole("region", { name: "从源码入口到构建产物" });
    const files = lab.getByRole("group", { name: "选择实验文件" });
    const editor = lab.locator("pre[aria-label]");
    const shortFile = ["src/title.ts", "手册首页"] as const;
    const longFile = ["pnpm-lock.yaml", "lockfileVersion"] as const;

    const folder = files.locator("summary").getByText("src", { exact: true });
    const source = files.getByRole("button", { name: shortFile[0], exact: true });
    await expect(source).toBeHidden();
    await folder.locator("..").press("Enter");
    await source.press("Enter");
    await expect(editor).toContainText(shortFile[1]);
    const keyword = editor.locator('span[style*="--shiki-light"]').filter({ hasText: /^export$/ });
    await expect(keyword).toBeVisible();
    const lightColor = await keyword.evaluate((element) => {
      document.documentElement.dataset.theme = "light";
      return getComputedStyle(element).color;
    });
    const darkColor = await keyword.evaluate((element) => {
      document.documentElement.dataset.theme = "dark";
      return getComputedStyle(element).color;
    });
    expect(lightColor).not.toBe(darkColor);
    const short = await editor.evaluate((element) => ({
      height: element.clientHeight,
      scrollHeight: element.scrollHeight,
      panelHeight: element.parentElement?.clientHeight,
    }));
    expect(short.height).toBeGreaterThan(180);
    expect(short.scrollHeight).toBe(short.height);

    await files.getByRole("button", { name: longFile[0], exact: true }).click();
    await expect(editor).toContainText(longFile[1]);
    const long = await editor.evaluate((element) => {
      const style = getComputedStyle(element);
      element.scrollTop = 100;
      return {
        height: element.clientHeight,
        scrollHeight: element.scrollHeight,
        panelHeight: element.parentElement?.clientHeight,
        scrollTop: element.scrollTop,
        radius: style.borderTopLeftRadius,
        background: style.backgroundColor,
        border: style.borderTopWidth,
      };
    });
    expect(long.height).toBe(short.height);
    expect(long.panelHeight).toBe(short.panelHeight);
    expect(long.scrollHeight).toBeGreaterThan(long.height);
    expect(long.scrollTop).toBeGreaterThan(0);
    expect(long.radius).toBe("0px");
    expect(long.background).toBe("rgba(0, 0, 0, 0)");
    expect(long.border).toBe("0px");

    await files.getByRole("button", { name: shortFile[0], exact: true }).click();
    await expect(editor).toContainText(shortFile[1]);
    expect(await editor.evaluate((element) => element.scrollTop)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
