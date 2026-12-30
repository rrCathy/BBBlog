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
