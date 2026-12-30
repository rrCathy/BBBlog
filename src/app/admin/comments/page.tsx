import Link from "next/link";
import { adminListComments, type CommentStatus } from "@/lib/data";
import { relativeTime } from "@/lib/time";
import { CommentModerateActions } from "@/app/admin/comments/CommentModerateActions";

export const dynamic = "force-dynamic";

const FILTERS: { key: string; label: string }[] = [
  { key: "pending", label: "待审核" },
  { key: "approved", label: "已通过" },
  { key: "rejected", label: "已拒绝" },
  { key: "all", label: "全部" },
];

export default async function AdminCommentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status: statusParam } = await searchParams;
  const statusKey = statusParam && FILTERS.some((f) => f.key === statusParam) ? statusParam : "pending";
  const status = statusKey === "all" ? undefined : (statusKey as CommentStatus);

  const { items, total } = adminListComments(status);

  return (
    <div className="mt-6">
      <div className="flex gap-5 border-b border-neutral-100 text-sm">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key === "pending" ? "/admin/comments" : `/admin/comments?status=${f.key}`}
            className={`-mb-px border-b-2 pb-2 transition-colors ${
              statusKey === f.key
                ? "border-neutral-900 text-neutral-900"
                : "border-transparent text-neutral-400 hover:text-neutral-600"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>
      <p className="mt-3 text-xs text-neutral-400">共 {total} 条</p>

      {items.length === 0 ? (
        <p className="py-16 text-center text-sm text-neutral-400">没有符合条件的评论</p>
      ) : (
        <ul className="mt-2">
          {items.map((c) => (
            <li key={c.id} className="border-b border-neutral-100 py-4 last:border-b-0">
              <div className="flex items-start justify-between gap-6">
                <div className="min-w-0">
                  <p className="text-xs text-neutral-400">
                    {c.authorNickname}
                    <span className="mx-1.5">·</span>
                    {relativeTime(c.createdAt)}
                    <span className="mx-1.5">·</span>
                    评论于{" "}
                    <Link href={`/article/${c.articleId}`} className="text-neutral-500 hover:text-neutral-900">
                      {c.articleTitle}
                    </Link>
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed">{c.content}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-xs">
                  <StatusTag status={c.status} />
                  <CommentModerateActions id={c.id} status={c.status} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StatusTag({ status }: { status: CommentStatus }) {
  if (status === "pending") return <span className="border border-neutral-300 px-1 py-px text-[10px] text-neutral-500">待审核</span>;
  if (status === "approved") return <span className="border border-neutral-900 px-1 py-px text-[10px] text-neutral-900">已通过</span>;
  return <span className="border border-neutral-300 px-1 py-px text-[10px] text-neutral-400">已拒绝</span>;
}
