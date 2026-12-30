import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/db";

export const SESSION_COOKIE = "bb_session";

const SESSION_DAYS = Number(process.env.SESSION_DAYS) > 0 ? Number(process.env.SESSION_DAYS) : 7;

export type SessionUser = {
  id: number;
  username: string | null;
  phone: string | null;
  nickname: string;
  avatar: string;
  role: "user" | "admin";
};

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** 创建会话，返回写入 cookie 的原始 token */
export function createSession(userId: number): string {
  const token = randomBytes(32).toString("hex");
  const expiresAt = Date.now() + SESSION_DAYS * 86400_000;
  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)"
  ).run(sha256(token), userId, expiresAt);
  return token;
}

/** 删除会话（登出） */
export function destroySession(token: string): void {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token));
}

/** 会话 cookie 的 Set-Cookie 值 */
export function sessionCookie(token: string): string {
  return [
    `${SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_DAYS * 86400}`,
  ].join("; ");
}

/** 清除会话 cookie 的 Set-Cookie 值 */
export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

/** 从 Cookie 头取会话 token */
export function getTokenFromCookieHeader(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  return match?.[1] ?? null;
}

/** 从 Cookie 头查会话用户（供 route handlers 使用） */
export function getUserFromCookieHeader(cookieHeader: string | null | undefined): SessionUser | null {
  const token = getTokenFromCookieHeader(cookieHeader);
  return token ? lookupSession(token) : null;
}

/** 从请求读会话用户（供 route handlers 使用） */
export function getSessionUser(req: Request): SessionUser | null {
  return getUserFromCookieHeader(req.headers.get("cookie"));
}

/** 当前登录用户（供服务端组件使用） */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return token ? lookupSession(token) : null;
}

function lookupSession(token: string): SessionUser | null {
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  const row = db
    .prepare(
      `SELECT u.id, u.username, u.phone, u.nickname, u.avatar, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    )
    .get(sha256(token), Date.now()) as
    | { id: number; username: string | null; phone: string | null; nickname: string; avatar: string; role: string }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    phone: row.phone,
    nickname: row.nickname,
    avatar: row.avatar,
    role: row.role === "admin" ? "admin" : "user",
  };
}

/** 公开返回的用户信息（不含敏感字段） */
export function publicUser(user: {
  id: number;
  username: string | null;
  phone: string | null;
  nickname: string;
  role: "user" | "admin";
}) {
  return {
    id: user.id,
    username: user.username,
    phone: user.phone,
    nickname: user.nickname,
    role: user.role,
  };
}
