import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ComponentPropsWithoutRef } from "react";
import { Callout } from "@/components/ui/callout";
import { TierBadge } from "@/components/handbook/tier-badge";
import { CopyButton } from "@/components/mdx/copy-button";
import { CodeLab } from "@/components/mdx/code-lab";
import {
  FlexAxisDiagram,
  CardAlignmentMisalignedDemo,
  CardAlignmentFixedDemo,
} from "@/components/mdx/diagrams";
import {
  AvatarStackDemo,
  NotificationBadgeDemo,
  SkeletonCardDemo,
} from "@/components/mdx/demos/layout-classics";
import {
  ButtonHoverDemo,
  CardEntranceDemo,
  ViewTransitionBasicDemo,
  ThemeToggleCircularRevealDemo,
} from "@/components/mdx/demos/animations";
import { Term } from "@/components/mdx/term";

function Table(props: ComponentPropsWithoutRef<"table">) {
  return (
    <div className="table-wrapper">
      <table {...props} />
    </div>
  );
}

// rehype-pretty-code 把 ```lang ``` 渲染为
//   <figure data-rehype-pretty-code-figure>
//     [<figcaption data-rehype-pretty-code-title>...</figcaption>]
//     <pre><code>...</code></pre>
//   </figure>
// 我们只在它生成的 figure 上加复制按钮；普通 figure（图片说明等）不动。
function Figure({ children, ...props }: ComponentPropsWithoutRef<"figure">) {
  const isCodeFigure =
    (props as Record<string, unknown>)["data-rehype-pretty-code-figure"] !== undefined;
  if (!isCodeFigure) {
    return <figure {...props}>{children}</figure>;
  }
  return (
    <figure {...props} className="group relative">
      {children}
      <CopyButton />
    </figure>
  );
}

async function FrozenLockfileLab() {
  const sourceDirectory = "/labs/frozen-lockfile";
  const files = await Promise.all(
    ["package.json", "pnpm-lock.yaml", "lab.mjs"].map(async (name) => [
      name,
      await readFile(join(process.cwd(), "public", sourceDirectory, name), "utf8"),
    ]),
  );

  return (
    <CodeLab
      project={{
        title: "改清单，跑冻结安装",
        description: "比较清单和锁文件一致时的安装结果，以及只修改清单后的报错。",
        template: "node",
        files: Object.fromEntries(files),
      }}
      entryFile="package.json"
      sourceDirectory={sourceDirectory}
      recordings={[
        {
          title: "清单与锁文件都对应 3.0.1",
          output: "Lockfile is up to date, resolution step is skipped\n\n退出码 0",
        },
        {
          title: "只把清单里的 is-odd 改成 3.0.0",
          output:
            'ERR_PNPM_OUTDATED_LOCKFILE Cannot install with "frozen-lockfile" because pnpm-lock.yaml is not up to date with <ROOT>/package.json\n\n退出码 1',
        },
      ]}
    />
  );
}

export const mdxComponents = {
  Callout,
  TierBadge,
  FrozenLockfileLab,
  FlexAxisDiagram,
  CardAlignmentMisalignedDemo,
  CardAlignmentFixedDemo,
  AvatarStackDemo,
  NotificationBadgeDemo,
  SkeletonCardDemo,
  ButtonHoverDemo,
  CardEntranceDemo,
  ViewTransitionBasicDemo,
  ThemeToggleCircularRevealDemo,
  Term,
  table: Table,
  figure: Figure,
};

export type MDXComponentMap = typeof mdxComponents;
