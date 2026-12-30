import Link from "next/link";
import { ArticleItem } from "@/components/ArticleItem";
import { listArticles, listTagsWithCounts } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = { title: "全部文章" };

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; tag?: string }>;
}) {
  const { page: pageParam, tag } = await searchParams;
  const page = Number(pageParam) > 1 ? Number(pageParam) : 1;
  const activeTag = tag?.trim() || undefined;
  const { items, total, hasMore } = listArticles({ page, tag: activeTag });
  const tags = listTagsWithCounts();

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <div className="flex items-baseline justify-between">
        <h1 className="text-lg font-semibold tracking-tight" style={{ fontFamily: "var(--font-song)" }}>
          {activeTag ? `标签「${activeTag}」的文章` : "全部文章"}
        </h1>
        <span className="text-xs text-neutral-400">共 {total} 篇</span>
      </div>

      {tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {activeTag && (
            <Link
              href="/"
              className="border border-neutral-900 px-2 py-1 text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white"
            >
              全部
            </Link>
          )}
          {tags.map((t) => (
            <Link
              key={t.name}
              href={`/?tag=${encodeURIComponent(t.name)}`}
              className={`border px-2 py-1 transition-colors ${
                t.name === activeTag
                  ? "border-neutral-900 text-neutral-900"
                  : "border-neutral-200 text-neutral-500 hover:border-neutral-900 hover:text-neutral-900"
              }`}
            >
              {t.name}
              <span className="ml-1 text-neutral-300">{t.count}</span>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-6">
        {items.length === 0 ? (
          <p className="py-24 text-center text-sm text-neutral-400">
            还没有文章，去
            <Link href="/write" className="underline underline-offset-4 hover:text-neutral-900">
              写第一篇
            </Link>
            吧
          </p>
        ) : (
          items.map((a) => <ArticleItem key={a.id} article={a} />)
        )}
      </div>

      {(page > 1 || hasMore) && (
        <div className="mt-10 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={pageHref(page - 1, activeTag)} className="text-neutral-600 hover:text-neutral-900">
              ← 上一页
            </Link>
          ) : (
            <span />
          )}
          <span className="text-xs text-neutral-400">第 {page} 页</span>
          {hasMore ? (
            <Link href={pageHref(page + 1, activeTag)} className="text-neutral-600 hover:text-neutral-900">
              下一页 →
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}
    </main>
  );
}

function pageHref(page: number, tag?: string): string {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (tag) params.set("tag", tag);
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}
