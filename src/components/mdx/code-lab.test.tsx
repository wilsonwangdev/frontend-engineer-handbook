import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CodeLab } from "./code-lab";

const sdk = vi.hoisted(() => ({
  embedProject: vi.fn(),
  openProject: vi.fn(),
}));
vi.mock("@stackblitz/sdk", () => ({ default: sdk }));

const project = {
  title: "冻结安装",
  description: "比较两次安装结果。",
  template: "node" as const,
  files: { "package.json": '{"name":"lab"}', "pnpm-lock.yaml": "lockfileVersion: '9.0'" },
};

describe("CodeLab", () => {
  let container: HTMLElement;
  let root: Root;

  function button(label: string) {
    const match = Array.from(container.querySelectorAll("button")).find(
      (element) => element.textContent === label,
    );
    if (!match) throw new Error(`Button missing: ${label}`);
    return match;
  }

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    sdk.embedProject.mockReset().mockImplementation((target: HTMLElement) => {
      target.replaceWith(document.createElement("iframe"));
      return Promise.resolve();
    });
    sdk.openProject.mockReset();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() =>
      root.render(
        <CodeLab
          project={project}
          online="embedded"
          entryFile="package.json"
          downloads={{
            "package.json": "/labs/frozen-lockfile/package.json",
            "pnpm-lock.yaml": "/labs/frozen-lockfile/pnpm-lock.yaml",
          }}
          recordings={[{ title: "清单已修改", output: "ERR_PNPM_OUTDATED_LOCKFILE" }]}
        />,
      ),
    );
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  it("在启动在线项目之前即可切换和下载实验文件", () => {
    expect(sdk.embedProject).not.toHaveBeenCalled();
    act(() => button("pnpm-lock.yaml").click());
    expect(button("pnpm-lock.yaml").getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector('pre[aria-label="pnpm-lock.yaml"]')?.textContent).toContain(
      "lockfileVersion",
    );
    expect(container.querySelector("a[download]")?.getAttribute("href")).toBe(
      "/labs/frozen-lockfile/pnpm-lock.yaml",
    );
  });

  it("重置时丢弃原 iframe 并重新加载初始文件", async () => {
    await act(async () => button("打开在线实验").click());
    const firstFrame = container.querySelector("iframe");
    expect(firstFrame?.title).toContain(project.title);
    expect(firstFrame?.allow).toBe("cross-origin-isolated *; clipboard-write *; fullscreen *");
    expect(sdk.embedProject).toHaveBeenCalledWith(
      expect.any(HTMLDivElement),
      project,
      expect.anything(),
    );

    await act(async () => button("重置在线实验").click());
    expect(firstFrame?.isConnected).toBe(false);
    expect(sdk.embedProject).toHaveBeenCalledTimes(2);
    expect(container.querySelector('[role="status"]')?.textContent).toContain("已连接");
  });

  it("在线连接失败时仍提供本地结果和新标签页入口", async () => {
    sdk.embedProject.mockRejectedValueOnce(new Error("Network unavailable"));
    await act(async () => button("打开在线实验").click());
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector('[role="status"]')?.textContent).toContain("未能连接");
    expect(container.textContent).toContain("ERR_PNPM_OUTDATED_LOCKFILE");
    act(() => button("在 StackBlitz 新标签页打开").click());
    expect(sdk.openProject).toHaveBeenCalledWith(project, {
      openFile: "package.json",
      view: "default",
    });
  });

  it.each([
    { mode: undefined, newTab: false },
    { mode: "new-tab" as const, newTab: true },
  ])("按模式 $mode 提供运行入口，可下载原文件名", ({ mode, newTab }) => {
    act(() =>
      root.render(
        <CodeLab
          key="local"
          project={{
            title: "本地类型检查",
            description: "查看触发类型错误的源码。",
            files: { "src/price.ts": 'formatPrice("12.99");' },
          }}
          entryFile="src/price.ts"
          online={mode}
          downloads={{ "src/price.ts": "/labs/type-checking/src/price.ts.txt" }}
          recordings={[{ title: "类型错误", output: "TS2345" }]}
        />,
      ),
    );
    const download = container.querySelector('a[download="price.ts"]');
    expect(download?.getAttribute("href")).toBe("/labs/type-checking/src/price.ts.txt");
    expect(container.textContent).toContain("TS2345");
    expect(container.textContent).not.toContain("打开在线实验");
    expect(container.textContent?.includes("在 StackBlitz 新标签页打开")).toBe(newTab);
    expect(sdk.embedProject).not.toHaveBeenCalled();
  });
});
