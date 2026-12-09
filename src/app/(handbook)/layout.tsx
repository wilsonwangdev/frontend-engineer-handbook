import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Sidebar } from "@/components/handbook/sidebar";
import { MobileNav } from "@/components/handbook/mobile-nav";
import { PublicNav } from "@/components/handbook/public-nav";
import { ReadingWidthToggle } from "@/components/handbook/reading-width-toggle";
import { ReadingPathSelector } from "@/components/handbook/reading-path-selector";
import { ThemeToggle } from "@/components/handbook/theme-toggle";
import { SearchTrigger } from "@/components/handbook/search";
import { ReadingProgress } from "@/components/handbook/reading-progress";
import { PageTOCWrapper } from "@/components/handbook/page-toc";
import { BackToTop } from "@/components/handbook/back-to-top";
import { getChapterTree } from "@/lib/content";
import { getReadingPaths } from "@/lib/reading-path";

export default async function HandbookLayout({ children }: { children: React.ReactNode }) {
  const tree = await getChapterTree();
  const paths = await getReadingPaths();

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <ReadingProgress />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[var(--color-bg)] focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg focus:outline-2 focus:outline-[var(--color-accent)]"
      >
        跳到主内容
      </a>
      <header className="sticky top-0 z-20 border-b border-[var(--color-border)] bg-[var(--color-bg)]/85 backdrop-blur">
        <div className="handbook-container mx-auto flex h-14 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <MobileNav tree={tree} paths={paths} />
            <Link
              href="/"
              className="font-semibold tracking-tight transition-opacity hover:opacity-75"
            >
              前端工程师手册
            </Link>
          </div>
          <div className="flex items-center gap-1">
            <PublicNav className="hidden md:flex items-center gap-1" />
            <ReadingWidthToggle />
            <ReadingPathSelector />
            <ThemeToggle />
            <SearchTrigger />
            <a
              href="https://github.com/wilsonwangdev/frontend-engineer-handbook"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-fg-muted transition-colors hover:bg-[var(--color-bg-elevated)] hover:text-[var(--color-fg)]"
            >
              <span>GitHub</span>
              <ExternalLink size={14} strokeWidth={1.75} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <div className="handbook-container handbook-shell mx-auto grid grid-cols-1 gap-8 px-4 py-6 sm:px-6 sm:py-10 md:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_14rem]">
        <aside className="handbook-aside hidden md:block">
          <div className="handbook-aside-scroll sticky top-[var(--sidebar-top)] overflow-y-auto overscroll-y-contain p-1 [--sidebar-top:5rem] [max-block-size:calc(100dvb-var(--sidebar-top)-1rem)] [scrollbar-gutter:stable]">
            <Sidebar tree={tree} paths={paths} />
          </div>
        </aside>
        <main id="main" tabIndex={-1} className="min-w-0 focus:outline-none">
          {children}
        </main>
        <aside className="hidden xl:block">
          <div className="sticky top-20">
            <PageTOCWrapper />
          </div>
        </aside>
      </div>
      <BackToTop />
    </div>
  );
}
