import { NextResponse } from "next/server";
import { db } from "@/db";
import { createSession, sessionCookie } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { isWechatMock, MOCK_OPENID } from "@/lib/wechat";

/** 模拟"扫码确认"：以演示身份建号并登录（仅 Mock 模式可用） */
export async function POST() {
  if (!isWechatMock()) return jsonError("未启用模拟登录", 404);

  let user = db
    .prepare("SELECT id FROM users WHERE wechat_openid = ?")
    .get(MOCK_OPENID) as { id: number } | undefined;
  if (!user) {
    const r = db
      .prepare("INSERT INTO users (wechat_openid, nickname, role) VALUES (?, '微信演示用户', 'user')")
      .run(MOCK_OPENID);
    user = { id: Number(r.lastInsertRowid) };
  }

  return NextResponse.json(
    { ok: true },
    { headers: { "Set-Cookie": sessionCookie(createSession(user.id)) } }
  );
}
