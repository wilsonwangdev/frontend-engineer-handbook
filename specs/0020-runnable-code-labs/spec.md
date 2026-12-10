---
id: 0020
title: 章节内可运行实验
status: proposed
date: 2026-12-04
---

## 背景

第 6 章的第一个实验要求读者对照 `package.json` 和 `pnpm-lock.yaml`，改动一个版本，
再运行冻结安装。读者如果只想观察这个因果关系，准备本地环境和复制命令会中断阅读。
实验需要同时提供可切换的文件、临时编辑和真实的包管理器输出。

## 方案比较

| 方案                                                                                                            | 适用场景                                                         | 对本实验的影响                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| [MDN 式实时示例](https://developer.mozilla.org/en-US/docs/MDN/Writing_guidelines/Page_structures/Code_examples) | 用浏览器运行依赖少的 HTML、CSS 或 JavaScript。                   | 冻结安装需要运行 pnpm 和读写项目文件。                                                                                                               |
| [Sandpack](https://sandpack.codesandbox.io/docs/advanced-usage/components)                                      | 在 React 页面内组合文件树、编辑器和可运行的前端预览。            | 可作为后续前端示例的候选。Nodebox 对本实验的 pnpm 行为还需要单独验证。                                                                               |
| [StackBlitz SDK](https://developer.stackblitz.com/platform/api/javascript-sdk)                                  | 嵌入可编辑项目，通过 WebContainers 运行 Node.js 和原生包管理器。 | 首选冻结安装实验。编辑器、文件树和运行预览可以一起复用。[包管理器支持](https://blog.stackblitz.com/posts/announcing-native-package-manager-support/) |
| [TutorialKit](https://tutorialkit.dev/guides/ui/)                                                               | 按课组织多步教程、文件树、终端和重置。                           | 将来若有成套实验可考虑独立教程，本轮只需在现有 Next.js 手册内嵌入单项实验。                                                                          |
| 自建运行环境                                                                                                    | 需要控制网络、工具链和执行环境。                                 | 本轮的执行范围可在浏览器隔离环境验证，自建公开执行服务会引入新的部署和运维成本。                                                                     |

## 决定

- 保留 `DemoBlock` 处理现有动画、布局等固定演示。章节里的多文件练习优先用 `ChapterLab`，把项目文件、下载和经过验证的输出放在相邻位置。讲一个语法或命令的短片段可以留在正文。
- 实验文件预览用原生折叠目录和文件类型图标表示层级。源码在构建时由本站已有的 Shiki 生成语法高亮，与正文共用浅色和深色主题。
- 手册负责实验描述、初始文件浏览、实测记录、加载状态及重置。在线文件编辑和项目运行由 StackBlitz 提供，首版沿用它的编辑器。
- 实验源文件维护在 `public/labs/`。同一份文本用于页面浏览、下载和创建在线项目。章节新增练习时，在 `src/lib/chapter-labs.ts` 登记文件和运行环境，正文通过 ID 引用。为复现类型或 lint 错误而故意保留的代码可用 `.txt` 存放，完整示例的 ZIP 使用练习中的文件名。
- 完整示例由 fflate 在构建时打包，归档只读取实验登记的文件。ZIP 在顶层按实验 ID 创建目录，保留子目录和点文件。
- 运行环境能在 StackBlitz 复现时，给读者提供编辑和运行入口。GitHub Actions 的远端作业和依赖本机原生工具的实验可以使用本地模式，提供源码、下载、运行命令与实测输出。[StackBlitz · WebContainers 原生扩展限制](https://developer.stackblitz.com/platform/webcontainers/troubleshooting-webcontainers#cannot-load-native-addon)
- 打开文章时不启动第三方运行环境。读者点击后才创建 StackBlitz 项目，传入的是仓库提供的公开实验文件。
- §6.1 的预览按钮运行锁定版本的 pnpm。启动时不自动安装依赖。运行入口调用固定的冻结安装命令，显示实际输出和退出码。独立的本地实测记录有明确标签。
- 内嵌失败时保留新标签页入口及静态源码。直接在主站引入 WebContainer API 会要求调整跨域隔离策略，本阶段使用托管嵌入。[嵌入与浏览器支持](https://developer.stackblitz.com/platform/webcontainers/browser-support#embedding) · [直接接入所需响应头](https://webcontainers.io/guides/configuring-headers)

## 免费范围与长期维护

2026-12-04 核对。StackBlitz 的免费 Personal 套餐列出公开项目和公开 GitHub 仓库。
托管编辑器的嵌入受服务条款第 1.5 节、套餐和用量限制约束。公开发布前需确认当前
套餐涵盖手册的生产嵌入。直接使用 WebContainer API 的授权另有规定。本实验保持按需加载，
源码、下载和实测记录可独立使用。每次从仓库的实验文件创建在线项目，无需依赖某个手工保存的项目 ID。
[定价](https://stackblitz.com/pricing) · [服务条款](https://stackblitz.com/terms-of-service) · [可接受使用政策](https://stackblitz.com/acceptable-use-policy)

## 验收

1. 从手册打开 §6.1，切换三个文件并查看本地实测记录。检查初次阅读时不向第三方发送实验文件，手机端正文仍可阅读。
2. 打开在线实验，在预览面板运行冻结安装。改动 `package.json` 后重跑，应看到 `ERR_PNPM_OUTDATED_LOCKFILE` 和退出码 1。重置后再次运行应得到退出码 0。
3. 阻断在线环境连接，验证本地结果、下载入口及恢复操作依然可用。在线运行要在真实浏览器完成验收，再决定是否发布。

## 当前验证结果

本地已用浏览器点击实验预览按钮，真实 pnpm 依次返回成功、锁文件不一致和恢复后的成功。
本机 Chromium 有一次成功连接 StackBlitz 编辑器，但其他尝试超时。浏览器内从编辑到执行的完整链路仍待验收，超时后的实测记录和源码可正常查看。

§6.3 在本地 Chromium 中能载入内嵌编辑器，运行面板报告缺少隔离响应头。该练习通过独立标签页打开 StackBlitz，页面内保留文件切换、下载和本地实测输出。独立页默认的 pnpm 无法读取示例的锁文件。在线演示只用同仓包，可以使用在线环境生成的临时锁文件。本地复现沿用仓库提供的锁文件。已在独立标签页实测：首次输出 `¥19.90`，修改共享包后重跑输出 `CNY 19.90`。
