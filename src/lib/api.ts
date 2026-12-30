import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "@/lib/auth";

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/** 要求登录，未登录返回 null 之外的错误响应 */
export function requireUser(req: Request): { user: SessionUser } | { error: NextResponse } {
  const user = getSessionUser(req);
  if (!user) return { error: jsonError("请先登录", 401) };
  return { user };
}

/** 要求管理员，未登录或非管理员返回错误响应 */
export function requireAdmin(req: Request): { user: SessionUser } | { error: NextResponse } {
  const result = requireUser(req);
  if ("error" in result) return result;
  if (result.user.role !== "admin") return { error: jsonError("需要管理员权限", 403) };
  return { user: result.user };
}
