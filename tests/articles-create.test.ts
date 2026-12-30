import { describe, it, expect, beforeEach } from "vitest";
import { cookieFrom, makeReq, resetDb } from "./helpers";
import { db } from "@/db";
import { POST as createArticleApi } from "@/app/api/articles/route";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";
import { listArticles } from "@/lib/data";

beforeEach(resetDb);

async function loginAs(username: string): Promise<string> {
  await register(makeReq("/api/auth/register", { method: "POST", body: { username, password: "123456" } }));
  const res = await login(makeReq("/api/auth/login", { method: "POST", body: { username, password: "123456" } }));
  return cookieFrom(res);
}

describe("发表文章 API", () => {
  it("未登录返回 401", async () => {
    const res = await createArticleApi(
      makeReq("/api/articles", { method: "POST", body: { title: "t", content: "<p>c</p>" } })
    );
    expect(res.status).toBe(401);
  });

  it("登录后创建成功，列表可见且摘要正确", async () => {
    const cookie = await loginAs("writer");
    const res = await createArticleApi(
      makeReq("/api/articles", {
        method: "POST",
        cookie,
        body: { title: "我的第一篇", content: "<h2>小节</h2><p>正文内容，足够形成摘要。</p>" },
      })
    );
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: number };
    expect(id).toBeGreaterThan(0);

    const list = listArticles();
    expect(list.total).toBe(1);
    expect(list.items[0].title).toBe("我的第一篇");
    expect(list.items[0].excerpt).toContain("正文内容");
    expect(list.items[0].authorNickname).toBe("writer");
  });

  it("存储前完成 XSS 清洗", async () => {
    const cookie = await loginAs("hacker");
    await createArticleApi(
      makeReq("/api/articles", {
        method: "POST",
        cookie,
        body: { title: "标题", content: '<p>正常</p><script>alert(1)</script><img src="a.png" onerror="x()">' },
      })
    );
    const row = db.prepare("SELECT content_html FROM articles").get() as { content_html: string };
    expect(row.content_html).not.toContain("script");
    expect(row.content_html).not.toContain("onerror");
  });

  it("标题超长返回 400", async () => {
    const cookie = await loginAs("writer");
    const res = await createArticleApi(
      makeReq("/api/articles", { method: "POST", cookie, body: { title: "长".repeat(101), content: "<p>c</p>" } })
    );
    expect(res.status).toBe(400);
  });
});
