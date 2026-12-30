import { describe, it, expect, beforeEach } from "vitest";
import { cookieFrom, makeReq, resetDb } from "./helpers";
import { db } from "@/db";
import { hashPassword } from "@/lib/password";
import { PATCH as patchArticle, DELETE as deleteArticleApi } from "@/app/api/articles/[id]/route";
import { POST as login } from "@/app/api/auth/login/route";
import { listAllArticles, listArticles } from "@/lib/data";

beforeEach(resetDb);

let authorId: number;
let otherId: number;
let articleId: number;

function seed(): void {
  authorId = seedUser("author");
  otherId = seedUser("other");
  articleId = Number(
    db.prepare("INSERT INTO articles (author_id, title, content_html, content_text) VALUES (?, ?, ?, ?)")
      .run(authorId, "原标题", "<p>旧内容</p>", "旧内容").lastInsertRowid
  );
}

function seedUser(username: string, role = "user"): number {
  return Number(
    db.prepare("INSERT INTO users (username, password_hash, nickname, role) VALUES (?, ?, ?, ?)")
      .run(username, hashPassword("123456"), username, role).lastInsertRowid
  );
}

async function loginAs(username: string, password = "123456"): Promise<string> {
  const res = await login(makeReq("/api/auth/login", { method: "POST", body: { username, password } }));
  return cookieFrom(res);
}

const articleParams = () => ({ params: Promise.resolve({ id: String(articleId) }) });

describe("编辑文章", () => {
  beforeEach(seed);

  it("作者可编辑自己的文章并再次完成 XSS 清洗", async () => {
    const cookie = await loginAs("author");
    const res = await patchArticle(
      makeReq(`/api/articles/${articleId}`, {
        method: "PATCH",
        cookie,
        body: { title: "新标题", content: '<p>新内容</p><script>x()</script>' },
      }),
      articleParams()
    );
    expect(res.status).toBe(200);

    const row = db.prepare("SELECT title, content_html FROM articles WHERE id = ?").get(articleId) as {
      title: string;
      content_html: string;
    };
    expect(row.title).toBe("新标题");
    expect(row.content_html).toContain("新内容");
    expect(row.content_html).not.toContain("script");
  });

  it("管理员可编辑任意文章", async () => {
    const cookie = await loginAs("admin", "admin123");
    const res = await patchArticle(
      makeReq(`/api/articles/${articleId}`, { method: "PATCH", cookie, body: { title: "管理员改", content: "<p>改</p>" } }),
      articleParams()
    );
    expect(res.status).toBe(200);
  });

  it("其他用户编辑返回 403", async () => {
    const cookie = await loginAs("other");
    const res = await patchArticle(
      makeReq(`/api/articles/${articleId}`, { method: "PATCH", cookie, body: { title: "x", content: "<p>y</p>" } }),
      articleParams()
    );
    expect(res.status).toBe(403);
  });

  it("匿名编辑返回 401", async () => {
    const res = await patchArticle(
      makeReq(`/api/articles/${articleId}`, { method: "PATCH", body: { title: "x", content: "<p>y</p>" } }),
      articleParams()
    );
    expect(res.status).toBe(401);
  });
});

describe("删除文章", () => {
  beforeEach(seed);

  it("作者可删除自己的文章（评论与标签关联级联清除）", async () => {
    db.prepare("INSERT INTO comments (article_id, user_id, content, status) VALUES (?, ?, ?, 'approved')").run(
      articleId,
      otherId,
      "评论"
    );
    const cookie = await loginAs("author");
    const res = await deleteArticleApi(makeReq(`/api/articles/${articleId}`, { method: "DELETE", cookie }), articleParams());
    expect(res.status).toBe(200);
    expect(db.prepare("SELECT COUNT(*) AS c FROM articles").get()).toEqual({ c: 0 });
    expect(db.prepare("SELECT COUNT(*) AS c FROM comments").get()).toEqual({ c: 0 });
  });

  it("管理员可删除任意文章", async () => {
    const cookie = await loginAs("admin", "admin123");
    const res = await deleteArticleApi(makeReq(`/api/articles/${articleId}`, { method: "DELETE", cookie }), articleParams());
    expect(res.status).toBe(200);
  });

  it("其他用户删除返回 403", async () => {
    const cookie = await loginAs("other");
    const res = await deleteArticleApi(makeReq(`/api/articles/${articleId}`, { method: "DELETE", cookie }), articleParams());
    expect(res.status).toBe(403);
  });

  it("不存在的文章返回 404", async () => {
    const cookie = await loginAs("admin", "admin123");
    const res = await deleteArticleApi(
      makeReq("/api/articles/9999", { method: "DELETE", cookie }),
      { params: Promise.resolve({ id: "9999" }) }
    );
    expect(res.status).toBe(404);
  });
});

describe("后台文章列表", () => {
  it("包含草稿与已发布，按更新时间倒序", () => {
    seed();
    db.prepare("INSERT INTO articles (author_id, title, content_html, content_text, status) VALUES (?, ?, ?, ?, 'draft')")
      .run(authorId, "草稿", "<p>d</p>", "d");
    db.prepare("UPDATE articles SET updated_at = '2026-01-01 00:00:00' WHERE id = ?").run(articleId);

    const res = listAllArticles();
    expect(res.total).toBe(2);
    expect(res.items[0].title).toBe("草稿");
    expect(res.items[0].status).toBe("draft");
    expect(res.items[1].title).toBe("原标题");
    expect(res.items[1].authorNickname).toBe("author");
  });

  it("公开列表不受草稿影响", () => {
    seed();
    db.prepare("INSERT INTO articles (author_id, title, content_html, content_text, status) VALUES (?, ?, ?, ?, 'draft')")
      .run(authorId, "草稿", "<p>d</p>", "d");
    expect(listArticles().total).toBe(1);
  });
});
