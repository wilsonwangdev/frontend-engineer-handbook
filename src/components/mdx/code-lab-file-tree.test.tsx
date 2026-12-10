import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { CodeLabFileTree } from "./code-lab-file-tree";

it("按完整路径区分不同目录的同名文件，并展开入口文件的祖先", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  const root = createRoot(container);
  const onSelect = vi.fn();

  try {
    act(() =>
      root.render(
        <CodeLabFileTree
          paths={["apps/store/index.mjs", "packages/price/index.mjs"]}
          selected="apps/store/index.mjs"
          entryFile="apps/store/index.mjs"
          sourceId="editor"
          onSelect={onSelect}
        />,
      ),
    );
    const store = container.querySelector<HTMLButtonElement>('[aria-label="apps/store/index.mjs"]');
    const price = container.querySelector<HTMLButtonElement>(
      '[aria-label="packages/price/index.mjs"]',
    );
    expect(container.querySelectorAll("details[open]")).toHaveLength(2);
    expect(store?.closest("details")?.open).toBe(true);
    expect(store?.getAttribute("aria-pressed")).toBe("true");
    expect(price?.closest("details")?.open).toBe(false);
    expect(price?.getAttribute("aria-controls")).toBe("editor");
    act(() => price?.click());
    expect(onSelect).toHaveBeenCalledWith("packages/price/index.mjs");
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
