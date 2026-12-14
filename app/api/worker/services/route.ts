import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { requireRoleAuth } from "@/lib/admin-auth";
import {
  getWorkerSlug,
  readAdminDb,
  writeAdminDb,
} from "@/lib/admin-store";
import type { WorkerDecorationService } from "@/lib/admin-types";

export async function GET(req: NextRequest) {
  const auth = requireRoleAuth(req, ["worker", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await readAdminDb();
  const workerSlug = getWorkerSlug({
    id: auth.session.accountId,
    name: auth.session.name,
    crewName: auth.session.crewName,
  });
  const crewLower = (auth.session.crewName || auth.session.name || "")
    .trim()
    .toLowerCase();

  const items = db.workerServices.filter((svc) => {
    if (auth.session.role === "admin") return true;
    return (
      svc.workerId === auth.session.accountId ||
      svc.workerSlug === workerSlug ||
      (crewLower.length > 0 && svc.crewName.toLowerCase() === crewLower)
    );
  });

  return NextResponse.json({
    workerSlug,
    crewName: auth.session.crewName || auth.session.name,
    items,
  });
}

export async function POST(req: NextRequest) {
  const auth = requireRoleAuth(req, ["worker", "admin"]);
  if (!auth.ok) return auth.response;

  let body: {
    title?: unknown;
    category?: unknown;
    price?: unknown;
    mrp?: unknown;
    setupDuration?: unknown;
    spaceRequired?: unknown;
    inclusions?: unknown;
    description?: unknown;
    serviceZones?: unknown;
    sameDayAvailable?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  const category =
    typeof body.category === "string" && body.category.trim()
      ? body.category.trim().slice(0, 60)
      : "Custom Decoration";
  const price = Math.round(Number(body.price));
  const mrpInput = Number(body.mrp);
  const mrp = Number.isFinite(mrpInput) && mrpInput >= price ? Math.round(mrpInput) : Math.round(price * 1.25);

  if (!title || title.length < 3) {
    return NextResponse.json(
      { error: "Service title must be at least 3 characters." },
      { status: 400 }
    );
  }
  if (!Number.isFinite(price) || price < 499 || price > 250000) {
    return NextResponse.json(
      { error: "Price must be between ₹499 and ₹2,50,000." },
      { status: 400 }
    );
  }

  const inclusions = Array.isArray(body.inclusions)
    ? body.inclusions
        .map((i) => String(i).trim())
        .filter(Boolean)
        .slice(0, 8)
    : typeof body.inclusions === "string"
      ? body.inclusions
          .split(/[\n,|]/)
          .map((i) => i.trim())
          .filter(Boolean)
          .slice(0, 8)
      : ["Wall-Safe Installation", "Fresh Balloons & Framing"];

  const serviceZones = Array.isArray(body.serviceZones)
    ? body.serviceZones
        .map((z) => String(z).trim())
        .filter(Boolean)
        .slice(0, 8)
    : typeof body.serviceZones === "string"
      ? body.serviceZones
          .split(/[,]/)
          .map((z) => z.trim())
          .filter(Boolean)
          .slice(0, 8)
      : ["Dwarka", "South Delhi", "Gurugram"];

  const db = await readAdminDb();
  const now = new Date().toISOString();
  const workerSlug = getWorkerSlug({
    id: auth.session.accountId,
    name: auth.session.name,
    crewName: auth.session.crewName,
  });
  const crewName = auth.session.crewName || auth.session.name;

  const newService: WorkerDecorationService = {
    id: `ws-${crypto.randomBytes(4).toString("hex")}`,
    workerId: auth.session.accountId,
    workerSlug,
    workerName: auth.session.name,
    crewName,
    sku: `PRO-${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
    title,
    category,
    price,
    mrp,
    setupDuration:
      typeof body.setupDuration === "string" && body.setupDuration.trim()
        ? body.setupDuration.trim().slice(0, 24).toUpperCase()
        : "60 MIN",
    spaceRequired:
      typeof body.spaceRequired === "string" && body.spaceRequired.trim()
        ? body.spaceRequired.trim().slice(0, 40)
        : "8ft x 8ft wall",
    inclusions:
      inclusions.length > 0
        ? inclusions
        : ["Wall-Safe Installation", "Fresh Balloons & Framing"],
    description:
      typeof body.description === "string" && body.description.trim()
        ? body.description.trim().slice(0, 400)
        : `Custom event decoration service executed by ${crewName}.`,
    serviceZones: serviceZones.length > 0 ? serviceZones : ["Delhi NCR"],
    sameDayAvailable:
      typeof body.sameDayAvailable === "boolean" ? body.sameDayAvailable : true,
    isActive: true,
    updatedAt: now,
  };

  db.workerServices = [newService, ...db.workerServices];
  await writeAdminDb(db);

  return NextResponse.json({ item: newService }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = requireRoleAuth(req, ["worker", "admin"]);
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id")?.trim() || "";
  if (!id) {
    return NextResponse.json(
      { error: "Service ?id= is required." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const idx = db.workerServices.findIndex((s) => s.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Service not found." }, { status: 404 });
  }

  const target = db.workerServices[idx];
  const workerSlug = getWorkerSlug({
    id: auth.session.accountId,
    name: auth.session.name,
    crewName: auth.session.crewName,
  });
  const isOwner =
    target.workerId === auth.session.accountId ||
    target.workerSlug === workerSlug ||
    (auth.session.crewName &&
      target.crewName.toLowerCase() === auth.session.crewName.toLowerCase());

  if (auth.session.role !== "admin" && !isOwner) {
    return NextResponse.json(
      { error: "You can only delete your own decoration services." },
      { status: 403 }
    );
  }

  db.workerServices.splice(idx, 1);
  await writeAdminDb(db);

  return NextResponse.json({ ok: true, deletedId: id });
}
