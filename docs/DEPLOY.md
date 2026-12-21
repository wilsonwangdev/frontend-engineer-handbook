# 公网发布

## 构建与本地预览

从仓库根目录运行以下命令。正式构建的 NEXT_PUBLIC_SITE_URL 应设为正式域名，供分享图、站点地图和 robots.txt 使用。

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

pnpm build 导出 out/。pnpm start 只用静态文件服务读取该目录，与 CI 的 Playwright 验收入口相同。直接访问章节、刷新深层 URL、下载 ZIP 和读取分享图都应成功，未知页面应返回 404。

## Cloudflare Pages

连接 GitHub 手册仓库，生产分支设为 `main`。构建命令填写 `pnpm build`，输出目录填写 `out`。将 `NEXT_PUBLIC_SITE_URL` 设为正式域名，并使用与仓库 CI 相同的大版本 Node.js。Pages 会读取构建产物中的 `_redirects` 以兼容旧链接。站点统计和 Core Web Vitals 可在 Cloudflare Web Analytics 另行启用。[静态 Next.js 部署](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/) · [Pages 静态资源计费](https://developers.cloudflare.com/pages/functions/pricing/#static-asset-requests) · [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/)

先在 `pages.dev` 验证静态候选。切换时在 Pages 绑定正式子域名，再在权威 DNS 提供商更新该子域名的 CNAME，目标为项目的生产 `pages.dev` 地址。核对 DNS、HTTPS 和生产部署来源后，再发布后续章节。[Pages 自定义域名](https://developers.cloudflare.com/pages/configuration/custom-domains/#add-a-custom-subdomain)

## 发布验收

核对首页、深层章节直达、404、搜索、ZIP 下载、分享 PNG、sitemap.xml 和离线重访。检查实际部署的监控数据。正式域名确认后，可在 GitHub Actions 手动执行 Links 巡检。
