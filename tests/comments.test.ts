import { describe, it, expect, beforeEach } from "vitest";
import { cookieFrom, makeReq, resetDb } from "./helpers";
import { db } from "@/db";
import { hashPassword } from "@/lib/password";
import { POST as postComment } from "@/app/api/articles/[id]/comments/route";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";
import { addComment, listArticleComments, setCommentStatus, type CommentViewer } from "@/lib/data";

beforeEach(resetDb);

let authorId: number;
let articleId: number;

function seed(): void {
  authorId = Number(
    db.prepare("INSERT INTO users (username, password_hash, nickname) VALUES (?, ?, ?)")
      .run("author", hashPassword("123456"), "作者").lastInsertRowid
  );
  articleId = Number(
    db.prepare("INSERT INTO articles (author_id, title, content_html, content_text) VALUES (?, ?, ?, ?)")
      .run(authorId, "文章", "<p>正文</p>", "正文").lastInsertRowid
  );
}

async function loginAs(username: string, password = "123456"): Promise<string> {
  await register(makeReq("/api/auth/register", { method: "POST", body: { username, password } }));
  const res = await login(makeReq("/api/auth/login", { method: "POST", body: { username, password } }));
  return cookieFrom(res);
}

describe("发表评论", () => {
  beforeEach(seed);

  it("未登录返回 401", async () => {
    const res = await postComment(
      makeReq(`/api/articles/${articleId}/comments`, { method: "POST", body: { content: "好文" } }),
      { params: Promise.resolve({ id: String(articleId) }) }
    );
    expect(res.status).toBe(401);
  });

  it("登录后发表成功，默认待审核", async () => {
    const cookie = await loginAs("reader");
    const res = await postComment(
      makeReq(`/api/articles/${articleId}/comments`, { method: "POST", cookie, body: { content: "写得真好" } }),
      { params: Promise.resolve({ id: String(articleId) }) }
    );
    expect(res.status).toBe(201);
    const data = (await res.json()) as { id: number; status: string };
    expect(data.status).toBe("pending");

    const row = db.prepare("SELECT status FROM comments WHERE id = ?").get(data.id) as { status: string };
    expect(row.status).toBe("pending");
  });

  it("评论长度超限返回 400", async () => {
    const cookie = await loginAs("reader");
    const res = await postComment(
      makeReq(`/api/articles/${articleId}/comments`, { method: "POST", cookie, body: { content: "字".repeat(501) } }),
      { params: Promise.resolve({ id: String(articleId) }) }
    );
    expect(res.status).toBe(400);
  });

  it("不存在的文章返回 404", async () => {
    const cookie = await loginAs("reader");
    const res = await postComment(
      makeReq("/api/articles/9999/comments", { method: "POST", cookie, body: { content: "x" } }),
      { params: Promise.resolve({ id: "9999" }) }
    );
    expect(res.status).toBe(404);
  });
});

describe("评论列表可见性", () => {
  beforeEach(seed);

  it("待审核仅作者本人与管理员可见，通过后所有人可见", () => {
    const readerId = Number(
      db.prepare("INSERT INTO users (username, password_hash, nickname) VALUES (?, ?, ?)")
        .run("reader", hashPassword("123456"), "读者").lastInsertRowid
    );
    const commentId = addComment({ articleId, userId: readerId, content: "好文" });

    const anonView = listArticleComments(articleId, null);
    expect(anonView.length).toBe(0);

    const authorView = listArticleComments(articleId, { id: authorId, role: "user" });
    expect(authorView.length).toBe(0); // 作者不是评论者本人

    const readerView = listArticleComments(articleId, { id: readerId, role: "user" });
    expect(readerView.length).toBe(1);
    expect(readerView[0].status).toBe("pending");

    const adminId = Number(
      db.prepare("SELECT id FROM users WHERE role = 'admin'").get() as { id: number }
    );
    const adminView = listArticleComments(articleId, { id: adminId, role: "admin" });
    expect(adminView.length).toBe(1);

    setCommentStatus(commentId, "approved");
    const publicView = listArticleComments(articleId, null);
    expect(publicView.length).toBe(1);
    expect(publicView[0].status).toBe("approved");
  });

  it("已拒绝的评论仅管理员可见", () => {
    const readerId = Number(
      db.prepare("INSERT INTO users (username, password_hash, nickname) VALUES (?, ?, ?)")
        .run("reader", hashPassword("123456"), "读者").lastInsertRowid
    );
    const commentId = addComment({ articleId, userId: readerId, content: "垃圾内容" });
    setCommentStatus(commentId, "rejected");

    const adminId = Number(db.prepare("SELECT id FROM users WHERE role = 'admin'").get() as { id: number });
    expect(listArticleComments(articleId, { id: adminId, role: "admin" }).length).toBe(1);
    expect(listArticleComments(articleId, { id: readerId, role: "user" }).length).toBe(0);
    expect(listArticleComments(articleId, null).length).toBe(0);
  });

  it("首页评论计数只统计已通过的评论", () => {
    const readerId = Number(
      db.prepare("INSERT INTO users (username, password_hash, nickname) VALUES (?, ?, ?)")
        .run("reader", hashPassword("123456"), "读者").lastInsertRowid
    );
    addComment({ articleId, userId: readerId, content: "待审核" });
    const approved = addComment({ articleId, userId: readerId, content: "已通过" });
    setCommentStatus(approved, "approved");

    // eslint 需要显式类型；此处直接断言 data 层行为
    const viewer: CommentViewer = null;
    expect(listArticleComments(articleId, viewer).length).toBe(1);
  });
});
