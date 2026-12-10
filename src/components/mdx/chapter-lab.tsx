import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { CodeLab } from "@/components/mdx/code-lab";
import { highlightCode } from "@/lib/highlight";

const languages: Record<string, string> = {
  ts: "ts",
  tsx: "tsx",
  js: "js",
  mjs: "js",
  cjs: "js",
  jsx: "jsx",
  json: "json",
  yaml: "yaml",
  yml: "yaml",
  html: "html",
  css: "css",
  npmrc: "ini",
};

interface Lab {
  title: string;
  description: string;
  files: readonly [string, ...string[]];
  directory?: string;
  // 此类文件含有练习要复现的类型或 lint 错误，作为样例文本保存。
  textFixtures?: string[];
  online?: "embedded" | "new-tab";
  recordings: { title: string; output: string }[];
}

const labs = {
  "frozen-lockfile": {
    title: "改清单，跑冻结安装",
    description: "比较清单和锁文件一致时的安装结果，以及只修改清单后的报错。",
    files: ["package.json", "pnpm-lock.yaml", "lab.mjs"],
    online: "embedded",
    recordings: [
      {
        title: "清单与锁文件都对应 3.0.1",
        output: "Lockfile is up to date, resolution step is skipped\n\n退出码 0",
      },
      {
        title: "只把清单里的 is-odd 改成 3.0.0",
        output:
          'ERR_PNPM_OUTDATED_LOCKFILE Cannot install with "frozen-lockfile" because pnpm-lock.yaml is not up to date with <ROOT>/package.json\n\n退出码 1',
      },
    ],
  },
  "vite-build": {
    directory: "vite-delivery",
    title: "从源码入口到构建产物",
    description: "从 index.html 找到 src/main.ts，再对照两次构建生成的脚本地址。",
    files: [
      "index.html",
      "src/main.ts",
      "src/title.ts",
      "package.json",
      "pnpm-lock.yaml",
      "test/title.test.mjs",
    ],
    recordings: [
      {
        title: "比较产物引用（文件名标识以本次构建为准）",
        output:
          "pnpm build             → /assets/index-….js\npnpm build --base=/docs/ → /docs/assets/index-….js",
      },
    ],
  },
  workspaces: {
    title: "改共享包，再运行应用",
    description: "沿应用的依赖声明找到价格包，改动货币前缀后重新运行。",
    files: [
      "pnpm-workspace.yaml",
      "package.json",
      "apps/store/package.json",
      "apps/store/index.mjs",
      "packages/price/package.json",
      "packages/price/index.mjs",
      "pnpm-lock.yaml",
    ],
    online: "new-tab",
    recordings: [
      {
        title: "首次运行与修改前缀后重跑",
        output: "pnpm --filter @demo/store run start\n¥19.90\n\n修改后再次运行\nCNY 19.90",
      },
    ],
  },
  "ci-and-delivery": {
    directory: "vite-delivery",
    title: "查看 Vite 项目的 CI 工作流",
    description: "逐个打开工作流、项目脚本、锁文件和测试，对照 CI 的执行顺序。",
    files: [
      ".github/workflows/ci.yml",
      "package.json",
      "pnpm-lock.yaml",
      "test/title.test.mjs",
      "index.html",
      "src/main.ts",
      "src/title.ts",
    ],
    recordings: [
      {
        title: "在本地依次运行安装、测试和构建",
        output:
          "Lockfile is up to date, resolution step is skipped\n\n# pass 1\n# fail 0\n\ndist/index.html",
      },
    ],
  },
  "code-standards": {
    title: "用 Oxc 和 Biome 检查同一个文件",
    description: "对照价格函数和工具配置，观察格式检查与静态规则的不同结果。",
    files: ["src/price.js", ".oxfmtrc.json", "biome.json", ".lintstagedrc.json", "package.json"],
    textFixtures: ["src/price.js"],
    recordings: [
      {
        title: "对齐格式后，两套工具仍能发现未使用的变量",
        output:
          "oxfmt --check src/price.js            → 退出码 0\noxlint -D no-unused-vars src/price.js  → no-unused-vars（退出码 1）\nbiome check src/price.js              → lint/correctness/noUnusedVariables（退出码 1）",
      },
    ],
  },
  "type-checking": {
    title: "构建通过，类型检查失败",
    description: "切换价格函数、配置与页面入口，核对 Vite 和 TypeScript 分别处理什么。",
    files: ["src/price.ts", "index.html", "tsconfig.json", "package.json"],
    textFixtures: ["src/price.ts"],
    recordings: [
      {
        title: "同一份源码分别运行构建和类型检查",
        output:
          "vite build → dist/index.html（退出码 0）\ntsc --noEmit → TS2345（退出码 1）\n加载构建产物 → TypeError（toFixed is not a function）",
      },
    ],
  },
  "testing-strategy": {
    title: "用两种测试检查同一个结算页",
    description: "切换价格规则、页面和两套测试，观察它们分别验证什么。",
    files: [
      "tests/unit/discount.test.mjs",
      "tests/e2e/checkout.spec.mjs",
      "src/discount.mjs",
      "src/checkout.mjs",
      "index.html",
      "playwright.config.mjs",
      "package.json",
    ],
    recordings: [
      {
        title: "完整示例",
        output: "pnpm test → 3 个金额用例通过\npnpm run test:e2e → 1 条结算流程通过",
      },
      {
        title: "故意改坏规则或页面",
        output:
          "门槛判断改为 > → Vitest：预期 9000，实际 10000\n删掉页面金额更新 → 3 个单测通过，Playwright：预期 ¥90.00，实际 ¥100.00",
      },
    ],
  },
} satisfies Record<string, Lab>;

export async function ChapterLab({ id }: { id: keyof typeof labs }) {
  const lab: Lab = labs[id];
  const directory = `/labs/${lab.directory ?? id}`;
  const sources = await Promise.all(
    lab.files.map(async (name) => {
      const storedName = lab.textFixtures?.includes(name) ? `${name}.txt` : name;
      const contents = await readFile(join(process.cwd(), "public", directory, storedName), "utf8");
      const extension = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
      const html = await highlightCode(contents, languages[extension] ?? "text", "code");
      return { name, contents, html, url: `${directory}/${storedName}` };
    }),
  );

  return (
    <CodeLab
      key={id}
      project={{
        title: lab.title,
        description: lab.description,
        files: Object.fromEntries(sources.map(({ name, contents }) => [name, contents])),
      }}
      entryFile={lab.files[0]}
      online={lab.online}
      downloads={Object.fromEntries(sources.map(({ name, url }) => [name, url]))}
      highlightedFiles={Object.fromEntries(sources.map(({ name, html }) => [name, html]))}
      recordings={lab.recordings}
    />
  );
}
