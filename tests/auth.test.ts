import { describe, it, expect, beforeEach } from "vitest";
import { cookieFrom, makeReq, resetDb } from "./helpers";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";
import { GET as me } from "@/app/api/auth/me/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { hashPassword, verifyPassword } from "@/lib/password";

beforeEach(resetDb);

describe("密码哈希", () => {
  it("哈希可正确校验", () => {
    const stored = hashPassword("secret123");
    expect(stored).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(verifyPassword("secret123", stored)).toBe(true);
    expect(verifyPassword("wrong", stored)).toBe(false);
  });

  it("相同密码每次加盐不同", () => {
    expect(hashPassword("abc123")).not.toBe(hashPassword("abc123"));
  });

  it("格式损坏时校验失败而不抛错", () => {
    expect(verifyPassword("x", "broken")).toBe(false);
  });
});

describe("注册", () => {
  it("成功注册并携带会话 cookie", async () => {
    const res = await register(makeReq("/api/auth/register", { method: "POST", body: { username: "alice", password: "123456" } }));
    expect(res.status).toBe(201);
    const cookie = cookieFrom(res);
    expect(cookie).toMatch(/^bb_session=/);
    expect(res.headers.get("set-cookie")).toContain("HttpOnly");
    expect(res.headers.get("set-cookie")).toContain("SameSite=Lax");

    const meRes = await me(makeReq("/api/auth/me", { cookie }));
    expect(await meRes.json()).toEqual({ user: { id: expect.any(Number), username: "alice", phone: null, nickname: "alice", role: "user" } });
  });

  it("重复用户名返回 409", async () => {
    await register(makeReq("/api/auth/register", { method: "POST", body: { username: "bob", password: "123456" } }));
    const res = await register(makeReq("/api/auth/register", { method: "POST", body: { username: "bob", password: "123456" } }));
    expect(res.status).toBe(409);
  });

  it("非法用户名或过短密码返回 400", async () => {
    expect((await register(makeReq("/api/auth/register", { method: "POST", body: { username: "a", password: "123456" } }))).status).toBe(400);
    expect((await register(makeReq("/api/auth/register", { method: "POST", body: { username: "alice!", password: "123456" } }))).status).toBe(400);
    expect((await register(makeReq("/api/auth/register", { method: "POST", body: { username: "alice", password: "123" } }))).status).toBe(400);
  });
});

describe("登录与登出", () => {
  it("正确凭据登录后 me 可见，错误凭据 401", async () => {
    await register(makeReq("/api/auth/register", { method: "POST", body: { username: "carol", password: "123456" } }));

    const ok = await login(makeReq("/api/auth/login", { method: "POST", body: { username: "carol", password: "123456" } }));
    expect(ok.status).toBe(200);
    const meRes = await me(makeReq("/api/auth/me", { cookie: cookieFrom(ok) }));
    expect(((await meRes.json()) as { user: unknown }).user).not.toBeNull();

    const bad = await login(makeReq("/api/auth/login", { method: "POST", body: { username: "carol", password: "wrong!!" } }));
    expect(bad.status).toBe(401);
  });

  it("登出后 me 返回 null", async () => {
    await register(makeReq("/api/auth/register", { method: "POST", body: { username: "dave", password: "123456" } }));
    const loginRes = await login(makeReq("/api/auth/login", { method: "POST", body: { username: "dave", password: "123456" } }));
    const cookie = cookieFrom(loginRes);

    const out = await logout(makeReq("/api/auth/logout", { method: "POST", cookie }));
    expect(out.status).toBe(200);
    const meRes = await me(makeReq("/api/auth/me", { cookie }));
    expect(((await meRes.json()) as { user: unknown }).user).toBeNull();
  });

  it("种子管理员可登录且角色为 admin", async () => {
    const res = await login(makeReq("/api/auth/login", { method: "POST", body: { username: "admin", password: "admin123" } }));
    expect(res.status).toBe(200);
    const meRes = await me(makeReq("/api/auth/me", { cookie: cookieFrom(res) }));
    expect(((await meRes.json()) as { user: { role: string } }).user.role).toBe("admin");
  });
});
