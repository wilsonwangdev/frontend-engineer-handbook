import { execFile } from "node:child_process";
import { createServer } from "node:http";

const install = ["install", "--frozen-lockfile", "--ignore-scripts", "--reporter=append-only"];
let running = false;

const escapeHtml = (value) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function page(result = "") {
  return `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>运行冻结安装</title>
<style>
  :root { color-scheme: light dark; }
  body { max-width: 40rem; margin: 0 auto; padding: 1rem; font: 1rem/1.6 system-ui, sans-serif; }
  pre { overflow: auto; padding: 0.75rem; background: color-mix(in srgb, CanvasText 8%, Canvas); }
  button { font: inherit; padding: 0.4rem 0.75rem; }
</style>
<main>
  <h1>运行冻结安装</h1>
  <p>先运行一次，再到文件树打开 <code>package.json</code>，把 <code>is-odd</code> 的版本改成 <code>3.0.0</code>，然后重跑。</p>
  <form method="post" action="/run"><button>运行冻结安装</button></form>
  <pre><code>$ pnpm ${install.join(" ")}${result ? "\n\n" + escapeHtml(result) : ""}</code></pre>
</main>
</html>`;
}

function send(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(body);
}

createServer((request, response) => {
  if (request.method === "GET" && request.url === "/") {
    send(response, 200, page());
    return;
  }
  if (request.method !== "POST" || request.url !== "/run") {
    send(response, 404, "Not found");
    return;
  }
  if (running) {
    send(response, 409, page("安装仍在运行，稍后再试。"));
    return;
  }

  running = true;
  request.resume();
  execFile("pnpm", install, { timeout: 30000, maxBuffer: 128 * 1024 }, (error, stdout, stderr) => {
    running = false;
    const details = [stdout.trim(), stderr.trim()].filter(Boolean).join("\n");
    const exitCode = error ? (typeof error.code === "number" ? error.code : "未取得") : 0;
    const diagnostic = error && typeof error.code !== "number" ? "\n" + error.message : "";
    send(response, 200, page(`${details || "没有输出"}${diagnostic}\n\n退出码 ${exitCode}`));
  });
}).listen(Number(process.env.PORT ?? 3000), "0.0.0.0");
