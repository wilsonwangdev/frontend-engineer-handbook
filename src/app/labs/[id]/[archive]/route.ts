import { strToU8, zipSync } from "fflate";
import {
  chapterLabIds,
  isChapterLabId,
  readChapterLab,
  type ChapterLabId,
} from "@/lib/chapter-labs";

export const dynamic = "force-static";
export const dynamicParams = false;

async function buildArchive(id: ChapterLabId) {
  const { sources } = await readChapterLab(id);
  const files = Object.fromEntries(
    sources.map(({ name, contents }) => [`${id}/${name}`, strToU8(contents)]),
  );
  return zipSync(files);
}

export function generateStaticParams() {
  return chapterLabIds.flatMap((id) => [
    { id, archive: `${id}.zip` },
    { id, archive: "download" },
  ]);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; archive: string }> },
) {
  const { id, archive } = await params;
  if (!isChapterLabId(id) || (archive !== "download" && archive !== `${id}.zip`)) {
    return new Response(null, { status: 404 });
  }

  return new Response(await buildArchive(id), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${id}.zip"`,
    },
  });
}
