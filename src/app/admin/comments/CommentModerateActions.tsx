"use client";

import { useRouter } from "next/navigation";
import type { CommentStatus } from "@/lib/data";

export function CommentModerateActions({ id, status }: { id: number; status: CommentStatus }) {
  const router = useRouter();

  async function moderate(next: Exclude<CommentStatus, "pending">) {
    await fetch(`/api/admin/comments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    router.refresh();
  }

  async function remove() {
    if (!window.confirm("确定删除这条评论吗？")) return;
    await fetch(`/api/admin/comments/${id}`, { method: "DELETE" });
    router.refresh();
  }

  const cls = "text-neutral-600 hover:text-neutral-900";

  return (
    <span>
      {status !== "approved" && (
        <button type="button" onClick={() => moderate("approved")} className={cls}>
          通过
        </button>
      )}
      {status !== "rejected" && (
        <>
          <span className="mx-1.5 text-neutral-300">·</span>
          <button type="button" onClick={() => moderate("rejected")} className={cls}>
            拒绝
          </button>
        </>
      )}
      <span className="mx-1.5 text-neutral-300">·</span>
      <button type="button" onClick={remove} className={cls}>
        删除
      </button>
    </span>
  );
}
