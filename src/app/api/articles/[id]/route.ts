import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { canViewDraft, getArticle } from "@/lib/data";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return jsonError("文章不存在", 404);

  const article = getArticle(id);
  if (!article || !canViewDraft(article, getSessionUser(req))) {
    return jsonError("文章不存在", 404);
  }

  return NextResponse.json({ article });
}
