"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";

export function CommentForm({ articleId, loggedIn }: { articleId: number; loggedIn: boolean }) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  if (!loggedIn) {
    return (
      <p className="border border-dashed border-neutral-200 px-4 py-6 text-center text-sm text-neutral-500">
        <Link href="/login" className="underline underline-offset-4 hover:text-neutral-900">
          登录
        </Link>
        后即可发表评论
      </p>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!content.trim()) {
      setError("评论内容不能为空");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/articles/${articleId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "评论失败，请重试");
        return;
      }
      setContent("");
      setNotice("评论已提交，审核通过后展示");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="写下你的想法…"
        rows={3}
        maxLength={500}
        className="w-full resize-none border border-neutral-200 px-3 py-2.5 text-sm outline-none placeholder:text-neutral-300 focus:border-neutral-900"
      />
      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-neutral-400">{content.length}/500</span>
        <button
          type="submit"
          disabled={loading}
          className="bg-neutral-900 px-5 py-2 text-sm text-white transition-colors hover:bg-black disabled:opacity-50"
        >
          {loading ? "提交中…" : "发表评论"}
        </button>
      </div>
      {notice && <p className="mt-2 text-xs text-neutral-500">{notice}</p>}
      {error && <p className="mt-2 text-sm" style={{ color: "var(--color-accent)" }}>{error}</p>}
    </form>
  );
}
