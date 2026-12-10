import { Braces, ChevronRight, CodeXml, File, FileCog, Folder, FolderOpen } from "lucide-react";

interface Entry {
  name: string;
  path: string;
  children?: Entry[];
}

function buildTree(paths: string[]) {
  const root: Entry[] = [];
  const folders = new Map([["", root]]);

  for (const path of paths) {
    const segments = path.split("/");
    const name = segments.pop() ?? path;
    let siblings = root;
    let parent = "";
    for (const folder of segments) {
      parent = parent ? `${parent}/${folder}` : folder;
      let children = folders.get(parent);
      if (!children) {
        children = [];
        siblings.push({ name: folder, path: parent, children });
        folders.set(parent, children);
      }
      siblings = children;
    }
    siblings.push({ name, path });
  }

  return root;
}

function FileIcon({ name }: { name: string }) {
  const extension = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
  const markerClass = "grid size-4 shrink-0 place-items-center text-[9px] font-semibold";
  if (extension === "ts" || extension === "tsx") {
    return (
      <span aria-hidden="true" className={`${markerClass} text-accent`}>
        TS
      </span>
    );
  }
  if (["js", "mjs", "cjs", "jsx"].includes(extension)) {
    return (
      <span
        aria-hidden="true"
        className={`${markerClass} text-[color:light-dark(var(--color-amber-700),var(--color-amber-400))]`}
      >
        JS
      </span>
    );
  }
  if (extension === "json") {
    return (
      <Braces
        aria-hidden="true"
        className="size-4 shrink-0 text-[color:light-dark(var(--color-amber-700),var(--color-amber-400))]"
      />
    );
  }
  if (extension === "yaml" || extension === "yml" || extension === "npmrc") {
    return (
      <FileCog
        aria-hidden="true"
        className="size-4 shrink-0 text-[color:light-dark(var(--color-violet-700),var(--color-violet-400))]"
      />
    );
  }
  if (extension === "html" || extension === "css") {
    return (
      <CodeXml
        aria-hidden="true"
        className="size-4 shrink-0 text-[color:light-dark(var(--color-orange-700),var(--color-orange-400))]"
      />
    );
  }
  return <File aria-hidden="true" className="size-4 shrink-0 text-fg-muted" />;
}

interface FileTreeProps {
  selected: string;
  entryFile: string;
  sourceId: string;
  onSelect: (file: string) => void;
}

const rowClass =
  "flex min-h-8 min-w-0 items-center gap-1.5 rounded px-1.5 text-left font-mono text-xs hover:bg-[var(--color-bg)] focus-visible:-outline-offset-2";

function FileTreeList({
  entries,
  tree,
  nested = false,
}: {
  entries: Entry[];
  tree: FileTreeProps;
  nested?: boolean;
}) {
  return (
    <ul className={nested ? "m-0 ms-3 list-none border-s border-border ps-1" : "m-0 list-none p-0"}>
      {entries
        .toSorted((a, b) => Number(!!b.children) - Number(!!a.children))
        .map(({ name, path, children }) => (
          <li key={path} className="my-0">
            {children ? (
              <details open={tree.entryFile.startsWith(`${path}/`)} className="lab-folder">
                <summary
                  className={`${rowClass} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
                >
                  <ChevronRight
                    aria-hidden="true"
                    className="lab-folder-chevron size-3 shrink-0 text-fg-muted"
                  />
                  <Folder
                    aria-hidden="true"
                    className="lab-folder-closed-icon size-4 shrink-0 text-fg-muted"
                  />
                  <FolderOpen
                    aria-hidden="true"
                    className="lab-folder-open-icon size-4 shrink-0 text-fg-muted"
                  />
                  <span className="truncate" title={path}>
                    {name}
                  </span>
                </summary>
                <FileTreeList entries={children} tree={tree} nested />
              </details>
            ) : (
              <button
                type="button"
                aria-label={path}
                aria-pressed={path === tree.selected}
                aria-controls={tree.sourceId}
                title={path}
                onClick={() => tree.onSelect(path)}
                className={`${rowClass} w-full ps-6 aria-pressed:bg-[var(--color-bg)] aria-pressed:font-semibold`}
              >
                <FileIcon name={name} />
                <span className="truncate">{name}</span>
              </button>
            )}
          </li>
        ))}
    </ul>
  );
}

export function CodeLabFileTree({ paths, ...tree }: FileTreeProps & { paths: string[] }) {
  return (
    <div
      aria-label="选择实验文件"
      role="group"
      className="max-h-24 min-h-0 min-w-0 overflow-auto border-b border-border bg-bg-elevated p-2 sm:max-h-none sm:border-r sm:border-b-0 sm:overscroll-contain"
    >
      <FileTreeList entries={buildTree(paths)} tree={tree} />
    </div>
  );
}
