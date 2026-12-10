import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ChapterLab } from "./chapter-lab";

it("本地练习从同一份源码生成高亮并保留下载文件名", async () => {
  const page = renderToStaticMarkup(await ChapterLab({ id: "code-standards" }));
  const container = document.createElement("div");
  container.innerHTML = page;

  const source = container.querySelector('pre[aria-label="src/price.js"]');
  expect(source?.textContent).toContain('const currency = "CNY"');
  expect(source?.querySelector("code > .line span")?.getAttribute("style")).toContain(
    "--shiki-light",
  );
  const download = container.querySelector('a[download="price.js"]');
  expect(download?.getAttribute("href")).toBe("/labs/code-standards/src/price.js.txt");
});
