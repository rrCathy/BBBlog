import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api";
import { adminListComments, type CommentStatus } from "@/lib/data";

const STATUS_SET = new Set(["pending", "approved", "rejected"]);

export async function GET(req: Request) {
  const auth = requireAdmin(req);
  if ("error" in auth) return auth.error;

  const status = new URL(req.url).searchParams.get("status") || undefined;
  if (status && !STATUS_SET.has(status)) return NextResponse.json({ error: "状态参数不合法", }, { status: 400 });

  const page = Number(new URL(req.url).searchParams.get("page")) || 1;
  return NextResponse.json(adminListComments(status as CommentStatus | undefined, page));
}
