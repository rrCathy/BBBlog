import { NextResponse } from "next/server";
import { db } from "@/db";
import { jsonError } from "@/lib/api";
import { generateCode, isSmsMock, smsProvider } from "@/lib/sms";
import { asPhone } from "@/lib/validate";

const RESEND_INTERVAL_MS = 60_000;
const CODE_TTL_MS = 5 * 60_000;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const phone = asPhone(body?.phone);
  if (!phone) return jsonError("请输入正确的手机号", 400);

  const now = Date.now();
  const existing = db.prepare("SELECT created_at FROM verification_codes WHERE phone = ?").get(phone) as
    | { created_at: number }
    | undefined;
  if (existing && now - existing.created_at < RESEND_INTERVAL_MS) {
    return jsonError("发送太频繁，请 1 分钟后再试", 429);
  }

  const code = generateCode();
  db.prepare(
    `INSERT INTO verification_codes (phone, code, created_at, expires_at, used) VALUES (?, ?, ?, ?, 0)
     ON CONFLICT(phone) DO UPDATE SET code = excluded.code, created_at = excluded.created_at, expires_at = excluded.expires_at, used = 0`
  ).run(phone, code, now, now + CODE_TTL_MS);

  await smsProvider.send(phone, code);

  return NextResponse.json({
    ok: true,
    ...(isSmsMock() ? { devCode: code } : {}),
  });
}
