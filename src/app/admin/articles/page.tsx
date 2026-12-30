import Link from "next/link";
import { listAllArticles } from "@/lib/data";
import { ArticleRowActions } from "@/app/admin/articles/ArticleRowActions";

export const dynamic = "force-dynamic";

export default async function AdminArticlesPage() {
  const { items, total } = listAllArticles();

  return (
    <div className="mt-6">
      <p className="text-xs text-neutral-400">共 {total} 篇（含草稿）</p>
      {items.length === 0 ? (
        <p className="py-16 text-center text-sm text-neutral-400">还没有任何文章</p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-left text-xs text-neutral-400">
              <th className="py-2 pr-3 font-normal">标题</th>
              <th className="py-2 pr-3 font-normal">作者</th>
              <th className="py-2 pr-3 font-normal">状态</th>
              <th className="py-2 pr-3 font-normal">评论</th>
              <th className="py-2 pr-3 font-normal">更新时间</th>
              <th className="py-2 text-right font-normal">操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => (
              <tr key={a.id} className="border-b border-neutral-100">
                <td className="py-3 pr-3">
                  <Link href={`/article/${a.id}`} className="hover:text-accent">
                    {a.title}
                  </Link>
                </td>
                <td className="py-3 pr-3 text-neutral-500">{a.authorNickname}</td>
                <td className="py-3 pr-3">
                  <span
                    className={
                      a.status === "published"
                        ? "text-neutral-900"
                        : "text-neutral-400"
                    }
                  >
                    {a.status === "published" ? "已发布" : "草稿"}
                  </span>
                </td>
                <td className="py-3 pr-3 text-neutral-500">{a.commentCount}</td>
                <td className="py-3 pr-3 text-neutral-400">{a.updatedAt.slice(0, 10)}</td>
                <td className="py-3 text-right">
                  <ArticleRowActions id={a.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
