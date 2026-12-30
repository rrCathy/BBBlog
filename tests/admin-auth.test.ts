import { describe, it, expect, beforeEach } from "vitest";
import { cookieFrom, makeReq, resetDb } from "./helpers";
import { requireAdmin, requireUser } from "@/lib/api";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as register } from "@/app/api/auth/register/route";

beforeEach(resetDb);

async function loginAs(username: string, password: string): Promise<string> {
  const res = await login(makeReq("/api/auth/login", { method: "POST", body: { username, password } }));
  return cookieFrom(res);
}

describe("管理员鉴权", () => {
  it("匿名请求 requireUser / requireAdmin 均返回 401", () => {
    const req = makeReq("/api/test");
    const u = requireUser(req);
    expect("error" in u && u.error.status).toBe(401);
    const a = requireAdmin(req);
    expect("error" in a && a.error.status).toBe(401);
  });

  it("普通用户通过 requireUser 但被 requireAdmin 拒绝（403）", async () => {
    await register(makeReq("/api/auth/register", { method: "POST", body: { username: "normal", password: "123456" } }));
    const cookie = await loginAs("normal", "123456");
    const req = makeReq("/api/test", { cookie });

    const checked = requireUser(req);
    expect("user" in checked && checked.user.role).toBe("user");
    const admin = requireAdmin(req);
    expect("error" in admin && admin.error.status).toBe(403);
  });

  it("种子管理员通过 requireAdmin", async () => {
    const cookie = await loginAs("admin", "admin123");
    const result = requireAdmin(makeReq("/api/test", { cookie }));
    expect(!("error" in result) && result.user.role).toBe("admin");
  });
});
