import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { requireRoleAuth } from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import type { CustomerReview } from "@/lib/admin-types";
import { deriveAccountUsername } from "@/lib/user-portal";

export async function GET(req: NextRequest) {
  const auth = requireRoleAuth(req, ["user", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await readAdminDb();
  const reviews = (db.reviews ?? []).filter((rev) =>
    auth.session.role === "admin"
      ? true
      : rev.userId === auth.session.accountId ||
        rev.userEmail.toLowerCase() === auth.session.sub.toLowerCase()
  );

  const reviewablePackages = db.packages
    .filter((p) => p.status === "Active")
    .map((p) => ({ id: p.id, title: p.title, categoryName: p.categoryName }));

  const userBookings = db.bookings
    .filter(
      (b) =>
        b.userId === auth.session.accountId ||
        b.customerEmail?.toLowerCase() === auth.session.sub.toLowerCase()
    )
    .map((b) => ({
      orderId: b.orderId,
      packageTitle: b.packageTitle,
      eventDate: b.eventDate,
      area: b.area,
    }));

  return NextResponse.json({
    reviews,
    reviewablePackages,
    userBookings,
  });
}

export async function POST(req: NextRequest) {
  const auth = requireRoleAuth(req, ["user", "admin"]);
  if (!auth.ok) return auth.response;

  let body: {
    packageTitle?: unknown;
    orderId?: unknown;
    rating?: unknown;
    title?: unknown;
    comment?: unknown;
    neighborhood?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const packageTitle =
    typeof body.packageTitle === "string"
      ? body.packageTitle.trim().slice(0, 120)
      : "";
  const orderId =
    typeof body.orderId === "string"
      ? body.orderId.trim().slice(0, 32)
      : "";
  const ratingRaw = Number(body.rating);
  const rating = Number.isFinite(ratingRaw)
    ? Math.max(1, Math.min(5, Math.round(ratingRaw)))
    : 0;
  const title =
    typeof body.title === "string" ? body.title.trim().slice(0, 100) : "";
  const comment =
    typeof body.comment === "string" ? body.comment.trim().slice(0, 600) : "";
  const neighborhood =
    typeof body.neighborhood === "string"
      ? body.neighborhood.trim().slice(0, 80)
      : "";

  if (!packageTitle) {
    return NextResponse.json(
      { error: "Please select or enter the decoration setup you booked." },
      { status: 400 }
    );
  }
  if (rating < 1 || rating > 5) {
    return NextResponse.json(
      { error: "Please select a star rating between 1 and 5." },
      { status: 400 }
    );
  }
  if (title.length < 3) {
    return NextResponse.json(
      { error: "Please enter a short review headline (min 3 characters)." },
      { status: 400 }
    );
  }
  if (comment.length < 10) {
    return NextResponse.json(
      { error: "Please write at least 10 characters about your setup experience." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const now = new Date().toISOString();
  const username = deriveAccountUsername(
    auth.session.name,
    auth.session.sub,
    auth.session.username
  );

  const review: CustomerReview = {
    id: `rev-${crypto.randomBytes(4).toString("hex")}`,
    userId: auth.session.accountId,
    userEmail: auth.session.sub.toLowerCase(),
    username,
    customerName: auth.session.name,
    neighborhood: neighborhood || "Delhi NCR",
    packageTitle,
    ...(orderId ? { orderId } : {}),
    rating,
    title,
    comment,
    createdAt: now,
    updatedAt: now,
  };

  db.reviews = [review, ...(db.reviews ?? [])];
  await writeAdminDb(db);

  return NextResponse.json({ item: review }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoleAuth(req, ["user", "admin"]);
  if (!auth.ok) return auth.response;

  let body: {
    id?: unknown;
    packageTitle?: unknown;
    orderId?: unknown;
    rating?: unknown;
    title?: unknown;
    comment?: unknown;
    neighborhood?: unknown;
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
      { error: "Review id is required." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const reviews = db.reviews ?? [];
  const idx = reviews.findIndex((r) => r.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }

  const existing = reviews[idx];
  if (
    auth.session.role !== "admin" &&
    existing.userId !== auth.session.accountId &&
    existing.userEmail.toLowerCase() !== auth.session.sub.toLowerCase()
  ) {
    return NextResponse.json(
      { error: "You can only edit your own reviews." },
      { status: 403 }
    );
  }

  const packageTitle =
    typeof body.packageTitle === "string" && body.packageTitle.trim()
      ? body.packageTitle.trim().slice(0, 120)
      : existing.packageTitle;
  const orderId =
    typeof body.orderId === "string"
      ? body.orderId.trim().slice(0, 32)
      : existing.orderId;
  const ratingRaw =
    body.rating !== undefined ? Number(body.rating) : existing.rating;
  const rating = Number.isFinite(ratingRaw)
    ? Math.max(1, Math.min(5, Math.round(ratingRaw)))
    : existing.rating;
  const title =
    typeof body.title === "string" ? body.title.trim().slice(0, 100) : existing.title;
  const comment =
    typeof body.comment === "string"
      ? body.comment.trim().slice(0, 600)
      : existing.comment;
  const neighborhood =
    typeof body.neighborhood === "string"
      ? body.neighborhood.trim().slice(0, 80) || "Delhi NCR"
      : existing.neighborhood;

  if (title.length < 3) {
    return NextResponse.json(
      { error: "Review headline must be at least 3 characters." },
      { status: 400 }
    );
  }
  if (comment.length < 10) {
    return NextResponse.json(
      { error: "Review comment must be at least 10 characters." },
      { status: 400 }
    );
  }

  const updated: CustomerReview = {
    ...existing,
    packageTitle,
    ...(orderId ? { orderId } : { orderId: undefined }),
    rating,
    title,
    comment,
    neighborhood,
    updatedAt: new Date().toISOString(),
  };

  reviews[idx] = updated;
  db.reviews = reviews;
  await writeAdminDb(db);

  return NextResponse.json({ item: updated });
}

export async function DELETE(req: NextRequest) {
  const auth = requireRoleAuth(req, ["user", "admin"]);
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id")?.trim() || "";
  if (!id) {
    return NextResponse.json(
      { error: "Review id is required." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const existing = (db.reviews ?? []).find((r) => r.id === id);
  if (!existing) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }

  if (
    auth.session.role !== "admin" &&
    existing.userId !== auth.session.accountId &&
    existing.userEmail.toLowerCase() !== auth.session.sub.toLowerCase()
  ) {
    return NextResponse.json(
      { error: "You can only delete your own reviews." },
      { status: 403 }
    );
  }

  db.reviews = (db.reviews ?? []).filter((r) => r.id !== id);
  await writeAdminDb(db);

  return NextResponse.json({ ok: true });
}
