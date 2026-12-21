import { ImageResponse } from "next/og";
import { getAllDocs, getDocBySlug } from "@/lib/content";

export const dynamic = "force-static";
export const dynamicParams = false;

const homeCard = {
  title: "前端工程师手册",
  description: "导航 · 判断 · 速查 · 实践",
};
const series = "AI 时代 · 中文精编手册";
const fontFamily = "Noto Sans SC";
const size = { width: 1200, height: 630 };

async function readCardFont() {
  const docs = await getAllDocs();
  const text = Array.from(
    new Set(
      [
        homeCard.title,
        homeCard.description,
        series,
        "第 章 0123456789",
        ...docs.flatMap(({ frontmatter }) => [frontmatter.title, frontmatter.description]),
      ].join(""),
    ),
  )
    .toSorted()
    .join("");
  const cssUrl = new URL("https://fonts.googleapis.com/css2");
  cssUrl.searchParams.set("family", "Noto Sans SC:wght@700");
  cssUrl.searchParams.set("text", text);
  const css = await fetch(cssUrl, { cache: "force-cache" });
  if (!css.ok) throw new Error(`Could not load share card font CSS (${css.status})`);
  const fontUrl = (await css.text()).match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/)?.[1];
  if (!fontUrl) throw new Error("Share card font URL is missing");
  const font = await fetch(fontUrl, { cache: "force-cache" });
  if (!font.ok) throw new Error(`Could not load share card font (${font.status})`);
  return font.arrayBuffer();
}

let buildFont: Promise<ArrayBuffer> | undefined;

export async function generateStaticParams() {
  const docs = await getAllDocs();
  return [
    { card: ["handbook.png"] },
    ...docs.map(({ slug }) => ({
      card: [...slug.slice(0, -1), `${slug.at(-1)}.png`],
    })),
  ];
}

export async function GET(_request: Request, { params }: { params: Promise<{ card: string[] }> }) {
  const { card } = await params;
  const file = card.at(-1);
  if (!file?.endsWith(".png")) return new Response(null, { status: 404 });
  const doc =
    card.length === 1 && file === "handbook.png"
      ? homeCard
      : (await getDocBySlug([...card.slice(0, -1), file.slice(0, -4)]))?.frontmatter;
  if (!doc) return new Response(null, { status: 404 });

  const font =
    process.env.NODE_ENV === "production"
      ? await (buildFont ??= readCardFont())
      : await readCardFont();

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
        fontFamily,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          maxWidth: 880,
        }}
      >
        <p style={{ fontSize: 26, color: "#94a3b8", margin: 0 }}>
          {"chapter" in doc ? `第 ${doc.chapter} 章 · ${series}` : series}
        </p>
        <h1 style={{ fontSize: 64, color: "#f1f5f9", lineHeight: 1.15, margin: "16px 0 12px" }}>
          {doc.title}
        </h1>
        <p style={{ fontSize: 26, color: "#94a3b8", margin: 0, lineHeight: 1.3 }}>
          {doc.description}
        </p>
      </div>
    </div>,
    { ...size, fonts: [{ name: fontFamily, data: font, weight: 700, style: "normal" }] },
  );
}
