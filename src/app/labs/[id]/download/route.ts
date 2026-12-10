import { strToU8, zipSync } from "fflate";
import {
  chapterLabIds,
  isChapterLabId,
  readChapterLab,
  type ChapterLabId,
} from "@/lib/chapter-labs";

async function buildArchive(id: ChapterLabId) {
  "use cache";
  const { sources } = await readChapterLab(id);
  const files = Object.fromEntries(
    sources.map(({ name, contents }) => [`${id}/${name}`, strToU8(contents)]),
  );
  return zipSync(files);
}

export function generateStaticParams() {
  return chapterLabIds.map((id) => ({ id }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isChapterLabId(id)) {
    return new Response(null, { status: 404 });
  }

  return new Response(await buildArchive(id), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${id}.zip"`,
    },
  });
}
