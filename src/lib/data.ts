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

/** 更新文章（内容须先经 sanitizePostHtml 清洗），返回是否存在 */
export function updateArticle(
  id: number,
  input: { title: string; html: string; text: string }
): boolean {
  const r = db
    .prepare(
      "UPDATE articles SET title = ?, content_html = ?, content_text = ?, updated_at = datetime('now','localtime') WHERE id = ?"
    )
    .run(input.title, input.html, input.text, id);
  return r.changes > 0;
}

/** 删除文章（级联删除标签关联与评论） */
export function deleteArticle(id: number): boolean {
  const r = db.prepare("DELETE FROM articles WHERE id = ?").run(id);
  return r.changes > 0;
}

export type AdminArticleRow = {
  id: number;
  title: string;
  status: "published" | "draft";
  authorNickname: string;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
};

/** 后台文章列表：包含草稿，按更新时间倒序 */
export function listAllArticles(page = 1): { items: AdminArticleRow[]; total: number; hasMore: boolean } {
  const p = Math.max(1, Math.floor(page));
  const total = (db.prepare("SELECT COUNT(*) AS c FROM articles").get() as { c: number }).c;
  const rows = db
    .prepare(
      `SELECT a.id, a.title, a.status, a.created_at, a.updated_at, u.nickname AS author,
        (SELECT COUNT(*) FROM comments c WHERE c.article_id = a.id AND c.status = 'approved') AS comment_count
       FROM articles a JOIN users u ON u.id = a.author_id
       ORDER BY a.updated_at DESC, a.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(PAGE_SIZE, (p - 1) * PAGE_SIZE) as {
    id: number;
    title: string;
    status: string;
    created_at: string;
    updated_at: string;
    author: string;
    comment_count: number;
  }[];

  return {
    items: rows.map((r) => ({
      id: r.id,
      title: r.title,
      status: r.status === "draft" ? "draft" : "published",
      authorNickname: r.author,
      commentCount: r.comment_count,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    })),
    total,
    hasMore: p * PAGE_SIZE < total,
  };
}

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

export type CommentStatus = "pending" | "approved" | "rejected";

export type CommentItem = {
  id: number;
  articleId: number;
  content: string;
  status: CommentStatus;
  createdAt: string;
  userId: number;
  authorNickname: string;
};

export type CommentViewer = { id: number; role: string } | null;

/** 发表评论（默认待审核） */
export function addComment(input: { articleId: number; userId: number; content: string }): number {
  const r = db
    .prepare("INSERT INTO comments (article_id, user_id, content) VALUES (?, ?, ?)")
    .run(input.articleId, input.userId, input.content);
  return Number(r.lastInsertRowid);
}

/**
 * 文章评论列表可见性：
 * - 已通过：所有人可见
 * - 待审核：作者本人与管理员可见
 * - 已拒绝：仅管理员可见
 */
export function listArticleComments(articleId: number, viewer: CommentViewer): CommentItem[] {
  const rows = db
    .prepare(
      `SELECT c.id, c.article_id, c.content, c.status, c.created_at, c.user_id,
              u.nickname AS author
       FROM comments c JOIN users u ON u.id = c.user_id
       WHERE c.article_id = ?
       ORDER BY c.created_at ASC, c.id ASC`
    )
    .all(articleId) as {
    id: number;
    article_id: number;
    content: string;
    status: string;
    created_at: string;
    user_id: number;
    author: string;
  }[];

  return rows
    .filter((r) => {
      if (r.status === "approved") return true;
      if (viewer?.role === "admin") return true;
      return viewer !== null && r.user_id === viewer.id && r.status === "pending";
    })
    .map((r) => ({
      id: r.id,
      articleId: r.article_id,
      content: r.content,
      status: r.status as CommentStatus,
      createdAt: r.created_at,
      userId: r.user_id,
      authorNickname: r.author,
    }));
}

/** 评论状态流转（审核） */
export function setCommentStatus(commentId: number, status: Exclude<CommentStatus, "pending">): boolean {
  const r = db.prepare("UPDATE comments SET status = ? WHERE id = ?").run(status, commentId);
  return r.changes > 0;
}

/** 删除评论 */
export function deleteComment(commentId: number): boolean {
  const r = db.prepare("DELETE FROM comments WHERE id = ?").run(commentId);
  return r.changes > 0;
}

export type AdminCommentRow = {
  id: number;
  articleId: number;
  articleTitle: string;
  content: string;
  status: CommentStatus;
  authorNickname: string;
  createdAt: string;
};

/** 重建文章的标签关联（upsert 标签） */
export function setArticleTags(articleId: number, tags: string[]): void {
  db.prepare("DELETE FROM article_tags WHERE article_id = ?").run(articleId);
  const upsertTag = db.prepare("INSERT INTO tags (name) VALUES (?) ON CONFLICT(name) DO NOTHING");
  const findTag = db.prepare("SELECT id FROM tags WHERE name = ?");
  const link = db.prepare("INSERT OR IGNORE INTO article_tags (article_id, tag_id) VALUES (?, ?)");
  for (const name of tags) {
    upsertTag.run(name);
    const tag = findTag.get(name) as { id: number };
    link.run(articleId, tag.id);
  }
}

/** 文章的标签名列表 */
export function getArticleTags(articleId: number): string[] {
  const rows = db
    .prepare(
      `SELECT t.name FROM article_tags at JOIN tags t ON t.id = at.tag_id
       WHERE at.article_id = ? ORDER BY t.id ASC`
    )
    .all(articleId) as { name: string }[];
  return rows.map((r) => r.name);
}

/** 全部标签与已发布文章计数 */
export function listTagsWithCounts(): { name: string; count: number }[] {
  return db
    .prepare(
      `SELECT t.name, COUNT(DISTINCT a.id) AS count
       FROM tags t
       JOIN article_tags at ON at.tag_id = t.id
       JOIN articles a ON a.id = at.article_id AND a.status = 'published'
       GROUP BY t.name
       ORDER BY count DESC, t.name ASC`
    )
    .all() as { name: string; count: number }[];
}

export type ArchiveGroup = {
  month: string;
  articles: { id: number; title: string }[];
};

/** 归档：已发布文章按年月分组，新月份在前 */
export function listArchive(): ArchiveGroup[] {
  const rows = db
    .prepare(
      `SELECT id, title, strftime('%Y-%m', created_at) AS month
       FROM articles WHERE status = 'published'
       ORDER BY created_at DESC, id DESC`
    )
    .all() as { id: number; title: string; month: string }[];

  const groups: ArchiveGroup[] = [];
  for (const row of rows) {
    let group = groups.find((g) => g.month === row.month);
    if (!group) {
      group = { month: row.month, articles: [] };
      groups.push(group);
    }
    group.articles.push({ id: row.id, title: row.title });
  }
  return groups;
}

/** 后台评论列表：按状态筛选，新评论在前 */
export function adminListComments(
  status?: CommentStatus,
  page = 1
): { items: AdminCommentRow[]; total: number; hasMore: boolean } {
  const p = Math.max(1, Math.floor(page));
  const where = status ? "c.status = ?" : "1=1";
  const params: unknown[] = status ? [status] : [];

  const total = (
    db.prepare(`SELECT COUNT(*) AS c FROM comments c WHERE ${where}`).get(...params) as { c: number }
  ).c;

  const rows = db
    .prepare(
      `SELECT c.id, c.article_id, c.content, c.status, c.created_at, u.nickname AS author,
              a.title AS article_title
       FROM comments c
       JOIN users u ON u.id = c.user_id
       JOIN articles a ON a.id = c.article_id
       WHERE ${where}
       ORDER BY c.created_at DESC, c.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, PAGE_SIZE, (p - 1) * PAGE_SIZE) as {
    id: number;
    article_id: number;
    content: string;
    status: string;
    created_at: string;
    author: string;
    article_title: string;
  }[];

  return {
    items: rows.map((r) => ({
      id: r.id,
      articleId: r.article_id,
      articleTitle: r.article_title,
      content: r.content,
      status: r.status as CommentStatus,
      authorNickname: r.author,
      createdAt: r.created_at,
    })),
    total,
    hasMore: p * PAGE_SIZE < total,
  };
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
