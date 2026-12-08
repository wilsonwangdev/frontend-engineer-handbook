"use client";

import sdk, { type Project } from "@stackblitz/sdk";
import { useEffect, useId, useRef, useState } from "react";

const CONNECTION_TIMEOUT_MS = 25_000;
const embedOptions = { view: "default", showSidebar: true, height: 640 } as const;
const buttonClass =
  "rounded-md border border-[var(--color-border)] px-3 py-1.5 text-sm hover:bg-[var(--color-bg-elevated)]";

interface CodeLabProps {
  project: Project;
  entryFile: string;
  sourceDirectory: string;
  recordings: { title: string; output: string }[];
}

function OnlineProject({ project, entryFile }: Pick<CodeLabProps, "project" | "entryFile">) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"connecting" | "connected" | "unavailable">("connecting");

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let stopped = false;
    const target = document.createElement("div");
    container.replaceChildren(target);

    const settle = (next: "connected" | "unavailable") => {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timeout);
      if (next === "unavailable") container.replaceChildren();
      setStatus(next);
    };
    const timeout = window.setTimeout(() => settle("unavailable"), CONNECTION_TIMEOUT_MS);
    try {
      const connection = sdk.embedProject(target, project, {
        ...embedOptions,
        openFile: entryFile,
      });
      // SDK 会替换挂载节点。标题和权限必须设在它生成的 iframe 上。
      const frame = container.querySelector("iframe");
      if (frame) {
        frame.title = `${project.title}在线编辑器`;
        frame.allow = "cross-origin-isolated *; clipboard-write *; fullscreen *";
      }
      void connection.then(
        () => settle("connected"),
        () => settle("unavailable"),
      );
    } catch {
      settle("unavailable");
    }

    return () => {
      stopped = true;
      window.clearTimeout(timeout);
      container.replaceChildren();
    };
  }, [entryFile, project]);

  return (
    <div className="border-t border-[var(--color-border)]">
      <p role="status" className="px-4 py-2 text-sm text-fg-muted">
        {status === "connecting" && "正在连接 StackBlitz 在线编辑器…"}
        {status === "connected" && "在线编辑器已连接。可以在文件树切换文件，在预览面板运行实验。"}
        {status === "unavailable" &&
          "在线编辑器未能连接。可以在新标签页重试，或查看下方的实测记录。"}
      </p>
      <div ref={containerRef} />
    </div>
  );
}

export function CodeLab({ project, entryFile, sourceDirectory, recordings }: CodeLabProps) {
  const titleId = useId();
  const sourceId = useId();
  const [file, setFile] = useState(entryFile);
  const [session, setSession] = useState(0);
  const files = Object.entries(project.files);

  return (
    <section
      aria-labelledby={titleId}
      className="not-prose my-6 min-w-0 overflow-hidden rounded-lg border border-[var(--color-border)]"
    >
      <header className="grid gap-3 bg-[var(--color-bg-elevated)] p-4">
        <h3 id={titleId} className="mt-0 ml-7 font-semibold">
          {project.title}
        </h3>
        <p className="text-sm text-fg-muted">{project.description}</p>
        <div className="flex flex-wrap gap-2">
          {session === 0 ? (
            <button type="button" className={buttonClass} onClick={() => setSession(1)}>
              打开在线实验
            </button>
          ) : (
            <>
              <button type="button" className={buttonClass} onClick={() => setSession(session + 1)}>
                重置在线实验
              </button>
              <button type="button" className={buttonClass} onClick={() => setSession(0)}>
                关闭在线实验
              </button>
            </>
          )}
          <button
            type="button"
            className={buttonClass}
            onClick={() => sdk.openProject(project, { openFile: entryFile, view: "default" })}
          >
            在 StackBlitz 新标签页打开
          </button>
        </div>
      </header>

      {session > 0 && <OnlineProject key={session} project={project} entryFile={entryFile} />}

      <details open={session === 0} className="group border-t border-[var(--color-border)]">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium">实验文件</summary>
        <div className="grid min-w-0 border-t border-[var(--color-border)] sm:grid-cols-[10rem_minmax(0,1fr)]">
          <div
            aria-label="选择实验文件"
            role="group"
            className="flex flex-wrap gap-1 p-2 sm:flex-col"
          >
            {files.map(([name]) => (
              <button
                key={name}
                type="button"
                aria-pressed={file === name}
                aria-controls={sourceId}
                onClick={() => setFile(name)}
                className="rounded px-2 py-1.5 text-left font-mono text-xs hover:bg-[var(--color-bg-elevated)] aria-pressed:bg-[var(--color-bg-elevated)] aria-pressed:font-semibold"
              >
                {name}
              </button>
            ))}
          </div>
          <div
            id={sourceId}
            className="min-w-0 border-t border-[var(--color-border)] sm:border-t-0 sm:border-l"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--color-bg-elevated)] px-4 py-2">
              <span className="font-mono text-xs">{file}</span>
              <a className="text-xs underline" href={`${sourceDirectory}/${file}`} download>
                下载当前文件
              </a>
            </div>
            <pre
              aria-label={file}
              tabIndex={0}
              className="max-h-64 overflow-auto p-4 text-xs leading-relaxed"
            >
              <code>{project.files[file]}</code>
            </pre>
          </div>
        </div>
      </details>

      <details className="border-t border-[var(--color-border)]">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium">查看本地实测记录</summary>
        <p className="px-4 pb-2 text-sm text-fg-muted">以下是示例文件在本地运行的输出节选。</p>
        {recordings.map(({ title, output }) => (
          <div key={title} className="mx-4 mb-4">
            <p className="mb-1 text-sm font-medium">{title}</p>
            <pre className="overflow-x-auto rounded-md bg-[var(--color-bg-elevated)] p-3 text-xs">
              <code>{output}</code>
            </pre>
          </div>
        ))}
      </details>
    </section>
  );
}
