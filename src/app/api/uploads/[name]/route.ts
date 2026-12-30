import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { uploadsDir } from "@/lib/paths";

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
};

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const ext = name.split(".").pop() ?? "";
  if (!/^[a-z0-9-]+\.(png|jpg|gif|webp)$/.test(name) || !MIME_BY_EXT[ext]) {
    return new NextResponse("Not found", { status: 404 });
  }

  const file = path.join(uploadsDir(), name);
  if (!fs.existsSync(file)) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(fs.readFileSync(file), {
    headers: {
      "Content-Type": MIME_BY_EXT[ext],
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
