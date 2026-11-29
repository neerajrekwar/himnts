import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { createRoleSessionToken, hashPassword } from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import type { RoleAccount } from "@/lib/admin-types";

export async function POST(req: NextRequest) {
  const db = await readAdminDb();
  const hasAdmin = db.accounts.some((acc) => acc.role === "admin");

  if (hasAdmin) {
    return NextResponse.json(
      { error: "An admin account already exists. Please sign in." },
      { status: 409 }
    );
  }

  let body: { email?: unknown; password?: unknown; name?: unknown };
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
  const name =
    typeof body.name === "string" && body.name.trim()
      ? body.name.trim().slice(0, 80)
      : "Himnts Admin";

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

  if (db.accounts.some((acc) => acc.email.toLowerCase() === email)) {
    return NextResponse.json(
      { error: "That email is already registered under another role." },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const { salt, hash } = hashPassword(password);
  const adminAccount: RoleAccount = {
    id: `acc-adm-${crypto.randomBytes(4).toString("hex")}`,
    email,
    name,
    role: "admin",
    phone: "",
    crewName: "",
    isActive: true,
    salt,
    hash,
    createdAt: now,
    updatedAt: now,
  };

  db.accounts = [adminAccount, ...db.accounts];
  db.credential = {
    email,
    salt,
    hash,
    createdAt: now,
  };

  await writeAdminDb(db);

  const session = createRoleSessionToken({
    id: adminAccount.id,
    email: adminAccount.email,
    name: adminAccount.name,
    role: "admin",
  });

  return NextResponse.json(
    {
      token: session.token,
      email: adminAccount.email,
      name: adminAccount.name,
      role: "admin",
      expiresAt: session.expiresAt,
    },
    { status: 201 }
  );
}
