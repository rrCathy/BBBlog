import { NextResponse } from "next/server";
import { db } from "@/db";
import { createSession, publicUser, sessionCookie } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { asPhone } from "@/lib/validate";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const phone = asPhone(body?.phone);
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!phone || !code) return jsonError("请输入手机号和验证码", 400);

  const now = Date.now();
  const row = db
    .prepare("SELECT code, expires_at, used FROM verification_codes WHERE phone = ?")
    .get(phone) as { code: string; expires_at: number; used: number } | undefined;

  if (!row || row.used === 1 || row.expires_at < now || row.code !== code) {
    return jsonError("验证码错误或已过期", 401);
  }

  db.prepare("UPDATE verification_codes SET used = 1 WHERE phone = ?").run(phone);

  // 手机号首次登录自动建号
  let user = db
    .prepare("SELECT id, nickname, role FROM users WHERE phone = ?")
    .get(phone) as { id: number; nickname: string; role: string } | undefined;
  if (!user) {
    const nickname = `用户${phone.slice(-4)}`;
    const r = db
      .prepare("INSERT INTO users (phone, nickname, role) VALUES (?, ?, 'user')")
      .run(phone, nickname);
    user = { id: Number(r.lastInsertRowid), nickname, role: "user" };
  }

  const token = createSession(user.id);
  return NextResponse.json(
    {
      user: publicUser({ id: user.id, username: null, phone, nickname: user.nickname, role: user.role === "admin" ? "admin" : "user" }),
    },
    { headers: { "Set-Cookie": sessionCookie(token) } }
  );
}
