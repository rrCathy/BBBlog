import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api";
import { deleteComment, setCommentStatus } from "@/lib/data";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireAdmin(req);
  if ("error" in auth) return auth.error;

  const id = Number((await params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "评论不存在" }, { status: 404 });

  const body = (await req.json().catch(() => null)) as { status?: string } | null;
  if (body?.status !== "approved" && body?.status !== "rejected") {
    return NextResponse.json({ error: "状态参数不合法" }, { status: 400 });
  }

  const ok = setCommentStatus(id, body.status);
  if (!ok) return NextResponse.json({ error: "评论不存在" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireAdmin(req);
  if ("error" in auth) return auth.error;

  const id = Number((await params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "评论不存在" }, { status: 404 });

  const ok = deleteComment(id);
  if (!ok) return NextResponse.json({ error: "评论不存在" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
