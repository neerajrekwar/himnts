import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import {
  hashPassword,
  isValidUserRole,
  requireAdminAuth,
  toPublicAccount,
} from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import type { RoleAccount, UserRole } from "@/lib/admin-types";

export async function GET(req: NextRequest) {
  const auth = requireAdminAuth(req);
  if (!auth.ok) return auth.response;

  const db = await readAdminDb();
  const roleParam = req.nextUrl.searchParams.get("role");
  const list =
    roleParam && isValidUserRole(roleParam)
      ? db.accounts.filter((acc) => acc.role === roleParam)
      : db.accounts;

  return NextResponse.json({
    items: list.map(toPublicAccount),
  });
}

export async function POST(req: NextRequest) {
  const auth = requireAdminAuth(req);
  if (!auth.ok) return auth.response;

  let body: {
    role?: unknown;
    email?: unknown;
    password?: unknown;
    name?: unknown;
    phone?: unknown;
    crewName?: unknown;
    isActive?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const role = body.role;
  if (!isValidUserRole(role)) {
    return NextResponse.json(
      { error: "Role must be one of: admin, user, worker." },
      { status: 400 }
    );
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const defaultName =
    role === "admin"
      ? "Himnts Admin"
      : role === "worker"
        ? "Himnts Decorator"
        : "Himnts Customer";
  const name =
    typeof body.name === "string" && body.name.trim()
      ? body.name.trim().slice(0, 80)
      : defaultName;
  const phone =
    typeof body.phone === "string" ? body.phone.trim().slice(0, 24) : "";
  const crewName =
    role === "worker"
      ? typeof body.crewName === "string" && body.crewName.trim()
        ? body.crewName.trim().slice(0, 80)
        : "Vikram & Team A"
      : "";
  const isActive =
    typeof body.isActive === "boolean" ? body.isActive : true;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please provide a valid email address." },
      { status: 400 }
    );
  }

  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: "Password must be between 8 and 128 characters." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const now = new Date().toISOString();
  const { salt, hash } = hashPassword(password);
  const prefix =
    role === "admin" ? "acc-adm" : role === "worker" ? "acc-wks" : "acc-usr";

  const existingIdx = db.accounts.findIndex(
    (acc) => acc.email.toLowerCase() === email
  );

  let saved: RoleAccount;
  if (existingIdx !== -1) {
    const prev = db.accounts[existingIdx];
    saved = {
      ...prev,
      email,
      name,
      role,
      phone: phone || prev.phone,
      crewName: role === "worker" ? crewName || prev.crewName : "",
      isActive,
      salt,
      hash,
      updatedAt: now,
    };
    db.accounts[existingIdx] = saved;
  } else {
    saved = {
      id: `${prefix}-${crypto.randomBytes(4).toString("hex")}`,
      email,
      name,
      role,
      phone,
      crewName,
      isActive,
      salt,
      hash,
      createdAt: now,
      updatedAt: now,
    };
    db.accounts = [saved, ...db.accounts];
  }

  if (role === "admin") {
    db.credential = {
      email: saved.email,
      salt: saved.salt,
      hash: saved.hash,
      createdAt: saved.createdAt,
    };
  }

  await writeAdminDb(db);

  return NextResponse.json(
    { item: toPublicAccount(saved) },
    { status: existingIdx !== -1 ? 200 : 201 }
  );
}

export async function PATCH(req: NextRequest) {
  const auth = requireAdminAuth(req);
  if (!auth.ok) return auth.response;

  let body: {
    id?: unknown;
    role?: unknown;
    name?: unknown;
    phone?: unknown;
    crewName?: unknown;
    isActive?: unknown;
    password?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id) {
    return NextResponse.json(
      { error: "Account id or email is required." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const idx = db.accounts.findIndex(
    (acc) => acc.id === id || acc.email.toLowerCase() === id.toLowerCase()
  );
  if (idx === -1) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  const prev = db.accounts[idx];
  const nextRole: UserRole =
    body.role !== undefined && isValidUserRole(body.role)
      ? body.role
      : prev.role;

  const updated: RoleAccount = {
    ...prev,
    role: nextRole,
    name:
      typeof body.name === "string" && body.name.trim()
        ? body.name.trim().slice(0, 80)
        : prev.name,
    phone:
      typeof body.phone === "string"
        ? body.phone.trim().slice(0, 24)
        : prev.phone,
    crewName:
      nextRole === "worker"
        ? typeof body.crewName === "string"
          ? body.crewName.trim().slice(0, 80)
          : prev.crewName
        : "",
    isActive:
      typeof body.isActive === "boolean" ? body.isActive : prev.isActive,
    updatedAt: new Date().toISOString(),
  };

  if (typeof body.password === "string" && body.password.length > 0) {
    if (body.password.length < 8 || body.password.length > 128) {
      return NextResponse.json(
        { error: "Password must be between 8 and 128 characters." },
        { status: 400 }
      );
    }
    const { salt, hash } = hashPassword(body.password);
    updated.salt = salt;
    updated.hash = hash;
  }

  db.accounts[idx] = updated;
  await writeAdminDb(db);

  return NextResponse.json({ item: toPublicAccount(updated) });
}

export async function DELETE(req: NextRequest) {
  const auth = requireAdminAuth(req);
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id")?.trim() || "";
  if (!id) {
    return NextResponse.json(
      { error: "Query parameter ?id=<accountId|email> is required." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const idx = db.accounts.findIndex(
    (acc) => acc.id === id || acc.email.toLowerCase() === id.toLowerCase()
  );
  if (idx === -1) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  if (db.accounts[idx].id === auth.session.accountId) {
    return NextResponse.json(
      { error: "You cannot delete your own active admin account." },
      { status: 400 }
    );
  }

  const [removed] = db.accounts.splice(idx, 1);
  if (removed.role === "admin") {
    const fallbackAdmin = db.accounts.find((a) => a.role === "admin");
    db.credential = fallbackAdmin
      ? {
          email: fallbackAdmin.email,
          salt: fallbackAdmin.salt,
          hash: fallbackAdmin.hash,
          createdAt: fallbackAdmin.createdAt,
        }
      : null;
  }

  await writeAdminDb(db);
  return NextResponse.json({ ok: true, deletedId: removed.id });
}
