import { NextResponse } from "next/server";
import { getSessionUser, publicUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = getSessionUser(req);
  return NextResponse.json({ user: user ? publicUser(user) : null });
}
