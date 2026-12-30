"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Editor } from "@/components/Editor";

type Props = {
  initial?: { id: number; title: string; html: string; tags: string[] };
};

export function WriteClient({ initial }: Props) {
  const router = useRouter();
  const editing = !!initial;

  const [title, setTitle] = useState(initial?.title ?? "");
  const [html, setHtml] = useState(initial?.html ?? "");
  const [tagsInput, setTagsInput] = useState(initial?.tags.join(" ") ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function parseTags(input: string): string[] | null {
    const tags: string[] = [];
    for (const raw of input.split(/[\s,，、]+/)) {
      const t = raw.trim();
      if (!t) continue;
      if (t.length > 12) return null;
      if (!tags.includes(t)) tags.push(t);
    }
    return tags.length > 5 ? null : tags;
  }

  async function save() {
    setError("");
    if (!title.trim()) {
      setError("请填写标题");
      return;
    }
    if (isEditorEmpty(html)) {
      setError("正文不能为空");
      return;
    }
    const tags = parseTags(tagsInput);
    if (tags === null) {
      setError("标签最多 5 个，每个不超过 12 字");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(editing ? `/api/articles/${initial!.id}` : "/api/articles", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content: html, tags }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "保存失败，请重试");
        return;
      }
      router.push(`/article/${editing ? initial!.id : data.id}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <h1 className="text-lg font-semibold tracking-tight" style={{ fontFamily: "var(--font-song)" }}>
        {editing ? "编辑文章" : "写文章"}
      </h1>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="文章标题"
        maxLength={100}
        className="mt-6 w-full border-b border-neutral-200 pb-3 text-2xl font-semibold tracking-tight outline-none placeholder:text-neutral-300 focus:border-neutral-900"
        style={{ fontFamily: "var(--font-song)" }}
      />

      <input
        value={tagsInput}
        onChange={(e) => setTagsInput(e.target.value)}
        placeholder="标签（空格分隔，最多 5 个，如：生活 技术 随笔）"
        className="mt-4 w-full border-b border-neutral-200 pb-2 text-sm outline-none placeholder:text-neutral-300 focus:border-neutral-900"
      />

      <div className="mt-6">
        <Editor onChange={setHtml} initialContent={initial?.html} />
      </div>

      {error && <p className="mt-4 text-sm" style={{ color: "var(--color-accent)" }}>{error}</p>}

      <div className="mt-6 flex items-center justify-between">
        <p className="text-xs text-neutral-400">支持 Markdown 快捷键、插图与链接</p>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="bg-neutral-900 px-6 py-2.5 text-sm text-white transition-colors hover:bg-black disabled:opacity-50"
        >
          {saving ? "保存中…" : editing ? "保存修改" : "发布"}
        </button>
      </div>
    </main>
  );
}

/** TipTap 空文档时 getHTML 为 "<p></p>" 之类的占位结构 */
function isEditorEmpty(html: string): boolean {
  return html === "" || !html.replace(/<[^>]*>/g, "").replace(/\s|&nbsp;/g, "");
}
