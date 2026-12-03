import { readdirSync, readFileSync } from "node:fs";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { load as parseYaml } from "js-yaml";

const REPO_ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const CONTENT_DIR = resolve(REPO_ROOT, "content");
const PUBLIC_DIR = resolve(REPO_ROOT, "public");
const OUT_FILE = resolve(PUBLIC_DIR, "search-index.json");

function stripMarkdown(md) {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*_~>|]/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\{[\s\S]*?\}/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 从 markdown 中提取所有标题文本（## / ###），用于增加搜索命中率 */
function extractHeadings(md) {
  const matches = md.match(/^#{2,3}\s+(.+)$/gm);
  if (!matches) return "";
  return matches.map((m) => m.replace(/^#{2,3}\s+/, "")).join(" ");
}

function collectMdxFiles() {
  const entries = [];
  const chapterDirs = readdirSync(CONTENT_DIR, { withFileTypes: true }).filter(
    (e) => e.isDirectory() && e.name.startsWith("chapter-"),
  );

  for (const dir of chapterDirs) {
    const chapterDir = join(CONTENT_DIR, dir.name);

    const indexPath = join(chapterDir, "index.mdx");
    try {
      const raw = readFileSync(indexPath, "utf-8");
      const { data } = matter(raw);
      entries.push({
        title: data.title || "",
        description: data.description || "",
        url: `/${dir.name}`,
        type: "chapter",
        text: data.description || "",
      });
    } catch {
      /* skip */
    }

    const sectionsDir = join(chapterDir, "sections");
    try {
      const sectionFiles = readdirSync(sectionsDir).filter((f) => f.endsWith(".mdx"));
      for (const file of sectionFiles) {
        const raw = readFileSync(join(sectionsDir, file), "utf-8");
        const { data, content } = matter(raw);
        const slug = file.replace(/\.mdx$/, "");
        entries.push({
          title: data.title || "",
          description: data.description || "",
          url: `/${dir.name}/${slug}`,
          type: "section",
          text: [data.description, extractHeadings(content), stripMarkdown(content)]
            .filter(Boolean)
            .join(" "),
        });
      }
    } catch {
      /* skip */
    }
  }

  return entries;
}

async function collectGlossaryTerms() {
  const termsPath = resolve(CONTENT_DIR, "glossary/terms.yaml");
  let raw;
  try {
    raw = await readFile(termsPath, "utf-8");
  } catch {
    return [];
  }
  const parsed = parseYaml(raw);
  if (!parsed || typeof parsed !== "object") return [];

  return Object.entries(parsed).map(([key, value]) => ({
    title: key,
    description: value.zh || "",
    url: `/glossary#${key}`,
    type: "term",
    text: [value.zh, value.brief, stripMarkdown(value.long || "").slice(0, 200)]
      .filter(Boolean)
      .join(" "),
  }));
}

async function main() {
  const mdxEntries = collectMdxFiles();
  const glossaryEntries = await collectGlossaryTerms();

  const playgroundEntries = [
    {
      title: "Animations",
      description: "transition / animation / View Transitions",
      url: "/playground/animations",
      type: "playground",
      text: "animation transition View Transitions button hover card entrance theme toggle circular reveal",
    },
    {
      title: "Layout",
      description: "Classic CSS layout patterns",
      url: "/playground/layout",
      type: "playground",
      text: "layout CSS avatar stack notification badge skeleton shimmer",
    },
  ];

  const index = [...mdxEntries, ...glossaryEntries, ...playgroundEntries];

  await mkdir(PUBLIC_DIR, { recursive: true });
  await writeFile(OUT_FILE, JSON.stringify(index), "utf-8");

  const counts = { chapter: 0, section: 0, term: 0, playground: 0 };
  for (const e of index) counts[e.type] = (counts[e.type] || 0) + 1;
  process.stdout.write(
    `[search-index] ${index.length} entries (${counts.chapter} chapters, ${counts.section} sections, ${counts.term} terms, ${counts.playground} playground)\n`,
  );
}

main().catch((err) => {
  console.error("[search-index] failed:", err);
  process.exit(1);
});
