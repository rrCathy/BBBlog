import { describe, it, expect, beforeEach } from "vitest";
import { cookieFrom, makeReq, resetDb } from "./helpers";
import { db } from "@/db";
import { hashPassword } from "@/lib/password";
import { GET as getArticleApi } from "@/app/api/articles/[id]/route";
import { POST as login } from "@/app/api/auth/login/route";

beforeEach(resetDb);

function seedUser(username: string, role = "user"): number {
  const r = db
    .prepare("INSERT INTO users (username, password_hash, nickname, role) VALUES (?, ?, ?, ?)")
    .run(username, hashPassword("123456"), username, role);
  return Number(r.lastInsertRowid);
}

function seedArticle(authorId: number, status = "published"): number {
  const r = db
    .prepare("INSERT INTO articles (author_id, title, content_html, content_text, status) VALUES (?, ?, ?, ?, ?)")
    .run(authorId, "测试标题", "<p>正文</p>", "正文", status);
  return Number(r.lastInsertRowid);
}

async function loginAs(username: string, password = "123456"): Promise<string> {
  const res = await login(makeReq("/api/auth/login", { method: "POST", body: { username, password } }));
  return cookieFrom(res);
}

describe("文章详情 API", () => {
  it("已发布文章任何人可见", async () => {
    const id = seedArticle(seedUser("author"));
    const res = await getArticleApi(makeReq(`/api/articles/${id}`), { params: Promise.resolve({ id: String(id) }) });
    expect(res.status).toBe(200);
    const { article } = (await res.json()) as { article: { title: string; contentHtml: string; status: string } };
    expect(article.title).toBe("测试标题");
    expect(article.contentHtml).toContain("正文");
    expect(article.status).toBe("published");
  });

  it("草稿对匿名返回 404", async () => {
    const id = seedArticle(seedUser("author"), "draft");
    const res = await getArticleApi(makeReq(`/api/articles/${id}`), { params: Promise.resolve({ id: String(id) }) });
    expect(res.status).toBe(404);
  });

  it("草稿对作者本人可见", async () => {
    const authorId = seedUser("author");
    const id = seedArticle(authorId, "draft");
    const cookie = await loginAs("author");
    const res = await getArticleApi(makeReq(`/api/articles/${id}`, { cookie }), { params: Promise.resolve({ id: String(id) }) });
    expect(res.status).toBe(200);
  });

  it("草稿对其他普通用户返回 404，对管理员可见", async () => {
    const id = seedArticle(seedUser("author"), "draft");

    const other = await loginAs("other");
    const resOther = await getArticleApi(makeReq(`/api/articles/${id}`, { cookie: other }), { params: Promise.resolve({ id: String(id) }) });
    expect(resOther.status).toBe(404);

    const admin = await loginAs("admin", "admin123");
    const resAdmin = await getArticleApi(makeReq(`/api/articles/${id}`, { cookie: admin }), { params: Promise.resolve({ id: String(id) }) });
    expect(resAdmin.status).toBe(200);
  });

  it("不存在的文章返回 404", async () => {
    const res = await getArticleApi(makeReq("/api/articles/9999"), { params: Promise.resolve({ id: "9999" }) });
    expect(res.status).toBe(404);
  });
});
