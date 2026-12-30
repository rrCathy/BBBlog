"use client";

import { EditorContent, useEditor, type Editor as TiptapEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import ImageExtension from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";

type Props = {
  onChange: (html: string) => void;
  initialContent?: string;
};

export function Editor({ onChange, initialContent }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, autolink: true } }),
      ImageExtension.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({ placeholder: "开始写作…" }),
    ],
    content: initialContent || "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "prose-post min-h-[340px] focus:outline-none",
      },
    },
    onUpdate: ({ editor }: { editor: TiptapEditor }) => onChange(editor.getHTML()),
  });

  return (
    <div className="rounded border border-neutral-200">
      {editor && <Toolbar editor={editor} />}
      <div className="px-5 py-4">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

function Toolbar({ editor }: { editor: TiptapEditor }) {
  const btn =
    "inline-flex h-7 min-w-7 items-center justify-center rounded px-1.5 text-xs text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 data-[active=true]:bg-neutral-900 data-[active=true]:text-white";

  async function insertImage() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/gif,image/webp";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        editor.chain().focus().setImage({ src: data.url }).run();
      } else {
        alert(data.error || "图片上传失败");
      }
    };
    input.click();
  }

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-neutral-200 p-1.5">
      <button type="button" title="加粗" className={btn} data-active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
        B
      </button>
      <button type="button" title="斜体" className={`${btn} italic`} data-active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
        I
      </button>
      <button type="button" title="删除线" className={`${btn} line-through`} data-active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}>
        S
      </button>
      <button type="button" title="二级标题" className={btn} data-active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
        H2
      </button>
      <button type="button" title="三级标题" className={btn} data-active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
        H3
      </button>
      <button type="button" title="引用" className={btn} data-active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
        引
      </button>
      <button type="button" title="代码块" className={btn} data-active={editor.isActive("codeBlock")} onClick={() => editor.chain().focus().toggleCodeBlock().run()}>
        码
      </button>
      <button type="button" title="无序列表" className={btn} data-active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
        单
      </button>
      <button type="button" title="有序列表" className={btn} data-active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
        序
      </button>
      <button type="button" title="链接" className={btn} data-active={editor.isActive("link")} onClick={promptLink(editor)}>
        链
      </button>
      <button type="button" title="插图" className={btn} onClick={insertImage}>
        图
      </button>
      <button type="button" title="分割线" className={btn} onClick={() => editor.chain().focus().setHorizontalRule().run()}>
        —
      </button>
    </div>
  );
}

function promptLink(editor: TiptapEditor) {
  return () => {
    const existing = editor.getAttributes("link").href as string | undefined;
    const href = window.prompt("链接地址（留空则移除链接）", existing ?? "https://");
    if (href === null) return;
    if (href.trim() === "") {
      editor.chain().focus().unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: href.trim() }).run();
  };
}
