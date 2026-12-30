import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { jsonError, requireUser } from "@/lib/api";
import { canViewDraft, deleteArticle, getArticle, setArticleTags, updateArticle } from "@/lib/data";
import { sanitizePostHtml, htmlToText } from "@/lib/sanitize";
import { asString, asTags } from "@/lib/validate";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return jsonError("文章不存在", 404);

  const article = getArticle(id);
  if (!article || !canViewDraft(article, getSessionUser(req))) {
    return jsonError("文章不存在", 404);
  }

  return NextResponse.json({ article });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireUser(req);
  if ("error" in auth) return auth.error;

  const id = Number((await params).id);
  if (!Number.isInteger(id)) return jsonError("文章不存在", 404);

  const article = getArticle(id);
  if (!article) return jsonError("文章不存在", 404);

  const canEdit = auth.user.id === article.authorId || auth.user.role === "admin";
  if (!canEdit) return jsonError("无权修改他人文章", 403);

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const title = asString(body?.title, { min: 1, max: 100 });
  const rawHtml = asString(body?.content, { min: 1, max: 50000, trim: false });
  if (!title) return jsonError("标题需为 1-100 字", 400);
  if (!rawHtml) return jsonError("正文不能为空", 400);
  // tags 为 undefined 表示不修改；传数组则整体替换
  const tags = body && "tags" in body ? asTags(body.tags) : undefined;
  if (tags === null) return jsonError("标签最多 5 个，每个 1-12 字", 400);

  const html = sanitizePostHtml(rawHtml);
  updateArticle(id, { title, html, text: htmlToText(html) });
  if (tags) setArticleTags(id, tags);

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireUser(req);
  if ("error" in auth) return auth.error;

  const id = Number((await params).id);
  if (!Number.isInteger(id)) return jsonError("文章不存在", 404);

  const article = getArticle(id);
  if (!article) return jsonError("文章不存在", 404);

  const canDelete = auth.user.id === article.authorId || auth.user.role === "admin";
  if (!canDelete) return jsonError("无权删除他人文章", 403);

  deleteArticle(id);
  return NextResponse.json({ ok: true });
}
