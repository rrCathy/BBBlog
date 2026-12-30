import { NextResponse } from "next/server";
import { buildAuthorizeUrl, isWechatMock, newState } from "@/lib/wechat";

export async function GET(req: Request) {
  // 演示模式：进入模拟扫码确认页
  if (isWechatMock()) {
    return NextResponse.redirect(new URL("/wechat-mock", req.url));
  }

  // 真实模式：跳转微信开放平台授权页，state 写入短期 cookie 防回放
  const state = newState();
  const redirectUri = new URL("/api/auth/wechat/callback", req.url).toString();
  const res = NextResponse.redirect(buildAuthorizeUrl(redirectUri, state));
  res.headers.append(
    "Set-Cookie",
    `wechat_state=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600`
  );
  return res;
}
