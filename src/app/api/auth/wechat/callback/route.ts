import { NextResponse } from "next/server";
import { db } from "@/db";
import { createSession, sessionCookie } from "@/lib/auth";
import { exchangeCodeForProfile, isWechatMock } from "@/lib/wechat";

function loginRedirect(req: Request, cookie?: string): NextResponse {
  const res = NextResponse.redirect(new URL("/", req.url));
  if (cookie) res.headers.append("Set-Cookie", cookie);
  return res;
}

export async function GET(req: Request) {
  if (isWechatMock()) return NextResponse.redirect(new URL("/login", req.url));

  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = req.headers.get("cookie")?.match(/wechat_state=([^;]+)/)?.[1];

  if (!code || !state || state !== cookieState) {
    return NextResponse.redirect(new URL("/login?error=wechat", req.url));
  }

  try {
    const profile = await exchangeCodeForProfile(code);

    let user = db
      .prepare("SELECT id FROM users WHERE wechat_openid = ?")
      .get(profile.openid) as { id: number } | undefined;
    if (!user) {
      const r = db
        .prepare("INSERT INTO users (wechat_openid, nickname, avatar, role) VALUES (?, ?, ?, 'user')")
        .run(profile.openid, profile.nickname || "微信用户", profile.avatar || "");
      user = { id: Number(r.lastInsertRowid) };
    }

    return loginRedirect(req, sessionCookie(createSession(user.id)));
  } catch {
    return NextResponse.redirect(new URL("/login?error=wechat", req.url));
  }
}
