import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "@/lib/password";
import { dataDir } from "@/lib/paths";

const DB_PATH = path.join(dataDir(), "bbblog.db");

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

// SQLite 内置于 Node 24（node:sqlite），零原生依赖，任何环境无需编译
// timeout：构建期多 worker 并发初始化时的锁等待上限（默认 0 会立即报 "database is locked"）
export const db = new DatabaseSync(DB_PATH, { timeout: 10_000 });

db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE,
  phone TEXT UNIQUE,
  password_hash TEXT,
  nickname TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  wechat_openid TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS verification_codes (
  phone TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  author_id INTEGER NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  content_html TEXT NOT NULL,
  content_text TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','draft')),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS article_tags (
  article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, tag_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_articles_status_created ON articles(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_article_status ON comments(article_id, status);
`);

/** 种子管理员：users 表为空时按环境变量创建（并发初始化时容忍唯一约束冲突） */
export function seedAdmin(): void {
  const row = db.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number };
  if (row.c > 0) return;
  const username = process.env.ADMIN_USERNAME || "admin";
  const password = process.env.ADMIN_PASSWORD || "admin123";
  try {
    db.prepare(
      "INSERT INTO users (username, password_hash, nickname, role) VALUES (?, ?, ?, 'admin')"
    ).run(username, hashPassword(password), "管理员");
  } catch (err) {
    // node:sqlite 错误形状为 { code: 'ERR_SQLITE_ERROR', message }，better-sqlite3 为 SQLITE_CONSTRAINT_*
    const e = err as { code?: string; message?: string };
    const isUnique = e.message?.includes("UNIQUE constraint failed") || e.code === "SQLITE_CONSTRAINT_UNIQUE";
    if (!isUnique) throw err;
  }
}

seedAdmin();
