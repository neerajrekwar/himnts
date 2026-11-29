import { NextRequest, NextResponse } from "next/server";

import {
  createRoleSessionToken,
  verifyPasswordHash,
} from "@/lib/admin-auth";
import { readAdminDb } from "@/lib/admin-store";

export async function POST(req: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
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

  const db = await readAdminDb();
  const adminAccounts = db.accounts.filter((acc) => acc.role === "admin");

  if (adminAccounts.length === 0) {
    return NextResponse.json(
      {
        error:
          "No admin account exists yet. Seed one via terminal CLI or complete first-run setup below.",
      },
      { status: 409 }
    );
  }

  const account = db.accounts.find((acc) => acc.email.toLowerCase() === email);
  if (!account) {
    return NextResponse.json(
      { error: "Invalid admin email or password." },
      { status: 401 }
    );
  }

  const passMatches = verifyPasswordHash(password, account.salt, account.hash);
  if (!passMatches) {
    return NextResponse.json(
      { error: "Invalid admin email or password." },
      { status: 401 }
    );
  }

  if (!account.isActive) {
    return NextResponse.json(
      { error: "This account is deactivated." },
      { status: 403 }
    );
  }

  if (account.role !== "admin") {
    const target = account.role === "worker" ? "/wks/login" : "/login";
    return NextResponse.json(
      {
        error: `Access restricted to ADMIN accounts. Your account role is ${account.role.toUpperCase()} — sign in at ${target}.`,
      },
      { status: 403 }
    );
  }

  const session = createRoleSessionToken({
    id: account.id,
    email: account.email,
    name: account.name,
    role: "admin",
  });

  return NextResponse.json({
    token: session.token,
    email: account.email,
    name: account.name,
    role: "admin",
    expiresAt: session.expiresAt,
  });
}
