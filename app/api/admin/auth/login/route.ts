import { NextRequest, NextResponse } from "next/server";

import {
  createAdminSessionToken,
  getConfiguredAdminEmail,
  isEnvPasscodeConfigured,
  verifyEnvPasscode,
  verifyPasswordHash,
} from "@/lib/admin-auth";
import { readAdminDb } from "@/lib/admin-store";

export async function POST(req: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 }
    );
  }

  // Configured environment ADMIN_PASSCODE always takes precedence
  if (isEnvPasscodeConfigured()) {
    const expectedEmail = getConfiguredAdminEmail();
    const emailMatches = email === expectedEmail;
    const passMatches = verifyEnvPasscode(password);

    if (!emailMatches || !passMatches) {
      return NextResponse.json(
        { error: "Invalid admin email or password." },
        { status: 401 }
      );
    }

    const session = createAdminSessionToken(expectedEmail);
    return NextResponse.json({
      token: session.token,
      email: expectedEmail,
      expiresAt: session.expiresAt,
    });
  }

  const db = await readAdminDb();
  if (!db.credential) {
    return NextResponse.json(
      {
        error:
          "No admin account exists yet. Complete first-run setup to claim your admin password.",
      },
      { status: 409 }
    );
  }

  const emailMatches = email === db.credential.email.toLowerCase();
  const passMatches = verifyPasswordHash(
    password,
    db.credential.salt,
    db.credential.hash
  );

  if (!emailMatches || !passMatches) {
    return NextResponse.json(
      { error: "Invalid admin email or password." },
      { status: 401 }
    );
  }

  const session = createAdminSessionToken(db.credential.email);
  return NextResponse.json({
    token: session.token,
    email: db.credential.email,
    expiresAt: session.expiresAt,
  });
}
