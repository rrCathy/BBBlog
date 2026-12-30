import { NextResponse } from "next/server";
import { db } from "@/db";
import { createSession, publicUser, sessionCookie } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { hashPassword } from "@/lib/password";
import { asString, asUsername } from "@/lib/validate";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("请求格式错误", 400);

  const username = asUsername(body.username);
  const password = asString(body.password, { min: 6, max: 72 });

  if (!username) return jsonError("用户名需为 2-20 位中文、字母、数字或下划线", 400);
  if (!password) return jsonError("密码至少 6 位", 400);

  const nickname = asString(body.nickname, { min: 1, max: 20 }) || username;

  const exists = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
  if (exists) return jsonError("用户名已存在", 409);

  const result = db
    .prepare("INSERT INTO users (username, password_hash, nickname, role) VALUES (?, ?, ?, 'user')")
    .run(username, hashPassword(password), nickname);

  const token = createSession(Number(result.lastInsertRowid));
  const user = { id: Number(result.lastInsertRowid), username, phone: null, nickname, role: "user" as const };

  return NextResponse.json(
    { user: publicUser(user) },
    { status: 201, headers: { "Set-Cookie": sessionCookie(token) } }
  );
}
