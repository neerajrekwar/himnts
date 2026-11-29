import { NextRequest, NextResponse } from "next/server";

import {
  attachRoleSessionCookie,
  createRoleSessionToken,
  ensureUniqueUsername,
  hashPassword,
  requireRoleAuth,
  toPublicAccount,
  verifyPasswordHash,
} from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import { sanitizeUsernameSlug } from "@/lib/user-portal";

export async function GET(req: NextRequest) {
  const auth = requireRoleAuth(req, ["user", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await readAdminDb();
  const account = db.accounts.find((acc) => acc.id === auth.session.accountId);
  if (!account) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  return NextResponse.json({ user: toPublicAccount(account) });
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoleAuth(req, ["user", "admin"]);
  if (!auth.ok) return auth.response;

  let body: {
    name?: unknown;
    username?: unknown;
    phone?: unknown;
    currentPassword?: unknown;
    newPassword?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const idx = db.accounts.findIndex((acc) => acc.id === auth.session.accountId);
  if (idx === -1) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  const current = db.accounts[idx];

  const nextName =
    typeof body.name === "string" ? body.name.trim().slice(0, 80) : current.name;
  if (nextName.length < 2) {
    return NextResponse.json(
      { error: "Full name must be at least 2 characters." },
      { status: 400 }
    );
  }

  const nextPhone =
    typeof body.phone === "string"
      ? body.phone.trim().slice(0, 24)
      : current.phone;
  const phoneDigits = nextPhone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    return NextResponse.json(
      { error: "Please enter a valid 10-digit mobile number." },
      { status: 400 }
    );
  }

  let nextUsername = current.username || "";
  if (typeof body.username === "string" && body.username.trim()) {
    const cleaned = sanitizeUsernameSlug(body.username);
    if (cleaned.length < 3) {
      return NextResponse.json(
        {
          error:
            "Username must be at least 3 characters (letters, numbers, hyphens only).",
        },
        { status: 400 }
      );
    }
    const duplicate = db.accounts.some(
      (acc) =>
        acc.id !== current.id &&
        (acc.username || "").toLowerCase() === cleaned
    );
    if (duplicate) {
      return NextResponse.json(
        { error: `Username "${cleaned}" is already taken.` },
        { status: 409 }
      );
    }
    nextUsername = cleaned;
  } else {
    nextUsername = ensureUniqueUsername(db.accounts, nextName, current.id);
  }

  let nextSalt = current.salt;
  let nextHash = current.hash;
  if (typeof body.newPassword === "string" && body.newPassword.length > 0) {
    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    if (!verifyPasswordHash(currentPassword, current.salt, current.hash)) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }
    if (body.newPassword.length < 8 || body.newPassword.length > 128) {
      return NextResponse.json(
        { error: "New password must be between 8 and 128 characters." },
        { status: 400 }
      );
    }
    const hashed = hashPassword(body.newPassword);
    nextSalt = hashed.salt;
    nextHash = hashed.hash;
  }

  const updated = {
    ...current,
    name: nextName,
    username: nextUsername,
    phone: nextPhone,
    salt: nextSalt,
    hash: nextHash,
    updatedAt: new Date().toISOString(),
  };

  db.accounts[idx] = updated;
  await writeAdminDb(db);

  const session = createRoleSessionToken({
    id: updated.id,
    email: updated.email,
    username: updated.username,
    name: updated.name,
    role: updated.role,
    crewName: updated.crewName,
    phone: updated.phone,
  });

  const response = NextResponse.json({
    token: session.token,
    user: toPublicAccount(updated),
    expiresAt: session.expiresAt,
  });

  if (updated.role !== "admin") {
    attachRoleSessionCookie(response, session.token);
  }

  return response;
}
