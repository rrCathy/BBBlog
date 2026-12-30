import { describe, it, expect, beforeEach } from "vitest";
import { cookieFrom, makeReq, resetDb } from "./helpers";
import { db } from "@/db";
import { POST as mockLogin } from "@/app/api/auth/wechat/mock/route";
import { GET as start } from "@/app/api/auth/wechat/start/route";
import { GET as me } from "@/app/api/auth/me/route";

beforeEach(resetDb);

describe("微信登录（Mock 模式）", () => {
  it("模拟确认登录：自动建号并携带会话", async () => {
    const res = await mockLogin();
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toContain("bb_session=");

    const meRes = await me(makeReq("/api/auth/me", { cookie: cookieFrom(res) }));
    const data = (await meRes.json()) as { user: { nickname: string; phone: string | null } | null };
    expect(data.user).not.toBeNull();
    expect(data.user!.nickname).toBe("微信演示用户");
    expect(data.user!.phone).toBeNull();
  });

  it("重复模拟登录复用同一账号", async () => {
    await mockLogin();
    await mockLogin();
    const row = db.prepare("SELECT COUNT(*) AS c FROM users WHERE wechat_openid = 'mock-wechat-openid-demo'").get() as { c: number };
    expect(row.c).toBe(1);
  });

  it("start 在 Mock 模式下重定向到模拟扫码页", async () => {
    const res = await start(makeReq("/api/auth/wechat/start"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/wechat-mock");
  });

  it("关闭 MOCK 后模拟接口不可用", async () => {
    const prev = process.env.MOCK_WECHAT;
    process.env.MOCK_WECHAT = "false";
    try {
      const res = await mockLogin();
      expect(res.status).toBe(404);
    } finally {
      if (prev === undefined) delete process.env.MOCK_WECHAT;
      else process.env.MOCK_WECHAT = prev;
    }
  });

  it("配置真实凭据后 start 跳转微信授权页并写入 state cookie", async () => {
    const prev = { appid: process.env.WECHAT_APPID, secret: process.env.WECHAT_SECRET };
    process.env.WECHAT_APPID = "wx-test-appid";
    process.env.WECHAT_SECRET = "test-secret";
    try {
      const res = await start(makeReq("/api/auth/wechat/start"));
      expect(res.headers.get("location")).toContain("open.weixin.qq.com/connect/qrconnect");
      expect(res.headers.get("set-cookie")).toContain("wechat_state=");
    } finally {
      if (prev.appid === undefined) delete process.env.WECHAT_APPID;
      else process.env.WECHAT_APPID = prev.appid;
      if (prev.secret === undefined) delete process.env.WECHAT_SECRET;
      else process.env.WECHAT_SECRET = prev.secret;
    }
  });
});
