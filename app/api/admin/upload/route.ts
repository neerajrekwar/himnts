import crypto from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

import { requireAdminAuth } from "@/lib/admin-auth";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB per photo

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const EXT_RE = /\.(jpe?g|png|webp|gif)$/i;

export async function POST(req: NextRequest) {
  const auth = requireAdminAuth(req);
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data upload payload." },
      { status: 400 }
    );
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return NextResponse.json(
      { error: "No image file provided in 'file' field." },
      { status: 400 }
    );
  }

  if (fileEntry.size === 0) {
    return NextResponse.json(
      { error: "Uploaded image file is empty." },
      { status: 400 }
    );
  }
  if (fileEntry.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "Image exceeds the 5 MB per-file upload limit." },
      { status: 400 }
    );
  }

  const mime = fileEntry.type.toLowerCase();
  let ext = MIME_TO_EXT[mime];
  if (!ext) {
    const extMatch = fileEntry.name.match(EXT_RE);
    if (extMatch?.[1]) {
      ext = extMatch[1].toLowerCase() === "jpeg" ? "jpg" : extMatch[1].toLowerCase();
    }
  }
  if (!ext) {
    return NextResponse.json(
      { error: "Only JPG, PNG, WEBP, and GIF image files are supported." },
      { status: 400 }
    );
  }

  const safeSlug = fileEntry.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "package-photo";

  const filename = `${safeSlug}-${Date.now()}-${crypto.randomBytes(3).toString("hex")}.${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads", "packages");

  await mkdir(uploadDir, { recursive: true });
  const buffer = Buffer.from(await fileEntry.arrayBuffer());
  await writeFile(path.join(uploadDir, filename), buffer);

  return NextResponse.json(
    {
      url: `/api/uploads/packages/${filename}`,
      publicPath: `/uploads/packages/${filename}`,
      filename,
      size: fileEntry.size,
      mimeType: mime || `image/${ext === "jpg" ? "jpeg" : ext}`,
    },
    { status: 201 }
  );
}
