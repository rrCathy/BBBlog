import { NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/api";
import { createArticle } from "@/lib/data";
import { sanitizePostHtml, htmlToText } from "@/lib/sanitize";
import { asString } from "@/lib/validate";

export async function POST(req: Request) {
  const auth = requireUser(req);
  if ("error" in auth) return auth.error;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("请求格式错误", 400);

  const title = asString(body.title, { min: 1, max: 100 });
  const rawHtml = asString(body.content, { min: 1, max: 50000, trim: false });
  if (!title) return jsonError("标题需为 1-100 字", 400);
  if (!rawHtml) return jsonError("正文不能为空", 400);

  const html = sanitizePostHtml(rawHtml);
  const text = htmlToText(html);

  const id = createArticle({ authorId: auth.user.id, title, html, text });
  return NextResponse.json({ id }, { status: 201 });
}
