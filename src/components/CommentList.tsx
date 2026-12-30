import type { CommentItem } from "@/lib/data";
import { relativeTime } from "@/lib/time";

export function CommentList({ comments, currentUserId }: { comments: CommentItem[]; currentUserId?: number }) {
  if (comments.length === 0) {
    return <p className="py-6 text-center text-sm text-neutral-400">还没有评论，来抢沙发</p>;
  }

  return (
    <ul>
      {comments.map((c) => (
        <li key={c.id} className="border-b border-neutral-100 py-4 last:border-b-0">
          <p className="text-xs text-neutral-400">
            {c.authorNickname}
            {c.userId === currentUserId && <span className="ml-1.5 text-neutral-300">（我）</span>}
            <span className="mx-1.5">·</span>
            {relativeTime(c.createdAt)}
            {c.status === "pending" && (
              <span className="ml-2 border border-neutral-300 px-1 py-px text-[10px] text-neutral-500">待审核</span>
            )}
            {c.status === "rejected" && (
              <span className="ml-2 border border-neutral-300 px-1 py-px text-[10px] text-neutral-500">已拒绝</span>
            )}
          </p>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed">{c.content}</p>
        </li>
      ))}
    </ul>
  );
}
