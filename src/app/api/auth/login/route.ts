import { NextResponse } from "next/server";
import { db } from "@/db";
import { createSession, publicUser, sessionCookie } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { verifyPassword } from "@/lib/password";
import { asString, asUsername } from "@/lib/validate";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("请求格式错误", 400);

  const username = asUsername(body.username);
  const password = asString(body.password, { min: 1, max: 72 });
  if (!username || !password) return jsonError("请输入用户名和密码", 400);

  const row = db
    .prepare("SELECT id, username, password_hash, nickname, role FROM users WHERE username = ?")
    .get(username) as
    | { id: number; username: string; password_hash: string | null; nickname: string; role: string }
    | undefined;

  if (!row || !row.password_hash || !verifyPassword(password, row.password_hash)) {
    return jsonError("用户名或密码错误", 401);
  }

  const token = createSession(row.id);
  const user = {
    id: row.id,
    username: row.username,
    phone: null,
    nickname: row.nickname,
    role: row.role === "admin" ? ("admin" as const) : ("user" as const),
  };

  return NextResponse.json(
    { user: publicUser(user) },
    { headers: { "Set-Cookie": sessionCookie(token) } }
  );
}
