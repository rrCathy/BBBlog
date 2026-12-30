import { describe, it, expect, beforeEach } from "vitest";
import { cookieFrom, makeReq, resetDb } from "./helpers";
import { db } from "@/db";
import { POST as sendCode } from "@/app/api/auth/sms/send/route";
import { POST as verify } from "@/app/api/auth/sms/verify/route";
import { GET as me } from "@/app/api/auth/me/route";

beforeEach(resetDb);

const PHONE = "13800001234";

async function send(): Promise<string> {
  const res = await sendCode(makeReq("/api/auth/sms/send", { method: "POST", body: { phone: PHONE } }));
  expect(res.status).toBe(200);
  const data = (await res.json()) as { devCode?: string };
  expect(data.devCode).toMatch(/^\d{6}$/);
  return data.devCode!;
}

describe("手机验证码登录", () => {
  it("Mock 模式下验证码随响应返回并入库", async () => {
    const code = await send();
    const row = db.prepare("SELECT code, expires_at, used FROM verification_codes WHERE phone = ?").get(PHONE) as {
      code: string;
      expires_at: number;
      used: number;
    };
    expect(row.code).toBe(code);
    expect(row.expires_at).toBeGreaterThan(Date.now());
    expect(row.used).toBe(0);
  });

  it("60 秒内重发被限频", async () => {
    await send();
    const res = await sendCode(makeReq("/api/auth/sms/send", { method: "POST", body: { phone: PHONE } }));
    expect(res.status).toBe(429);
  });

  it("错误验证码返回 401", async () => {
    await send();
    const res = await verify(makeReq("/api/auth/sms/verify", { method: "POST", body: { phone: PHONE, code: "000001" } }));
    expect(res.status).toBe(401);
  });

  it("正确验证码登录成功并自动建号", async () => {
    const code = await send();
    const res = await verify(makeReq("/api/auth/sms/verify", { method: "POST", body: { phone: PHONE, code } }));
    expect(res.status).toBe(200);

    const meRes = await me(makeReq("/api/auth/me", { cookie: cookieFrom(res) }));
    const data = (await meRes.json()) as { user: { phone: string; nickname: string } | null };
    expect(data.user).not.toBeNull();
    expect(data.user!.phone).toBe(PHONE);
    expect(data.user!.nickname).toBe("用户1234");

    // 同一手机号第二次登录复用账号（回拨发送时间绕过测试内的限频）
    db.prepare("UPDATE verification_codes SET created_at = created_at - 61000 WHERE phone = ?").run(PHONE);
    await send();
    const again = await verify(makeReq("/api/auth/sms/verify", { method: "POST", body: { phone: PHONE, code: (db.prepare("SELECT code FROM verification_codes WHERE phone = ?").get(PHONE) as { code: string }).code } }));
    expect(again.status).toBe(200);
  });

  it("验证码一次性使用", async () => {
    const code = await send();
    const first = await verify(makeReq("/api/auth/sms/verify", { method: "POST", body: { phone: PHONE, code } }));
    expect(first.status).toBe(200);
    const second = await verify(makeReq("/api/auth/sms/verify", { method: "POST", body: { phone: PHONE, code } }));
    expect(second.status).toBe(401);
  });

  it("过期验证码无效", async () => {
    const code = await send();
    db.prepare("UPDATE verification_codes SET expires_at = ? WHERE phone = ?").run(Date.now() - 1000, PHONE);
    const res = await verify(makeReq("/api/auth/sms/verify", { method: "POST", body: { phone: PHONE, code } }));
    expect(res.status).toBe(401);
  });

  it("非法手机号与空验证码返回 400", async () => {
    expect((await sendCode(makeReq("/api/auth/sms/send", { method: "POST", body: { phone: "123" } }))).status).toBe(400);
    expect((await verify(makeReq("/api/auth/sms/verify", { method: "POST", body: { phone: PHONE, code: "" } }))).status).toBe(400);
  });
});
