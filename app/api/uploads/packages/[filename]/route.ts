import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

const SAFE_FILENAME_RE = /^[a-z0-9][a-z0-9._-]{0,120}\.(jpg|png|webp|gif)$/i;

const EXT_CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

interface RouteContext {
  params: Promise<{ filename: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const { filename } = await context.params;
  if (!SAFE_FILENAME_RE.test(filename)) {
    return NextResponse.json({ error: "Invalid media filename." }, { status: 400 });
  }

  const filePath = path.join(
    process.cwd(),
    "public",
    "uploads",
    "packages",
    filename
  );

  try {
    const fileBuffer = await readFile(filePath);
    const ext = filename.split(".").pop()?.toLowerCase() || "jpg";
    const contentType = EXT_CONTENT_TYPES[ext] || "application/octet-stream";

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }
}
