import { CodeLab } from "@/components/mdx/code-lab";
import { highlightCode } from "@/lib/highlight";
import { readChapterLab, type ChapterLabId } from "@/lib/chapter-labs";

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

export async function ChapterLab({ id }: { id: ChapterLabId }) {
  const { lab, sources } = await readChapterLab(id);
  const highlightedFiles = await Promise.all(
    sources.map(async ({ name, contents }) => {
      const extension = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
      return [name, await highlightCode(contents, languages[extension] ?? "text", "code")] as const;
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
      archiveUrl={`/labs/${id}/${id}.zip`}
      downloads={Object.fromEntries(sources.map(({ name, url }) => [name, url]))}
      highlightedFiles={Object.fromEntries(highlightedFiles)}
      recordings={lab.recordings}
    />
  );
}
