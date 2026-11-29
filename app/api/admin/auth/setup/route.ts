import { NextRequest, NextResponse } from "next/server";

import {
  createAdminSessionToken,
  hashPassword,
  isEnvPasscodeConfigured,
} from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";

export async function POST(req: NextRequest) {
  if (isEnvPasscodeConfigured()) {
    return NextResponse.json(
      {
        error:
          "Admin credentials are managed via environment configuration. Please sign in directly.",
      },
      { status: 409 }
    );
  }

  const db = await readAdminDb();
  if (db.credential) {
    return NextResponse.json(
      { error: "Admin account has already been claimed. Please sign in." },
      { status: 409 }
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid admin email address." },
      { status: 400 }
    );
  }

  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: "Password must be between 8 and 128 characters." },
      { status: 400 }
    );
  }

  const { salt, hash } = hashPassword(password);
  db.credential = {
    email,
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };

  await writeAdminDb(db);

  const session = createAdminSessionToken(email);
  return NextResponse.json(
    {
      token: session.token,
      email,
      expiresAt: session.expiresAt,
    },
    { status: 201 }
  );
}
