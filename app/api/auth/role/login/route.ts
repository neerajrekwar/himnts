import { NextRequest, NextResponse } from "next/server";

import {
  createRoleSessionToken,
  isValidUserRole,
  toPublicAccount,
  verifyPasswordHash,
} from "@/lib/admin-auth";
import { readAdminDb } from "@/lib/admin-store";

export async function POST(req: NextRequest) {
  let body: { email?: unknown; password?: unknown; expectedRole?: unknown };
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
  const expectedRole = body.expectedRole;

  if (!isValidUserRole(expectedRole)) {
    return NextResponse.json(
      { error: "A valid portal role (admin, user, or worker) is required." },
      { status: 400 }
    );
  }

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const roleAccounts = db.accounts.filter((acc) => acc.role === expectedRole);

  if (roleAccounts.length === 0) {
    const cliHint =
      expectedRole === "admin"
        ? "Complete first-run setup or seed an admin account via terminal CLI."
        : expectedRole === "worker"
          ? "No worker accounts are seeded yet. Ask an admin to run: npm run admin:cli -- account create --role worker --email <email> --password <pass>"
          : "No user account found. Create a new customer account using the Register tab.";
    return NextResponse.json({ error: cliHint }, { status: 404 });
  }

  const account = db.accounts.find((acc) => acc.email.toLowerCase() === email);
  if (!account) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  const passwordValid = verifyPasswordHash(
    password,
    account.salt,
    account.hash
  );
  if (!passwordValid) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  if (!account.isActive) {
    return NextResponse.json(
      { error: "This account has been deactivated. Contact Himnts Admin." },
      { status: 403 }
    );
  }

  if (account.role !== expectedRole) {
    const targetPath =
      account.role === "admin"
        ? "/admin/login"
        : account.role === "worker"
          ? "/wks/login"
          : "/login";
    return NextResponse.json(
      {
        error: `This account is registered as "${account.role.toUpperCase()}". Please sign in at ${targetPath}.`,
      },
      { status: 403 }
    );
  }

  const session = createRoleSessionToken({
    id: account.id,
    email: account.email,
    name: account.name,
    role: account.role,
    crewName: account.crewName,
    phone: account.phone,
  });

  return NextResponse.json({
    token: session.token,
    user: toPublicAccount(account),
    expiresAt: session.expiresAt,
  });
}
