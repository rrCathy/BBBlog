"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";

export function ArticleActions({ id }: { id: number }) {
  const router = useRouter();

  async function remove() {
    if (!window.confirm("确定删除这篇文章吗？该操作不可恢复。")) return;
    const res = await fetch(`/api/articles/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <span className="ml-4 text-xs">
      <Link href={`/write?edit=${id}`} className="hover:text-neutral-900">
        编辑
      </Link>
      <span className="mx-1.5 text-neutral-300">·</span>
      <button type="button" onClick={remove} className="hover:text-neutral-900">
        删除
      </button>
    </span>
  );
}
