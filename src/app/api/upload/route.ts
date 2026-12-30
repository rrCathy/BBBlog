import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { uploadsDir } from "@/lib/paths";

const EXT_BY_TYPE: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};

const MAX_SIZE = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const user = getSessionUser(req);
  if (!user) return jsonError("请先登录", 401);

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return jsonError("缺少文件", 400);

  const ext = EXT_BY_TYPE[file.type];
  if (!ext) return jsonError("仅支持 PNG/JPG/GIF/WebP 图片", 400);
  if (file.size > MAX_SIZE) return jsonError("图片不能超过 5MB", 400);

  const name = `${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(uploadsDir(), name), Buffer.from(await file.arrayBuffer()));

  return NextResponse.json({ url: `/api/uploads/${name}` }, { status: 201 });
}
