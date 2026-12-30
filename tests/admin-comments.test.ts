import { describe, it, expect, beforeEach } from "vitest";
import { cookieFrom, makeReq, resetDb } from "./helpers";
import { db } from "@/db";
import { hashPassword } from "@/lib/password";
import { GET as adminList } from "@/app/api/admin/comments/route";
import {
  PATCH as moderateOne,
  DELETE as removeOne,
} from "@/app/api/admin/comments/[id]/route";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as register } from "@/app/api/auth/register/route";
import { adminListComments, listArticleComments } from "@/lib/data";

beforeEach(resetDb);

let adminCookie: string;
let userCookie: string;
let commentId: number;

function seed(): void {
  const authorId = Number(
    db.prepare("INSERT INTO users (username, password_hash, nickname) VALUES (?, ?, ?)")
      .run("author", hashPassword("123456"), "作者").lastInsertRowid
  );
  const articleId = Number(
    db.prepare("INSERT INTO articles (author_id, title, content_html, content_text) VALUES (?, ?, ?, ?)")
      .run(authorId, "文章标题", "<p>正文</p>", "正文").lastInsertRowid
  );
  commentId = Number(
    db.prepare("INSERT INTO comments (article_id, user_id, content) VALUES (?, ?, ?)")
      .run(articleId, authorId, "待审核的评论").lastInsertRowid
  );
}

async function loginAs(username: string, password: string): Promise<string> {
  const res = await login(makeReq("/api/auth/login", { method: "POST", body: { username, password } }));
  return cookieFrom(res);
}

beforeEach(async () => {
  seed();
  adminCookie = await loginAs("admin", "admin123");
  await register(makeReq("/api/auth/register", { method: "POST", body: { username: "normal", password: "123456" } }));
  userCookie = await loginAs("normal", "123456");
});

describe("后台评论管理 API", () => {
  it("非管理员访问返回 403，匿名返回 401", async () => {
    expect((await adminList(makeReq("/api/admin/comments"))).status).toBe(401);
    expect((await adminList(makeReq("/api/admin/comments", { cookie: userCookie }))).status).toBe(403);
    expect(
      (
        await moderateOne(
          makeReq(`/api/admin/comments/${commentId}`, { method: "PATCH", cookie: userCookie, body: { status: "approved" } }),
          { params: Promise.resolve({ id: String(commentId) }) }
        )
      ).status
    ).toBe(403);
  });

  it("管理员按状态筛选列表", async () => {
    const res = await adminList(makeReq("/api/admin/comments?status=pending", { cookie: adminCookie }));
    expect(res.status).toBe(200);
    const data = (await res.json()) as { items: { id: number; articleTitle: string; status: string }[] };
    expect(data.items.length).toBe(1);
    expect(data.items[0].id).toBe(commentId);
    expect(data.items[0].articleTitle).toBe("文章标题");
    expect(data.items[0].status).toBe("pending");
  });

  it("审核通过后公开可见，拒绝后隐藏", async () => {
    const articleId = db.prepare("SELECT article_id FROM comments WHERE id = ?").get(commentId) as { article_id: number };
    const params = { params: Promise.resolve({ id: String(commentId) }) };

    await moderateOne(
      makeReq(`/api/admin/comments/${commentId}`, { method: "PATCH", cookie: adminCookie, body: { status: "approved" } }),
      params
    );
    expect(listArticleComments(articleId.article_id, null).length).toBe(1);

    await moderateOne(
      makeReq(`/api/admin/comments/${commentId}`, { method: "PATCH", cookie: adminCookie, body: { status: "rejected" } }),
      params
    );
    expect(listArticleComments(articleId.article_id, null).length).toBe(0);
  });

  it("非法状态参数返回 400", async () => {
    const res = await moderateOne(
      makeReq(`/api/admin/comments/${commentId}`, { method: "PATCH", cookie: adminCookie, body: { status: "hacked" } }),
      { params: Promise.resolve({ id: String(commentId) }) }
    );
    expect(res.status).toBe(400);
  });

  it("删除评论", async () => {
    const res = await removeOne(
      makeReq(`/api/admin/comments/${commentId}`, { method: "DELETE", cookie: adminCookie }),
      { params: Promise.resolve({ id: String(commentId) }) }
    );
    expect(res.status).toBe(200);
    expect(db.prepare("SELECT COUNT(*) AS c FROM comments").get()).toEqual({ c: 0 });
  });

  it("操作不存在的评论返回 404", async () => {
    const res = await removeOne(
      makeReq("/api/admin/comments/9999", { method: "DELETE", cookie: adminCookie }),
      { params: Promise.resolve({ id: "9999" }) }
    );
    expect(res.status).toBe(404);
  });

  it("adminListComments 数据函数支持分页与全部", () => {
    expect(adminListComments().items.length).toBe(1);
    expect(adminListComments("approved").items.length).toBe(0);
    expect(adminListComments("pending").items[0].id).toBe(commentId);
  });
});
