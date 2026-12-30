import { randomBytes } from "node:crypto";

/** 是否已配置真实微信开放平台凭据 */
export function wechatConfigured(): boolean {
  return Boolean(process.env.WECHAT_APPID && process.env.WECHAT_SECRET);
}

/** Mock 模式：未配置真实凭据且未显式关闭 Mock */
export function isWechatMock(): boolean {
  return !wechatConfigured() && process.env.MOCK_WECHAT !== "false";
}

/** 演示用户的固定 openid */
export const MOCK_OPENID = "mock-wechat-openid-demo";

/** 构造微信开放平台扫码登录授权地址 */
export function buildAuthorizeUrl(redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    appid: process.env.WECHAT_APPID!,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "snsapi_login",
    state,
  });
  return `https://open.weixin.qq.com/connect/qrconnect?${params.toString()}#wechat_redirect`;
}

export type WechatProfile = { openid: string; nickname?: string; avatar?: string };

/** 用授权 code 换取用户 openid 与资料（真实流程） */
export async function exchangeCodeForProfile(code: string): Promise<WechatProfile> {
  const url = new URL("https://api.weixin.qq.com/sns/oauth2/access_token");
  url.searchParams.set("appid", process.env.WECHAT_APPID!);
  url.searchParams.set("secret", process.env.WECHAT_SECRET!);
  url.searchParams.set("code", code);
  url.searchParams.set("grant_type", "authorization_code");

  const res = await fetch(url);
  const data = (await res.json()) as { openid?: string; nickname?: string; headimgurl?: string; errmsg?: string };
  if (!data.openid) throw new Error(data.errmsg || "微信授权失败");

  return { openid: data.openid, nickname: data.nickname, avatar: data.headimgurl };
}

export function newState(): string {
  return randomBytes(8).toString("hex");
}
