import { describe, it, expect, beforeEach } from "vitest";
import { cookieFrom, makeReq, resetDb } from "./helpers";
import { db } from "@/db";
import { hashPassword } from "@/lib/password";
import { listArticles, PAGE_SIZE } from "@/lib/data";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";

beforeEach(resetDb);

let userId: number;

function seedUser(name: string): number {
  const r = db
    .prepare("INSERT INTO users (username, password_hash, nickname) VALUES (?, ?, ?)")
    .run(name, hashPassword("123456"), name);
  return Number(r.lastInsertRowid);
}

function seedArticle(authorId: number, title: string, text: string, createdAt?: string): number {
  const r = db
    .prepare(
      "INSERT INTO articles (author_id, title, content_html, content_text, created_at) VALUES (?, ?, ?, ?, ?)"
    )
    .run(authorId, title, `<p>${text}</p>`, text, createdAt ?? "2026-12-30 10:00:00");
  return Number(r.lastInsertRowid);
}

describe("listArticles", () => {
  it("按创建时间倒序返回，并计算摘要与评论数", () => {
    userId = seedUser("writer");
    const a1 = seedArticle(userId, "第一篇", "内容一", "2026-12-30 10:00:00");
    const a2 = seedArticle(userId, "第二篇", "内容二", "2026-12-31 10:00:00");
    db.prepare("INSERT INTO comments (article_id, user_id, content, status) VALUES (?, ?, ?, 'approved')").run(a1, userId, "好文");

    const res = listArticles();
    expect(res.total).toBe(2);
    expect(res.hasMore).toBe(false);
    expect(res.items[0].id).toBe(a2);
    expect(res.items[1].id).toBe(a1);
    expect(res.items[1].commentCount).toBe(1);
    expect(res.items[1].authorNickname).toBe("writer");
  });

  it("长文本截断为摘要", () => {
    userId = seedUser("writer");
    seedArticle(userId, "长文", "字".repeat(200));
    const item = listArticles().items[0];
    expect(item.excerpt.length).toBeLessThanOrEqual(121);
    expect(item.excerpt.endsWith("…")).toBe(true);
  });

  it("分页与 hasMore", () => {
    userId = seedUser("writer");
    for (let i = 1; i <= PAGE_SIZE + 3; i++) {
      seedArticle(userId, `文章 ${i}`, "正文", `2026-01-${String(i).padStart(2, "0")} 00:00:00`);
    }
    const p1 = listArticles({ page: 1 });
    expect(p1.items.length).toBe(PAGE_SIZE);
    expect(p1.hasMore).toBe(true);
    const p2 = listArticles({ page: 2 });
    expect(p2.items.length).toBe(3);
    expect(p2.hasMore).toBe(false);
  });

  it("仅返回已发布文章", () => {
    userId = seedUser("writer");
    const pub = seedArticle(userId, "已发布", "ok", "2026-12-30 10:00:00");
    db.prepare("INSERT INTO articles (author_id, title, content_html, content_text, status) VALUES (?, ?, ?, ?, 'draft')").run(
      userId,
      "草稿",
      "<p>x</p>",
      "x"
    );
    const res = listArticles();
    expect(res.total).toBe(1);
    expect(res.items[0].id).toBe(pub);
  });
});

describe("登录态可写文章（S03 前置冒烟）", () => {
  it("注册并登录后 cookie 可用", async () => {
    const reg = await register(makeReq("/api/auth/register", { method: "POST", body: { username: "smoke", password: "123456" } }));
    expect(reg.status).toBe(201);
    const loginRes = await login(makeReq("/api/auth/login", { method: "POST", body: { username: "smoke", password: "123456" } }));
    expect(cookieFrom(loginRes)).toMatch(/^bb_session=/);
  });
});
