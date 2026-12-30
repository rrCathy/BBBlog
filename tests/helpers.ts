import { db, seedAdmin } from "@/db";

/** 清空全部业务表并重建种子管理员（测试隔离用） */
export function resetDb(): void {
  db.exec(
    "DELETE FROM comments; DELETE FROM article_tags; DELETE FROM tags; DELETE FROM articles; DELETE FROM sessions; DELETE FROM verification_codes; DELETE FROM users;"
  );
  seedAdmin();
}

/** 从响应 Set-Cookie 提取 "bb_session=xxx" 供后续请求携带 */
export function cookieFrom(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

/** 构造测试请求 */
export function makeReq(
  path: string,
  opts: { method?: string; body?: unknown; cookie?: string } = {}
): Request {
  const headers: Record<string, string> = {};
  if (opts.cookie) headers.cookie = opts.cookie;
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  return new Request(`http://localhost:3000${path}`, {
    method: opts.method ?? "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
}
