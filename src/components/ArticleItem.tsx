import Link from "next/link";
import type { ArticleListItem } from "@/lib/data";

export function ArticleItem({ article }: { article: ArticleListItem }) {
  return (
    <article className="border-b border-neutral-100 py-7 first:pt-0 last:border-b-0">
      <Link href={`/article/${article.id}`} className="group block">
        <h2 className="text-xl font-semibold leading-snug tracking-tight transition-colors group-hover:text-accent" style={{ fontFamily: "var(--font-song)" }}>
          {article.title}
        </h2>
        {article.excerpt && <p className="mt-2.5 text-sm leading-relaxed text-neutral-500 line-clamp-2">{article.excerpt}</p>}
        <p className="mt-3.5 text-xs text-neutral-400">
          {article.authorNickname}
          <span className="mx-1.5">·</span>
          {article.createdAt.slice(0, 10)}
          <span className="mx-1.5">·</span>
          {article.commentCount > 0 ? `${article.commentCount} 条评论` : "暂无评论"}
        </p>
      </Link>
    </article>
  );
}
