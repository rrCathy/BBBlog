import { NextResponse } from "next/server";
import { clearSessionCookie, destroySession, getTokenFromCookieHeader } from "@/lib/auth";

export async function POST(req: Request) {
  const token = getTokenFromCookieHeader(req.headers.get("cookie"));
  if (token) destroySession(token);
  return NextResponse.json({ ok: true }, { headers: { "Set-Cookie": clearSessionCookie() } });
}
