import { db } from "@/db";

export type ArticleListItem = {
  id: number;
  title: string;
  excerpt: string;
  authorNickname: string;
  createdAt: string;
  commentCount: number;
};

export type ArticleListResult = {
  items: ArticleListItem[];
  total: number;
  hasMore: boolean;
};

export const PAGE_SIZE = 10;

function excerptOf(text: string, max = 120): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** 创建文章（内容须先经 sanitizePostHtml 清洗），返回新文章 id */
export function createArticle(input: { authorId: number; title: string; html: string; text: string }): number {
  const r = db
    .prepare("INSERT INTO articles (author_id, title, content_html, content_text) VALUES (?, ?, ?, ?)")
    .run(input.authorId, input.title, input.html, input.text);
  return Number(r.lastInsertRowid);
}

export type ArticleDetail = {
  id: number;
  title: string;
  contentHtml: string;
  status: "published" | "draft";
  authorId: number;
  authorNickname: string;
  createdAt: string;
  updatedAt: string;
};

/** 按 id 取文章（含草稿，由调用方做可见性判断） */
export function getArticle(id: number): ArticleDetail | null {
  const row = db
    .prepare(
      `SELECT a.id, a.title, a.content_html, a.status, a.author_id, a.created_at, a.updated_at,
              u.nickname AS author
       FROM articles a JOIN users u ON u.id = a.author_id
       WHERE a.id = ?`
    )
    .get(id) as
    | { id: number; title: string; content_html: string; status: string; author_id: number; created_at: string; updated_at: string; author: string }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    contentHtml: row.content_html,
    status: row.status === "draft" ? "draft" : "published",
    authorId: row.author_id,
    authorNickname: row.author,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** 用户能否查看该草稿（作者本人或管理员） */
export function canViewDraft(article: ArticleDetail, user: { id: number; role: string } | null): boolean {
  if (article.status === "published") return true;
  return !!user && (user.id === article.authorId || user.role === "admin");
}

/** 公开文章列表（支持标签筛选与分页） */
export function listArticles(opts: { page?: number; tag?: string } = {}): ArticleListResult {
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const tag = opts.tag?.trim() || undefined;

  const where = "a.status = 'published'" + (tag ? " AND a.id IN (SELECT at.article_id FROM article_tags at JOIN tags t ON t.id = at.tag_id WHERE t.name = ?)" : "");
  const params: unknown[] = tag ? [tag] : [];

  const total = (
    db.prepare(`SELECT COUNT(*) AS c FROM articles a WHERE ${where}`).get(...params) as { c: number }
  ).c;

  const rows = db
    .prepare(
      `SELECT a.id, a.title, a.content_text, a.created_at, u.nickname AS author,
        (SELECT COUNT(*) FROM comments c WHERE c.article_id = a.id AND c.status = 'approved') AS comment_count
       FROM articles a JOIN users u ON u.id = a.author_id
       WHERE ${where}
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, PAGE_SIZE, (page - 1) * PAGE_SIZE) as {
    id: number;
    title: string;
    content_text: string;
    created_at: string;
    author: string;
    comment_count: number;
  }[];

  return {
    items: rows.map((r) => ({
      id: r.id,
      title: r.title,
      excerpt: excerptOf(r.content_text),
      authorNickname: r.author,
      createdAt: r.created_at,
      commentCount: r.comment_count,
    })),
    total,
    hasMore: page * PAGE_SIZE < total,
  };
}
