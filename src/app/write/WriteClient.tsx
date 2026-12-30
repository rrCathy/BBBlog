"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Editor } from "@/components/Editor";

export function WriteClient() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [html, setHtml] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function publish() {
    setError("");
    if (!title.trim()) {
      setError("请填写标题");
      return;
    }
    if (isEditorEmpty(html)) {
      setError("正文不能为空");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content: html }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "发布失败，请重试");
        return;
      }
      router.push(`/article/${data.id}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <h1 className="text-lg font-semibold tracking-tight" style={{ fontFamily: "var(--font-song)" }}>
        写文章
      </h1>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="文章标题"
        maxLength={100}
        className="mt-6 w-full border-b border-neutral-200 pb-3 text-2xl font-semibold tracking-tight outline-none placeholder:text-neutral-300 focus:border-neutral-900"
        style={{ fontFamily: "var(--font-song)" }}
      />

      <div className="mt-6">
        <Editor onChange={setHtml} />
      </div>

      {error && <p className="mt-4 text-sm" style={{ color: "var(--color-accent)" }}>{error}</p>}

      <div className="mt-6 flex items-center justify-between">
        <p className="text-xs text-neutral-400">支持 Markdown 快捷键、插图与链接</p>
        <button
          type="button"
          onClick={publish}
          disabled={saving}
          className="bg-neutral-900 px-6 py-2.5 text-sm text-white transition-colors hover:bg-black disabled:opacity-50"
        >
          {saving ? "发布中…" : "发布"}
        </button>
      </div>
    </main>
  );
}

/** TipTap 空文档时 getHTML 为 "<p></p>" 之类的占位结构 */
function isEditorEmpty(html: string): boolean {
  return html === "" || !html.replace(/<[^>]*>/g, "").replace(/\s|&nbsp;/g, "");
}
