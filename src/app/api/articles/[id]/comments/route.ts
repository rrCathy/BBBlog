import { NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/api";
import { addComment, getArticle } from "@/lib/data";
import { asString } from "@/lib/validate";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireUser(req);
  if ("error" in auth) return auth.error;

  const id = Number((await params).id);
  if (!Number.isInteger(id)) return jsonError("文章不存在", 404);

  const article = getArticle(id);
  if (!article || article.status !== "published") return jsonError("文章不存在", 404);

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const content = asString(body?.content, { min: 1, max: 500 });
  if (!content) return jsonError("评论需为 1-500 字", 400);

  const commentId = addComment({ articleId: id, userId: auth.user.id, content });
  return NextResponse.json({ id: commentId, status: "pending" }, { status: 201 });
}
