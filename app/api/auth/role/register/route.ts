import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import {
  attachRoleSessionCookie,
  createRoleSessionToken,
  ensureUniqueUsername,
  hashPassword,
  toPublicAccount,
} from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import type { RoleAccount } from "@/lib/admin-types";

export async function POST(req: NextRequest) {
  let body: {
    name?: unknown;
    email?: unknown;
    password?: unknown;
    phone?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";

  if (!name || name.length < 2 || name.length > 80) {
    return NextResponse.json(
      { error: "Please enter your full name (2–80 characters)." },
      { status: 400 }
    );
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: "Password must be between 8 and 128 characters." },
      { status: 400 }
    );
  }

  const phoneDigits = phone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    return NextResponse.json(
      { error: "Please enter a valid 10-digit mobile number." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const exists = db.accounts.some((acc) => acc.email.toLowerCase() === email);
  if (exists) {
    return NextResponse.json(
      { error: "An account with this email already exists. Please sign in." },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const { salt, hash } = hashPassword(password);
  const username = ensureUniqueUsername(db.accounts, name || email.split("@")[0]);

  // Strictly enforce role: "user" on self-registration (never accept role from request body)
  const account: RoleAccount = {
    id: `acc-usr-${crypto.randomBytes(4).toString("hex")}`,
    email,
    username,
    name,
    role: "user",
    phone: phone.slice(0, 24),
    crewName: "",
    isActive: true,
    salt,
    hash,
    createdAt: now,
    updatedAt: now,
  };

  db.accounts = [account, ...db.accounts];
  await writeAdminDb(db);

  const session = createRoleSessionToken({
    id: account.id,
    email: account.email,
    username: account.username,
    name: account.name,
    role: "user",
    phone: account.phone,
  });

  const response = NextResponse.json(
    {
      token: session.token,
      user: toPublicAccount(account),
      expiresAt: session.expiresAt,
    },
    { status: 201 }
  );
  attachRoleSessionCookie(response, session.token);
  return response;
}
