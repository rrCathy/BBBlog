import { describe, it, expect, beforeEach } from "vitest";
import { cookieFrom, makeReq, resetDb } from "./helpers";
import { db } from "@/db";
import { hashPassword } from "@/lib/password";
import { POST as createArticleApi } from "@/app/api/articles/route";
import { PATCH as patchArticleApi } from "@/app/api/articles/[id]/route";
import { POST as login } from "@/app/api/auth/login/route";
import {
  getArticleTags,
  listArchive,
  listArticles,
  listTagsWithCounts,
  setArticleTags,
} from "@/lib/data";
import { POST as register } from "@/app/api/auth/register/route";

beforeEach(resetDb);

function seedUser(username: string): number {
  return Number(
    db.prepare("INSERT INTO users (username, password_hash, nickname) VALUES (?, ?, ?)")
      .run(username, hashPassword("123456"), username).lastInsertRowid
  );
}

function seedArticle(authorId: number, title: string, createdAt: string, status = "published"): number {
  return Number(
    db.prepare("INSERT INTO articles (author_id, title, content_html, content_text, status, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .run(authorId, title, `<p>${title}</p>`, title, status, createdAt).lastInsertRowid
  );
}

async function loginAs(username: string, password = "123456"): Promise<string> {
  await register(makeReq("/api/auth/register", { method: "POST", body: { username, password } }));
  const res = await login(makeReq("/api/auth/login", { method: "POST", body: { username, password } }));
  return cookieFrom(res);
}

describe("标签数据层", () => {
  it("setArticleTags upsert 去重，getArticleTags 按序返回", () => {
    const id = seedArticle(seedUser("writer"), "文章", "2026-12-30 10:00:00");
    setArticleTags(id, ["生活", "技术", "生活"]);
    expect(getArticleTags(id)).toEqual(["生活", "技术"]);
    expect(db.prepare("SELECT COUNT(*) AS c FROM tags").get()).toEqual({ c: 2 });
  });

  it("重建关联会替换旧标签", () => {
    const id = seedArticle(seedUser("writer"), "文章", "2026-12-30 10:00:00");
    setArticleTags(id, ["旧标签"]);
    setArticleTags(id, ["新标签"]);
    expect(getArticleTags(id)).toEqual(["新标签"]);
  });

  it("listTagsWithCounts 只统计已发布文章", () => {
    const writer = seedUser("writer");
    const pub = seedArticle(writer, "已发布", "2026-12-30 10:00:00");
    const draft = seedArticle(writer, "草稿", "2026-12-29 10:00:00", "draft");
    setArticleTags(pub, ["生活"]);
    setArticleTags(draft, ["生活"]);

    expect(listTagsWithCounts()).toEqual([{ name: "生活", count: 1 }]);
  });
});

describe("发表与编辑接口的标签", () => {
  it("POST 带标签创建成功", async () => {
    const cookie = await loginAs("writer");
    const res = await createArticleApi(
      makeReq("/api/articles", { method: "POST", cookie, body: { title: "t", content: "<p>c</p>", tags: ["技术", "随笔"] } })
    );
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: number };
    expect(getArticleTags(id)).toEqual(["技术", "随笔"]);
  });

  it("PATCH 传 tags 整体替换，不传则保持不变", async () => {
    const cookie = await loginAs("writer");
    const created = await createArticleApi(
      makeReq("/api/articles", { method: "POST", cookie, body: { title: "t", content: "<p>c</p>", tags: ["旧"] } })
    );
    const { id } = (await created.json()) as { id: number };

    await patchArticleApi(
      makeReq(`/api/articles/${id}`, { method: "PATCH", cookie, body: { title: "t", content: "<p>c2</p>" } }),
      { params: Promise.resolve({ id: String(id) }) }
    );
    expect(getArticleTags(id)).toEqual(["旧"]);

    await patchArticleApi(
      makeReq(`/api/articles/${id}`, { method: "PATCH", cookie, body: { title: "t", content: "<p>c3</p>", tags: ["新1", "新2"] } }),
      { params: Promise.resolve({ id: String(id) }) }
    );
    expect(getArticleTags(id)).toEqual(["新1", "新2"]);
  });

  it("超过 5 个标签返回 400", async () => {
    const cookie = await loginAs("writer");
    const res = await createArticleApi(
      makeReq("/api/articles", { method: "POST", cookie, body: { title: "t", content: "<p>c</p>", tags: ["1", "2", "3", "4", "5", "6"] } })
    );
    expect(res.status).toBe(400);
  });

  it("首页按标签筛选", () => {
    const writer = seedUser("writer");
    const a1 = seedArticle(writer, "技术文", "2026-12-30 10:00:00");
    const a2 = seedArticle(writer, "生活文", "2026-12-29 10:00:00");
    setArticleTags(a1, ["技术"]);
    setArticleTags(a2, ["生活"]);

    expect(listArticles({ tag: "技术" }).items[0].id).toBe(a1);
    expect(listArticles({ tag: "生活" }).items[0].id).toBe(a2);
    expect(listArticles({ tag: "不存在" }).total).toBe(0);
  });
});

describe("归档", () => {
  it("按月分组倒序，仅含已发布", () => {
    const writer = seedUser("writer");
    const jan = seedArticle(writer, "一月文章", "2026-01-15 10:00:00");
    const dec = seedArticle(writer, "十二月文章A", "2026-12-31 09:00:00");
    const dec2 = seedArticle(writer, "十二月文章B", "2026-12-20 09:00:00");
    seedArticle(writer, "草稿", "2026-03-01 09:00:00", "draft");

    const groups = listArchive();
    expect(groups.map((g) => g.month)).toEqual(["2026-12", "2026-01"]);
    expect(groups[0].articles.map((a) => a.id)).toEqual([dec, dec2]);
    expect(groups[1].articles[0].id).toBe(jan);
  });
});
